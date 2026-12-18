package com.ultrazoom.aicam.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val CameraColors = darkColorScheme(
    primary = Color(0xFF69E5E2),
    onPrimary = Color(0xFF00201F),
    secondary = Color(0xFFFFC857),
    onSecondary = Color(0xFF2A1B00),
    tertiary = Color(0xFF9BB7FF),
    background = Color(0xFF050607),
    surface = Color(0xFF111417),
    surfaceVariant = Color(0xFF242A2E),
    onSurface = Color(0xFFF4F5F5),
    onSurfaceVariant = Color(0xFFB7C0C4),
    error = Color(0xFFFF7777),
)

@Composable
fun UltraZoomTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CameraColors,
        content = content,
    )
}
