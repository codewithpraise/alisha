package com.alisha.sanctuary;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "SalahBridge")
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
        }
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
        JSONArray alerts = SalahPrefs.loadAlerts(ctx);
        long now = System.currentTimeMillis();
        int count = 0;

        for (int i = 0; i < alerts.length(); i++) {
            try {
                JSONObject a = alerts.getJSONObject(i);
                long at = a.optLong("at", 0);
                if (at <= now + 3000) continue;
                int id = a.optInt("id", 1000 + i);
                Intent intent = new Intent(ctx, SalahAlarmReceiver.class);
                intent.putExtra("title", a.optString("title", "Alisha · Salah"));
                intent.putExtra("body", a.optString("body", ""));
                intent.putExtra("id", id);
                intent.putExtra("sound", a.optString("sound", "chime"));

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
                count++;
            } catch (Exception ignored) {}
        }
        return count;
    }
}
