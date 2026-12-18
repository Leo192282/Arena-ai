package com.ultrazoom.aicam.camera

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.hardware.camera2.CaptureRequest
import android.util.Range
import androidx.camera.camera2.interop.Camera2Interop
import androidx.camera.core.CameraInfo
import androidx.camera.video.FallbackStrategy
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val MIB = 1024L * 1024L

data class VideoUiState(
    val isRecording: Boolean = false,
    val isPaused: Boolean = false,
    val elapsedMillis: Long = 0L,
    val qualityLabel: String = "Kualitas otomatis",
    val outputUri: String? = null,
    val errorMessage: String? = null,
)

/** CameraX Recorder wrapper with quality/stabilization capability checks and scoped MediaStore output. */
class VideoController(context: Context) {
    private val appContext = context.applicationContext
    private val _state = MutableStateFlow(VideoUiState())
    val state: StateFlow<VideoUiState> = _state.asStateFlow()

    @Volatile
    var videoCapture: VideoCapture<Recorder>? = null
        private set

    private var recording: androidx.camera.video.Recording? = null

    fun buildUseCase(
        cameraInfo: CameraInfo,
        targetFpsRange: Range<Int>? = null,
        enableStabilization: Boolean = true,
    ): VideoCapture<Recorder> {
        val supported = runCatching { QualitySelector.getSupportedQualities(cameraInfo) }.getOrDefault(emptyList())
        val preferred = listOf(Quality.UHD, Quality.FHD, Quality.HD, Quality.SD)
            .filter { quality -> supported.contains(quality) }
        val selector = if (preferred.isNotEmpty()) {
            QualitySelector.fromOrderedList(
                preferred,
                FallbackStrategy.lowerQualityOrHigherThan(Quality.SD),
            )
        } else {
            QualitySelector.from(Quality.HIGHEST)
        }
        val label = when {
            supported.contains(Quality.UHD) -> "UHD / 4K · perangkat mendukung"
            supported.contains(Quality.FHD) -> "FHD · kualitas tertinggi didukung"
            supported.contains(Quality.HD) -> "HD · kualitas tertinggi didukung"
            else -> "Kualitas kamera otomatis"
        }
        val recorder = Recorder.Builder().setQualitySelector(selector).build()
        val builder = VideoCapture.Builder(recorder)
        val stabilizationSupported = runCatching {
            Recorder.getVideoCapabilities(cameraInfo).isStabilizationSupported
        }.getOrDefault(false)
        if (stabilizationSupported && enableStabilization) {
            runCatching { builder.setVideoStabilizationEnabled(true) }
        }
        targetFpsRange?.let { range ->
            runCatching {
                Camera2Interop.Extender(builder).setCaptureRequestOption(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, range)
            }
        }
        return builder.build().also {
            videoCapture = it
            _state.value = _state.value.copy(qualityLabel = label, errorMessage = null)
        }
    }

    fun startRecording(withAudio: Boolean) {
        val capture = videoCapture
        if (capture == null) {
            _state.value = _state.value.copy(errorMessage = "Kamera video belum siap.")
            return
        }
        if (recording != null) return

        try {
            val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
            val values = ContentValues().apply {
                put(MediaStore.Video.Media.DISPLAY_NAME, "UltraZoom_$stamp.mp4")
                put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Video.Media.RELATIVE_PATH, "${Environment.DIRECTORY_MOVIES}/UltraZoom AI Cam")
                    put(MediaStore.Video.Media.IS_PENDING, 1)
                } else {
                    val directory = File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES),
                        "UltraZoom AI Cam",
                    )
                    directory.mkdirs()
                    put(MediaStore.Video.Media.DATA, File(directory, "UltraZoom_$stamp.mp4").absolutePath)
                }
            }
            val outputOptions = androidx.camera.video.MediaStoreOutputOptions.Builder(
                appContext.contentResolver,
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
            ).setContentValues(values).build()
            var pending = capture.output.prepareRecording(appContext, outputOptions)
            if (withAudio) pending = pending.withAudioEnabled()
            _state.value = _state.value.copy(errorMessage = null, outputUri = null, elapsedMillis = 0L)
            recording = pending.start(ContextCompat.getMainExecutor(appContext)) { event ->
                when (event) {
                    is VideoRecordEvent.Start -> {
                        _state.value = _state.value.copy(isRecording = true, isPaused = false, errorMessage = null)
                    }
                    is VideoRecordEvent.Status -> {
                        _state.value = _state.value.copy(
                            elapsedMillis = event.recordingStats.recordedDurationNanos / 1_000_000L,
                        )
                    }
                    is VideoRecordEvent.Pause -> {
                        _state.value = _state.value.copy(isPaused = true)
                    }
                    is VideoRecordEvent.Resume -> {
                        _state.value = _state.value.copy(isPaused = false)
                    }
                    is VideoRecordEvent.Finalize -> {
                        val uri = event.outputResults.outputUri
                        _state.value = _state.value.copy(
                            isRecording = false,
                            isPaused = false,
                            outputUri = uri.takeIf { !event.hasError() }?.toString(),
                            errorMessage = if (event.hasError()) "Rekaman gagal diselesaikan (kode ${event.error})." else null,
                            elapsedMillis = event.recordingStats.recordedDurationNanos / 1_000_000L,
                        )
                        recording = null
                    }
                }
            }
        } catch (security: SecurityException) {
            recording = null
            _state.value = _state.value.copy(
                isRecording = false,
                errorMessage = if (withAudio) "Izin mikrofon tidak diberikan. Coba rekam tanpa audio." else "Izin penyimpanan tidak tersedia.",
            )
        } catch (error: Exception) {
            recording = null
            _state.value = _state.value.copy(isRecording = false, errorMessage = error.message ?: "Tidak dapat memulai rekaman.")
        }
    }

    fun pauseOrResume() {
        val active = recording ?: return
        runCatching {
            if (_state.value.isPaused) active.resume() else active.pause()
        }.onFailure { error ->
            _state.value = _state.value.copy(errorMessage = error.message ?: "Perintah jeda gagal.")
        }
    }

    fun stopRecording() {
        recording?.stop()
    }

    fun releaseUseCase() {
        if (recording != null) stopRecording()
        videoCapture = null
    }

    fun close() {
        stopRecording()
        recording = null
        videoCapture = null
    }

    companion object {
        const val MIN_FREE_BYTES_FOR_VIDEO = 64L * MIB
    }
}
