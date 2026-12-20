package com.alisha.sanctuary;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class AdhkarAyahWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateWidget(context, mgr, id);
        }
    }

    private void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_adhkar_ayah);
        JSONObject state = SalahPrefs.loadState(ctx);

        String id = "istighfar";
        String arabic = "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ";
        String trans = "I seek forgiveness from Allah and turn to Him.";
        String note = "Gh-F-R: al-mighfar (shield) & repaired trust in Ar-Razzaq.";
        int count = 0;
        int goal = 100;

        if (state != null) {
            JSONObject fd = state.optJSONObject("featuredDhikr");
            if (fd != null) {
                id = fd.optString("id", id);
                arabic = fd.optString("arabic", arabic);
                trans = fd.optString("translation", trans);
                note = fd.optString("note", note);
                count = fd.optInt("count", 0);
                goal = Math.max(1, fd.optInt("goal", 100));
            }
        }

        rv.setTextViewText(R.id.wa_arabic, arabic);
        rv.setTextViewText(R.id.wa_translation, trans);
        rv.setTextViewText(R.id.wa_note, note);
        rv.setTextViewText(R.id.wa_counter, count + " / " + goal);

        Intent open = new Intent(ctx, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(ctx, 13, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        rv.setOnClickPendingIntent(R.id.wa_root, openPi);

        Intent tap = new Intent(ctx, SalahActionReceiver.class);
        tap.setAction(SalahActionReceiver.ACTION_TAP_DHIKR);
        tap.putExtra(SalahActionReceiver.EXTRA_KEY, id);
        PendingIntent tapPi = PendingIntent.getBroadcast(ctx, 213, tap, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        rv.setOnClickPendingIntent(R.id.wa_tap_btn, tapPi);

        mgr.updateAppWidget(widgetId, rv);
    }
}
