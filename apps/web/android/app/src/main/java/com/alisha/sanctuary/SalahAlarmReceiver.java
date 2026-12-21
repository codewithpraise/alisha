package com.alisha.sanctuary;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class SalahAlarmReceiver extends BroadcastReceiver {
    public static final String CHANNEL_SALAH = "alisha_salah_alerts";
    public static final String CHANNEL_ADHKAR = "alisha_adhkar_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String sound = intent.getStringExtra("sound");
        String kind = intent.getStringExtra("kind");
        String url = intent.getStringExtra("url");
        String actionLabel = intent.getStringExtra("actionLabel");
        String prayerKey = intent.getStringExtra("prayerKey");
        int id = intent.getIntExtra("id", (int) (System.currentTimeMillis() & 0xffff));

        if (title == null) title = "أَلِيشَا · Salah";
        if (body == null) body = "";
        if (kind == null) kind = "entry";
        if (url == null || url.isEmpty()) url = "/salah";

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        boolean isAdhkar = "adhkar".equals(kind) || "tahajjud".equals(kind);
        String channelId = isAdhkar ? CHANNEL_ADHKAR : CHANNEL_SALAH;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel salahCh = new NotificationChannel(
                CHANNEL_SALAH,
                "Salah & Cutoff Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            salahCh.setDescription("All 5 obligatory prayer entries, Witr, 10-minute cut-off warnings, and Makruh/forbidden notices.");
            salahCh.enableVibration(true);
            nm.createNotificationChannel(salahCh);

            NotificationChannel adhkarCh = new NotificationChannel(
                CHANNEL_ADHKAR,
                "Daily Adhkar Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            adhkarCh.setDescription("Morning, Evening, Post-Salah, Midday Istighfar, Friday Al-Kahf, Sleep Al-Mulk, and Tahajjud reminders.");
            adhkarCh.enableVibration(true);
            nm.createNotificationChannel(adhkarCh);
        }

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("alisha_route", url);
        PendingIntent pi = PendingIntent.getActivity(
            context,
            id,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int accent = isAdhkar ? Color.parseColor("#54B98A") :
            ("makruh".equals(kind) ? Color.parseColor("#E5625C") :
            ("warning".equals(kind) ? Color.parseColor("#ECA844") : Color.parseColor("#D6AC5C")));

        NotificationCompat.Builder b = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_alisha)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setColor(accent)
            .setAutoCancel(true)
            .setPriority(isAdhkar ? NotificationCompat.PRIORITY_DEFAULT : NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pi);

        // One-tap Mark Prayed button for obligatory prayer entry alerts
        if (prayerKey != null && !prayerKey.isEmpty() && "entry".equals(kind)) {
            Intent mark = new Intent(context, SalahActionReceiver.class);
            mark.setAction(SalahActionReceiver.ACTION_MARK_PRAYED);
            mark.putExtra(SalahActionReceiver.EXTRA_KEY, prayerKey);
            PendingIntent markPi = PendingIntent.getBroadcast(
                context,
                id + 5000,
                mark,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            b.addAction(0, actionLabel != null && !actionLabel.isEmpty() ? actionLabel : "Mark Prayed", markPi);
        } else if (actionLabel != null && !actionLabel.isEmpty()) {
            b.addAction(0, actionLabel, pi);
        }

        if ("silent".equals(sound)) {
            b.setSilent(true);
        } else if ("vibrate".equals(sound)) {
            b.setDefaults(NotificationCompat.DEFAULT_VIBRATE);
        } else {
            b.setDefaults(NotificationCompat.DEFAULT_ALL);
        }

        nm.notify(id, b.build());
        SalahBridgePlugin.refreshAllWidgets(context);
        if (SalahPrefs.isLiveEnabled(context)) {
            SalahCountdownService.startOrUpdate(context);
        }
    }
}
