package com.alisha.sanctuary;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

public class SalahPrefs {
    public static final String PREF_NAME = "alisha_sanctuary_native";
    public static final String KEY_STATE = "state_json";
    public static final String KEY_ALERTS = "alerts_json";
    public static final String KEY_ALARM_IDS = "scheduled_alarm_ids_json";
    public static final String KEY_LIVE_ENABLED = "live_notification_enabled";
    public static final String KEY_PENDING_ACTIONS = "pending_actions_json";
    public static final String KEY_PENDING_ROUTE = "pending_route";

    public static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    public static void saveState(Context ctx, String stateJson) {
        prefs(ctx).edit().putString(KEY_STATE, stateJson).apply();
    }

    public static JSONObject loadState(Context ctx) {
        try {
            String raw = prefs(ctx).getString(KEY_STATE, null);
            if (raw == null || raw.isEmpty()) return null;
            return new JSONObject(raw);
        } catch (Exception e) {
            return null;
        }
    }

    public static void saveAlerts(Context ctx, String alertsJson) {
        prefs(ctx).edit().putString(KEY_ALERTS, alertsJson).apply();
    }

    public static void saveScheduledIds(Context ctx, JSONArray ids) {
        prefs(ctx).edit().putString(KEY_ALARM_IDS, ids.toString()).apply();
    }

    public static JSONArray loadScheduledIds(Context ctx) {
        try {
            return new JSONArray(prefs(ctx).getString(KEY_ALARM_IDS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static void savePendingRoute(Context ctx, String route) {
        prefs(ctx).edit().putString(KEY_PENDING_ROUTE, route == null ? "" : route).apply();
    }

    public static String consumePendingRoute(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String route = p.getString(KEY_PENDING_ROUTE, "");
        if (!route.isEmpty()) p.edit().putString(KEY_PENDING_ROUTE, "").apply();
        return route;
    }

    public static JSONArray loadAlerts(Context ctx) {
        try {
            String raw = prefs(ctx).getString(KEY_ALERTS, "[]");
            return new JSONArray(raw);
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static boolean isLiveEnabled(Context ctx) {
        return prefs(ctx).getBoolean(KEY_LIVE_ENABLED, true);
    }

    public static void setLiveEnabled(Context ctx, boolean enabled) {
        prefs(ctx).edit().putBoolean(KEY_LIVE_ENABLED, enabled).apply();
    }

    public static void enqueueAction(Context ctx, String type, String key) {
        try {
            JSONArray arr = new JSONArray(prefs(ctx).getString(KEY_PENDING_ACTIONS, "[]"));
            JSONObject obj = new JSONObject();
            obj.put("type", type);
            obj.put("key", key);
            obj.put("ts", System.currentTimeMillis());
            arr.put(obj);
            prefs(ctx).edit().putString(KEY_PENDING_ACTIONS, arr.toString()).apply();
        } catch (Exception ignored) {}
    }

    public static String consumePendingActions(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String raw = p.getString(KEY_PENDING_ACTIONS, "[]");
        p.edit().putString(KEY_PENDING_ACTIONS, "[]").apply();
        return raw;
    }

    /** Optimistically update cached state JSON when user taps widget/notification button */
    public static void applyActionLocally(Context ctx, String type, String key) {
        JSONObject state = loadState(ctx);
        if (state == null) return;
        try {
            if ("MARK_PRAYED".equals(type)) {
                JSONArray prayers = state.optJSONArray("prayers");
                if (prayers != null) {
                    for (int i = 0; i < prayers.length(); i++) {
                        JSONObject p = prayers.getJSONObject(i);
                        if (key.equals(p.optString("key"))) {
                            p.put("prayed", true);
                            p.put("missed", false);
                        }
                    }
                }
            } else if ("TAP_DHIKR".equals(type)) {
                JSONObject fd = state.optJSONObject("featuredDhikr");
                if (fd != null) {
                    fd.put("count", fd.optInt("count", 0) + 1);
                }
            } else if ("COMPLETE_TASK".equals(type)) {
                JSONArray tasks = state.optJSONArray("tasks");
                if (tasks != null) {
                    for (int i = 0; i < tasks.length(); i++) {
                        JSONObject t = tasks.getJSONObject(i);
                        if (key.equals(t.optString("id"))) {
                            t.put("completed", true);
                        }
                    }
                }
            }
            saveState(ctx, state.toString());
        } catch (Exception ignored) {}
    }
}
