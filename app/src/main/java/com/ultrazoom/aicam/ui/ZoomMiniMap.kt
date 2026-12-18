package com.ultrazoom.aicam.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun ZoomMiniMap(totalZoom: Float, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .size(width = 92.dp, height = 104.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(Color(0xB80A1115))
            .padding(8.dp),
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val border = Color.White.copy(alpha = 0.62f)
            val inside = Color(0xFF69E5E2)
            drawRoundRect(
                color = border,
                style = Stroke(width = 1.dp.toPx()),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(7.dp.toPx()),
            )
            val factor = (1f / totalZoom.coerceAtLeast(1f)).coerceIn(0.045f, 0.92f)
            val rectWidth = size.width * factor
            val rectHeight = size.height * factor
            val left = (size.width - rectWidth) / 2f
            val top = (size.height - rectHeight) / 2f
            drawRoundRect(
                color = inside,
                topLeft = androidx.compose.ui.geometry.Offset(left, top),
                size = androidx.compose.ui.geometry.Size(rectWidth, rectHeight),
                style = Stroke(width = 2.dp.toPx()),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(3.dp.toPx()),
            )
            drawLine(inside.copy(alpha = 0.35f), androidx.compose.ui.geometry.Offset(size.width / 2f, 0f), androidx.compose.ui.geometry.Offset(size.width / 2f, size.height))
            drawLine(inside.copy(alpha = 0.35f), androidx.compose.ui.geometry.Offset(0f, size.height / 2f), androidx.compose.ui.geometry.Offset(size.width, size.height / 2f))
        }
        Text(
            text = "${totalZoom.toInt()}×",
            modifier = Modifier.align(Alignment.BottomCenter),
            color = MaterialTheme.colorScheme.onSurface,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}
