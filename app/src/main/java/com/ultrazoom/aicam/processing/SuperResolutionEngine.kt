package com.ultrazoom.aicam.processing

import android.app.ActivityManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import org.tensorflow.lite.DataType
import org.tensorflow.lite.Interpreter
import org.tensorflow.lite.gpu.GpuDelegate
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.MappedByteBuffer
import java.nio.channels.FileChannel
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Memory-guarded, overlap-tiled super-resolution. A supplied NHWC RGB TFLite model is used when
 * possible; otherwise the same tile path performs multi-step filtered CPU enlargement.
 */
class SuperResolutionEngine(context: Context) {
    private val appContext = context.applicationContext

    suspend fun process(
        source: Bitmap,
        resolution: OutputResolution,
        smoothMode: SmoothMode,
        onProgress: (Int) -> Unit = {},
    ): ImageProcessingResult = withContext(Dispatchers.Default) {
        processBlocking(source, resolution, smoothMode, onProgress)
    }

    private fun processBlocking(
        source: Bitmap,
        resolution: OutputResolution,
        smoothMode: SmoothMode,
        onProgress: (Int) -> Unit,
    ): ImageProcessingResult {
        onProgress(0)
        val enhanced = ImageEnhancer.enhanceBlocking(source, smoothMode) { onProgress(it) }
        if (enhanced !== source && !source.isRecycled) source.recycle()

        if (resolution == OutputResolution.HD) {
            onProgress(100)
            return ImageProcessingResult(
                bitmap = enhanced,
                width = enhanced.width,
                height = enhanced.height,
                resolutionLabel = resolution.label,
                engineLabel = "Enhance CPU",
                warning = if (enhanced === source) "Mode aman: koreksi ringan dilewati karena memori rendah." else null,
            )
        }

        val requestedDimensions = resolution.dimensions(enhanced.width, enhanced.height)
        var targetWidth = requestedDimensions.first
        var targetHeight = requestedDimensions.second
        val sourceRect = BitmapUtils.cropRectForAspect(
            enhanced.width,
            enhanced.height,
            targetWidth,
            targetHeight,
        )
        val sourceBytes = enhanced.allocationByteCount.toLong()
        val safeDimensions = fitToMemoryBudget(targetWidth, targetHeight, sourceBytes)
        targetWidth = safeDimensions.first
        targetHeight = safeDimensions.second
        var warning = if (targetWidth != requestedDimensions.first || targetHeight != requestedDimensions.second) {
            "Ukuran keluaran dibatasi ke ${targetWidth} × ${targetHeight} agar aman untuk memori perangkat."
        } else {
            null
        }

        var modelSession: ModelSession? = null
        val modelExists = runCatching { appContext.assets.list("")?.contains(MODEL_ASSET) == true }.getOrDefault(false)
        if (modelExists && hasModelHeadroom(targetWidth, targetHeight, sourceBytes)) {
            modelSession = createModelSession()
        }

        var output: Bitmap? = null
        try {
            var resultBitmap = try {
                Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
            } catch (_: OutOfMemoryError) {
                val reduced = reduceDimensions(targetWidth, targetHeight, 0.72f)
                targetWidth = reduced.first
                targetHeight = reduced.second
                warning = appendWarning(warning, "Output diturunkan ke ${targetWidth} × ${targetHeight} setelah pemeriksaan memori.")
                Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
            }
            output = resultBitmap

            val session = modelSession
            if (session != null) {
                try {
                    runTiledModel(enhanced, sourceRect, resultBitmap, session, onProgress)
                } catch (_: OutOfMemoryError) {
                    resultBitmap.recycle()
                    resultBitmap = Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
                    output = resultBitmap
                    modelSession?.close()
                    modelSession = null
                    warning = appendWarning(warning, "TFLite tidak muat di memori; beralih ke Enhance CPU.")
                    runCpuTiled(enhanced, sourceRect, resultBitmap, smoothMode, onProgress)
                } catch (_: Exception) {
                    resultBitmap.recycle()
                    resultBitmap = Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
                    output = resultBitmap
                    modelSession?.close()
                    modelSession = null
                    warning = appendWarning(warning, "Model tidak cocok dengan input; beralih ke Enhance CPU.")
                    runCpuTiled(enhanced, sourceRect, resultBitmap, smoothMode, onProgress)
                }
            } else {
                runCpuTiled(enhanced, sourceRect, resultBitmap, smoothMode, onProgress)
                if (modelExists) {
                    warning = appendWarning(warning, "Model tersedia tetapi tidak dapat dimuat aman; Enhance CPU digunakan.")
                } else {
                    warning = appendWarning(warning, "Tambahkan model .tflite untuk AI penuh.")
                }
            }

            if (!enhanced.isRecycled) enhanced.recycle()
            val engineName = when {
                modelSession?.usedGpu == true -> "TFLite GPU · tiled"
                modelSession != null -> "TFLite CPU · tiled"
                else -> "Mode Enhance CPU · tiled"
            }
            onProgress(100)
            return ImageProcessingResult(
                bitmap = resultBitmap,
                width = resultBitmap.width,
                height = resultBitmap.height,
                resolutionLabel = resolution.label,
                engineLabel = engineName,
                warning = warning,
            )
        } catch (error: OutOfMemoryError) {
            output?.takeIf { !it.isRecycled }?.recycle()
            modelSession?.close()
            if (!enhanced.isRecycled) {
                return ImageProcessingResult(
                    bitmap = enhanced,
                    width = enhanced.width,
                    height = enhanced.height,
                    resolutionLabel = "HD (mode aman)",
                    engineLabel = "Enhance CPU",
                    warning = "Memori tidak cukup untuk output besar; foto asli yang telah diproses dipertahankan.",
                )
            }
            throw IllegalStateException("Memori tidak cukup untuk memproses foto ini.", error)
        } finally {
            modelSession?.close()
        }
    }

    private fun fitToMemoryBudget(width: Int, height: Int, sourceBytes: Long): Pair<Int, Int> {
        val runtime = Runtime.getRuntime()
        val heapFree = (runtime.maxMemory() - (runtime.totalMemory() - runtime.freeMemory())).coerceAtLeast(0L)
        val systemFree = runCatching {
            val manager = appContext.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val memoryInfo = ActivityManager.MemoryInfo()
            manager.getMemoryInfo(memoryInfo)
            memoryInfo.availMem / 2L
        }.getOrDefault(heapFree)
        val budget = min(heapFree, systemFree) - sourceBytes - MEMORY_RESERVE_BYTES
        val wantedBytes = width.toLong() * height * 4L
        if (budget >= wantedBytes) return width to height
        if (budget < MIN_OUTPUT_BYTES) return reduceDimensions(width, height, 0.35f)
        val factor = (budget.toDouble() / wantedBytes).coerceIn(0.05, 1.0).let { kotlin.math.sqrt(it) * 0.94 }
        return reduceDimensions(width, height, factor.toFloat())
    }

    private fun hasModelHeadroom(width: Int, height: Int, sourceBytes: Long): Boolean {
        val runtime = Runtime.getRuntime()
        val heapFree = runtime.maxMemory() - (runtime.totalMemory() - runtime.freeMemory())
        val expected = width.toLong() * height * 4L + sourceBytes + MODEL_RESERVE_BYTES
        return heapFree > expected
    }

    private fun reduceDimensions(width: Int, height: Int, factor: Float): Pair<Int, Int> {
        val safeFactor = factor.coerceIn(0.2f, 1f)
        val newWidth = (width * safeFactor).roundToInt().coerceAtLeast(1_024)
        val newHeight = (height * safeFactor).roundToInt().coerceAtLeast(1_024)
        return newWidth to newHeight
    }

    private fun createModelSession(): ModelSession? {
        val mappedModel = try {
            loadModelFile()
        } catch (_: Exception) {
            return null
        } catch (_: LinkageError) {
            return null
        }

        var gpuDelegate: GpuDelegate? = null
        try {
            gpuDelegate = GpuDelegate()
            val gpuOptions = Interpreter.Options().setNumThreads(2).addDelegate(gpuDelegate)
            val gpuInterpreter = Interpreter(mappedModel, gpuOptions)
            return ModelSession(gpuInterpreter, gpuDelegate, usedGpu = true)
        } catch (_: Exception) {
            runCatching { gpuDelegate?.close() }
        } catch (_: LinkageError) {
            runCatching { gpuDelegate?.close() }
        } catch (_: OutOfMemoryError) {
            runCatching { gpuDelegate?.close() }
            return null
        }

        return try {
            ModelSession(Interpreter(mappedModel, Interpreter.Options().setNumThreads(2)), null, usedGpu = false)
        } catch (_: Exception) {
            null
        } catch (_: LinkageError) {
            null
        } catch (_: OutOfMemoryError) {
            null
        }
    }

    private fun loadModelFile(): MappedByteBuffer {
        appContext.assets.openFd(MODEL_ASSET).use { descriptor ->
            FileInputStream(descriptor.fileDescriptor).channel.use { channel ->
                return channel.map(
                    FileChannel.MapMode.READ_ONLY,
                    descriptor.startOffset,
                    descriptor.declaredLength,
                )
            }
        }
    }

    private fun runTiledModel(
        source: Bitmap,
        sourceRect: Rect,
        output: Bitmap,
        session: ModelSession,
        onProgress: (Int) -> Unit,
    ) {
        val inputTensor = session.interpreter.getInputTensor(0)
        var inputShape = inputTensor.shape()
        if (inputShape.size != 4 || inputShape[0] != 1 || inputShape[3] != 3) {
            throw IllegalArgumentException("Model input harus berbentuk NHWC [1, tinggi, lebar, 3].")
        }
        if (inputShape[1] <= 0 || inputShape[2] <= 0) {
            session.interpreter.resizeInput(0, intArrayOf(1, DEFAULT_TILE, DEFAULT_TILE, 3))
            session.interpreter.allocateTensors()
            inputShape = session.interpreter.getInputTensor(0).shape()
        }
        val inputHeight = inputShape[1]
        val inputWidth = inputShape[2]
        if (inputWidth < 32 || inputHeight < 32 || inputWidth > 512 || inputHeight > 512) {
            throw IllegalArgumentException("Ukuran tile model harus berada di antara 32 dan 512 piksel.")
        }
        val outputShape = session.interpreter.getOutputTensor(0).shape()
        if (outputShape.size != 4 || outputShape[0] != 1 || outputShape[3] !in 3..4) {
            throw IllegalArgumentException("Model output harus berbentuk NHWC RGB/RGBA.")
        }
        val outputHeight = outputShape[1]
        val outputWidth = outputShape[2]
        if (outputWidth <= 0 || outputHeight <= 0) throw IllegalArgumentException("Bentuk output model dinamis tidak didukung.")
        val scaleX = outputWidth.toFloat() / inputWidth
        val scaleY = outputHeight.toFloat() / inputHeight
        if (scaleX < 1f || scaleY < 1f || scaleX > 8f || scaleY > 8f) {
            throw IllegalArgumentException("Rasio upscaling model tidak didukung.")
        }

        val overlapX = min(MODEL_OVERLAP, max(2, inputWidth / 10))
        val overlapY = min(MODEL_OVERLAP, max(2, inputHeight / 10))
        val stepX = (inputWidth - overlapX * 2).coerceAtLeast(1)
        val stepY = (inputHeight - overlapY * 2).coerceAtLeast(1)
        val columns = (sourceRect.width() + stepX - 1) / stepX
        val rows = (sourceRect.height() + stepY - 1) / stepY
        val totalTiles = (columns * rows).coerceAtLeast(1)
        val canvas = Canvas(output)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { isDither = true }
        var tileIndex = 0

        for (sourceY in 0 until sourceRect.height() step stepY) {
            for (sourceX in 0 until sourceRect.width() step stepX) {
                val coreWidth = min(stepX, sourceRect.width() - sourceX)
                val coreHeight = min(stepY, sourceRect.height() - sourceY)
                val patchPixels = readPaddedPatch(
                    source,
                    sourceRect,
                    sourceX - overlapX,
                    sourceY - overlapY,
                    inputWidth,
                    inputHeight,
                )
                val tileBitmap = session.infer(patchPixels, inputWidth, inputHeight, outputWidth, outputHeight)
                try {
                    val coreLeft = (overlapX * scaleX).roundToInt().coerceIn(0, outputWidth - 1)
                    val coreTop = (overlapY * scaleY).roundToInt().coerceIn(0, outputHeight - 1)
                    val coreRight = ((overlapX + coreWidth) * scaleX).roundToInt().coerceIn(coreLeft + 1, outputWidth)
                    val coreBottom = ((overlapY + coreHeight) * scaleY).roundToInt().coerceIn(coreTop + 1, outputHeight)
                    val destLeft = (sourceX.toFloat() / sourceRect.width() * output.width).roundToInt()
                    val destTop = (sourceY.toFloat() / sourceRect.height() * output.height).roundToInt()
                    val destRight = ((sourceX + coreWidth).toFloat() / sourceRect.width() * output.width).roundToInt()
                    val destBottom = ((sourceY + coreHeight).toFloat() / sourceRect.height() * output.height).roundToInt()
                    canvas.drawBitmap(
                        tileBitmap,
                        Rect(coreLeft, coreTop, coreRight, coreBottom),
                        Rect(destLeft, destTop, destRight.coerceAtLeast(destLeft + 1), destBottom.coerceAtLeast(destTop + 1)),
                        paint,
                    )
                } finally {
                    tileBitmap.recycle()
                }
                tileIndex++
                onProgress(20 + tileIndex * 80 / totalTiles)
            }
        }
    }

    private fun readPaddedPatch(
        source: Bitmap,
        sourceRect: Rect,
        logicalLeft: Int,
        logicalTop: Int,
        tileWidth: Int,
        tileHeight: Int,
    ): IntArray {
        val patch = IntArray(tileWidth * tileHeight)
        val startX = logicalLeft.coerceIn(0, sourceRect.width() - 1)
        val endX = (logicalLeft + tileWidth - 1).coerceIn(0, sourceRect.width() - 1)
        val startY = logicalTop.coerceIn(0, sourceRect.height() - 1)
        val endY = (logicalTop + tileHeight - 1).coerceIn(0, sourceRect.height() - 1)
        val left = min(startX, endX)
        val right = max(startX, endX)
        val top = min(startY, endY)
        val bottom = max(startY, endY)
        val regionWidth = right - left + 1
        val regionHeight = bottom - top + 1
        val region = IntArray(regionWidth * regionHeight)
        source.getPixels(region, 0, regionWidth, sourceRect.left + left, sourceRect.top + top, regionWidth, regionHeight)
        for (y in 0 until tileHeight) {
            val sourceY = (logicalTop + y).coerceIn(0, sourceRect.height() - 1) - top
            for (x in 0 until tileWidth) {
                val sourceX = (logicalLeft + x).coerceIn(0, sourceRect.width() - 1) - left
                patch[y * tileWidth + x] = region[sourceY.coerceIn(0, regionHeight - 1) * regionWidth + sourceX.coerceIn(0, regionWidth - 1)]
            }
        }
        return patch
    }

    private fun runCpuTiled(
        source: Bitmap,
        sourceRect: Rect,
        output: Bitmap,
        smoothMode: SmoothMode,
        onProgress: (Int) -> Unit,
    ) {
        val canvas = Canvas(output)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
        val step = CPU_TILE_SIZE
        val overlap = CPU_OVERLAP
        val columns = (output.width + step - 1) / step
        val rows = (output.height + step - 1) / step
        val totalTiles = (columns * rows).coerceAtLeast(1)
        val scaleX = output.width.toFloat() / sourceRect.width()
        val scaleY = output.height.toFloat() / sourceRect.height()
        var tileIndex = 0

        for (destY in 0 until output.height step step) {
            for (destX in 0 until output.width step step) {
                val coreRight = min(output.width, destX + step)
                val coreBottom = min(output.height, destY + step)
                val tileLeft = max(0, destX - overlap)
                val tileTop = max(0, destY - overlap)
                val tileRight = min(output.width, coreRight + overlap)
                val tileBottom = min(output.height, coreBottom + overlap)
                val sourceLeft = floor(tileLeft / scaleX).toInt().coerceIn(0, sourceRect.width() - 1)
                val sourceTop = floor(tileTop / scaleY).toInt().coerceIn(0, sourceRect.height() - 1)
                val sourceRight = ceil(tileRight / scaleX).toInt().coerceIn(sourceLeft + 1, sourceRect.width())
                val sourceBottom = ceil(tileBottom / scaleY).toInt().coerceIn(sourceTop + 1, sourceRect.height())
                val crop = Bitmap.createBitmap(
                    source,
                    sourceRect.left + sourceLeft,
                    sourceRect.top + sourceTop,
                    sourceRight - sourceLeft,
                    sourceBottom - sourceTop,
                )
                var scaled = crop
                try {
                    val tileWidth = tileRight - tileLeft
                    val tileHeight = tileBottom - tileTop
                    var nextWidth = scaled.width
                    var nextHeight = scaled.height
                    while (nextWidth < tileWidth || nextHeight < tileHeight) {
                        nextWidth = min(tileWidth, max(nextWidth + 1, nextWidth * 2))
                        nextHeight = min(tileHeight, max(nextHeight + 1, nextHeight * 2))
                        val next = Bitmap.createScaledBitmap(scaled, nextWidth, nextHeight, true)
                        if (next !== scaled && scaled !== crop) scaled.recycle()
                        scaled = next
                    }
                    if (scaled.width != tileWidth || scaled.height != tileHeight) {
                        val exact = Bitmap.createScaledBitmap(scaled, tileWidth, tileHeight, true)
                        if (exact !== scaled && scaled !== crop) scaled.recycle()
                        scaled = exact
                    }
                    val tileEnhanced = ImageEnhancer.enhanceBlocking(scaled, smoothMode)
                    if (tileEnhanced !== scaled && scaled !== crop) scaled.recycle()
                    scaled = tileEnhanced
                    canvas.drawBitmap(
                        scaled,
                        null,
                        Rect(tileLeft, tileTop, tileRight, tileBottom),
                        paint,
                    )
                } finally {
                    if (scaled !== crop && !scaled.isRecycled) scaled.recycle()
                    if (!crop.isRecycled) crop.recycle()
                }
                tileIndex++
                onProgress(20 + tileIndex * 80 / totalTiles)
            }
        }
    }

    private fun appendWarning(existing: String?, addition: String): String =
        listOfNotNull(existing, addition).joinToString(" ")

    private inner class ModelSession(
        val interpreter: Interpreter,
        private val gpuDelegate: GpuDelegate?,
        val usedGpu: Boolean,
    ) {
        private var closed = false

        fun infer(
            pixels: IntArray,
            inputWidth: Int,
            inputHeight: Int,
            outputWidth: Int,
            outputHeight: Int,
        ): Bitmap {
            val inputTensor = interpreter.getInputTensor(0)
            val outputTensor = interpreter.getOutputTensor(0)
            val inputType = inputTensor.dataType()
            val outputType = outputTensor.dataType()
            val inputBuffer = ByteBuffer.allocateDirect(byteCount(inputWidth * inputHeight * 3, inputType))
                .order(ByteOrder.nativeOrder())
            val inputQuant = inputTensor.quantizationParams()
            pixels.forEach { color ->
                val red = color shr 16 and 0xff
                val green = color shr 8 and 0xff
                val blue = color and 0xff
                putTensorValue(inputBuffer, inputType, red / 255f, red, inputQuant.scale, inputQuant.zeroPoint)
                putTensorValue(inputBuffer, inputType, green / 255f, green, inputQuant.scale, inputQuant.zeroPoint)
                putTensorValue(inputBuffer, inputType, blue / 255f, blue, inputQuant.scale, inputQuant.zeroPoint)
            }
            inputBuffer.rewind()

            val outputShape = outputTensor.shape()
            val channels = outputShape[3]
            val outputBuffer = ByteBuffer.allocateDirect(byteCount(outputWidth * outputHeight * channels, outputType))
                .order(ByteOrder.nativeOrder())
            interpreter.run(inputBuffer, outputBuffer)
            outputBuffer.rewind()
            val outputQuant = outputTensor.quantizationParams()
            val outputPixels = IntArray(outputWidth * outputHeight)
            for (index in outputPixels.indices) {
                val red = readTensorChannel(outputBuffer, outputType, outputQuant.scale, outputQuant.zeroPoint)
                val green = readTensorChannel(outputBuffer, outputType, outputQuant.scale, outputQuant.zeroPoint)
                val blue = readTensorChannel(outputBuffer, outputType, outputQuant.scale, outputQuant.zeroPoint)
                val alpha = if (channels == 4) readTensorChannel(outputBuffer, outputType, outputQuant.scale, outputQuant.zeroPoint).coerceIn(0, 255) else 255
                outputPixels[index] = (alpha shl 24) or (red shl 16) or (green shl 8) or blue
            }
            return Bitmap.createBitmap(outputPixels, outputWidth, outputHeight, Bitmap.Config.ARGB_8888)
        }

        fun close() {
            if (closed) return
            closed = true
            runCatching { interpreter.close() }
            runCatching { gpuDelegate?.close() }
        }
    }

    private fun putTensorValue(
        buffer: ByteBuffer,
        type: DataType,
        normalized: Float,
        raw: Int,
        scale: Float,
        zeroPoint: Int,
    ) {
        when (type) {
            DataType.FLOAT32 -> buffer.putFloat(normalized)
            DataType.UINT8 -> {
                val value = if (scale > 0f) (normalized / scale + zeroPoint).roundToInt() else raw
                buffer.put(value.coerceIn(0, 255).toByte())
            }
            DataType.INT8 -> {
                val value = if (scale > 0f) (normalized / scale + zeroPoint).roundToInt() else raw - 128
                buffer.put(value.coerceIn(-128, 127).toByte())
            }
            else -> throw IllegalArgumentException("Input tensor must be FLOAT32, UINT8 or INT8.")
        }
    }

    private fun readTensorChannel(buffer: ByteBuffer, type: DataType, scale: Float, zeroPoint: Int): Int {
        val value = when (type) {
            DataType.FLOAT32 -> buffer.float.let { if (it < 0f) (it + 1f) * 127.5f else it * 255f }
            DataType.UINT8 -> {
                val raw = buffer.get().toInt() and 0xff
                if (scale in 0f..1f && scale > 0f) (raw - zeroPoint) * scale * 255f else raw.toFloat()
            }
            DataType.INT8 -> {
                val raw = buffer.get().toInt()
                val decoded = if (scale > 0f) (raw - zeroPoint) * scale else raw.toFloat()
                if (decoded in -1f..1f) (decoded.coerceAtLeast(0f) * 255f) else decoded
            }
            else -> throw IllegalArgumentException("Output tensor must be FLOAT32, UINT8 or INT8.")
        }
        return value.roundToInt().coerceIn(0, 255)
    }

    private fun byteCount(elements: Int, type: DataType): Int {
        val bytesPerElement = when (type) {
            DataType.FLOAT32, DataType.INT32 -> 4
            DataType.INT16 -> 2
            DataType.UINT8, DataType.INT8 -> 1
            else -> throw IllegalArgumentException("Unsupported tensor data type: $type")
        }
        return elements * bytesPerElement
    }

    private companion object {
        const val MODEL_ASSET = "super_res.tflite"
        const val DEFAULT_TILE = 128
        const val MODEL_OVERLAP = 10
        const val CPU_TILE_SIZE = 256
        const val CPU_OVERLAP = 8
        const val MEMORY_RESERVE_BYTES = 28L * 1024 * 1024
        const val MODEL_RESERVE_BYTES = 76L * 1024 * 1024
        const val MIN_OUTPUT_BYTES = 16L * 1024 * 1024
    }
}
