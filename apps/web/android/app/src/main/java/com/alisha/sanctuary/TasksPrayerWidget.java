package com.alisha.sanctuary;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class TasksPrayerWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateWidget(context, mgr, id);
        }
    }

    private void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_tasks_prayer);
        JSONObject state = SalahPrefs.loadState(ctx);

        String badge = "Salah";
        String left = "--";
        String t1 = "No pending tasks";
        String t2 = "";
        String t1Id = null;

        if (state != null) {
            badge = state.optString("shortBadge", "Salah");
            long target = state.optLong("targetEndMs", 0);
            long now = System.currentTimeMillis();
            if (target > now) {
                long sec = (target - now) / 1000L;
                long h = sec / 3600;
                long m = (sec % 3600) / 60;
                left = h > 0 ? String.format("%dh%02dm", h, m) : String.format("%dm", m);
            }
            JSONArray tasks = state.optJSONArray("tasks");
            if (tasks != null) {
                int added = 0;
                for (int i = 0; i < tasks.length() && added < 2; i++) {
                    JSONObject t = tasks.optJSONObject(i);
                    if (t == null) continue;
                    boolean done = t.optBoolean("completed", false);
                    String line = (done ? "✓ " : "○ ") + t.optString("title", "");
                    if (added == 0) {
                        t1 = line;
                        if (!done) t1Id = t.optString("id", null);
                    } else {
                        t2 = line;
                    }
                    added++;
                }
            }
        }

        rv.setTextViewText(R.id.wt_prayer_badge, badge);
        rv.setTextViewText(R.id.wt_prayer_left, left);
        rv.setTextViewText(R.id.wt_task_1, t1);
        rv.setTextViewText(R.id.wt_task_2, t2.isEmpty() ? "Tap to open daily tasks" : t2);

        Intent open = new Intent(ctx, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(ctx, 12, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        rv.setOnClickPendingIntent(R.id.wt_root, openPi);

        if (t1Id != null) {
            Intent complete = new Intent(ctx, SalahActionReceiver.class);
            complete.setAction(SalahActionReceiver.ACTION_COMPLETE_TASK);
            complete.putExtra(SalahActionReceiver.EXTRA_KEY, t1Id);
            PendingIntent cPi = PendingIntent.getBroadcast(ctx, 212, complete, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            rv.setOnClickPendingIntent(R.id.wt_task_1, cPi);
        } else {
            rv.setOnClickPendingIntent(R.id.wt_task_1, openPi);
        }

        mgr.updateAppWidget(widgetId, rv);
    }
}
