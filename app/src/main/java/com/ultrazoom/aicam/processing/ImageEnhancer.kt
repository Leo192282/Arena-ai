package com.ultrazoom.aicam.processing

import android.graphics.Bitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Lightweight edge-aware denoise, restrained unsharp masking and gentle color/tone recovery. */
object ImageEnhancer {
    suspend fun enhance(
        source: Bitmap,
        mode: SmoothMode,
        onProgress: (Int) -> Unit = {},
    ): Bitmap = withContext(Dispatchers.Default) {
        enhanceBlocking(source, mode, onProgress)
    }

    fun enhanceBlocking(
        source: Bitmap,
        mode: SmoothMode,
        onProgress: (Int) -> Unit = {},
    ): Bitmap {
        if (source.width <= 1 || source.height <= 1) return source
        var output: Bitmap? = null
        return try {
            val outputBitmap = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
            output = outputBitmap
            val radius = max(1, mode.radius)
            val chunkRows = 64
            var yStart = 0
            while (yStart < source.height) {
                val rows = min(chunkRows, source.height - yStart)
                val readTop = max(0, yStart - radius)
                val readBottom = min(source.height, yStart + rows + radius)
                val readRows = readBottom - readTop
                val sourcePixels = IntArray(source.width * readRows)
                source.getPixels(sourcePixels, 0, source.width, 0, readTop, source.width, readRows)
                val resultPixels = IntArray(source.width * rows)

                for (row in 0 until rows) {
                    val y = yStart + row
                    val localY = y - readTop
                    for (x in 0 until source.width) {
                        val center = sourcePixels[localY * source.width + x]
                        val centerR = center shr 16 and 0xff
                        val centerG = center shr 8 and 0xff
                        val centerB = center and 0xff
                        val centerLuma = luma(centerR, centerG, centerB)

                        var weightSum = 0f
                        var redSum = 0f
                        var greenSum = 0f
                        var blueSum = 0f
                        var plainRed = 0f
                        var plainGreen = 0f
                        var plainBlue = 0f
                        var plainCount = 0
                        val filterRadius = if (mode == SmoothMode.EXTRA_SMOOTH) 2 else 1
                        for (dy in -filterRadius..filterRadius) {
                            val sy = (localY + dy).coerceIn(0, readRows - 1)
                            for (dx in -filterRadius..filterRadius) {
                                val sx = (x + dx).coerceIn(0, source.width - 1)
                                val color = sourcePixels[sy * source.width + sx]
                                val r = color shr 16 and 0xff
                                val g = color shr 8 and 0xff
                                val b = color and 0xff
                                plainRed += r
                                plainGreen += g
                                plainBlue += b
                                plainCount++
                                val difference = abs(luma(r, g, b) - centerLuma)
                                val rangeWeight = when {
                                    difference < 12 -> 1f
                                    difference < 28 -> 0.56f
                                    difference < 52 -> 0.22f
                                    else -> 0.06f
                                }
                                val spatialWeight = if (dx == 0 && dy == 0) 1f else 1f / (1f + dx * dx + dy * dy)
                                val weight = rangeWeight * spatialWeight
                                weightSum += weight
                                redSum += r * weight
                                greenSum += g * weight
                                blueSum += b * weight
                            }
                        }

                        val smoothR = if (weightSum > 0f) redSum / weightSum else centerR.toFloat()
                        val smoothG = if (weightSum > 0f) greenSum / weightSum else centerG.toFloat()
                        val smoothB = if (weightSum > 0f) blueSum / weightSum else centerB.toFloat()
                        val blurR = plainRed / plainCount
                        val blurG = plainGreen / plainCount
                        val blurB = plainBlue / plainCount
                        val edgeStrength = if (mode == SmoothMode.OFF) 0.16f else 0.12f

                        var r = centerR * (1f - mode.blend) + smoothR * mode.blend + (centerR - blurR) * edgeStrength
                        var g = centerG * (1f - mode.blend) + smoothG * mode.blend + (centerG - blurG) * edgeStrength
                        var b = centerB * (1f - mode.blend) + smoothB * mode.blend + (centerB - blurB) * edgeStrength

                        val yLuma = luma(r.toInt(), g.toInt(), b.toInt())
                        val shadowLift = if (yLuma < 76f) (76f - yLuma) * 0.045f else 0f
                        r = 128f + (r - 128f) * 1.018f + shadowLift
                        g = 128f + (g - 128f) * 1.018f + shadowLift
                        b = 128f + (b - 128f) * 1.018f + shadowLift
                        val newLuma = luma(r.toInt(), g.toInt(), b.toInt())
                        val vibrance = 1.035f
                        r = newLuma + (r - newLuma) * vibrance
                        g = newLuma + (g - newLuma) * vibrance
                        b = newLuma + (b - newLuma) * vibrance

                        resultPixels[row * source.width + x] = ((center ushr 24) shl 24) or
                            (r.roundToInt().coerceIn(0, 255) shl 16) or
                            (g.roundToInt().coerceIn(0, 255) shl 8) or
                            b.roundToInt().coerceIn(0, 255)
                    }
                }
                outputBitmap.setPixels(resultPixels, 0, source.width, 0, yStart, source.width, rows)
                yStart += rows
                onProgress((yStart * 20 / source.height).coerceIn(0, 20))
            }
            outputBitmap
        } catch (_: OutOfMemoryError) {
            output?.takeIf { !it.isRecycled }?.recycle()
            source
        }
    }

    private fun luma(red: Int, green: Int, blue: Int): Float =
        0.213f * red + 0.715f * green + 0.072f * blue
}
