package com.ultrazoom.aicam.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ultrazoom.aicam.processing.ExtensionPreference
import com.ultrazoom.aicam.processing.SmoothMode

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsSheet(
    extremeZoomUnlocked: Boolean,
    onExtremeZoomChange: (Boolean) -> Unit,
    smoothMode: SmoothMode,
    onSmoothModeChange: (SmoothMode) -> Unit,
    extensionPreference: ExtensionPreference,
    onExtensionPreferenceChange: (ExtensionPreference) -> Unit,
    onDismiss: () -> Unit,
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = Color(0xFF101417),
        contentColor = Color(0xFFF4F5F5),
        dragHandle = null,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 22.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Pengaturan kamera", fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
                    Text("Kontrol pro dan batas pemrosesan", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                }
                Text("✦", color = MaterialTheme.colorScheme.secondary, fontSize = 24.sp)
            }

            HorizontalDivider(color = Color.White.copy(alpha = 0.10f))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Unlock Extreme 500x", fontWeight = FontWeight.Medium)
                    Text(
                        "Zoom di atas batas optik adalah crop digital dan tidak menambah detail sensor.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 12.sp,
                        lineHeight = 17.sp,
                    )
                }
                Switch(checked = extremeZoomUnlocked, onCheckedChange = onExtremeZoomChange)
            }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Smooth & denoise", fontWeight = FontWeight.Medium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SmoothMode.entries.forEach { mode ->
                        FilterChip(
                            selected = smoothMode == mode,
                            onClick = { onSmoothModeChange(mode) },
                            label = { Text(mode.label) },
                        )
                    }
                }
                Text(
                    "Filter ringan mempertahankan tepi; hasil tetap bergantung pada sensor, cahaya, dan gerakan.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontSize = 12.sp,
                    lineHeight = 17.sp,
                )
            }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Ekstensi kamera perangkat", fontWeight = FontWeight.Medium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ExtensionPreference.entries.forEach { preference ->
                        FilterChip(
                            selected = extensionPreference == preference,
                            onClick = { onExtensionPreferenceChange(preference) },
                            label = { Text(preference.label) },
                        )
                    }
                }
                Text(
                    "HDR/Night hanya aktif bila CameraX melaporkan dukungan; selain itu mode standar dipakai.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontSize = 12.sp,
                    lineHeight = 17.sp,
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF1C2327), RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Catatan transparan", color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.SemiBold)
                Text(
                    "Resolusi 4K/8K dan zoom di atas batas kamera menggunakan rekonstruksi AI atau upscaling perangkat lunak. " +
                        "Upscaling tidak dapat memulihkan detail optik yang tidak ditangkap sensor. Kualitas video mengikuti kemampuan nyata kamera.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    "Pemrosesan dilakukan lokal. Model TFLite tidak disertakan; tanpa model, aplikasi otomatis memakai fallback CPU.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                )
            }

            Spacer(Modifier.size(8.dp))
        }
    }
}
