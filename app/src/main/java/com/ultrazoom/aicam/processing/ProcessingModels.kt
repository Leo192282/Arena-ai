package com.ultrazoom.aicam.processing

/** Output sizes are orientation-aware: portrait sources produce portrait 4K/8K dimensions. */
enum class OutputResolution(val label: String) {
    HD("HD"),
    UHD_4K("4K AI"),
    UHD_8K("8K AI");

    fun dimensions(sourceWidth: Int, sourceHeight: Int): Pair<Int, Int> {
        if (this == HD) return sourceWidth to sourceHeight
        val landscape = sourceWidth >= sourceHeight
        val size = when (this) {
            HD -> return sourceWidth to sourceHeight
            UHD_4K -> 3_840 to 2_160
            UHD_8K -> 7_680 to 4_320
        }
        return if (landscape) size else size.second to size.first
    }
}

enum class SmoothMode(val label: String, internal val radius: Int, internal val blend: Float) {
    OFF("Off", 0, 0f),
    NATURAL("Natural", 1, 0.28f),
    EXTRA_SMOOTH("Extra Smooth", 2, 0.48f),
}

enum class ExtensionPreference(val label: String) {
    STANDARD("Standar"),
    HDR("HDR perangkat"),
    NIGHT("Night perangkat"),
}

data class ImageProcessingResult(
    val bitmap: android.graphics.Bitmap,
    val width: Int,
    val height: Int,
    val resolutionLabel: String,
    val engineLabel: String,
    val warning: String? = null,
)
