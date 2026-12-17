package com.boubou.mabel;

import android.app.*;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.view.*;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;

public class BubbleService extends Service {
    private WindowManager wm;
    private TextView bubble;
    private LinearLayout panel;
    private WebView web;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("bulle", "Bulle", NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this, "bulle");
        } else n = new Notification.Builder(this);
        PendingIntent stop = PendingIntent.getService(this, 0,
            new Intent(this, BubbleService.class).setAction("STOP"), PendingIntent.FLAG_IMMUTABLE);
        startForeground(1, n.setSmallIcon(getApplicationInfo().icon)
            .setContentTitle("BOUBOU MABEL").setContentText("Toucher pour retirer la bulle")
            .setContentIntent(stop).build());
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        addBubble();
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        if (i != null && "STOP".equals(i.getAction())) stopSelf();
        return START_NOT_STICKY;
    }

    private int px(int dp) { return Math.round(dp * getResources().getDisplayMetrics().density); }

    private WindowManager.LayoutParams params(int w, int h, int flags) {
        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, type, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.START;
        return p;
    }

    private void addBubble() {
        bubble = new TextView(this);
        bubble.setText("BM");
        bubble.setTextSize(18);
        bubble.setGravity(Gravity.CENTER);
        bubble.setTextColor(Color.parseColor("#050d20"));
        GradientDrawable round = new GradientDrawable();
        round.setShape(GradientDrawable.OVAL);
        round.setColor(Color.parseColor("#d4af37"));
        bubble.setBackground(round);
        final WindowManager.LayoutParams p = params(px(58), px(58), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        p.x = px(8); p.y = px(160);
        bubble.setOnTouchListener(new View.OnTouchListener() {
            float x, y; int startX, startY; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                if (e.getAction() == MotionEvent.ACTION_DOWN) {
                    x = e.getRawX(); y = e.getRawY(); startX = p.x; startY = p.y; moved = false;
                } else if (e.getAction() == MotionEvent.ACTION_MOVE) {
                    float dx = e.getRawX() - x, dy = e.getRawY() - y;
                    if (Math.abs(dx) > px(8) || Math.abs(dy) > px(8)) moved = true;
                    if (moved) { p.x = startX + (int) dx; p.y = startY + (int) dy; wm.updateViewLayout(bubble, p); }
                } else if (e.getAction() == MotionEvent.ACTION_UP && !moved) toggle();
                return true;
            }
        });
        wm.addView(bubble, p);
    }

    private void toggle() {
        if (panel != null && panel.getParent() != null) { wm.removeView(panel); return; }
        if (panel == null) {
            panel = new LinearLayout(this);
            panel.setOrientation(LinearLayout.VERTICAL);
            TextView close = new TextView(this);
            close.setText("✕ Fermer");
            close.setTextColor(Color.WHITE);
            close.setBackgroundColor(Color.parseColor("#13234a"));
            close.setPadding(px(12), px(10), px(12), px(10));
            close.setOnClickListener(v -> toggle());
            web = new WebView(this);
            web.getSettings().setJavaScriptEnabled(true);
            web.getSettings().setDomStorageEnabled(true);
            web.getSettings().setAllowFileAccess(true);
            web.getSettings().setMediaPlaybackRequiresUserGesture(false);
            web.setWebViewClient(new WebViewClient());
            web.loadUrl("file:///android_asset/public/bubble/chat.html");
            panel.addView(close);
            panel.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        }
        int screen = getResources().getDisplayMetrics().heightPixels;
        WindowManager.LayoutParams p = params(-1, (int) (screen * 0.6), WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL);
        p.gravity = Gravity.BOTTOM;
        p.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        wm.addView(panel, p);
    }

    @Override public void onDestroy() {
        if (panel != null && panel.getParent() != null) wm.removeView(panel);
        if (bubble != null) wm.removeView(bubble);
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
