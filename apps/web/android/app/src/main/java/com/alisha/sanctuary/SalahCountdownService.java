package com.alisha.sanctuary;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONObject;

public class SalahCountdownService extends Service {
    public static final String CHANNEL_ID = "alisha_live_salah";
    public static final int NOTIF_ID = 4201;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            updateNotification();
            handler.postDelayed(this, 30_000L);
        }
    };

    public static void startOrUpdate(Context ctx) {
        Intent i = new Intent(ctx, SalahCountdownService.class);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(ctx, i);
            } else {
                ctx.startService(i);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = buildNotification();
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(NOTIF_ID, n);
            }
        } catch (Exception ignored) {
            stopSelf();
            return START_NOT_STICKY;
        }
        handler.removeCallbacks(ticker);
        handler.postDelayed(ticker, 30_000L);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(ticker);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Live Salah Countdown",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Ongoing prayer window countdown and Makruh/Qaza status in your notification shade.");
            ch.setShowBadge(false);
            ch.enableVibration(false);
            ch.setSound(null, null);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void updateNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIF_ID, buildNotification());
    }

    private Notification buildNotification() {
        JSONObject state = SalahPrefs.loadState(this);
        String headline = "Salah Schedule Active";
        String sub = "Tap to open Alisha";
        long targetEnd = 0;
        long windowStart = 0;
        String currentPrayer = null;
        String severity = "calm";
        int qazaCount = 0;

        if (state != null) {
            headline = state.optString("headline", headline);
            String loc = state.optString("locationLabel", "");
            String nextP = state.optString("nextPrayer", "");
            qazaCount = state.optInt("qazaCount", 0);
            sub = loc + (nextP.isEmpty() ? "" : " · Next: " + nextP) + (qazaCount > 0 ? " · " + qazaCount + " Qaza" : "");
            targetEnd = state.optLong("targetEndMs", 0);
            windowStart = state.optLong("windowStartMs", 0);
            severity = state.optString("severity", "calm");
            if (!state.isNull("currentPrayer")) currentPrayer = state.optString("currentPrayer", null);
        }

        long now = System.currentTimeMillis();
        int maxProgress = 1000;
        int curProgress = 0;
        if (targetEnd > windowStart && targetEnd > now) {
            curProgress = (int) Math.min(maxProgress, Math.max(0, ((now - windowStart) * 1000L) / (targetEnd - windowStart)));
        }

        int accentColor = Color.parseColor("#D6AC5C");
        if ("forbidden".equals(severity)) accentColor = Color.parseColor("#E5625C");
        else if ("makruh".equals(severity) || "warning".equals(severity)) accentColor = Color.parseColor("#ECA844");
        else if ("preferred".equals(severity)) accentColor = Color.parseColor("#54B98A");

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            10,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_alisha)
            .setContentTitle(headline)
            .setContentText(sub)
            .setColor(accentColor)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(contentPi)
            .setProgress(maxProgress, curProgress, false)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS);

        if (targetEnd > now) {
            b.setWhen(targetEnd);
            b.setShowWhen(true);
            b.setUsesChronometer(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                b.setChronometerCountDown(true);
            }
        }

        if (currentPrayer != null && !currentPrayer.isEmpty()) {
            Intent markIntent = new Intent(this, SalahActionReceiver.class);
            markIntent.setAction(SalahActionReceiver.ACTION_MARK_PRAYED);
            markIntent.putExtra(SalahActionReceiver.EXTRA_KEY, currentPrayer);
            PendingIntent markPi = PendingIntent.getBroadcast(
                this,
                401,
                markIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            String cap = currentPrayer.substring(0, 1).toUpperCase() + currentPrayer.substring(1);
            b.addAction(0, "Mark " + cap + " Prayed", markPi);
        }

        return b.build();
    }
}
