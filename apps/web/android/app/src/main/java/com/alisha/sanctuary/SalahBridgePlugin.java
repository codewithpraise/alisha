package com.alisha.sanctuary;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "SalahBridge",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class SalahBridgePlugin extends Plugin {

    @PluginMethod
    public void syncState(PluginCall call) {
        String stateJson = call.getString("stateJson", "{}");
        Context ctx = getContext();
        SalahPrefs.saveState(ctx, stateJson);
        refreshAllWidgets(ctx);
        if (SalahPrefs.isLiveEnabled(ctx)) {
            SalahCountdownService.startOrUpdate(ctx);
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleAlerts(PluginCall call) {
        String alertsJson = call.getString("alertsJson", "[]");
        Context ctx = getContext();
        SalahPrefs.saveAlerts(ctx, alertsJson);
        int scheduled = scheduleFromStorage(ctx);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("count", scheduled);
        call.resolve(ret);
    }

    @PluginMethod
    public void setLiveNotificationEnabled(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        Context ctx = getContext();
        SalahPrefs.setLiveEnabled(ctx, enabled);
        if (enabled) {
            SalahCountdownService.startOrUpdate(ctx);
        } else {
            ctx.stopService(new Intent(ctx, SalahCountdownService.class));
            android.app.NotificationManager nm = (android.app.NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(SalahCountdownService.NOTIF_ID);
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void updateMediaState(PluginCall call) {
        Context ctx = getContext();
        String title = call.getString("title", "Al-Qur’an");
        String artist = call.getString("artist", "Mishary Rashid Alafasy");
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        long positionMs = call.getLong("positionMs", 0L);
        long durationMs = call.getLong("durationMs", 0L);
        Double speedD = call.getDouble("speed", 1.0);
        float speed = speedD != null ? speedD.floatValue() : 1.0f;
        QuranMediaService.update(ctx, title, artist, playing, positionMs, durationMs, speed);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopMedia(PluginCall call) {
        QuranMediaService.stop(getContext());
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            i.setAction(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
        } else {
            i.setAction(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            i.setData(android.net.Uri.parse("package:" + ctx.getPackageName()));
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { ctx.startActivity(i); } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void sendTestNotification(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }
        Intent intent = new Intent(ctx, SalahAlarmReceiver.class);
        intent.putExtra("title", call.getString("title", "أَلِيشَا · Adhkar"));
        intent.putExtra("body", call.getString("body", ""));
        intent.putExtra("kind", "adhkar");
        intent.putExtra("url", call.getString("url", "/dhikr/"));
        intent.putExtra("id", 9876);
        intent.putExtra("sound", "chime");
        new SalahAlarmReceiver().onReceive(ctx, intent);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingActions(PluginCall call) {
        String actionsJson = SalahPrefs.consumePendingActions(getContext());
        JSObject ret = new JSObject();
        ret.put("actionsJson", actionsJson);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "notificationsPermCallback");
                return;
            }
        }
        resolvePermissionStatus(call);
    }

    @PermissionCallback
    private void notificationsPermCallback(PluginCall call) {
        resolvePermissionStatus(call);
    }

    private void resolvePermissionStatus(PluginCall call) {
        Context ctx = getContext();
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= 33) {
            granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            exact = am != null && am.canScheduleExactAlarms();
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        ret.put("exactAlarms", exact);
        call.resolve(ret);
    }

    public static void refreshAllWidgets(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        Class<?>[] providers = new Class<?>[] {
            SalahArcWidget.class,
            TasksPrayerWidget.class,
            AdhkarAyahWidget.class
        };
        for (Class<?> cls : providers) {
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, cls));
            if (ids != null && ids.length > 0) {
                Intent i = new Intent(ctx, cls);
                i.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
                i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
                ctx.sendBroadcast(i);
            }
        }
    }

    public static int scheduleFromStorage(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;

        // Cancel previously scheduled alarms so toggled-off reminders never fire as ghosts
        JSONArray prevIds = SalahPrefs.loadScheduledIds(ctx);
        for (int i = 0; i < prevIds.length(); i++) {
            int oldId = prevIds.optInt(i, -1);
            if (oldId < 0) continue;
            Intent cancelIntent = new Intent(ctx, SalahAlarmReceiver.class);
            PendingIntent oldPi = PendingIntent.getBroadcast(
                ctx,
                oldId,
                cancelIntent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (oldPi != null) {
                am.cancel(oldPi);
                oldPi.cancel();
            }
        }

        JSONArray alerts = SalahPrefs.loadAlerts(ctx);
        JSONArray newIds = new JSONArray();
        long now = System.currentTimeMillis();
        int count = 0;

        for (int i = 0; i < alerts.length(); i++) {
            try {
                JSONObject a = alerts.getJSONObject(i);
                long at = a.optLong("at", 0);
                if (at <= now + 3000) continue;
                int id = a.optInt("id", 1000 + i);
                Intent intent = new Intent(ctx, SalahAlarmReceiver.class);
                intent.putExtra("title", a.optString("title", "أَلِيشَا · Salah"));
                intent.putExtra("body", a.optString("body", ""));
                intent.putExtra("id", id);
                intent.putExtra("sound", a.optString("sound", "chime"));
                intent.putExtra("kind", a.optString("kind", "entry"));
                intent.putExtra("url", a.optString("url", "/salah"));
                intent.putExtra("actionLabel", a.optString("actionLabel", ""));
                intent.putExtra("prayerKey", a.optString("prayerKey", ""));

                PendingIntent pi = PendingIntent.getBroadcast(
                    ctx,
                    id,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    if (am.canScheduleExactAlarms()) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    } else {
                        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    }
                } else {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                }
                newIds.put(id);
                count++;
            } catch (Exception ignored) {}
        }
        SalahPrefs.saveScheduledIds(ctx, newIds);
        return count;
    }
}
