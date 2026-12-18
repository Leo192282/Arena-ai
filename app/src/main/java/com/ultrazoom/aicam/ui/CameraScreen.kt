package com.ultrazoom.aicam.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.view.PreviewView
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.FlashAuto
import androidx.compose.material.icons.filled.FlashOff
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.FlipCameraAndroid
import androidx.compose.material.icons.filled.GridOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.ultrazoom.aicam.camera.CameraController
import com.ultrazoom.aicam.camera.FlashSetting
import com.ultrazoom.aicam.camera.UltraZoomManager
import com.ultrazoom.aicam.camera.VideoController
import com.ultrazoom.aicam.processing.BitmapUtils
import com.ultrazoom.aicam.processing.BurstStacker
import com.ultrazoom.aicam.processing.ExtensionPreference
import com.ultrazoom.aicam.processing.OutputResolution
import com.ultrazoom.aicam.processing.SmoothMode
import com.ultrazoom.aicam.processing.SuperResolutionEngine
import com.ultrazoom.aicam.storage.MediaStoreHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import android.net.Uri
import java.io.File
import kotlin.math.ln
import kotlin.math.roundToInt

private enum class CameraMode(val label: String) {
    PHOTO("FOTO"),
    ULTRA_HD("ULTRA HD"),
    VIDEO("VIDEO"),
}

@Composable
fun CameraScreen() {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val previewView = remember {
        PreviewView(context).apply {
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
    }
    val videoController = remember(context) { VideoController(context.applicationContext) }
    val cameraController = remember(context) {
        CameraController(context.applicationContext, videoController, UltraZoomManager())
    }
    val engine = remember(context) { SuperResolutionEngine(context.applicationContext) }
    val cameraState by cameraController.uiState.collectAsState()
    val videoState by videoController.state.collectAsState()
    val coroutineScope = rememberCoroutineScope()
    val snackbarState = remember { SnackbarHostState() }
    val progressFlow = remember { MutableStateFlow(0) }
    val processingProgress by progressFlow.collectAsState()

    var cameraPermissionGranted by remember {
        mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
    }
    var audioPermissionGranted by remember {
        mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
    }
    var mode by remember { mutableStateOf(CameraMode.PHOTO) }
    var resolution by remember { mutableStateOf(OutputResolution.HD) }
    var smoothMode by remember { mutableStateOf(SmoothMode.NATURAL) }
    var extensionPreference by remember { mutableStateOf(ExtensionPreference.STANDARD) }
    var flashSetting by remember { mutableStateOf(FlashSetting.AUTO) }
    var stackEnabled by remember { mutableStateOf(false) }
    var gridEnabled by remember { mutableStateOf(false) }
    var extremeZoomUnlocked by remember { mutableStateOf(false) }
    var settingsOpen by remember { mutableStateOf(false) }
    var focusPoint by remember { mutableStateOf<Offset?>(null) }
    var focusVisible by remember { mutableStateOf(false) }
    var focusLocked by remember { mutableStateOf(false) }
    var zoomIndicatorVisible by remember { mutableStateOf(false) }
    var processing by remember { mutableStateOf(false) }
    var enhancingAgain by remember { mutableStateOf(false) }
    var latestReview by remember { mutableStateOf<ReviewData?>(null) }
    var reviewVisible by remember { mutableStateOf(false) }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { result ->
        cameraPermissionGranted = result[Manifest.permission.CAMERA]
            ?: ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        audioPermissionGranted = result[Manifest.permission.RECORD_AUDIO]
            ?: ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
    }
    val permissionList = remember {
        buildList {
            add(Manifest.permission.CAMERA)
            add(Manifest.permission.RECORD_AUDIO)
            if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
        }.toTypedArray()
    }

    LaunchedEffect(Unit) {
        if (!cameraPermissionGranted) permissionLauncher.launch(permissionList)
    }
    LaunchedEffect(cameraPermissionGranted, mode, extensionPreference) {
        if (cameraPermissionGranted) {
            cameraController.bind(
                lifecycleOwner = lifecycleOwner,
                previewView = previewView,
                videoMode = mode == CameraMode.VIDEO,
                extensionPreference = extensionPreference,
            )
        }
    }
    LaunchedEffect(extremeZoomUnlocked) {
        cameraController.setExtremeZoomUnlocked(extremeZoomUnlocked)
    }
    LaunchedEffect(cameraState.currentZoom) {
        if (cameraState.currentZoom > 1.01f) {
            zoomIndicatorVisible = true
            delay(1_200)
            zoomIndicatorVisible = false
        } else {
            zoomIndicatorVisible = false
        }
    }
    LaunchedEffect(videoState.outputUri) {
        if (videoState.outputUri != null) snackbarState.showSnackbar("Video tersimpan di Movies/UltraZoom AI Cam")
        videoState.errorMessage?.let { snackbarState.showSnackbar(it) }
    }
    DisposableEffect(cameraController) {
        onDispose {
            cameraController.close()
        }
    }

    val currentZoom by rememberUpdatedState(cameraState.currentZoom)
    val currentCameraReady by rememberUpdatedState(cameraState.cameraReady)
    val currentFocusLocked by rememberUpdatedState(focusLocked)
    val activeReview = latestReview.takeIf { reviewVisible }
    if (activeReview != null) {
        CompareScreen(
            review = activeReview,
            onBack = { reviewVisible = false },
            onDelete = {
                MediaStoreHelper.delete(context, Uri.parse(activeReview.enhancedUri))
                File(activeReview.originalPath).delete()
                latestReview = null
                reviewVisible = false
                coroutineScope.launch { snackbarState.showSnackbar("Foto dihapus") }
            },
            onShare = {
                runCatching {
                    val intent = Intent.createChooser(
                        MediaStoreHelper.shareIntent(Uri.parse(activeReview.enhancedUri)),
                        "Bagikan foto",
                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                }.onFailure { coroutineScope.launch { snackbarState.showSnackbar("Tidak dapat membagikan foto.") } }
            },
            onEnhanceAgain = {
                if (!enhancingAgain) {
                    coroutineScope.launch {
                        enhancingAgain = true
                        processing = true
                        progressFlow.value = 0
                        try {
                            val outputResolution = if (activeReview.resolutionLabel == OutputResolution.HD.label) {
                                OutputResolution.UHD_4K
                            } else {
                                OutputResolution.UHD_8K
                            }
                            val decodedSource = withContext(Dispatchers.IO) {
                                BitmapUtils.decodeOrientedFile(File(activeReview.originalPath))
                            } ?: throw IllegalStateException("Foto sumber tidak dapat dibaca lagi.")
                            val digitalCrop = BitmapUtils.cropForDigitalZoom(decodedSource, activeReview.extraDigitalZoom)
                            val processed = engine.process(digitalCrop.bitmap, outputResolution, smoothMode) { progressFlow.value = it }
                            val result = if (digitalCrop.applied) processed else processed.copy(
                                warning = listOfNotNull(processed.warning, "Crop digital dilewati untuk menjaga memori.").joinToString(" "),
                            )
                            val nextUri = try {
                                MediaStoreHelper.saveBitmap(context, result.bitmap)
                            } finally {
                                result.bitmap.takeIf { !it.isRecycled }?.recycle()
                            }
                            val old = latestReview
                            latestReview = ReviewData(
                                originalPath = activeReview.originalPath,
                                enhancedUri = nextUri.toString(),
                                width = result.width,
                                height = result.height,
                                resolutionLabel = result.resolutionLabel,
                                engineLabel = result.engineLabel,
                                zoom = activeReview.zoom,
                                extraDigitalZoom = activeReview.extraDigitalZoom,
                                warning = result.warning,
                            )
                            if (old != null && old.enhancedUri != nextUri.toString()) {
                                MediaStoreHelper.delete(context, Uri.parse(old.enhancedUri))
                            }
                        } catch (error: Exception) {
                            snackbarState.showSnackbar(error.message ?: "Enhance ulang gagal.")
                        } finally {
                            processing = false
                            enhancingAgain = false
                        }
                    }
                }
            },
            isEnhancingAgain = enhancingAgain,
        )
        return
    }

    Box(Modifier.fillMaxSize().background(Color(0xFF050607))) {
        if (cameraPermissionGranted) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clipToBounds()
                    .pointerInput(Unit) {
                        detectTransformGestures { _, _, zoomChange, _ ->
                            cameraController.setZoom(currentZoom * zoomChange)
                        }
                    }
                    .pointerInput(Unit) {
                        detectTapGestures { point ->
                            if (currentCameraReady) {
                                focusPoint = point
                                focusVisible = true
                                cameraController.focusAt(previewView, point.x, point.y, lockFocus = currentFocusLocked)
                                coroutineScope.launch {
                                    delay(900)
                                    focusVisible = false
                                }
                            }
                        }
                    },
            ) {
                AndroidView(
                    factory = { previewView },
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer {
                            val digitalScale = cameraState.extraDigitalZoom.coerceAtLeast(1f)
                            scaleX = digitalScale
                            scaleY = digitalScale
                            transformOrigin = TransformOrigin.Center
                        },
                )
            }

            if (gridEnabled) GridOverlay(Modifier.fillMaxSize())
            if (focusVisible && focusPoint != null) {
                val density = LocalDensity.current
                val scale by animateFloatAsState(if (focusVisible) 1f else 0.8f, label = "focus")
                Box(
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                with(density) { (focusPoint!!.x - 34.dp.toPx()).roundToInt() },
                                with(density) { (focusPoint!!.y - 34.dp.toPx()).roundToInt() },
                            )
                        }
                        .size(68.dp)
                        .graphicsLayer(scaleX = scale, scaleY = scale)
                        .border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(7.dp)),
                )
            }

            AnimatedVisibility(
                visible = zoomIndicatorVisible,
                modifier = Modifier
                    .align(Alignment.Center)
                    .padding(bottom = 84.dp),
            ) {
                Surface(color = Color(0xBF080B0D), shape = RoundedCornerShape(18.dp)) {
                    Text(
                        "${formatZoom(cameraState.currentZoom)}×",
                        modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp),
                        fontSize = 27.sp,
                        fontWeight = FontWeight.Light,
                        color = Color.White,
                    )
                }
            }
            if (cameraState.currentZoom > 15f) {
                ZoomMiniMap(
                    totalZoom = cameraState.currentZoom,
                    modifier = Modifier.align(Alignment.TopEnd).padding(top = 142.dp, end = 14.dp),
                )
            }
            Surface(
                onClick = {
                    focusLocked = !focusLocked
                    if (!focusLocked) cameraController.cancelFocus()
                },
                modifier = Modifier.align(Alignment.TopEnd).padding(top = 258.dp, end = 14.dp),
                color = Color(0xB80A1115),
                contentColor = if (focusLocked) MaterialTheme.colorScheme.primary else Color.White,
                shape = RoundedCornerShape(12.dp),
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(if (focusLocked) Icons.Filled.Lock else Icons.Filled.LockOpen, contentDescription = null, modifier = Modifier.size(15.dp))
                    Text(if (focusLocked) "AF LOCK" else "AF", fontSize = 10.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            if (cameraState.cameraReady && cameraState.exposureMin < cameraState.exposureMax) {
                ExposureControl(
                    current = cameraState.exposureIndex,
                    minValue = cameraState.exposureMin,
                    maxValue = cameraState.exposureMax,
                    onChange = cameraController::setExposure,
                    modifier = Modifier.align(Alignment.CenterEnd).padding(end = 10.dp),
                )
            }

            CameraTopBar(
                resolution = resolution,
                onResolutionChange = { resolution = it },
                stackEnabled = stackEnabled,
                onStackToggle = { stackEnabled = !stackEnabled },
                hdrEnabled = extensionPreference == ExtensionPreference.HDR,
                onHdrToggle = {
                    extensionPreference = if (extensionPreference == ExtensionPreference.HDR) {
                        ExtensionPreference.STANDARD
                    } else {
                        ExtensionPreference.HDR
                    }
                },
                smoothEnabled = smoothMode != SmoothMode.OFF,
                onSmoothToggle = { smoothMode = if (smoothMode == SmoothMode.OFF) SmoothMode.NATURAL else SmoothMode.OFF },
                flashSetting = flashSetting,
                hasFlash = cameraState.hasFlashUnit,
                onFlashToggle = {
                    flashSetting = when (flashSetting) {
                        FlashSetting.AUTO -> FlashSetting.ON
                        FlashSetting.ON -> FlashSetting.OFF
                        FlashSetting.OFF -> FlashSetting.AUTO
                    }
                    cameraController.setFlashSetting(flashSetting)
                },
                gridEnabled = gridEnabled,
                onGridToggle = { gridEnabled = !gridEnabled },
                onSettings = { settingsOpen = true },
            )

            BottomControls(
                mode = mode,
                onModeChange = { selected ->
                    mode = selected
                    if (selected == CameraMode.ULTRA_HD && resolution == OutputResolution.HD) {
                        resolution = OutputResolution.UHD_4K
                    }
                },
                resolution = resolution,
                cameraZoom = cameraState.currentZoom,
                maxZoom = cameraState.maxAllowedZoom,
                hardwareZoomLimit = cameraState.maxHardwareZoom,
                onZoomChange = cameraController::setZoom,
                extremeZoomUnlocked = extremeZoomUnlocked,
                stackEnabled = stackEnabled,
                processing = processing,
                processingProgress = processingProgress,
                videoState = videoState,
                onGallery = {
                    if (latestReview != null) reviewVisible = true else coroutineScope.launch {
                        snackbarState.showSnackbar("Belum ada foto untuk ditinjau.")
                    }
                },
                onShutter = {
                    if (mode == CameraMode.VIDEO) {
                        if (videoState.isRecording) {
                            videoController.stopRecording()
                        } else {
                            videoController.startRecording(withAudio = audioPermissionGranted)
                            if (!audioPermissionGranted) {
                                coroutineScope.launch { snackbarState.showSnackbar("Mikrofon tidak diizinkan; video direkam tanpa audio.") }
                            }
                        }
                    } else if (!processing && cameraState.cameraReady) {
                        processing = true
                        progressFlow.value = 0
                        coroutineScope.launch {
                            var captureFiles: List<File> = emptyList()
                            var keepOriginal = false
                            try {
                                val captureDirectory = File(context.cacheDir, "captures").apply { mkdirs() }
                                captureFiles = cameraController.captureBurstFiles(
                                    captureDirectory,
                                    if (stackEnabled) 3 else 1,
                                )
                                val originalFile = captureFiles.first()
                                val decodedSource = withContext(Dispatchers.Default) {
                                    if (stackEnabled && captureFiles.size > 1) {
                                        BurstStacker.stackFiles(captureFiles) { progressFlow.value = it }
                                    } else {
                                        null
                                    }
                                } ?: withContext(Dispatchers.IO) {
                                    BitmapUtils.decodeOrientedFile(originalFile)
                                } ?: throw IllegalStateException("Foto tidak dapat dibaca.")
                                val digitalCrop = BitmapUtils.cropForDigitalZoom(decodedSource, cameraState.extraDigitalZoom)
                                val processed = engine.process(digitalCrop.bitmap, resolution, smoothMode) { progressFlow.value = it }
                                val result = if (digitalCrop.applied) processed else processed.copy(
                                    warning = listOfNotNull(processed.warning, "Crop digital dilewati untuk menjaga memori.").joinToString(" "),
                                )
                                val outputUri = try {
                                    MediaStoreHelper.saveBitmap(context, result.bitmap)
                                } finally {
                                    result.bitmap.takeIf { !it.isRecycled }?.recycle()
                                }
                                captureFiles.drop(1).forEach { it.delete() }
                                val oldReview = latestReview
                                latestReview = ReviewData(
                                    originalPath = originalFile.absolutePath,
                                    enhancedUri = outputUri.toString(),
                                    width = result.width,
                                    height = result.height,
                                    resolutionLabel = result.resolutionLabel,
                                    engineLabel = result.engineLabel,
                                    zoom = cameraState.currentZoom,
                                    extraDigitalZoom = cameraState.extraDigitalZoom,
                                    warning = result.warning,
                                )
                                keepOriginal = true
                                reviewVisible = true
                                if (oldReview != null && oldReview.originalPath != originalFile.absolutePath) {
                                    File(oldReview.originalPath).delete()
                                    MediaStoreHelper.delete(context, Uri.parse(oldReview.enhancedUri))
                                }
                            } catch (error: Exception) {
                                snackbarState.showSnackbar(error.message ?: "Foto gagal diproses.")
                            } finally {
                                if (!keepOriginal) captureFiles.forEach { it.delete() }
                                processing = false
                            }
                        }
                    }
                },
                onFlipCamera = cameraController::switchCamera,
                onPauseResumeVideo = videoController::pauseOrResume,
                cameraError = cameraState.cameraError,
                cameraReady = cameraState.cameraReady,
                videoQualityLabel = cameraState.videoQualityLabel,
            )
        } else {
            PermissionCard(onRequest = { permissionLauncher.launch(permissionList) })
        }

        SnackbarHost(
            hostState = snackbarState,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 200.dp),
        )

        if (settingsOpen) {
            SettingsSheet(
                extremeZoomUnlocked = extremeZoomUnlocked,
                onExtremeZoomChange = {
                    extremeZoomUnlocked = it
                    cameraController.setExtremeZoomUnlocked(it)
                },
                smoothMode = smoothMode,
                onSmoothModeChange = { smoothMode = it },
                extensionPreference = extensionPreference,
                onExtensionPreferenceChange = { extensionPreference = it },
                onDismiss = { settingsOpen = false },
            )
        }
    }
}

@Composable
private fun BoxScope.CameraTopBar(
    resolution: OutputResolution,
    onResolutionChange: (OutputResolution) -> Unit,
    stackEnabled: Boolean,
    onStackToggle: () -> Unit,
    hdrEnabled: Boolean,
    onHdrToggle: () -> Unit,
    smoothEnabled: Boolean,
    onSmoothToggle: () -> Unit,
    flashSetting: FlashSetting,
    hasFlash: Boolean,
    onFlashToggle: () -> Unit,
    gridEnabled: Boolean,
    onGridToggle: () -> Unit,
    onSettings: () -> Unit,
) {
    Column(
        modifier = Modifier
            .align(Alignment.TopCenter)
            .fillMaxWidth()
            .background(Brush.verticalGradient(listOf(Color(0xD8050708), Color(0x00050708))))
            .statusBarsPadding()
            .padding(start = 14.dp, end = 14.dp, top = 8.dp, bottom = 20.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            Row(
                modifier = Modifier
                    .weight(1f)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                OutputResolution.entries.forEach { option ->
                    val selected = resolution == option
                    Surface(
                        onClick = { onResolutionChange(option) },
                        color = if (selected) {
                            when (option) {
                                OutputResolution.HD -> Color(0xE8263034)
                                else -> Color(0xE8493D1C)
                            }
                        } else Color(0x990A0C0E),
                        shape = RoundedCornerShape(14.dp),
                    ) {
                        Text(
                            option.label,
                            modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                            color = if (selected && option != OutputResolution.HD) MaterialTheme.colorScheme.secondary else Color.White,
                            fontSize = 12.sp,
                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        )
                    }
                }
            }
            IconButton(onClick = onSettings, modifier = Modifier.size(38.dp)) {
                Icon(Icons.Filled.Settings, contentDescription = "Pengaturan", tint = Color.White)
            }
        }
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(7.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            SmallControl("HDR+", hdrEnabled, onHdrToggle)
            SmallControl("HD+ Stack", stackEnabled, onStackToggle)
            SmallControl("Smooth", smoothEnabled, onSmoothToggle)
            SmallControl("Grid", gridEnabled, onGridToggle, icon = Icons.Filled.GridOn)
            SmallControl(
                flashSetting.label,
                flashSetting != FlashSetting.OFF,
                onFlashToggle,
                icon = when (flashSetting) {
                    FlashSetting.AUTO -> Icons.Filled.FlashAuto
                    FlashSetting.ON -> Icons.Filled.FlashOn
                    FlashSetting.OFF -> Icons.Filled.FlashOff
                },
                enabled = hasFlash,
            )
        }
    }
}

@Composable
private fun SmallControl(
    label: String,
    active: Boolean,
    onClick: () -> Unit,
    icon: androidx.compose.ui.graphics.vector.ImageVector? = null,
    enabled: Boolean = true,
) {
    Surface(
        onClick = onClick,
        enabled = enabled,
        color = if (active) Color(0xC8263134) else Color(0x990A0C0E),
        contentColor = if (active) MaterialTheme.colorScheme.primary else Color.White,
        shape = RoundedCornerShape(12.dp),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
            horizontalArrangement = Arrangement.spacedBy(5.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (icon != null) Icon(icon, contentDescription = null, modifier = Modifier.size(15.dp))
            Text(label, fontSize = 11.sp, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
private fun BoxScope.BottomControls(
    mode: CameraMode,
    onModeChange: (CameraMode) -> Unit,
    cameraZoom: Float,
    maxZoom: Float,
    hardwareZoomLimit: Float,
    onZoomChange: (Float) -> Unit,
    resolution: OutputResolution,
    extremeZoomUnlocked: Boolean,
    stackEnabled: Boolean,
    processing: Boolean,
    processingProgress: Int,
    videoState: com.ultrazoom.aicam.camera.VideoUiState,
    onGallery: () -> Unit,
    onShutter: () -> Unit,
    onFlipCamera: () -> Unit,
    onPauseResumeVideo: () -> Unit,
    cameraError: String?,
    cameraReady: Boolean,
    videoQualityLabel: String,
) {
    Column(
        modifier = Modifier
            .align(Alignment.BottomCenter)
            .fillMaxWidth()
            .background(Brush.verticalGradient(listOf(Color(0x00101417), Color(0xEE050607), Color(0xFF050607))))
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (mode != CameraMode.VIDEO) {
            ZoomSelector(cameraZoom, maxZoom, extremeZoomUnlocked, onZoomChange)
        } else {
            Text(
                if (videoState.isRecording) "${formatDuration(videoState.elapsedMillis)}  ·  ${videoQualityLabel}"
                else videoQualityLabel,
                color = if (videoState.isRecording) Color(0xFFFF7676) else Color.White.copy(alpha = 0.82f),
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
            )
            if (cameraZoom > hardwareZoomLimit + 0.1f) {
                Text(
                    "Zoom ekstra hanya pratinjau; video mengikuti batas hardware.",
                    color = MaterialTheme.colorScheme.secondary,
                    fontSize = 10.sp,
                    textAlign = TextAlign.Center,
                )
            }
        }

        Row(
            modifier = Modifier
                .clip(RoundedCornerShape(20.dp))
                .background(Color(0xA514181B))
                .padding(horizontal = 8.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            CameraMode.entries.forEach { option ->
                Surface(
                    onClick = { onModeChange(option) },
                    color = if (mode == option) Color(0xFF263235) else Color.Transparent,
                    shape = RoundedCornerShape(15.dp),
                ) {
                    Text(
                        option.label,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                        color = if (mode == option) MaterialTheme.colorScheme.primary else Color.White.copy(alpha = 0.72f),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        if (!cameraError.isNullOrBlank()) {
            Text(cameraError, color = MaterialTheme.colorScheme.error, fontSize = 11.sp, textAlign = TextAlign.Center)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            IconButton(onClick = onGallery, modifier = Modifier.size(54.dp)) {
                Icon(Icons.Filled.PhotoLibrary, contentDescription = "Galeri", tint = Color.White, modifier = Modifier.size(27.dp))
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                if (mode == CameraMode.VIDEO && videoState.isRecording) {
                    Surface(
                        onClick = onPauseResumeVideo,
                        color = Color(0xD922282B),
                        shape = CircleShape,
                        modifier = Modifier.size(48.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                if (videoState.isPaused) Icons.Filled.PlayArrow else Icons.Filled.Pause,
                                contentDescription = if (videoState.isPaused) "Lanjutkan" else "Jeda",
                                tint = Color.White,
                            )
                        }
                    }
                }
                ShutterButton(
                    isVideo = mode == CameraMode.VIDEO,
                    isRecording = videoState.isRecording,
                    processing = processing,
                    progress = processingProgress,
                    enabled = cameraReady && !processing,
                    onClick = onShutter,
                )
            }

            IconButton(onClick = onFlipCamera, modifier = Modifier.size(54.dp)) {
                Icon(Icons.Filled.FlipCameraAndroid, contentDescription = "Balik kamera", tint = Color.White, modifier = Modifier.size(27.dp))
            }
        }
        if (processing) {
            val progressLabel = when (resolution) {
                OutputResolution.HD -> "Enhance HD"
                OutputResolution.UHD_4K -> "Memproses AI 4K"
                OutputResolution.UHD_8K -> "Memproses AI 8K"
            }
            Text(
                "$progressLabel… $processingProgress%",
                color = MaterialTheme.colorScheme.primary,
                fontSize = 11.sp,
            )
        } else if (stackEnabled && mode != CameraMode.VIDEO) {
            Text("3 frame • stack anti-noise", color = Color.White.copy(alpha = 0.58f), fontSize = 10.sp)
        }
    }
}

@Composable
private fun ZoomSelector(
    zoom: Float,
    maxZoom: Float,
    extremeZoomUnlocked: Boolean,
    onZoomChange: (Float) -> Unit,
) {
    val max = maxZoom.coerceAtLeast(1f)
    val safeValue = zoom.coerceIn(1f, max)
    val sliderValue = (ln(safeValue.toDouble()) / ln(max.toDouble().coerceAtLeast(1.0001))).toFloat().coerceIn(0f, 1f)
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(9.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val presets = if (extremeZoomUnlocked) listOf(1f, 2f, 5f, 10f, 50f, 100f, 500f) else listOf(1f, 2f, 5f, 10f, 50f, 100f)
            presets.forEach { preset ->
                val isActive = kotlin.math.abs(zoom - preset) < maxOf(0.12f, preset * 0.025f)
                Surface(
                    onClick = { onZoomChange(preset) },
                    color = if (isActive) MaterialTheme.colorScheme.primary else Color(0xA41B2023),
                    shape = CircleShape,
                ) {
                    Text(
                        "${preset.toInt()}×",
                        modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
                        color = if (isActive) Color(0xFF00201F) else Color.White,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 11.sp,
                    )
                }
            }
        }
        Slider(
            value = sliderValue,
            onValueChange = { fraction ->
                val mapped = kotlin.math.exp(fraction * ln(max.toDouble().coerceAtLeast(1.0001))).toFloat()
                onZoomChange(mapped.coerceIn(1f, max))
            },
            modifier = Modifier.fillMaxWidth().height(28.dp),
        )
    }
}

@Composable
private fun ShutterButton(
    isVideo: Boolean,
    isRecording: Boolean,
    processing: Boolean,
    progress: Int,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    Surface(
        onClick = onClick,
        enabled = enabled,
        color = Color.Transparent,
        shape = CircleShape,
        modifier = Modifier.size(82.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            if (processing) {
                CircularProgressIndicator(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.secondary,
                    strokeWidth = 3.dp,
                )
            } else {
                Box(
                    modifier = Modifier
                        .size(74.dp)
                        .border(3.dp, if (isRecording) Color(0xFFFF6666) else Color.White, CircleShape)
                        .padding(7.dp)
                        .clip(CircleShape)
                        .background(if (isRecording) Color(0xFFFF5555) else Color.White),
                    contentAlignment = Alignment.Center,
                ) {
                    if (isVideo && isRecording) {
                        Icon(Icons.Filled.Stop, contentDescription = null, tint = Color.White, modifier = Modifier.size(24.dp))
                    } else if (isVideo) {
                        Icon(Icons.Filled.Videocam, contentDescription = null, tint = Color(0xFF263238), modifier = Modifier.size(25.dp))
                    }
                }
            }
            if (processing) {
                Text("$progress", color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun ExposureControl(
    current: Int,
    minValue: Int,
    maxValue: Int,
    onChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val span = (maxValue - minValue).coerceAtLeast(1)
    val slider = ((current - minValue).toFloat() / span).coerceIn(0f, 1f)
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(Color(0xA90A0D0F))
            .padding(vertical = 10.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text("EV", color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
        Box(Modifier.width(36.dp).height(144.dp), contentAlignment = Alignment.Center) {
            Slider(
                value = slider,
                onValueChange = { value -> onChange((minValue + value * span).roundToInt()) },
                modifier = Modifier.width(144.dp).height(36.dp).graphicsLayer { rotationZ = 270f },
            )
        }
        Text(if (current > 0) "+$current" else current.toString(), color = Color.White, fontSize = 10.sp)
    }
}

@Composable
private fun GridOverlay(modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val paintWidth = 1.dp.toPx()
        val color = Color.White.copy(alpha = 0.45f)
        for (divider in 1..2) {
            val fraction = divider / 3f
            drawLine(color, Offset(size.width * fraction, 0f), Offset(size.width * fraction, size.height), paintWidth)
            drawLine(color, Offset(0f, size.height * fraction), Offset(size.width, size.height * fraction), paintWidth)
        }
    }
}

@Composable
private fun PermissionCard(onRequest: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(Icons.Filled.CameraAlt, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(52.dp))
        Spacer(Modifier.height(16.dp))
        Text("Izin kamera diperlukan", fontSize = 21.sp, fontWeight = FontWeight.SemiBold, color = Color.White)
        Text(
            "Kamera dibutuhkan untuk pratinjau dan foto. Mikrofon opsional untuk merekam audio; penyimpanan hanya diminta pada Android lama.",
            modifier = Modifier.padding(top = 8.dp, bottom = 20.dp),
            color = Color.White.copy(alpha = 0.72f),
            textAlign = TextAlign.Center,
            fontSize = 14.sp,
        )
        Surface(onClick = onRequest, color = MaterialTheme.colorScheme.primary, shape = RoundedCornerShape(16.dp)) {
            Text("Izinkan akses", modifier = Modifier.padding(horizontal = 22.dp, vertical = 13.dp), color = Color(0xFF00201F), fontWeight = FontWeight.Bold)
        }
    }
}

private fun formatZoom(value: Float): String = if (value >= 100f) value.toInt().toString() else "%.1f".format(value)

private fun formatDuration(millis: Long): String {
    val seconds = millis / 1_000L
    return "%02d:%02d".format(seconds / 60, seconds % 60)
}
