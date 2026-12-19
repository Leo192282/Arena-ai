package com.example.asisten;

import android.app.AppOpsManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.PixelFormat;
import android.graphics.Color;
import android.os.Build;
import android.os.IBinder;
import android.os.Process;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public final class BubbleService extends Service {
    private WindowManager manager;
    private LinearLayout overlay;
    private TextView result;
    @Override public void onCreate() {
        super.onCreate();
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("assistant", "Asisten melayang", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification=new Notification.Builder(this,"assistant").setContentTitle("Asisten melayang aktif").setContentText("Ketuk untuk membuka asisten").setSmallIcon(android.R.drawable.ic_menu_help).setContentIntent(open).setOngoing(true).build();
        if(Build.VERSION.SDK_INT>=34) startForeground(1,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(1,notification);
        if (!Settings.canDrawOverlays(this)) { stopSelf(); return; }
        manager=(WindowManager)getSystemService(WINDOW_SERVICE);
        try { showBubble(); } catch (RuntimeException e) { Toast.makeText(this,"Tidak dapat menampilkan asisten: "+e.getMessage(),Toast.LENGTH_LONG).show(); stopSelf(); }
    }
    private void showBubble() {
        overlay=new LinearLayout(this); overlay.setOrientation(LinearLayout.VERTICAL); overlay.setPadding(8,8,8,8); overlay.setBackgroundColor(Color.rgb(28,39,56));
        Button toggle=new Button(this); toggle.setText("Asisten ▾"); overlay.addView(toggle);
        LinearLayout panel=new LinearLayout(this); panel.setOrientation(LinearLayout.VERTICAL); panel.setVisibility(View.GONE); overlay.addView(panel);
        Button current=new Button(this); current.setText("Aplikasi aktif"); panel.addView(current);
        result=new TextView(this); result.setTextColor(Color.WHITE); result.setText("Tekan untuk memeriksa."); result.setMaxWidth((int)(220*getResources().getDisplayMetrics().density)); panel.addView(result);
        Button chess=new Button(this); chess.setText("Buka catur"); panel.addView(chess);
        Button close=new Button(this); close.setText("Tutup"); panel.addView(close);
        toggle.setOnClickListener(v -> panel.setVisibility(panel.getVisibility()==View.VISIBLE ? View.GONE : View.VISIBLE));
        current.setOnClickListener(v -> result.setText(currentApp()));
        chess.setOnClickListener(v -> { Intent i=new Intent(this,MainActivity.class); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); panel.setVisibility(View.GONE); });
        close.setOnClickListener(v -> stopSelf());
        WindowManager.LayoutParams p=new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);
        p.gravity=Gravity.TOP|Gravity.END; p.y=(int)(100*getResources().getDisplayMetrics().density);
        manager.addView(overlay,p);
    }
    @SuppressWarnings("deprecation") private String currentApp() {
        AppOpsManager ops=(AppOpsManager)getSystemService(Context.APP_OPS_SERVICE);
        int allowed=ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,Process.myUid(),getPackageName());
        if(allowed!=AppOpsManager.MODE_ALLOWED) return "Izin akses penggunaan belum diaktifkan. Buka pengaturan melalui aplikasi.";
        try {
            long now=System.currentTimeMillis();
            UsageStatsManager stats=(UsageStatsManager)getSystemService(Context.USAGE_STATS_SERVICE);
            UsageEvents events=stats.queryEvents(now-120000,now);
            UsageEvents.Event event=new UsageEvents.Event(); String latest=null; long timestamp=0;
            while(events.hasNextEvent()) {
                events.getNextEvent(event);
                if(event.getEventType()==UsageEvents.Event.MOVE_TO_FOREGROUND && event.getTimeStamp()>=timestamp) { latest=event.getPackageName(); timestamp=event.getTimeStamp(); }
            }
            if(latest==null) return "Tidak ada aktivitas terbaru yang dapat dipastikan. Buka aplikasi lagi, lalu coba.";
            return "Aplikasi terakhir terlihat aktif: " + latest + "\nData bisa terlambat; ini bukan pembacaan isi layar.";
        } catch (RuntimeException e) { return "Gagal membaca akses penggunaan: " + e.getMessage(); }
    }
    @Override public void onDestroy() { if(overlay!=null && manager!=null) { try { manager.removeViewImmediate(overlay); } catch(RuntimeException ignored) { } } super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
