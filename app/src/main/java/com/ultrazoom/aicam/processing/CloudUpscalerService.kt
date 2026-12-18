package com.ultrazoom.aicam.processing

import java.io.File

/** Optional boundary for a future consent-based cloud enhancement implementation. */
interface CloudUpscalerService {
    suspend fun upscale(
        inputFile: File,
        resolution: OutputResolution,
        onProgress: (Int) -> Unit = {},
    ): File
}

/** Offline is the default; this implementation deliberately performs no network requests. */
object OfflineCloudUpscalerService : CloudUpscalerService {
    override suspend fun upscale(
        inputFile: File,
        resolution: OutputResolution,
        onProgress: (Int) -> Unit,
    ): File = throw UnsupportedOperationException("Cloud upscaling is not configured; use the offline processor.")
}
