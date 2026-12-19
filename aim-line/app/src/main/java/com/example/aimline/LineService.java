package com.example.aimline;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;

public final class LineService extends Service {
    private final List<View> windows = new ArrayList<>();
    private WindowManager wm;
    private LineView line;
    private WindowManager.LayoutParams firstParams, secondParams;
    private int handleSize;

    @Override public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("line", "Garis bantu", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification = new Notification.Builder(this, "line")
                .setContentTitle("Garis bantu aktif").setContentText("Buka aplikasi untuk menghentikan garis")
                .setSmallIcon(android.R.drawable.ic_menu_compass).setContentIntent(open).setOngoing(true).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, notification);
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        if (!Settings.canDrawOverlays(this)) { stopSelf(); return; }
        try { showOverlay(); }
        catch (RuntimeException e) {
            Toast.makeText(this, "Gagal menampilkan garis: " + e.getMessage(), Toast.LENGTH_LONG).show();
            removeWindows();
            stopSelf();
        }
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private WindowManager.LayoutParams params(int width, int height, int flags) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(width, height,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }
    private void add(View view, WindowManager.LayoutParams p) {
        wm.addView(view, p);
        windows.add(view);
    }
    @SuppressWarnings("deprecation") private void showOverlay() {
        Point screen = new Point();
        wm.getDefaultDisplay().getRealSize(screen);
        handleSize = dp(48);
        line = new LineView();
        WindowManager.LayoutParams lp = params(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE |
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
        lp.alpha = 0.75f;
        add(line, lp);
        firstParams = params(handleSize, handleSize, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN);
        secondParams = params(handleSize, handleSize, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN);
        firstParams.x = screen.x / 3 - handleSize / 2; firstParams.y = screen.y / 2 - handleSize / 2;
        secondParams.x = 2 * screen.x / 3 - handleSize / 2; secondParams.y = screen.y / 2 - handleSize / 2;
        add(makeHandle("1", firstParams), firstParams);
        add(makeHandle("2", secondParams), secondParams);
        TextView close = makeCircle("X", Color.rgb(160, 30, 30));
        close.setContentDescription("Tutup garis bantu");
        close.setOnClickListener(v -> stopSelf());
        WindowManager.LayoutParams cp = params(handleSize, handleSize, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN);
        cp.x = Math.max(0, screen.x - handleSize - dp(12)); cp.y = dp(48);
        add(close, cp);
        updateLine();
    }
    private TextView makeCircle(String text, int color) {
        TextView view = new TextView(this);
        view.setText(text); view.setTextColor(Color.WHITE); view.setTextSize(18); view.setGravity(Gravity.CENTER);
        GradientDrawable background = new GradientDrawable();
        background.setShape(GradientDrawable.OVAL); background.setColor(color); background.setStroke(dp(2), Color.WHITE);
        view.setBackground(background);
        return view;
    }
    private View makeHandle(String label, WindowManager.LayoutParams p) {
        TextView view = makeCircle(label, Color.argb(220, 0, 100, 190));
        view.setContentDescription("Geser titik " + label);
        view.setOnTouchListener(new View.OnTouchListener() {
            float startX, startY; int initialX, initialY;
            @Override public boolean onTouch(View v, MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                    startX = e.getRawX(); startY = e.getRawY(); initialX = p.x; initialY = p.y; return true;
                }
                if (e.getActionMasked() == MotionEvent.ACTION_MOVE) {
                    p.x = initialX + Math.round(e.getRawX() - startX); p.y = initialY + Math.round(e.getRawY() - startY);
                    try { wm.updateViewLayout(v, p); updateLine(); } catch (IllegalArgumentException ignored) { stopSelf(); }
                    return true;
                }
                return e.getActionMasked() == MotionEvent.ACTION_UP || e.getActionMasked() == MotionEvent.ACTION_CANCEL;
            }
        });
        return view;
    }
    private void updateLine() {
        if (line == null || firstParams == null || secondParams == null) return;
        line.x1 = firstParams.x + handleSize / 2f; line.y1 = firstParams.y + handleSize / 2f;
        line.x2 = secondParams.x + handleSize / 2f; line.y2 = secondParams.y + handleSize / 2f;
        line.invalidate();
    }
    private final class LineView extends View {
        float x1, y1, x2, y2;
        final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        LineView() { super(LineService.this); paint.setColor(Color.YELLOW); paint.setStrokeWidth(dp(3)); }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float dx = x2 - x1, dy = y2 - y1;
            float length = (float) Math.hypot(dx, dy);
            if (length < 1f) return;
            float extent = (float) Math.hypot(getWidth(), getHeight()) * 2f;
            canvas.drawLine(x1, y1, x1 + dx / length * extent, y1 + dy / length * extent, paint);
        }
    }
    private void removeWindows() {
        for (int i = windows.size() - 1; i >= 0; i--) {
            try { wm.removeViewImmediate(windows.get(i)); } catch (RuntimeException ignored) { }
        }
        windows.clear();
    }
    @Override public void onDestroy() { removeWindows(); super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
