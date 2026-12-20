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
    public static final String CHANNEL_ALERTS = "alisha_salah_alerts";

    @Override
    public void onReceive(Context context, Intent intent) {
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String sound = intent.getStringExtra("sound");
        int id = intent.getIntExtra("id", (int) (System.currentTimeMillis() & 0xffff));

        if (title == null) title = "Alisha · Salah";
        if (body == null) body = "";

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ALERTS,
                "Salah & Adhkar Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Prayer entry, 10-minute cut-off warnings, Makruh/forbidden notices, and Adhkar reminders.");
            ch.enableVibration(true);
            nm.createNotificationChannel(ch);
        }

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            context,
            id,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(context, CHANNEL_ALERTS)
            .setSmallIcon(R.drawable.ic_stat_alisha)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setColor(Color.parseColor("#D6AC5C"))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pi);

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
