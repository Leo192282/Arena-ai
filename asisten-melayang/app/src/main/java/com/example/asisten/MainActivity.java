package com.example.asisten;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.graphics.Color;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private final char[][] squares = new char[8][8];
    private final Button[][] cells = new Button[8][8];
    private final char[] pieces = {'.','K','Q','R','B','N','P','k','q','r','b','n','p'};
    private final String[] labels = {"Kosong","♔","♕","♖","♗","♘","♙","♚","♛","♜","♝","♞","♟"};
    private int selected = 6;
    private boolean white = true;
    private TextView output, selectedLabel;
    private Button side;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView scroll = new ScrollView(this); LinearLayout main = new LinearLayout(this); main.setPadding(12,20,12,20); main.setOrientation(LinearLayout.VERTICAL); scroll.addView(main); setContentView(scroll);
        TextView title = new TextView(this); title.setText("Asisten Melayang · Catur"); title.setTextSize(23); main.addView(title);
        TextView desc = new TextView(this); desc.setText("Pilih bidak, lalu ketuk petak untuk menyusun papan. Putih di bawah. Tidak membaca layar otomatis."); main.addView(desc);
        LinearLayout controls = row(main);
        addButton(controls,"Izin overlay", () -> openSettings(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))));
        addButton(controls,"Izin aplikasi aktif", () -> openSettings(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)));
        LinearLayout service = row(main);
        addButton(service,"Mulai gelembung", () -> {
            if (!Settings.canDrawOverlays(this)) { toast("Aktifkan izin overlay dahulu."); return; }
            try { startForegroundService(new Intent(this, BubbleService.class)); } catch (RuntimeException e) { toast("Gagal memulai: " + e.getMessage()); }
        });
        addButton(service,"Tutup gelembung", () -> stopService(new Intent(this, BubbleService.class)));
        selectedLabel = new TextView(this); main.addView(selectedLabel);
        for (int group = 0; group < 2; group++) {
            LinearLayout palette = row(main);
            int start = group == 0 ? 0 : 7, end = group == 0 ? 7 : 13;
            for (int i=start; i<end; i++) { final int index=i; addButton(palette, labels[i], () -> { selected=index; updateSelected(); }); }
        }
        for (int r=0;r<8;r++) {
            LinearLayout line=row(main);
            for (int c=0;c<8;c++) {
                final int y=r,x=c; Button b=new Button(this); b.setPadding(0,0,0,0); b.setTextSize(21); b.setAllCaps(false);
                b.setBackgroundTintList(android.content.res.ColorStateList.valueOf((r+c)%2==0 ? Color.rgb(231,221,198) : Color.rgb(133,161,119)));
                line.addView(b,new LinearLayout.LayoutParams(0, dp(44),1)); cells[r][c]=b;
                b.setOnClickListener(v -> { squares[y][x]=pieces[selected]; refresh(); });
            }
        }
        LinearLayout actions=row(main);
        addButton(actions,"Posisi awal",this::reset);
        addButton(actions,"Kosongkan",() -> { for(int r=0;r<8;r++) for(int c=0;c<8;c++) squares[r][c]='.'; refresh(); });
        side=addButton(actions,"Giliran: putih",() -> { white=!white; side.setText(white?"Giliran: putih":"Giliran: hitam"); });
        Button analyze = new Button(this); analyze.setText("Sarankan langkah"); main.addView(analyze); analyze.setOnClickListener(v -> {
            try { output.setText(ChessAdvisor.advise(fen(),white)); } catch (RuntimeException e) { output.setText("Tidak dapat menganalisis: " + e.getMessage()); }
        });
        output=new TextView(this); output.setTextSize(16); output.setPadding(8,12,8,12); main.addView(output);
        reset(); updateSelected();
    }
    private int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
    private LinearLayout row(LinearLayout parent) { LinearLayout r=new LinearLayout(this); r.setOrientation(LinearLayout.HORIZONTAL); parent.addView(r); return r; }
    private Button addButton(LinearLayout row,String text,Runnable task) { Button b=new Button(this); b.setText(text); b.setAllCaps(false); b.setPadding(1,0,1,0); row.addView(b,new LinearLayout.LayoutParams(0,dp(48),1)); b.setOnClickListener(v->task.run()); return b; }
    private void toast(String s) { Toast.makeText(this,s,Toast.LENGTH_LONG).show(); }
    private void openSettings(Intent i) { try { startActivity(i); } catch (RuntimeException e) { toast("Buka izin ini melalui pengaturan perangkat."); } }
    private void updateSelected() { selectedLabel.setText("Pilihan: " + labels[selected]); }
    private void reset() { String[] a={"rnbqkbnr","pppppppp","........","........","........","........","PPPPPPPP","RNBQKBNR"}; for(int r=0;r<8;r++) squares[r]=a[r].toCharArray(); white=true; if(side!=null)side.setText("Giliran: putih"); refresh(); }
    private void refresh() { for(int r=0;r<8;r++) for(int c=0;c<8;c++) { String text=""; for(int k=1;k<pieces.length;k++) if(squares[r][c]==pieces[k]) text=labels[k]; cells[r][c].setText(text); } }
    private String fen() { StringBuilder b=new StringBuilder(); for(int r=0;r<8;r++) { int empty=0; for(int c=0;c<8;c++) { char p=squares[r][c]; if(p=='.') empty++; else { if(empty>0){b.append(empty);empty=0;} b.append(p); } } if(empty>0)b.append(empty); if(r<7)b.append('/'); } return b.toString(); }
}
