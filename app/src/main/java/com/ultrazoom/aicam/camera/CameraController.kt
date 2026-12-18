package com.ultrazoom.aicam.camera

import android.content.Context
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CaptureRequest
import android.util.Range
import android.view.Surface
import androidx.camera.camera2.interop.Camera2CameraInfo
import androidx.camera.camera2.interop.Camera2Interop
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.MeteringPointFactory
import androidx.camera.core.Preview
import androidx.camera.extensions.ExtensionMode
import androidx.camera.extensions.ExtensionsManager
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.Observer
import com.ultrazoom.aicam.processing.ExtensionPreference
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.suspendCancellableCoroutine
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

private const val CAMERA_FPS_60 = 60

enum class FlashSetting(val label: String) {
    AUTO("Auto"),
    ON("On"),
    OFF("Off"),
}

data class CameraUiState(
    val cameraReady: Boolean = false,
    val isBinding: Boolean = true,
    val cameraError: String? = null,
    val isFrontCamera: Boolean = false,
    val currentZoom: Float = 1f,
    val maxHardwareZoom: Float = 1f,
    val extraDigitalZoom: Float = 1f,
    val maxAllowedZoom: Float = 100f,
    val hasFlashUnit: Boolean = false,
    val exposureMin: Int = 0,
    val exposureMax: Int = 0,
    val exposureIndex: Int = 0,
    val extensionLabel: String = "Standar",
    val videoQualityLabel: String = "Kualitas otomatis",
)

/** CameraX binding, Camera2 request interop, focus/exposure, zoom and capture orchestration. */
class CameraController(
    context: Context,
    private val videoController: VideoController,
    private val zoomManager: UltraZoomManager = UltraZoomManager(),
) {
    private val appContext = context.applicationContext
    private val mainExecutor = ContextCompat.getMainExecutor(appContext)
    private val cameraExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private val _uiState = MutableStateFlow(CameraUiState())
    val uiState: StateFlow<CameraUiState> = _uiState.asStateFlow()

    @Volatile
    private var camera: Camera? = null
    @Volatile
    private var imageCapture: ImageCapture? = null
    private var provider: ProcessCameraProvider? = null
    private var currentLifecycleOwner: LifecycleOwner? = null
    private var currentPreviewView: PreviewView? = null
    private var videoMode = false
    private var extensionPreference = ExtensionPreference.STANDARD
    private var lensFacing = CameraSelector.LENS_FACING_BACK
    private var observedCameraInfo: androidx.camera.core.CameraInfo? = null
    private var zoomObserver: Observer<androidx.camera.core.ZoomState>? = null
    private var requestedFlash = FlashSetting.AUTO

    fun bind(
        lifecycleOwner: LifecycleOwner,
        previewView: PreviewView,
        videoMode: Boolean,
        extensionPreference: ExtensionPreference,
    ) {
        currentLifecycleOwner = lifecycleOwner
        currentPreviewView = previewView
        this.videoMode = videoMode
        this.extensionPreference = extensionPreference
        _uiState.update { it.copy(isBinding = true, cameraError = null, cameraReady = false) }
        val future = ProcessCameraProvider.getInstance(appContext)
        future.addListener({
            try {
                provider = future.get()
                bindForRequestedMode()
            } catch (error: Exception) {
                failCamera(error.message ?: "CameraX tidak dapat memulai kamera.")
            }
        }, mainExecutor)
    }

    private fun bindForRequestedMode() {
        val cameraProvider = provider ?: return
        val owner = currentLifecycleOwner ?: return
        val previewView = currentPreviewView ?: return
        val baseSelector = createBaseSelector()

        if (videoMode || extensionPreference == ExtensionPreference.STANDARD) {
            bindWithFallback(cameraProvider, owner, previewView, baseSelector, baseSelector, false, "Standar")
            return
        }

        val extensionCode = when (extensionPreference) {
            ExtensionPreference.HDR -> ExtensionMode.HDR
            ExtensionPreference.NIGHT -> ExtensionMode.NIGHT
            ExtensionPreference.STANDARD -> return
        }
        try {
            val managerFuture = ExtensionsManager.getInstanceAsync(appContext, cameraProvider)
            managerFuture.addListener({
                try {
                    val manager = managerFuture.get()
                    if (manager.isExtensionAvailable(baseSelector, extensionCode)) {
                        val enabledSelector = manager.getExtensionEnabledCameraSelector(baseSelector, extensionCode)
                        bindWithFallback(
                            cameraProvider,
                            owner,
                            previewView,
                            baseSelector,
                            enabledSelector,
                            true,
                            extensionPreference.label,
                        )
                    } else {
                        bindWithFallback(cameraProvider, owner, previewView, baseSelector, baseSelector, false, "Standar · ekstensi tidak tersedia")
                    }
                } catch (_: Exception) {
                    bindWithFallback(cameraProvider, owner, previewView, baseSelector, baseSelector, false, "Standar · fallback aman")
                }
            }, mainExecutor)
        } catch (_: Exception) {
            bindWithFallback(cameraProvider, owner, previewView, baseSelector, baseSelector, false, "Standar · fallback aman")
        }
    }

    private fun bindWithFallback(
        cameraProvider: ProcessCameraProvider,
        owner: LifecycleOwner,
        previewView: PreviewView,
        baseSelector: CameraSelector,
        selectedSelector: CameraSelector,
        extensionEnabled: Boolean,
        extensionLabel: String,
    ) {
        try {
            bindUseCases(cameraProvider, owner, previewView, selectedSelector, extensionEnabled, useInteropQuality = true)
            _uiState.update {
                it.copy(
                    isBinding = false,
                    cameraReady = true,
                    cameraError = null,
                    extensionLabel = extensionLabel,
                )
            }
        } catch (firstError: Exception) {
            runCatching { cameraProvider.unbindAll() }
            videoController.releaseUseCase()
            imageCapture = null
            try {
                val selector = if (extensionEnabled) baseSelector else selectedSelector
                bindUseCases(cameraProvider, owner, previewView, selector, false, useInteropQuality = false)
                _uiState.update {
                    it.copy(
                        isBinding = false,
                        cameraReady = true,
                        cameraError = null,
                        extensionLabel = if (extensionEnabled) "Standar · fallback perangkat" else "Standar · mode kompatibel",
                    )
                }
            } catch (secondError: Exception) {
                failCamera(secondError.message ?: firstError.message ?: "Kombinasi kamera tidak didukung perangkat.")
            }
        }
    }

    private fun bindUseCases(
        cameraProvider: ProcessCameraProvider,
        owner: LifecycleOwner,
        previewView: PreviewView,
        selector: CameraSelector,
        extensionEnabled: Boolean,
        useInteropQuality: Boolean,
    ) {
        clearObservers()
        cameraProvider.unbindAll()
        videoController.releaseUseCase()
        imageCapture = null

        val cameraInfo = runCatching { cameraProvider.getCameraInfo(selector) }
            .getOrElse { cameraProvider.getCameraInfo(createBaseSelector()) }
        val videoStabilizationSupported = if (videoMode && useInteropQuality) {
            runCatching { androidx.camera.video.Recorder.getVideoCapabilities(cameraInfo).isStabilizationSupported }
                .getOrDefault(false)
        } else {
            false
        }
        val previewBuilder = Preview.Builder()
        if (videoMode && videoStabilizationSupported) {
            runCatching { previewBuilder.setPreviewStabilizationEnabled(true) }
        }
        if (useInteropQuality && !extensionEnabled) addCaptureQuality(previewBuilder, cameraInfo)
        if (videoMode && useInteropQuality) {
            supported60FpsRange(cameraInfo)?.let { addFpsRange(previewBuilder, it) }
        }
        val preview = previewBuilder.build().also { it.setSurfaceProvider(previewView.surfaceProvider) }

        val boundCamera = if (videoMode) {
            val fpsRange = if (useInteropQuality) supported60FpsRange(cameraInfo) else null
            val videoCapture = videoController.buildUseCase(
                cameraInfo = cameraInfo,
                targetFpsRange = fpsRange,
                enableStabilization = useInteropQuality && videoStabilizationSupported,
            )
            _uiState.update { it.copy(videoQualityLabel = videoController.state.value.qualityLabel) }
            cameraProvider.bindToLifecycle(owner, selector, preview, videoCapture)
        } else {
            val captureBuilder = ImageCapture.Builder()
                .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                .setJpegQuality(98)
            if (useInteropQuality && !extensionEnabled) addCaptureQuality(captureBuilder, cameraInfo)
            captureBuilder.setTargetRotation(previewView.display?.rotation ?: Surface.ROTATION_0)
            val capture = captureBuilder.build()
            val result = cameraProvider.bindToLifecycle(owner, selector, preview, capture)
            imageCapture = capture
            result
        }

        camera = boundCamera
        observedCameraInfo = boundCamera.cameraInfo
        zoomObserver = Observer { zoomState ->
            if (zoomState != null) {
                val target = zoomManager.setHardwareMaximum(zoomState.maxZoomRatio)
                _uiState.update {
                    it.copy(
                        cameraReady = true,
                        isFrontCamera = lensFacing == CameraSelector.LENS_FACING_FRONT,
                        currentZoom = target.totalZoom,
                        maxHardwareZoom = zoomState.maxZoomRatio,
                        extraDigitalZoom = target.extraDigitalZoom,
                        maxAllowedZoom = target.maximumZoom,
                        hasFlashUnit = boundCamera.cameraInfo.hasFlashUnit(),
                    )
                }
                boundCamera.cameraControl.setZoomRatio(target.hardwareZoom)
            }
        }
        boundCamera.cameraInfo.zoomState.observe(owner, zoomObserver!!)
        val exposureState = boundCamera.cameraInfo.exposureState
        val exposureRange = exposureState.exposureCompensationRange
        _uiState.update {
            it.copy(
                cameraReady = true,
                isBinding = false,
                cameraError = null,
                hasFlashUnit = boundCamera.cameraInfo.hasFlashUnit(),
                isFrontCamera = lensFacing == CameraSelector.LENS_FACING_FRONT,
                exposureMin = exposureRange.lower,
                exposureMax = exposureRange.upper,
                exposureIndex = exposureState.exposureCompensationIndex,
            )
        }
        applyFlash()
    }

    private fun addCaptureQuality(builder: Preview.Builder, cameraInfo: androidx.camera.core.CameraInfo) {
        val extender = Camera2Interop.Extender(builder)
        supportedCaptureQualityOptions(cameraInfo).forEach { (key, value) ->
            runCatching { extender.setCaptureRequestOption(key, value) }
        }
    }

    private fun addCaptureQuality(builder: ImageCapture.Builder, cameraInfo: androidx.camera.core.CameraInfo) {
        val extender = Camera2Interop.Extender(builder)
        supportedCaptureQualityOptions(cameraInfo).forEach { (key, value) ->
            runCatching { extender.setCaptureRequestOption(key, value) }
        }
    }

    private fun supportedCaptureQualityOptions(
        cameraInfo: androidx.camera.core.CameraInfo,
    ): List<Pair<CaptureRequest.Key<Int>, Int>> = buildList {
        val camera2Info = runCatching { Camera2CameraInfo.from(cameraInfo) }.getOrNull() ?: return@buildList

        fun supports(key: CameraCharacteristics.Key<IntArray>, mode: Int): Boolean = runCatching {
            camera2Info.getCameraCharacteristic(key)?.contains(mode) == true
        }.getOrDefault(false)

        if (supports(CameraCharacteristics.EDGE_AVAILABLE_EDGE_MODES, CaptureRequest.EDGE_MODE_HIGH_QUALITY)) {
            add(CaptureRequest.EDGE_MODE to CaptureRequest.EDGE_MODE_HIGH_QUALITY)
        }
        if (supports(CameraCharacteristics.NOISE_REDUCTION_AVAILABLE_NOISE_REDUCTION_MODES, CaptureRequest.NOISE_REDUCTION_MODE_HIGH_QUALITY)) {
            add(CaptureRequest.NOISE_REDUCTION_MODE to CaptureRequest.NOISE_REDUCTION_MODE_HIGH_QUALITY)
        }
        if (supports(CameraCharacteristics.COLOR_CORRECTION_AVAILABLE_ABERRATION_MODES, CaptureRequest.COLOR_CORRECTION_ABERRATION_MODE_HIGH_QUALITY)) {
            add(CaptureRequest.COLOR_CORRECTION_ABERRATION_MODE to CaptureRequest.COLOR_CORRECTION_ABERRATION_MODE_HIGH_QUALITY)
        }
    }

    private fun addFpsRange(builder: Preview.Builder, range: Range<Int>) {
        runCatching {
            Camera2Interop.Extender(builder).setCaptureRequestOption(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, range)
        }
    }

    private fun supported60FpsRange(cameraInfo: androidx.camera.core.CameraInfo): Range<Int>? {
        val ranges = runCatching {
            Camera2CameraInfo.from(cameraInfo)
                .getCameraCharacteristic(android.hardware.camera2.CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES)
                ?.toList()
                .orEmpty()
        }.getOrDefault(emptyList())
        return ranges.filter { it.upper >= CAMERA_FPS_60 }.maxByOrNull { it.upper }
    }

    private fun createBaseSelector(): CameraSelector = CameraSelector.Builder()
        .requireLensFacing(lensFacing)
        .build()

    fun setZoom(requestedZoom: Float) {
        val target = zoomManager.update(requestedZoom)
        applyZoomTarget(target)
    }

    fun setExtremeZoomUnlocked(enabled: Boolean) {
        val target = zoomManager.setExtremeUnlocked(enabled)
        applyZoomTarget(target)
    }

    private fun applyZoomTarget(target: ZoomTarget) {
        _uiState.update {
            it.copy(
                currentZoom = target.totalZoom,
                extraDigitalZoom = target.extraDigitalZoom,
                maxAllowedZoom = target.maximumZoom,
            )
        }
        runCatching { camera?.cameraControl?.setZoomRatio(target.hardwareZoom) }
    }

    fun setExposure(index: Int) {
        val minimum = _uiState.value.exposureMin
        val maximum = _uiState.value.exposureMax
        val selected = index.coerceIn(minimum, maximum)
        _uiState.update { it.copy(exposureIndex = selected) }
        runCatching { camera?.cameraControl?.setExposureCompensationIndex(selected) }
    }

    fun focusAt(previewView: PreviewView, x: Float, y: Float, lockFocus: Boolean = false) {
        val point: MeteringPointFactory = previewView.meteringPointFactory
        val meteringPoint = point.createPoint(x, y)
        val actionBuilder = FocusMeteringAction.Builder(
            meteringPoint,
            FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE,
        )
        if (lockFocus) actionBuilder.disableAutoCancel() else actionBuilder.setAutoCancelDuration(3, TimeUnit.SECONDS)
        runCatching { camera?.cameraControl?.startFocusAndMetering(actionBuilder.build()) }
    }

    fun cancelFocus() {
        runCatching { camera?.cameraControl?.cancelFocusAndMetering() }
    }

    fun setFlashSetting(setting: FlashSetting) {
        requestedFlash = setting
        applyFlash()
    }

    private fun applyFlash() {
        val flashMode = when (requestedFlash) {
            FlashSetting.AUTO -> ImageCapture.FLASH_MODE_AUTO
            FlashSetting.ON -> ImageCapture.FLASH_MODE_ON
            FlashSetting.OFF -> ImageCapture.FLASH_MODE_OFF
        }
        runCatching { imageCapture?.flashMode = flashMode }
        runCatching {
            if (videoMode && requestedFlash == FlashSetting.ON) {
                camera?.cameraControl?.enableTorch(true)
            } else {
                camera?.cameraControl?.enableTorch(false)
            }
        }
    }

    fun switchCamera() {
        val nextFacing = if (lensFacing == CameraSelector.LENS_FACING_BACK) {
            CameraSelector.LENS_FACING_FRONT
        } else {
            CameraSelector.LENS_FACING_BACK
        }
        val candidate = CameraSelector.Builder().requireLensFacing(nextFacing).build()
        val available = provider?.let { cameraProvider ->
            runCatching { cameraProvider.hasCamera(candidate) }.getOrDefault(false)
        } ?: true
        if (!available) {
            _uiState.update { it.copy(cameraError = "Kamera depan/belakang tidak tersedia pada perangkat ini.") }
            return
        }
        lensFacing = nextFacing
        bindForRequestedMode()
    }

    suspend fun captureToFile(file: File): File = suspendCancellableCoroutine { continuation ->
        val capture = imageCapture
        if (capture == null) {
            continuation.resumeWithException(IllegalStateException("Mode foto belum siap."))
            return@suspendCancellableCoroutine
        }
        file.parentFile?.mkdirs()
        val options = ImageCapture.OutputFileOptions.Builder(file).build()
        continuation.invokeOnCancellation { file.delete() }
        capture.takePicture(options, cameraExecutor, object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {
                if (continuation.isActive) continuation.resume(file) else file.delete()
            }

            override fun onError(exception: ImageCaptureException) {
                if (continuation.isActive) continuation.resumeWithException(exception)
            }
        })
    }

    suspend fun captureBurstFiles(directory: File, frameCount: Int): List<File> {
        val count = frameCount.coerceIn(1, 4)
        val completed = ArrayList<File>(count)
        try {
            repeat(count) { index ->
                val file = File(directory, "capture_${System.currentTimeMillis()}_${index}.jpg")
                completed += captureToFile(file)
            }
            return completed
        } catch (error: Exception) {
            completed.forEach { it.delete() }
            throw error
        }
    }

    private fun clearObservers() {
        val owner = currentLifecycleOwner
        val info = observedCameraInfo
        if (owner != null && info != null) {
            runCatching { info.zoomState.removeObservers(owner) }
        }
        zoomObserver = null
        observedCameraInfo = null
    }

    private fun failCamera(message: String) {
        _uiState.update { it.copy(cameraReady = false, isBinding = false, cameraError = message) }
    }

    fun close() {
        clearObservers()
        runCatching { provider?.unbindAll() }
        videoController.close()
        cameraExecutor.shutdown()
        camera = null
        imageCapture = null
    }
}
