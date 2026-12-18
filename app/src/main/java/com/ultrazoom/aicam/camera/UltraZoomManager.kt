package com.ultrazoom.aicam.camera

import kotlin.math.max
import kotlin.math.min

/**
 * Splits the requested zoom between CameraX's real camera crop and a preview-only software crop.
 * Digital magnification is a view transform: it does not add sensor detail to a captured frame.
 */
data class ZoomTarget(
    val totalZoom: Float,
    val hardwareZoom: Float,
    val extraDigitalZoom: Float,
    val maximumZoom: Float,
)

class UltraZoomManager {
    private var hardwareMaximum = 1f
    private var allowExtreme = false
    private var currentZoom = 1f

    @Synchronized
    fun setHardwareMaximum(value: Float): ZoomTarget {
        hardwareMaximum = max(1f, value)
        return update(currentZoom)
    }

    @Synchronized
    fun setExtremeUnlocked(enabled: Boolean): ZoomTarget {
        allowExtreme = enabled
        return update(currentZoom)
    }

    @Synchronized
    fun update(requestedZoom: Float): ZoomTarget {
        val maximum = if (allowExtreme) 500f else 100f
        currentZoom = requestedZoom.coerceIn(1f, maximum)
        val hardwareZoom = min(currentZoom, hardwareMaximum).coerceAtLeast(1f)
        return ZoomTarget(
            totalZoom = currentZoom,
            hardwareZoom = hardwareZoom,
            extraDigitalZoom = max(1f, currentZoom / hardwareZoom),
            maximumZoom = maximum,
        )
    }

    @Synchronized
    fun current(): ZoomTarget = update(currentZoom)
}
