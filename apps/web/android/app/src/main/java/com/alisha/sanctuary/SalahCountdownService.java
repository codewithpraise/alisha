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
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.text.DateFormat;
import java.util.Date;
import org.json.JSONObject;

public class SalahCountdownService extends Service {
    public static final String CHANNEL_ID = "alisha_live_salah";
    public static final int NOTIF_ID = 4201;

    // Battery-friendly: refresh progress bar gently every 5 min; OS Chronometer ticks every 1s with 0 CPU wakeups!
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            updateNotification();
            handler.postDelayed(this, 300_000L);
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
        } catch (Exception ignored) {
            try {
                ctx.startService(i);
            } catch (Exception ignored2) {}
        }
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
            // Fallback so timer still shows cleanly in notification shade even if FGS start was restricted
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_ID, n);
            return START_NOT_STICKY;
        }
        handler.removeCallbacks(ticker);
        handler.postDelayed(ticker, 300_000L);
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
                "Live Salah Timer",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Ongoing Clock-Timer Salah countdown strictly in your notification center.");
            ch.setShowBadge(false);
            ch.enableVibration(false);
            ch.setSound(null, null);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void updateNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIF_ID, buildNotification());
        // Stop periodic wakeups once current window expires or user is excused (syncState restarts it!)
        JSONObject state = SalahPrefs.loadState(this);
        if (state != null) {
            boolean excused = state.optBoolean("excused", false);
            long targetEnd = state.optLong("targetEndMs", 0L);
            if (excused || targetEnd <= System.currentTimeMillis()) {
                handler.removeCallbacks(ticker);
            }
        }
    }

    private Notification buildNotification() {
        JSONObject state = SalahPrefs.loadState(this);
        String headline = "Salah Active";
        String shortBadge = "Salah";
        String loc = "";
        String nextP = "";
        long targetEnd = 0;
        long windowStart = 0;
        long nextPrayerTimeMs = 0;
        String currentPrayer = null;
        String severity = "calm";
        int qazaCount = 0;
        boolean excused = false;
        String excusedLabel = "Hayd";

        if (state != null) {
            headline = state.optString("headline", headline);
            shortBadge = state.optString("shortBadge", shortBadge);
            loc = state.optString("locationLabel", "");
            nextP = state.optString("nextPrayer", "");
            qazaCount = state.optInt("qazaCount", 0);
            targetEnd = state.optLong("targetEndMs", 0);
            windowStart = state.optLong("windowStartMs", 0);
            nextPrayerTimeMs = state.optLong("nextPrayerTimeMs", 0);
            severity = state.optString("severity", "calm");
            excused = state.optBoolean("excused", false) || headline.toLowerCase().contains("excused");
            excusedLabel = state.optString("excusedLabel", "Hayd");
            if (!state.isNull("currentPrayer")) currentPrayer = state.optString("currentPrayer", null);
        }

        long now = System.currentTimeMillis();
        int maxProgress = 1000;
        int curProgress = 0;
        if (!excused && targetEnd > windowStart && targetEnd > now) {
            curProgress = (int) Math.min(maxProgress, Math.max(0, ((now - windowStart) * 1000L) / (targetEnd - windowStart)));
        }

        int accentColor = Color.parseColor("#C99B3B");
        if (excused || "preferred".equals(severity)) accentColor = Color.parseColor("#48A87B");
        else if ("forbidden".equals(severity)) accentColor = Color.parseColor("#DC534E");
        else if ("makruh".equals(severity) || "warning".equals(severity)) accentColor = Color.parseColor("#E09A34");

        String compactSub;
        String footer;
        String endClockStr = "";
        if (targetEnd > 0) {
            endClockStr = "Ends " + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(targetEnd));
        }

        if (excused) {
            compactSub = "Excused (" + excusedLabel + ") · Dhikr & Duas rewarded";
            footer = "Salah paused with zero Qaza owed" + (nextP.isEmpty() ? "" : " · Next window: " + nextP);
        } else {
            String nextPart = nextP.isEmpty() ? "" : "Next: " + nextP;
            if (nextPrayerTimeMs > 0 && !nextP.isEmpty()) {
                nextPart += " (" + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(nextPrayerTimeMs)) + ")";
            }
            compactSub = nextPart.isEmpty() ? loc : nextPart;
            if (qazaCount > 0) {
                footer = (nextPart.isEmpty() ? "" : nextPart + " · ") + qazaCount + " Qaza" + (loc.isEmpty() ? "" : " · " + loc);
            } else {
                footer = (nextPart.isEmpty() ? "" : nextPart) + (loc.isEmpty() ? "" : (nextPart.isEmpty() ? "" : " · ") + loc);
            }
        }

        // Convert epoch deadline to monotonic elapsedRealtime() base required by Android Chronometer
        long chronoBase = SystemClock.elapsedRealtime() + Math.max(0L, targetEnd - now);
        boolean showChrono = !excused && targetEnd > now;

        // Compact phone Clock-Timer style view
        RemoteViews compactView = new RemoteViews(getPackageName(), R.layout.notif_salah_timer);
        compactView.setTextViewText(R.id.notif_salah_title, excused ? ("Excused · " + excusedLabel) : headline);
        compactView.setTextViewText(R.id.notif_salah_sub, compactSub);
        compactView.setTextColor(R.id.notif_salah_chronometer, accentColor);
        if (showChrono) {
            compactView.setViewVisibility(R.id.notif_salah_chronometer, View.VISIBLE);
            compactView.setViewVisibility(R.id.notif_salah_excused_badge, View.GONE);
            compactView.setViewVisibility(R.id.notif_salah_progress, View.VISIBLE);
            compactView.setChronometer(R.id.notif_salah_chronometer, chronoBase, null, true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                compactView.setChronometerCountDown(R.id.notif_salah_chronometer, true);
            }
            compactView.setProgressBar(R.id.notif_salah_progress, maxProgress, curProgress, false);
        } else {
            compactView.setViewVisibility(R.id.notif_salah_chronometer, View.GONE);
            compactView.setViewVisibility(R.id.notif_salah_excused_badge, View.VISIBLE);
            compactView.setViewVisibility(R.id.notif_salah_progress, View.GONE);
        }

        // Expanded phone Clock-Timer style view
        RemoteViews bigView = new RemoteViews(getPackageName(), R.layout.notif_salah_timer_expanded);
        bigView.setTextViewText(R.id.notif_big_badge, excused ? ("EXCUSED · " + excusedLabel.toUpperCase()) : shortBadge.toUpperCase());
        bigView.setTextColor(R.id.notif_big_badge, accentColor);
        bigView.setTextViewText(R.id.notif_big_end_time, excused ? "Zero Qaza" : endClockStr);
        bigView.setTextViewText(R.id.notif_big_footer, footer);
        if (showChrono) {
            bigView.setViewVisibility(R.id.notif_big_chronometer, View.VISIBLE);
            bigView.setViewVisibility(R.id.notif_big_remaining_label, View.VISIBLE);
            bigView.setViewVisibility(R.id.notif_big_excused_text, View.GONE);
            bigView.setViewVisibility(R.id.notif_big_progress, View.VISIBLE);
            bigView.setChronometer(R.id.notif_big_chronometer, chronoBase, null, true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                bigView.setChronometerCountDown(R.id.notif_big_chronometer, true);
            }
            bigView.setProgressBar(R.id.notif_big_progress, maxProgress, curProgress, false);
        } else {
            bigView.setViewVisibility(R.id.notif_big_chronometer, View.GONE);
            bigView.setViewVisibility(R.id.notif_big_remaining_label, View.GONE);
            bigView.setViewVisibility(R.id.notif_big_excused_text, View.VISIBLE);
            bigView.setViewVisibility(R.id.notif_big_progress, View.GONE);
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.putExtra("alisha_route", excused ? "/purity/" : "/salah/");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            10,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_alisha)
            .setContentTitle(excused ? ("Excused · " + excusedLabel) : headline)
            .setContentText(compactSub)
            .setColor(accentColor)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(compactView)
            .setCustomBigContentView(bigView)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(contentPi)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH);

        if (!excused && currentPrayer != null && !currentPrayer.isEmpty()) {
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
