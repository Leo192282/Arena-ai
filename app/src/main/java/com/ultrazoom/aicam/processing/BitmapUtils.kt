package com.ultrazoom.aicam.processing

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.Rect
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import java.io.File

data class DigitalCropResult(val bitmap: Bitmap, val applied: Boolean)

object BitmapUtils {
    const val DEFAULT_PROCESSING_MAX_PIXELS = 12_000_000L

    fun decodeOrientedFile(
        file: File,
        maxPixels: Long = DEFAULT_PROCESSING_MAX_PIXELS,
    ): Bitmap? {
        val bitmap = decodeFile(file, maxPixels) ?: return null
        return orientBitmap(bitmap, runCatching {
            ExifInterface(file.absolutePath).getAttributeInt(
                ExifInterface.TAG_ORIENTATION,
                ExifInterface.ORIENTATION_NORMAL,
            )
        }.getOrDefault(ExifInterface.ORIENTATION_NORMAL))
    }

    fun decodeSampledFile(file: File, maxDimension: Int = 1_600): Bitmap? {
        val bitmap = decodeFile(file, maxPixels = maxDimension.toLong() * maxDimension) ?: return null
        return orientBitmap(bitmap, runCatching {
            ExifInterface(file.absolutePath).getAttributeInt(
                ExifInterface.TAG_ORIENTATION,
                ExifInterface.ORIENTATION_NORMAL,
            )
        }.getOrDefault(ExifInterface.ORIENTATION_NORMAL))
    }

    fun decodeSampledUri(context: Context, uri: Uri, maxDimension: Int = 1_600): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            ?: return null
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
        val options = BitmapFactory.Options().apply {
            inSampleSize = calculateSampleSize(
                bounds.outWidth,
                bounds.outHeight,
                maxDimension,
                maxDimension.toLong() * maxDimension,
            )
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val decoded = context.contentResolver.openInputStream(uri)?.use {
            BitmapFactory.decodeStream(it, null, options)
        } ?: return null
        val orientation = runCatching {
            context.contentResolver.openInputStream(uri)?.use { ExifInterface(it) }
                ?.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
                ?: ExifInterface.ORIENTATION_NORMAL
        }.getOrDefault(ExifInterface.ORIENTATION_NORMAL)
        return orientBitmap(decoded, orientation)
    }

    /** Crops only the extra software zoom; the CameraX/hardware zoom is already in the JPEG. */
    fun cropForDigitalZoom(source: Bitmap, extraZoom: Float): DigitalCropResult {
        val zoom = extraZoom.coerceAtLeast(1f)
        if (zoom <= 1.01f || source.width <= 1 || source.height <= 1) return DigitalCropResult(source, true)
        val cropWidth = (source.width / zoom).toInt().coerceIn(1, source.width)
        val cropHeight = (source.height / zoom).toInt().coerceIn(1, source.height)
        val left = (source.width - cropWidth) / 2
        val top = (source.height - cropHeight) / 2
        return try {
            val cropped = Bitmap.createBitmap(source, left, top, cropWidth, cropHeight)
            if (cropped !== source) source.recycle()
            DigitalCropResult(cropped, true)
        } catch (_: OutOfMemoryError) {
            DigitalCropResult(source, false)
        }
    }

    fun cropRectForAspect(sourceWidth: Int, sourceHeight: Int, targetWidth: Int, targetHeight: Int): Rect {
        if (sourceWidth <= 0 || sourceHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
            return Rect(0, 0, sourceWidth.coerceAtLeast(1), sourceHeight.coerceAtLeast(1))
        }
        val sourceRatio = sourceWidth.toDouble() / sourceHeight
        val targetRatio = targetWidth.toDouble() / targetHeight
        return if (sourceRatio > targetRatio) {
            val cropWidth = (sourceHeight * targetRatio).toInt().coerceIn(1, sourceWidth)
            val left = (sourceWidth - cropWidth) / 2
            Rect(left, 0, left + cropWidth, sourceHeight)
        } else {
            val cropHeight = (sourceWidth / targetRatio).toInt().coerceIn(1, sourceHeight)
            val top = (sourceHeight - cropHeight) / 2
            Rect(0, top, sourceWidth, top + cropHeight)
        }
    }

    fun calculateSampleSize(
        width: Int,
        height: Int,
        maxDimension: Int,
        maxPixels: Long,
    ): Int {
        if (width <= 0 || height <= 0) return 1
        var sample = 1
        while (
            width.toLong() / sample > maxDimension ||
                height.toLong() / sample > maxDimension ||
                width.toLong() / sample * (height.toLong() / sample) > maxPixels
        ) {
            if (sample > Int.MAX_VALUE / 2) break
            sample *= 2
        }
        return sample
    }

    private fun decodeFile(file: File, maxPixels: Long): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.absolutePath, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
        val maxDimension = kotlin.math.sqrt(maxPixels.toDouble()).toInt().coerceAtLeast(1)
        val options = BitmapFactory.Options().apply {
            inSampleSize = calculateSampleSize(bounds.outWidth, bounds.outHeight, maxDimension, maxPixels)
            inPreferredConfig = Bitmap.Config.ARGB_8888
            inMutable = true
        }
        return BitmapFactory.decodeFile(file.absolutePath, options)
    }

    fun orientBitmap(source: Bitmap, orientation: Int): Bitmap {
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.setScale(-1f, 1f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.setRotate(180f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.setScale(1f, -1f)
            ExifInterface.ORIENTATION_TRANSPOSE -> {
                matrix.setRotate(90f)
                matrix.postScale(-1f, 1f)
            }
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.setRotate(90f)
            ExifInterface.ORIENTATION_TRANSVERSE -> {
                matrix.setRotate(270f)
                matrix.postScale(-1f, 1f)
            }
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.setRotate(270f)
            else -> return source
        }
        return try {
            Bitmap.createBitmap(source, 0, 0, source.width, source.height, matrix, true).also {
                if (it !== source) source.recycle()
            }
        } catch (_: OutOfMemoryError) {
            source
        }
    }
}
