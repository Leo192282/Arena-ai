package id.lunyx.smoothcamera;

import android.Manifest;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.CaptureRequest;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Log;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.annotation.NonNull;
import androidx.camera.camera2.interop.Camera2CameraControl;
import androidx.camera.camera2.interop.Camera2CameraInfo;
import androidx.camera.camera2.interop.CaptureRequestOptions;
import androidx.camera.camera2.interop.ExperimentalCamera2Interop;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.MeteringPoint;
import androidx.camera.core.Preview;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.video.FallbackStrategy;
import androidx.camera.video.MediaStoreOutputOptions;
import androidx.camera.video.PendingRecording;
import androidx.camera.video.Quality;
import androidx.camera.video.QualitySelector;
import androidx.camera.video.Recorder;
import androidx.camera.video.Recording;
import androidx.camera.video.VideoCapture;
import androidx.camera.video.VideoRecordEvent;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;

import com.google.common.util.concurrent.ListenableFuture;

import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

@ExperimentalCamera2Interop
public class MainActivity extends ComponentActivity {
    private static final String TAG = "LunyxCamera";
    private static final int PERMISSION_CAMERA = 1;
    private static final int PERMISSION_AUDIO = 2;
    private static final int PERMISSION_STORAGE = 3;

    private PreviewView previewView;
    private TextView status, zoomLabel;
    private SeekBar zoom;
    private Button modeButton, lensButton, captureButton;
    private ProcessCameraProvider provider;
    private Camera camera;
    private ImageCapture imageCapture;
    private VideoCapture<Recorder> videoCapture;
    private Recording recording;
    private boolean videoMode = false, usingFront = false, savingPhoto = false;
    private boolean waitingForRecording = false;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(12, 17, 22));
        getWindow().setNavigationBarColor(Color.rgb(12, 17, 22));
        createUi();
        if (hasPermission(Manifest.permission.CAMERA)) startProvider();
        else requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISSION_CAMERA);
    }

    private boolean hasPermission(String permission) {
        return ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED;
    }

    private void createUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(12,17,22));
        root.setPadding(dp(12),dp(8),dp(12),dp(10));
        TextView title = label("LUNYX CAMERA", 19);
        title.setTextColor(Color.rgb(164, 228, 220));
        root.addView(title);
        status = label("Menyiapkan kamera…", 13);
        root.addView(status);
        previewView = new PreviewView(this);
        previewView.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        previewView.setScaleType(PreviewView.ScaleType.FILL_CENTER);
        root.addView(previewView, new LinearLayout.LayoutParams(-1, 0, 1));
        previewView.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_UP) {
                focusAt(e.getX(), e.getY());
                v.performClick();
                return true;
            }
            return true;
        });
        zoomLabel = label("Zoom 1.0×", 16);
        zoomLabel.setGravity(Gravity.CENTER);
        root.addView(zoomLabel);
        zoom = new SeekBar(this);
        zoom.setMax(1000);
        zoom.setEnabled(false);
        root.addView(zoom);
        zoom.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar bar, int value, boolean user) {
                if (user && camera != null) camera.getCameraControl().setLinearZoom(value / 1000f);
            }
            @Override public void onStartTrackingTouch(SeekBar bar) { }
            @Override public void onStopTrackingTouch(SeekBar bar) { }
        });
        LinearLayout controls = new LinearLayout(this);
        controls.setGravity(Gravity.CENTER);
        modeButton = button("Mode: Foto");
        captureButton = button("Ambil foto");
        lensButton = button("Kamera ↻");
        controls.addView(modeButton, new LinearLayout.LayoutParams(0, dp(58), 1));
        controls.addView(captureButton, new LinearLayout.LayoutParams(0, dp(58), 1.2f));
        controls.addView(lensButton, new LinearLayout.LayoutParams(0, dp(58), 1));
        root.addView(controls);
        setContentView(root);
        modeButton.setOnClickListener(v -> {
            if (isBusy()) return;
            videoMode = !videoMode;
            updateButtons();
            bindCamera();
        });
        lensButton.setOnClickListener(v -> {
            if (isBusy() || provider == null) return;
            boolean nextFront = !usingFront;
            try {
                if (!provider.hasCamera(selector(nextFront))) {
                    message("Kamera tersebut tidak tersedia di HP ini.");
                    return;
                }
                usingFront = nextFront;
                bindCamera();
            } catch (Exception ex) { showError("Tidak bisa mengganti kamera", ex); }
        });
        captureButton.setOnClickListener(v -> {
            if (!hasPermission(Manifest.permission.CAMERA)) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISSION_CAMERA);
                return;
            }
            if (recording != null) { recording.stop(); waitingForRecording = true; updateButtons(); return; }
            if (isBusy()) return;
            if (Build.VERSION.SDK_INT <= 28 && !hasPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {
                requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, PERMISSION_STORAGE);
            } else if (videoMode && !hasPermission(Manifest.permission.RECORD_AUDIO)) {
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMISSION_AUDIO);
            } else performCapture();
        });
        updateButtons();
    }

    private int dp(int n) { return (int)(n * getResources().getDisplayMetrics().density + .5f); }
    private TextView label(String text, int size) {
        TextView t = new TextView(this); t.setText(text); t.setTextSize(size); t.setTextColor(Color.WHITE); t.setPadding(0,dp(5),0,dp(5)); return t;
    }
    private Button button(String text) {
        Button b = new Button(this); b.setText(text); b.setAllCaps(false); b.setTextSize(13); return b;
    }
    private boolean isBusy() { return recording != null || waitingForRecording || savingPhoto; }
    private void updateButtons() {
        modeButton.setText(videoMode ? "Mode: Video" : "Mode: Foto");
        captureButton.setText(waitingForRecording ? "Memproses…" : recording != null ? "Stop" : videoMode ? "Rekam" : "Ambil foto");
        captureButton.setEnabled(!waitingForRecording && !savingPhoto);
        modeButton.setEnabled(!isBusy());
        lensButton.setEnabled(!isBusy());
    }
    private CameraSelector selector(boolean front) { return front ? CameraSelector.DEFAULT_FRONT_CAMERA : CameraSelector.DEFAULT_BACK_CAMERA; }
    private void startProvider() {
        ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            try { provider = future.get(); bindCamera(); }
            catch (Exception ex) { showError("Kamera gagal disiapkan", ex); }
        }, ContextCompat.getMainExecutor(this));
    }

    private void bindCamera() {
        if (provider == null || !hasPermission(Manifest.permission.CAMERA) || isBusy()) return;
        try {
            camera = null; imageCapture = null; videoCapture = null;
            provider.unbindAll();
            if (!provider.hasCamera(selector(usingFront))) {
                usingFront = !usingFront;
                if (!provider.hasCamera(selector(usingFront))) throw new IllegalStateException("Tidak ada kamera tersedia");
            }
            Preview preview = new Preview.Builder().build();
            preview.setSurfaceProvider(previewView.getSurfaceProvider());
            if (videoMode) {
                QualitySelector quality = QualitySelector.fromOrderedList(
                        Arrays.asList(Quality.FHD, Quality.HD, Quality.SD),
                        FallbackStrategy.lowerQualityOrHigherThan(Quality.SD));
                Recorder recorder = new Recorder.Builder().setQualitySelector(quality).build();
                videoCapture = VideoCapture.withOutput(recorder);
                camera = provider.bindToLifecycle(this, selector(usingFront), preview, videoCapture);
            } else {
                imageCapture = new ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY).build();
                camera = provider.bindToLifecycle(this, selector(usingFront), preview, imageCapture);
            }
            Camera boundCamera = camera;
            boundCamera.getCameraInfo().getZoomState().observe(this, z -> {
                if (camera != boundCamera || z == null) return;
                zoom.setEnabled(z.getMaxZoomRatio() > z.getMinZoomRatio());
                if (!zoom.isPressed()) zoom.setProgress(Math.round(z.getLinearZoom() * 1000));
                zoomLabel.setText(String.format(Locale.US, "Zoom %.1f×  ·  maks %.1f×", z.getZoomRatio(), z.getMaxZoomRatio()));
            });
            configureSupportedProcessing(boundCamera);
            status.setText(videoMode ? "Video · Full HD jika didukung · ketuk layar untuk fokus" : "Foto · ketuk layar untuk fokus");
            updateButtons();
        } catch (Exception ex) {
            camera = null; zoom.setEnabled(false);
            showError("Mode kamera tidak tersedia di perangkat ini", ex);
        }
    }
    private static boolean contains(int[] values, int target) {
        if (values != null) for (int v : values) if (v == target) return true;
        return false;
    }
    private void configureSupportedProcessing(Camera boundCamera) {
        try {
            Camera2CameraInfo info = Camera2CameraInfo.from(boundCamera.getCameraInfo());
            int[] noises = info.getCameraCharacteristic(CameraCharacteristics.NOISE_REDUCTION_AVAILABLE_NOISE_REDUCTION_MODES);
            int[] stabilizations = info.getCameraCharacteristic(CameraCharacteristics.CONTROL_AVAILABLE_VIDEO_STABILIZATION_MODES);
            CaptureRequestOptions.Builder options = new CaptureRequestOptions.Builder();
            boolean hasOption = false;
            int requestedNoise = !videoMode && contains(noises, CameraMetadata.NOISE_REDUCTION_MODE_HIGH_QUALITY)
                    ? CameraMetadata.NOISE_REDUCTION_MODE_HIGH_QUALITY : CameraMetadata.NOISE_REDUCTION_MODE_FAST;
            if (contains(noises, requestedNoise)) {
                options.setCaptureRequestOption(CaptureRequest.NOISE_REDUCTION_MODE, requestedNoise); hasOption = true;
            }
            if (videoMode && contains(stabilizations, CameraMetadata.CONTROL_VIDEO_STABILIZATION_MODE_ON)) {
                options.setCaptureRequestOption(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CameraMetadata.CONTROL_VIDEO_STABILIZATION_MODE_ON); hasOption = true;
            }
            if (hasOption) {
                ListenableFuture<Void> configured = Camera2CameraControl.from(boundCamera.getCameraControl()).setCaptureRequestOptions(options.build());
                configured.addListener(() -> { try { configured.get(); } catch (Exception e) { Log.w(TAG, "Optional processing unavailable", e); } }, ContextCompat.getMainExecutor(this));
            }
        } catch (RuntimeException e) { Log.w(TAG, "Device processing controls unavailable", e); }
    }
    private void focusAt(float x, float y) {
        if (camera == null) return;
        try {
            MeteringPoint point = previewView.getMeteringPointFactory().createPoint(x, y);
            camera.getCameraControl().startFocusAndMetering(new FocusMeteringAction.Builder(point).setAutoCancelDuration(3, TimeUnit.SECONDS).build());
        } catch (RuntimeException ex) { Log.w(TAG, "Focus unavailable", ex); }
    }
    private void performCapture() { if (videoMode) startVideo(); else takePhoto(); }
    private String fileName(String suffix) { return "Lunyx_" + new SimpleDateFormat("yyyyMMdd_HHmmss_SSS", Locale.US).format(new Date()) + suffix; }
    private void takePhoto() {
        if (imageCapture == null) { message("Kamera belum siap."); return; }
        ImageCapture capture = imageCapture;
        if (previewView.getDisplay() != null) capture.setTargetRotation(previewView.getDisplay().getRotation());
        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, fileName(".jpg"));
        values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        if (Build.VERSION.SDK_INT >= 29) values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Lunyx Camera");
        ImageCapture.OutputFileOptions output = new ImageCapture.OutputFileOptions.Builder(getContentResolver(), MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values).build();
        savingPhoto = true; updateButtons();
        try {
            capture.takePicture(output, ContextCompat.getMainExecutor(this), new ImageCapture.OnImageSavedCallback() {
                @Override public void onImageSaved(@NonNull ImageCapture.OutputFileResults results) { savingPhoto = false; updateButtons(); message("Foto tersimpan di galeri."); }
                @Override public void onError(@NonNull ImageCaptureException ex) { savingPhoto = false; updateButtons(); showError("Foto gagal disimpan", ex); }
            });
        } catch (RuntimeException ex) { savingPhoto = false; updateButtons(); showError("Foto gagal diambil", ex); }
    }
    private void startVideo() {
        if (videoCapture == null || recording != null || waitingForRecording) { message("Kamera video belum siap."); return; }
        if (previewView.getDisplay() != null) videoCapture.setTargetRotation(previewView.getDisplay().getRotation());
        ContentValues values = new ContentValues();
        values.put(MediaStore.Video.Media.DISPLAY_NAME, fileName(".mp4"));
        values.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
        if (Build.VERSION.SDK_INT >= 29) values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Lunyx Camera");
        MediaStoreOutputOptions output = new MediaStoreOutputOptions.Builder(getContentResolver(), MediaStore.Video.Media.EXTERNAL_CONTENT_URI).setContentValues(values).build();
        try {
            PendingRecording pending = videoCapture.getOutput().prepareRecording(this, output);
            if (hasPermission(Manifest.permission.RECORD_AUDIO)) pending = pending.withAudioEnabled();
            recording = pending.start(ContextCompat.getMainExecutor(this), event -> {
                if (event instanceof VideoRecordEvent.Start) { status.setText("Sedang merekam · tekan Stop untuk menyimpan"); updateButtons(); }
                else if (event instanceof VideoRecordEvent.Finalize) {
                    VideoRecordEvent.Finalize result = (VideoRecordEvent.Finalize) event;
                    recording = null; waitingForRecording = false; updateButtons();
                    if (result.hasError()) { Log.e(TAG,"Video error " + result.getError(), result.getCause()); message("Video gagal disimpan (kode " + result.getError() + ")."); }
                    else message("Video tersimpan di galeri.");
                    status.setText("Video · Full HD jika didukung · ketuk layar untuk fokus");
                }
            });
            updateButtons();
        } catch (RuntimeException ex) { recording = null; waitingForRecording = false; updateButtons(); showError("Rekaman gagal dimulai", ex); }
    }
    @Override public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grants) {
        super.onRequestPermissionsResult(requestCode, permissions, grants);
        boolean granted = grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED;
        if (requestCode == PERMISSION_CAMERA) {
            if (granted) startProvider();
            else { status.setText("Izin kamera diperlukan. Tekan Ambil foto untuk mencoba lagi."); message("Izinkan kamera untuk menggunakan aplikasi."); }
        } else if (requestCode == PERMISSION_STORAGE) {
            if (!granted) message("Izin penyimpanan diperlukan pada Android 8–9.");
            else if (videoMode && !hasPermission(Manifest.permission.RECORD_AUDIO)) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMISSION_AUDIO);
            else performCapture();
        } else if (requestCode == PERMISSION_AUDIO) {
            if (!granted) message("Merekam tanpa suara karena izin mikrofon tidak diberikan.");
            if (videoMode) startVideo();
        }
    }
    @Override protected void onStop() {
        if (recording != null) { recording.stop(); waitingForRecording = true; updateButtons(); }
        super.onStop();
    }
    private void message(String value) { Toast.makeText(this, value, Toast.LENGTH_LONG).show(); }
    private void showError(String value, Exception ex) { Log.e(TAG, value, ex); status.setText(value); message(value + "."); }
}
