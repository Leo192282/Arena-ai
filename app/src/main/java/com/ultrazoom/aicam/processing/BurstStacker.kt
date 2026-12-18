package com.ultrazoom.aicam.processing

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapRegionDecoder
import android.graphics.Rect
import androidx.exifinterface.media.ExifInterface
import java.io.File
import java.io.FileInputStream
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * Three-frame low-light stacker. A small grayscale alignment pass rejects large movement; frame
 * pixels are decoded and averaged tile-by-tile, so the burst never holds several full-size bitmaps.
 */
object BurstStacker {
    private const val TILE_SIZE = 192
    private const val THUMB_SIZE = 96
    private const val MAX_ALIGNMENT_SHIFT = 3
    private const val MAX_AVERAGE_SAD = 23f

    fun stackFiles(files: List<File>, onProgress: (Int) -> Unit = {}): Bitmap? {
        val validFiles = files.filter { it.isFile && it.length() > 0L }
        if (validFiles.isEmpty()) return null
        if (validFiles.size == 1) return BitmapUtils.decodeOrientedFile(validFiles.first())

        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(validFiles.first().absolutePath, bounds)
        val width = bounds.outWidth
        val height = bounds.outHeight
        if (width <= 0 || height <= 0) return BitmapUtils.decodeOrientedFile(validFiles.first())

        val thumbnails = try {
            validFiles.map { createThumbnail(it) }
        } catch (_: OutOfMemoryError) {
            emptyList()
        }
        if (thumbnails.size != validFiles.size) {
            thumbnails.forEach { it.fill(0) }
            return BitmapUtils.decodeOrientedFile(chooseSharpest(validFiles))
        }

        val reference = thumbnails.first()
        val offsets = ArrayList<Pair<Int, Int>>(validFiles.size)
        offsets += 0 to 0
        var excessiveMotion = false
        for (index in 1 until thumbnails.size) {
            val alignment = findTranslation(reference, thumbnails[index])
            if (alignment == null || alignment.averageDifference > MAX_AVERAGE_SAD) {
                excessiveMotion = true
                break
            }
            offsets += alignment.dx to alignment.dy
        }
        val sharpest = thumbnails.indices.maxByOrNull { sharpnessScore(thumbnails[it]) } ?: 0
        thumbnails.forEach { it.fill(0) }
        if (excessiveMotion || offsets.size != validFiles.size) {
            return BitmapUtils.decodeOrientedFile(validFiles[sharpest.coerceIn(validFiles.indices)])
        }

        val runtime = Runtime.getRuntime()
        val estimatedOutputBytes = width.toLong() * height * 4L
        val freeHeap = runtime.maxMemory() - (runtime.totalMemory() - runtime.freeMemory())
        if (estimatedOutputBytes + 32L * 1024 * 1024 > freeHeap) {
            return BitmapUtils.decodeOrientedFile(validFiles[sharpest])
        }

        val decoders = ArrayList<BitmapRegionDecoder>(validFiles.size)
        var output: Bitmap? = null
        try {
            validFiles.forEach { file ->
                val decoder = FileInputStream(file).use { stream ->
                    BitmapRegionDecoder.newInstance(stream, false)
                } ?: throw IllegalStateException("Could not open a burst frame")
                if (decoder.width != width || decoder.height != height) {
                    decoder.recycle()
                    throw IllegalArgumentException("Burst frames have different dimensions")
                }
                decoders += decoder
            }
            output = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            var tileCount = 0
            val columns = (width + TILE_SIZE - 1) / TILE_SIZE
            val rows = (height + TILE_SIZE - 1) / TILE_SIZE
            val totalTiles = (columns * rows).coerceAtLeast(1)

            for (top in 0 until height step TILE_SIZE) {
                for (left in 0 until width step TILE_SIZE) {
                    val tileWidth = min(TILE_SIZE, width - left)
                    val tileHeight = min(TILE_SIZE, height - top)
                    val tileRectangles = ArrayList<Bitmap>(decoders.size)
                    val framePixels = ArrayList<IntArray>(decoders.size)
                    try {
                        decoders.forEachIndexed { index, decoder ->
                            val (thumbDx, thumbDy) = offsets[index]
                            val dx = thumbDx * width / THUMB_SIZE
                            val dy = thumbDy * height / THUMB_SIZE
                            val regionLeft = (left + dx).coerceIn(0, max(0, width - tileWidth))
                            val regionTop = (top + dy).coerceIn(0, max(0, height - tileHeight))
                            val region = decoder.decodeRegion(
                                Rect(regionLeft, regionTop, regionLeft + tileWidth, regionTop + tileHeight),
                                BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.ARGB_8888 },
                            ) ?: throw IllegalStateException("A burst tile could not be decoded")
                            tileRectangles += region
                            framePixels += IntArray(tileWidth * tileHeight).also {
                                region.getPixels(it, 0, tileWidth, 0, 0, tileWidth, tileHeight)
                            }
                        }

                        val stacked = IntArray(tileWidth * tileHeight)
                        for (pixelIndex in stacked.indices) {
                            var alpha = 0
                            var red = 0
                            var green = 0
                            var blue = 0
                            framePixels.forEach { pixels ->
                                val color = pixels[pixelIndex]
                                alpha += color ushr 24 and 0xff
                                red += color shr 16 and 0xff
                                green += color shr 8 and 0xff
                                blue += color and 0xff
                            }
                            val count = framePixels.size
                            stacked[pixelIndex] = ((alpha / count) shl 24) or
                                ((red / count) shl 16) or ((green / count) shl 8) or (blue / count)
                        }
                        output!!.setPixels(stacked, 0, tileWidth, left, top, tileWidth, tileHeight)
                    } finally {
                        tileRectangles.forEach { it.recycle() }
                    }
                    tileCount++
                    onProgress((tileCount * 100 / totalTiles).coerceIn(0, 100))
                }
            }

            val orientation = runCatching {
                ExifInterface(validFiles.first().absolutePath).getAttributeInt(
                    ExifInterface.TAG_ORIENTATION,
                    ExifInterface.ORIENTATION_NORMAL,
                )
            }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)
            val stackedBitmap = output ?: throw IllegalStateException("Burst output was not allocated")
            return BitmapUtils.orientBitmap(stackedBitmap, orientation)
        } catch (_: OutOfMemoryError) {
            output?.takeIf { !it.isRecycled }?.recycle()
            return BitmapUtils.decodeOrientedFile(validFiles[sharpest])
        } catch (_: Exception) {
            output?.takeIf { !it.isRecycled }?.recycle()
            return BitmapUtils.decodeOrientedFile(validFiles[sharpest])
        } finally {
            decoders.forEach { if (!it.isRecycled) it.recycle() }
        }
    }

    private data class Alignment(val dx: Int, val dy: Int, val averageDifference: Float)

    private fun createThumbnail(file: File): IntArray {
        val bitmap = BitmapUtils.decodeSampledFile(file, THUMB_SIZE) ?: error("Could not decode burst preview")
        val thumb = if (bitmap.width == THUMB_SIZE && bitmap.height == THUMB_SIZE) {
            bitmap
        } else {
            Bitmap.createScaledBitmap(bitmap, THUMB_SIZE, THUMB_SIZE, true).also { scaled ->
                if (scaled !== bitmap) bitmap.recycle()
            }
        }
        return IntArray(THUMB_SIZE * THUMB_SIZE).also {
            thumb.getPixels(it, 0, THUMB_SIZE, 0, 0, THUMB_SIZE, THUMB_SIZE)
            thumb.recycle()
        }
    }

    private fun findTranslation(reference: IntArray, candidate: IntArray): Alignment? {
        var best = Alignment(0, 0, Float.MAX_VALUE)
        for (dy in -MAX_ALIGNMENT_SHIFT..MAX_ALIGNMENT_SHIFT) {
            for (dx in -MAX_ALIGNMENT_SHIFT..MAX_ALIGNMENT_SHIFT) {
                var difference = 0L
                var count = 0
                for (y in 8 until THUMB_SIZE - 8 step 3) {
                    val otherY = y + dy
                    for (x in 8 until THUMB_SIZE - 8 step 3) {
                        val otherX = x + dx
                        difference += abs(gray(reference[y * THUMB_SIZE + x]) - gray(candidate[otherY * THUMB_SIZE + otherX]))
                        count++
                    }
                }
                val score = difference.toFloat() / count.coerceAtLeast(1)
                if (score < best.averageDifference) best = Alignment(dx, dy, score)
            }
        }
        return best
    }

    private fun chooseSharpest(files: List<File>): File = files.maxByOrNull { file ->
        runCatching {
            val thumb = createThumbnail(file)
            sharpnessScore(thumb).also { thumb.fill(0) }
        }.getOrDefault(0f)
    } ?: files.first()

    private fun sharpnessScore(pixels: IntArray): Float {
        var score = 0L
        var count = 0
        for (y in 2 until THUMB_SIZE - 2 step 2) {
            for (x in 2 until THUMB_SIZE - 2 step 2) {
                val index = y * THUMB_SIZE + x
                val center = gray(pixels[index])
                val laplacian = abs(4 * center - gray(pixels[index - 1]) - gray(pixels[index + 1]) -
                    gray(pixels[index - THUMB_SIZE]) - gray(pixels[index + THUMB_SIZE]))
                score += laplacian
                count++
            }
        }
        return score.toFloat() / count.coerceAtLeast(1)
    }

    private fun gray(color: Int): Int =
        ((color shr 16 and 0xff) * 3 + (color shr 8 and 0xff) * 6 + (color and 0xff)) / 10
}
