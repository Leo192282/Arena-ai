package com.example.aimline;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(32, 48, 32, 32);
        layout.setGravity(Gravity.CENTER);
        TextView description = new TextView(this);
        description.setText("Garis bantu manual\n\nIzinkan tampilan di atas aplikasi lain, lalu tekan Mulai. Geser kedua titik untuk mengatur garis. Tekan tombol X mengambang untuk menutup.");
        description.setTextSize(18);
        layout.addView(description);
        Button permission = new Button(this);
        permission.setText("1. Izinkan overlay");
        permission.setOnClickListener(v -> {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) {
                Toast.makeText(this, "Buka izin tampilan di atas aplikasi lain di pengaturan perangkat.", Toast.LENGTH_LONG).show();
            }
        });
        layout.addView(permission);
        Button start = new Button(this);
        start.setText("2. Mulai garis");
        start.setOnClickListener(v -> {
            if (!Settings.canDrawOverlays(this)) {
                Toast.makeText(this, "Aktifkan izin overlay terlebih dahulu.", Toast.LENGTH_LONG).show();
                return;
            }
            try {
                startForegroundService(new Intent(this, LineService.class));
                moveTaskToBack(true);
            } catch (RuntimeException e) {
                Toast.makeText(this, "Tidak bisa memulai overlay: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
        layout.addView(start);
        Button stop = new Button(this);
        stop.setText("Hentikan garis");
        stop.setOnClickListener(v -> stopService(new Intent(this, LineService.class)));
        layout.addView(stop);
        setContentView(layout);
    }
}
