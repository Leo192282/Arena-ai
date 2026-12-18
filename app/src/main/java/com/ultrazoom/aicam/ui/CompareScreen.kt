package com.ultrazoom.aicam.ui

import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.net.toUri
import com.ultrazoom.aicam.processing.BitmapUtils
import com.ultrazoom.aicam.storage.MediaStoreHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

data class ReviewData(
    val originalPath: String,
    val enhancedUri: String,
    val width: Int,
    val height: Int,
    val resolutionLabel: String,
    val engineLabel: String,
    val zoom: Float,
    val extraDigitalZoom: Float = 1f,
    val warning: String? = null,
)

@Composable
fun CompareScreen(
    review: ReviewData,
    onBack: () -> Unit,
    onDelete: () -> Unit,
    onEnhanceAgain: () -> Unit,
    onShare: () -> Unit,
    isEnhancingAgain: Boolean,
) {
    val context = LocalContext.current
    var before by remember(review.originalPath) { mutableStateOf<Bitmap?>(null) }
    var after by remember(review.enhancedUri) { mutableStateOf<Bitmap?>(null) }
    var split by remember(review.enhancedUri) { mutableFloatStateOf(0.5f) }
    var loadFailed by remember(review.originalPath, review.enhancedUri) { mutableStateOf(false) }

    LaunchedEffect(review.originalPath, review.enhancedUri) {
        val images = withContext(Dispatchers.IO) {
            val left = BitmapUtils.decodeSampledFile(File(review.originalPath), 1_600)
            val right = runCatching {
                MediaStoreHelper.decodeSampledImage(context, Uri.parse(review.enhancedUri), 1_600)
            }.getOrNull()
            left to right
        }
        before?.takeIf { !it.isRecycled }?.recycle()
        after?.takeIf { !it.isRecycled }?.recycle()
        before = images.first
        after = images.second
        loadFailed = images.first == null || images.second == null
    }

    DisposableEffect(review.originalPath, review.enhancedUri) {
        onDispose {
            before?.takeIf { !it.isRecycled }?.recycle()
            after?.takeIf { !it.isRecycled }?.recycle()
        }
    }
    BackHandler(onBack = onBack)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF050607))
            .padding(horizontal = 18.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.Filled.ArrowBack, contentDescription = "Kembali", tint = Color.White)
            }
            Column(modifier = Modifier.weight(1f)) {
                Text("Perbandingan foto", fontWeight = FontWeight.SemiBold, fontSize = 18.sp)
                Text("Geser pembatas untuk melihat sebelum / sesudah", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 12.sp)
            }
            IconButton(onClick = onShare) {
                Icon(Icons.Filled.Share, contentDescription = "Bagikan", tint = MaterialTheme.colorScheme.primary)
            }
            IconButton(onClick = onDelete) {
                Icon(Icons.Filled.Delete, contentDescription = "Hapus", tint = MaterialTheme.colorScheme.error)
            }
        }

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .clip(RoundedCornerShape(24.dp))
                .background(Color(0xFF111417))
                .pointerInput(review.enhancedUri) {
                    detectTapGestures { position -> split = (position.x / size.width).coerceIn(0.03f, 0.97f) }
                }
                .pointerInput(review.enhancedUri) {
                    detectDragGestures { change, _ ->
                        split = (change.position.x / size.width).coerceIn(0.03f, 0.97f)
                        change.consume()
                    }
                },
        ) {
            val beforeBitmap = before
            val afterBitmap = after
            if (beforeBitmap != null && afterBitmap != null) {
                Image(
                    bitmap = afterBitmap.asImageBitmap(),
                    contentDescription = "Foto enhanced",
                    modifier = Modifier.fillMaxSize(),
                    contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                )
                Image(
                    bitmap = beforeBitmap.asImageBitmap(),
                    contentDescription = "Foto asli",
                    modifier = Modifier
                        .fillMaxSize()
                        .drawWithContent {
                            clipRect(right = size.width * split) {
                                this@drawWithContent.drawContent()
                            }
                        },
                    contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                )
                Box(
                    modifier = Modifier
                        .offset(x = maxWidth * split - 1.dp)
                        .fillMaxHeight()
                        .width(2.dp)
                        .background(Color.White),
                )
                Surface(
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .padding(12.dp),
                    color = Color(0xB8000000),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("KAMERA ASLI", modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
                Surface(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(12.dp),
                    color = Color(0xB8000000),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("${review.resolutionLabel} · ${review.engineLabel}", modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
                Surface(
                    modifier = Modifier
                        .offset(x = maxWidth * split - 20.dp)
                        .align(Alignment.CenterStart)
                        .size(40.dp),
                    color = MaterialTheme.colorScheme.primary,
                    shape = CircleShape,
                    shadowElevation = 8.dp,
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text("↔", color = Color(0xFF00201F), fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    }
                }
            } else if (loadFailed) {
                Text(
                    "Pratinjau tidak dapat dimuat. File asli mungkin sudah dihapus.",
                    modifier = Modifier.align(Alignment.Center).padding(24.dp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            } else {
                CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                "${review.width} × ${review.height} px  •  Zoom ${formatZoom(review.zoom)}  •  ${review.resolutionLabel}",
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
            )
            Text(review.engineLabel, color = MaterialTheme.colorScheme.primary, fontSize = 12.sp)
            review.warning?.let {
                Text(it, color = MaterialTheme.colorScheme.secondary, fontSize = 11.sp, lineHeight = 15.sp)
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Surface(
                onClick = onEnhanceAgain,
                enabled = !isEnhancingAgain,
                modifier = Modifier.weight(1f),
                color = Color(0xFF1D2C2F),
                shape = RoundedCornerShape(16.dp),
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 15.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center,
                ) {
                    if (isEnhancingAgain) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                    }
                    Spacer(Modifier.width(8.dp))
                    Text(if (isEnhancingAgain) "Memproses…" else "Tingkatkan lagi · AI 2×", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
            Surface(
                onClick = onShare,
                color = Color(0xFF171B1E),
                shape = RoundedCornerShape(16.dp),
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 15.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null, tint = MaterialTheme.colorScheme.onSurface)
                    Spacer(Modifier.width(8.dp))
                    Text("Bagikan", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
        }
        Spacer(Modifier.height(4.dp))
    }
}

private fun formatZoom(value: Float): String = if (value >= 100f) "${value.toInt()}×" else "${"%.1f".format(value)}×"
