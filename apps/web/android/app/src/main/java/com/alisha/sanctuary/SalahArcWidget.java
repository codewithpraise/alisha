package com.alisha.sanctuary;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class SalahArcWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateWidget(context, mgr, id);
        }
    }

    private void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_salah_arc);
        JSONObject state = SalahPrefs.loadState(ctx);

        String headline = "Open Alisha";
        String sub = "Syncing prayer windows";
        String badge = "Salah";
        int qazaCount = 0;
        long targetEnd = 0;
        long windowStart = 0;
        String currentPrayer = null;
        String severity = "calm";

        if (state != null) {
            headline = state.optString("headline", headline);
            badge = state.optString("shortBadge", badge);
            String loc = state.optString("locationLabel", "");
            String nextP = state.optString("nextPrayer", "");
            sub = loc + (nextP.isEmpty() ? "" : " · Next: " + nextP);
            qazaCount = state.optInt("qazaCount", 0);
            targetEnd = state.optLong("targetEndMs", 0);
            windowStart = state.optLong("windowStartMs", 0);
            severity = state.optString("severity", "calm");
            if (!state.isNull("currentPrayer")) currentPrayer = state.optString("currentPrayer", null);

            JSONArray prayers = state.optJSONArray("prayers");
            if (prayers != null && prayers.length() >= 5) {
                StringBuilder strip = new StringBuilder();
                for (int i = 0; i < Math.min(6, prayers.length()); i++) {
                    JSONObject p = prayers.optJSONObject(i);
                    if (p == null) continue;
                    String label = p.optString("label", "");
                    boolean done = p.optBoolean("prayed", false);
                    boolean missed = p.optBoolean("missed", false);
                    strip.append(label.length() > 3 ? label.substring(0, 3) : label)
                         .append(done ? " ✓" : (missed ? " !" : " ·"))
                         .append(i < 5 ? "  " : "");
                }
                rv.setTextViewText(R.id.widget_prayer_strip, strip.toString().trim());
            }
        }

        long now = System.currentTimeMillis();
        String timeLeft = "--:--";
        float progress = 0f;
        if (targetEnd > now) {
            long sec = (targetEnd - now) / 1000L;
            long h = sec / 3600;
            long m = (sec % 3600) / 60;
            timeLeft = h > 0 ? String.format("%dh %02dm", h, m) : String.format("%dm left", m);
            if (targetEnd > windowStart) {
                progress = Math.min(1f, Math.max(0f, (float) (now - windowStart) / (float) (targetEnd - windowStart)));
            }
        }

        rv.setTextViewText(R.id.widget_salah_badge, qazaCount > 0 ? badge + " · " + qazaCount + " Qaza" : badge);
        rv.setTextViewText(R.id.widget_salah_headline, headline);
        rv.setTextViewText(R.id.widget_salah_countdown, timeLeft);
        rv.setTextViewText(R.id.widget_salah_sub, sub);
        rv.setImageViewBitmap(R.id.widget_salah_arc_img, drawArcBitmap(progress, severity));

        // Tap card to open app
        Intent open = new Intent(ctx, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(ctx, 11, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        rv.setOnClickPendingIntent(R.id.widget_salah_root, openPi);

        // Quick Mark Prayed button
        if (currentPrayer != null && !currentPrayer.isEmpty()) {
            Intent mark = new Intent(ctx, SalahActionReceiver.class);
            mark.setAction(SalahActionReceiver.ACTION_MARK_PRAYED);
            mark.putExtra(SalahActionReceiver.EXTRA_KEY, currentPrayer);
            PendingIntent markPi = PendingIntent.getBroadcast(ctx, 211, mark, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            rv.setOnClickPendingIntent(R.id.widget_salah_action_btn, markPi);
            rv.setTextViewText(R.id.widget_salah_action_btn, "Mark Prayed");
        } else {
            rv.setOnClickPendingIntent(R.id.widget_salah_action_btn, openPi);
            rv.setTextViewText(R.id.widget_salah_action_btn, "Open");
        }

        mgr.updateAppWidget(widgetId, rv);
    }

    private Bitmap drawArcBitmap(float progress, String severity) {
        int w = 220;
        int h = 110;
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        track.setStyle(Paint.Style.STROKE);
        track.setStrokeWidth(7f);
        track.setColor(Color.parseColor("#363C4C"));
        track.setStrokeCap(Paint.Cap.ROUND);

        RectF oval = new RectF(22, 18, w - 22, h * 2 - 22);
        c.drawArc(oval, 180f, 180f, false, track);

        int accent = Color.parseColor("#D6AC5C");
        if ("forbidden".equals(severity)) accent = Color.parseColor("#E5625C");
        else if ("makruh".equals(severity) || "warning".equals(severity)) accent = Color.parseColor("#ECA844");
        else if ("preferred".equals(severity)) accent = Color.parseColor("#54B98A");

        Paint active = new Paint(Paint.ANTI_ALIAS_FLAG);
        active.setStyle(Paint.Style.STROKE);
        active.setStrokeWidth(8f);
        active.setColor(accent);
        active.setStrokeCap(Paint.Cap.ROUND);
        c.drawArc(oval, 180f, Math.max(4f, 180f * progress), false, active);

        // Glowing solar orb
        double rad = Math.toRadians(180.0 - progress * 180.0);
        float rx = (w - 44) / 2f;
        float ry = h - 20f;
        float ox = (w / 2f) + (float) Math.cos(rad) * rx;
        float oy = (h - 2f) - (float) Math.sin(rad) * ry;
        Paint orb = new Paint(Paint.ANTI_ALIAS_FLAG);
        orb.setColor(accent);
        c.drawCircle(ox, Math.max(14f, Math.min(h - 10f, oy)), 8f, orb);
        return bmp;
    }
}
