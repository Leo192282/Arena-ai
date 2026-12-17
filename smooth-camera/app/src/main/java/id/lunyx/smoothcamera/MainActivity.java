package id.lunyx.smoothcamera;

import android.Manifest;
import android.content.ContentValues;
import android.content.Intent;
import android.app.AlertDialog;
import android.graphics.drawable.GradientDrawable;
import android.content.res.ColorStateList;
import android.os.Handler;
import android.os.Looper;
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
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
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
import androidx.camera.extensions.ExtensionMode;
import androidx.camera.extensions.ExtensionsManager;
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
    private TextView photoButton, videoButton, nightButton, portraitButton, hdrButton;
    private TextView lensButton, captureButton, flashButton, timerButton, settingsButton, galleryButton;
    private ExtensionsManager extensions;
    private int activeExtension = ExtensionMode.NONE;
    private int flashMode = ImageCapture.FLASH_MODE_OFF;
    private int timerSeconds = 0, timerLeft = 0;
    private boolean prefer4k = true, countdown = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable timerTask;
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
        prefer4k = getPreferences(MODE_PRIVATE).getBoolean("prefer4k", true);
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
        root.setBackgroundColor(Color.rgb(14, 15, 18));
        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(8),dp(4),dp(8),dp(4));
        flashButton = tool("⚡\nFlash: Mati");
        timerButton = tool("◷\nTimer: Mati");
        settingsButton = tool("⚙\n4K Otomatis");
        top.addView(flashButton, new LinearLayout.LayoutParams(0, dp(62), 1));
        top.addView(timerButton, new LinearLayout.LayoutParams(0, dp(62), 1));
        top.addView(settingsButton, new LinearLayout.LayoutParams(0, dp(62), 1));
        root.addView(top);

        FrameLayout viewfinder = new FrameLayout(this);
        previewView = new PreviewView(this);
        previewView.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        previewView.setScaleType(PreviewView.ScaleType.FILL_CENTER);
        viewfinder.addView(previewView, new FrameLayout.LayoutParams(-1,-1));
        previewView.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_UP) { focusAt(e.getX(), e.getY()); v.performClick(); }
            return true;
        });
        status = label("Menyiapkan kamera…", 12);
        status.setPadding(dp(12),dp(5),dp(12),dp(5));
        status.setBackground(shape(0x99101317, 18, 0, Color.TRANSPARENT));
        FrameLayout.LayoutParams statusParams = new FrameLayout.LayoutParams(-2,-2,Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        statusParams.topMargin = dp(10);
        viewfinder.addView(status,statusParams);
        LinearLayout zoomPanel = new LinearLayout(this);
        zoomPanel.setOrientation(LinearLayout.VERTICAL);
        zoomPanel.setPadding(dp(10), dp(3), dp(10), dp(3));
        zoomPanel.setBackground(shape(0xAA101317,24,0,Color.TRANSPARENT));
        LinearLayout presets = new LinearLayout(this);
        presets.setGravity(Gravity.CENTER);
        TextView wide = chip("0.5×", 14), normal = chip("1×", 18), close = chip("2×", 14);
        wide.setOnClickListener(v -> setZoomRatio(.5f));
        normal.setOnClickListener(v -> setZoomRatio(1f));
        close.setOnClickListener(v -> setZoomRatio(2f));
        presets.addView(wide); presets.addView(normal); presets.addView(close);
        zoomLabel = label("1.0×", 13); zoomLabel.setGravity(Gravity.CENTER);
        presets.addView(zoomLabel);
        zoomPanel.addView(presets);
        zoom = new SeekBar(this); zoom.setMax(1000); zoom.setEnabled(false);
        zoom.setProgressTintList(ColorStateList.valueOf(Color.WHITE));
        zoom.setThumbTintList(ColorStateList.valueOf(Color.WHITE));
        zoomPanel.addView(zoom, new LinearLayout.LayoutParams(dp(220),dp(28)));
        zoom.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar b,int value,boolean user) { if(user && camera!=null) camera.getCameraControl().setLinearZoom(value/1000f); }
            @Override public void onStartTrackingTouch(SeekBar b) { }
            @Override public void onStopTrackingTouch(SeekBar b) { }
        });
        FrameLayout.LayoutParams zoomParams = new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        zoomParams.bottomMargin=dp(10); viewfinder.addView(zoomPanel,zoomParams);
        root.addView(viewfinder, new LinearLayout.LayoutParams(-1,0,1));
        LinearLayout bottom = new LinearLayout(this);
        bottom.setOrientation(LinearLayout.VERTICAL); bottom.setPadding(dp(8),dp(10),dp(8),dp(12));
        HorizontalScrollView scroller = new HorizontalScrollView(this); scroller.setHorizontalScrollBarEnabled(false); scroller.setFillViewport(true);
        LinearLayout modes = new LinearLayout(this); modes.setGravity(Gravity.CENTER);
        modes.setBackground(shape(0xff202124, 26, 0, Color.TRANSPARENT));
        nightButton=chip("MALAM",13); portraitButton=chip("POTRET",13); photoButton=chip("FOTO",15); videoButton=chip("VIDEO",15); hdrButton=chip("HDR",13);
        modes.addView(nightButton); modes.addView(portraitButton); modes.addView(photoButton); modes.addView(videoButton); modes.addView(hdrButton);
        scroller.addView(modes); bottom.addView(scroller);
        LinearLayout controls = new LinearLayout(this); controls.setGravity(Gravity.CENTER); controls.setPadding(0,dp(12),0,0);
        galleryButton=chip("▣\nGaleri",13); lensButton=chip("⇄\nKamera",13);
        captureButton=label("",18); captureButton.setGravity(Gravity.CENTER); captureButton.setContentDescription("Ambil foto atau mulai video");
        LinearLayout.LayoutParams side=new LinearLayout.LayoutParams(0,dp(82),1);
        controls.addView(galleryButton,side);
        LinearLayout.LayoutParams shutter=new LinearLayout.LayoutParams(dp(76),dp(76)); shutter.setMargins(dp(24),0,dp(24),0); controls.addView(captureButton,shutter);
        controls.addView(lensButton,new LinearLayout.LayoutParams(0,dp(82),1));
        bottom.addView(controls); root.addView(bottom); setContentView(root);

        photoButton.setOnClickListener(v -> setMode(false, ExtensionMode.NONE));
        videoButton.setOnClickListener(v -> setMode(true, ExtensionMode.NONE));
        nightButton.setOnClickListener(v -> setMode(false, ExtensionMode.NIGHT));
        portraitButton.setOnClickListener(v -> setMode(false, ExtensionMode.BOKEH));
        hdrButton.setOnClickListener(v -> setMode(false, ExtensionMode.HDR));
        flashButton.setOnClickListener(v -> toggleFlash());
        timerButton.setOnClickListener(v -> { if (!isBusy()) { timerSeconds=timerSeconds==0?3:timerSeconds==3?10:0; updateButtons(); } });
        settingsButton.setOnClickListener(v -> showSettings());
        galleryButton.setOnClickListener(v -> openGallery());
        lensButton.setOnClickListener(v -> {
            if (isBusy() || provider == null) return;
            try {
                if (!provider.hasCamera(selector(!usingFront))) { message("Kamera tersebut tidak tersedia di HP ini."); return; }
                usingFront = !usingFront; activeExtension=ExtensionMode.NONE; bindCamera();
            } catch (Exception ex) { showError("Tidak bisa mengganti kamera", ex); }
        });
        captureButton.setOnClickListener(v -> {
            if (countdown) { cancelTimer(); message("Timer dibatalkan."); return; }
            if (!hasPermission(Manifest.permission.CAMERA)) { requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISSION_CAMERA); return; }
            if (recording != null) { recording.stop(); waitingForRecording = true; updateButtons(); return; }
            if (isBusy()) return;
            if (Build.VERSION.SDK_INT <= 28 && !hasPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)) requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, PERMISSION_STORAGE);
            else if (videoMode && !hasPermission(Manifest.permission.RECORD_AUDIO)) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMISSION_AUDIO);
            else performCapture();
        });
        updateButtons();
    }
    private int dp(int n) { return (int)(n * getResources().getDisplayMetrics().density + .5f); }
    private GradientDrawable shape(int color, int radius, int stroke, int strokeColor) {
        GradientDrawable d=new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); if(stroke>0) d.setStroke(dp(stroke),strokeColor); return d;
    }
    private TextView label(String text,int size) { TextView t=new TextView(this); t.setText(text); t.setTextSize(size); t.setTextColor(Color.WHITE); return t; }
    private TextView chip(String text,int size) { TextView t=label(text,size); t.setGravity(Gravity.CENTER); t.setPadding(dp(13),dp(10),dp(13),dp(10)); t.setClickable(true); t.setFocusable(true); t.setContentDescription(text.replace("\n", " ")); return t; }
    private TextView tool(String text) { TextView t=chip(text,13); t.setGravity(Gravity.CENTER); return t; }
    private boolean isBusy() { return recording != null || waitingForRecording || savingPhoto || countdown; }
    private void updateButtons() {
        int selected=Color.WHITE, unselected=0xff9b9b9f;
        photoButton.setTextColor(!videoMode && activeExtension==ExtensionMode.NONE?selected:unselected);
        videoButton.setTextColor(videoMode?selected:unselected);
        nightButton.setTextColor(!videoMode && activeExtension==ExtensionMode.NIGHT?selected:unselected);
        portraitButton.setTextColor(!videoMode && activeExtension==ExtensionMode.BOKEH?selected:unselected);
        hdrButton.setTextColor(!videoMode && activeExtension==ExtensionMode.HDR?selected:unselected);
        for(TextView mode : new TextView[]{photoButton,videoButton,nightButton,portraitButton,hdrButton}) mode.setEnabled(!isBusy());
        captureButton.setText(countdown ? String.valueOf(timerLeft) : waitingForRecording ? "…" : recording!=null ? "■" : "");
        int fill = recording!=null || videoMode ? 0xffe33c3c : Color.WHITE;
        captureButton.setBackground(shape(fill, 50, 4, Color.WHITE));
        captureButton.setEnabled(!waitingForRecording && !savingPhoto);
        lensButton.setEnabled(!isBusy()); timerButton.setEnabled(!isBusy() && !videoMode); settingsButton.setEnabled(!isBusy());
        timerButton.setAlpha(videoMode ? .4f : 1f);
        timerButton.setText("◷\nTimer: " + (timerSeconds==0?"Mati":timerSeconds+" dtk"));
        settingsButton.setText("⚙\n"+(prefer4k?"4K Otomatis":"Full HD"));
        flashButton.setText("⚡\nFlash: "+(flashMode==ImageCapture.FLASH_MODE_ON?"Nyala":flashMode==ImageCapture.FLASH_MODE_AUTO?"Auto":"Mati"));
    }
    private void setZoomRatio(float ratio) {
        if(camera==null || camera.getCameraInfo().getZoomState().getValue()==null) return;
        androidx.camera.core.ZoomState state=camera.getCameraInfo().getZoomState().getValue();
        if(ratio<state.getMinZoomRatio() || ratio>state.getMaxZoomRatio()) { message("Zoom " + ratio + "× tidak didukung kamera ini."); return; }
        camera.getCameraControl().setZoomRatio(ratio);
    }
    private void setMode(boolean video,int ext) {
        if(isBusy() || provider==null) return;
        if(ext!=ExtensionMode.NONE && (extensions==null || !extensions.isExtensionAvailable(selector(usingFront),ext))) {
            message("Mode ini tidak tersedia pada kamera HP ini."); return;
        }
        videoMode=video; activeExtension=ext;
        if(videoMode && flashMode==ImageCapture.FLASH_MODE_AUTO) flashMode=ImageCapture.FLASH_MODE_OFF;
        bindCamera();
    }
    private void toggleFlash() {
        if(camera==null || !camera.getCameraInfo().hasFlashUnit()) { message("Lampu flash tidak tersedia pada kamera ini."); return; }
        if(videoMode) {
            flashMode=flashMode==ImageCapture.FLASH_MODE_ON ? ImageCapture.FLASH_MODE_OFF : ImageCapture.FLASH_MODE_ON;
            camera.getCameraControl().enableTorch(flashMode==ImageCapture.FLASH_MODE_ON);
        } else {
            flashMode=flashMode==ImageCapture.FLASH_MODE_OFF?ImageCapture.FLASH_MODE_AUTO:flashMode==ImageCapture.FLASH_MODE_AUTO?ImageCapture.FLASH_MODE_ON:ImageCapture.FLASH_MODE_OFF;
            if(imageCapture!=null) imageCapture.setFlashMode(flashMode);
        }
        updateButtons();
    }
    private void showSettings() {
        if(isBusy()) return;
        new AlertDialog.Builder(this).setTitle("Kualitas video")
          .setSingleChoiceItems(new String[]{"4K otomatis (jika didukung)", "Full HD (jika didukung)"},prefer4k?0:1,(dialog,which)->{
              prefer4k=which==0; getPreferences(MODE_PRIVATE).edit().putBoolean("prefer4k",prefer4k).apply(); dialog.dismiss(); updateButtons(); if(videoMode) bindCamera();
          }).setNegativeButton("Batal",null).show();
    }
    private void openGallery() {
        try { Intent intent=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY); startActivity(intent); }
        catch (Exception e) { try { Intent intent=new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","video/*"}); startActivity(intent); } catch(Exception ignored) { message("Aplikasi galeri tidak ditemukan."); } }
    }
    private void cancelTimer() { if(timerTask!=null) handler.removeCallbacks(timerTask); countdown=false; timerLeft=0; updateButtons(); }
    private CameraSelector selector(boolean front) { return front ? CameraSelector.DEFAULT_FRONT_CAMERA : CameraSelector.DEFAULT_BACK_CAMERA; }
    private void startProvider() {
        ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            try {
                provider = future.get(); bindCamera();
                ListenableFuture<ExtensionsManager> extFuture = ExtensionsManager.getInstanceAsync(this, provider);
                extFuture.addListener(() -> { try { extensions=extFuture.get(); } catch(Exception e) { Log.w(TAG,"Camera extensions unavailable",e); } }, ContextCompat.getMainExecutor(this));
            }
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
            CameraSelector selected=selector(usingFront);
            if (!videoMode && activeExtension!=ExtensionMode.NONE) {
                if (extensions==null || !extensions.isExtensionAvailable(selected,activeExtension)) { activeExtension=ExtensionMode.NONE; message("Mode ini tidak tersedia di kamera ini."); }
                else selected=extensions.getExtensionEnabledCameraSelector(selected,activeExtension);
            }
            if (videoMode) {
                QualitySelector quality = QualitySelector.fromOrderedList(
                        prefer4k ? Arrays.asList(Quality.UHD, Quality.FHD, Quality.HD, Quality.SD) : Arrays.asList(Quality.FHD, Quality.HD, Quality.SD),
                        FallbackStrategy.lowerQualityOrHigherThan(Quality.SD));
                Recorder recorder = new Recorder.Builder().setQualitySelector(quality).build();
                videoCapture = VideoCapture.withOutput(recorder);
                camera = provider.bindToLifecycle(this, selected, preview, videoCapture);
            } else {
                imageCapture = new ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY).build();
                camera = provider.bindToLifecycle(this, selected, preview, imageCapture);
            }
            Camera boundCamera = camera;
            boundCamera.getCameraInfo().getZoomState().observe(this, z -> {
                if (camera != boundCamera || z == null) return;
                zoom.setEnabled(z.getMaxZoomRatio() > z.getMinZoomRatio());
                if (!zoom.isPressed()) zoom.setProgress(Math.round(z.getLinearZoom() * 1000));
                zoomLabel.setText(String.format(Locale.US, "Zoom %.1f×  ·  maks %.1f×", z.getZoomRatio(), z.getMaxZoomRatio()));
            });
            if(activeExtension==ExtensionMode.NONE) configureSupportedProcessing(boundCamera);
            if(imageCapture!=null && boundCamera.getCameraInfo().hasFlashUnit()) imageCapture.setFlashMode(flashMode);
            if(videoMode && boundCamera.getCameraInfo().hasFlashUnit() && flashMode==ImageCapture.FLASH_MODE_ON) boundCamera.getCameraControl().enableTorch(true);
            status.setText(videoMode ? (prefer4k?"Video · prioritas 4K":"Video · prioritas Full HD") : "Ketuk layar untuk fokus");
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
    private void performCapture() {
        if(videoMode) { startVideo(); return; }
        if(imageCapture==null) { message("Kamera belum siap."); return; }
        if(timerSeconds==0) { takePhoto(); return; }
        countdown=true; timerLeft=timerSeconds; updateButtons();
        timerTask=new Runnable() { @Override public void run() {
            if(!countdown) return;
            timerLeft--;
            if(timerLeft<=0) { countdown=false; timerTask=null; takePhoto(); }
            else { updateButtons(); handler.postDelayed(this,1000); }
        }};
        handler.postDelayed(timerTask,1000);
    }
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
                    status.setText(prefer4k?"Video · prioritas 4K":"Video · prioritas Full HD");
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
        if (countdown) cancelTimer();
        if (recording != null) { recording.stop(); waitingForRecording = true; updateButtons(); }
        super.onStop();
    }
    private void message(String value) { Toast.makeText(this, value, Toast.LENGTH_LONG).show(); }
    private void showError(String value, Exception ex) { Log.e(TAG, value, ex); status.setText(value); message(value + "."); }
}
