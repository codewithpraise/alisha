package com.alisha.sanctuary;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.media.app.NotificationCompat.MediaStyle;
import java.io.InputStream;

/**
 * Spotify-style MediaStyle notification powered by MediaSessionCompat.
 * Gives real lock-screen & notification-center transport controls + live seek bar
 * for Qur'an recitation while the audio plays in the WebView.
 */
public class QuranMediaService extends Service {
    public static final String CHANNEL_ID = "alisha_quran_media";
    public static final int NOTIF_ID = 4209;

    public static final String ACTION_UPDATE = "com.alisha.sanctuary.MEDIA_UPDATE";
    public static final String ACTION_STOP = "com.alisha.sanctuary.MEDIA_STOP";
    public static final String ACTION_TOGGLE = "com.alisha.sanctuary.MEDIA_TOGGLE";
    public static final String ACTION_PREV = "com.alisha.sanctuary.MEDIA_PREV";
    public static final String ACTION_NEXT = "com.alisha.sanctuary.MEDIA_NEXT";

    private MediaSessionCompat mediaSession;
    private Bitmap cachedArtwork;

    private String title = "Al-Qur’an";
    private String artist = "Mishary Rashid Alafasy";
    private String album = "أَلِيشَا";
    private boolean isPlaying = false;
    private long positionMs = 0;
    private long durationMs = 0;
    private float speed = 1.0f;

    public static void update(
        Context ctx,
        String title,
        String artist,
        boolean playing,
        long posMs,
        long durMs,
        float speed
    ) {
        Intent i = new Intent(ctx, QuranMediaService.class);
        i.setAction(ACTION_UPDATE);
        i.putExtra("title", title);
        i.putExtra("artist", artist);
        i.putExtra("playing", playing);
        i.putExtra("positionMs", posMs);
        i.putExtra("durationMs", durMs);
        i.putExtra("speed", speed);
        try {
            if (playing && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(ctx, i);
            } else {
                ctx.startService(i);
            }
        } catch (Exception ignored) {
            try { ctx.startService(i); } catch (Exception ignored2) {}
        }
    }

    public static void stop(Context ctx) {
        try {
            ctx.stopService(new Intent(ctx, QuranMediaService.class));
        } catch (Exception ignored) {}
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
        loadArtwork();

        mediaSession = new MediaSessionCompat(this, "AlishaQuranMedia");
        mediaSession.setFlags(
            MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS |
            MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS
        );
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                MainActivity.dispatchMediaEvent("play", -1);
            }

            @Override
            public void onPause() {
                MainActivity.dispatchMediaEvent("pause", -1);
            }

            @Override
            public void onSkipToNext() {
                MainActivity.dispatchMediaEvent("next", -1);
            }

            @Override
            public void onSkipToPrevious() {
                MainActivity.dispatchMediaEvent("prev", -1);
            }

            @Override
            public void onSeekTo(long pos) {
                positionMs = Math.max(0, pos);
                updatePlaybackState();
                MainActivity.dispatchMediaEvent("seek", pos);
            }

            @Override
            public void onStop() {
                MainActivity.dispatchMediaEvent("close", -1);
                stopSelf();
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            String act = intent.getAction();
            if (ACTION_STOP.equals(act)) {
                MainActivity.dispatchMediaEvent("close", -1);
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                return START_NOT_STICKY;
            } else if (ACTION_TOGGLE.equals(act)) {
                MainActivity.dispatchMediaEvent(isPlaying ? "pause" : "play", -1);
                return START_STICKY;
            } else if (ACTION_PREV.equals(act)) {
                MainActivity.dispatchMediaEvent("prev", -1);
                return START_STICKY;
            } else if (ACTION_NEXT.equals(act)) {
                MainActivity.dispatchMediaEvent("next", -1);
                return START_STICKY;
            } else if (ACTION_UPDATE.equals(act)) {
                title = intent.getStringExtra("title") != null ? intent.getStringExtra("title") : title;
                artist = intent.getStringExtra("artist") != null ? intent.getStringExtra("artist") : artist;
                isPlaying = intent.getBooleanExtra("playing", false);
                positionMs = Math.max(0, intent.getLongExtra("positionMs", 0));
                durationMs = Math.max(0, intent.getLongExtra("durationMs", 0));
                speed = Math.max(0.5f, Math.min(2.0f, intent.getFloatExtra("speed", 1.0f)));
            }
        }

        updateMetadata();
        updatePlaybackState();
        Notification n = buildNotification();

        if (!canPostNotifications()) {
            return START_NOT_STICKY;
        }

        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIF_ID, n);
            }
        } catch (Exception ignored) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_ID, n);
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private boolean canPostNotifications() {
        if (Build.VERSION.SDK_INT >= 33) {
            return ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Qur’an Recitation Player",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Spotify-style playback controls and progress bar while reciting Al-Qur’an.");
            ch.setShowBadge(false);
            ch.enableVibration(false);
            ch.setSound(null, null);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void loadArtwork() {
        try (InputStream is = getAssets().open("public/art/recitation.png")) {
            cachedArtwork = BitmapFactory.decodeStream(is);
        } catch (Exception e) {
            try {
                cachedArtwork = BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher_round);
            } catch (Exception ignored) {}
        }
    }

    private void updateMetadata() {
        if (mediaSession == null) return;
        MediaMetadataCompat.Builder mb = new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, album)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs);
        if (cachedArtwork != null) {
            mb.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, cachedArtwork);
        }
        mediaSession.setMetadata(mb.build());
    }

    private void updatePlaybackState() {
        if (mediaSession == null) return;
        long actions =
            PlaybackStateCompat.ACTION_PLAY |
            PlaybackStateCompat.ACTION_PAUSE |
            PlaybackStateCompat.ACTION_PLAY_PAUSE |
            PlaybackStateCompat.ACTION_SKIP_TO_NEXT |
            PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS |
            PlaybackStateCompat.ACTION_SEEK_TO |
            PlaybackStateCompat.ACTION_STOP;
        int state = isPlaying ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED;
        PlaybackStateCompat.Builder sb = new PlaybackStateCompat.Builder()
            .setActions(actions)
            .setState(state, positionMs, isPlaying ? speed : 0f, SystemClock.elapsedRealtime());
        mediaSession.setPlaybackState(sb.build());
    }

    private PendingIntent serviceAction(String action, int reqCode) {
        Intent i = new Intent(this, QuranMediaService.class);
        i.setAction(action);
        return PendingIntent.getService(
            this,
            reqCode,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.putExtra("alisha_route", "/quran/");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            51,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int toggleIcon = isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play;
        String toggleLabel = isPlaying ? "Pause" : "Play";

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_alisha)
            .setContentTitle(title)
            .setContentText(artist)
            .setSubText("Al-Qur’an")
            .setColor(Color.parseColor("#C99B3B"))
            .setLargeIcon(cachedArtwork)
            .setShowWhen(false)
            .setContentIntent(contentPi)
            .setDeleteIntent(serviceAction(ACTION_STOP, 504))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(isPlaying)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .addAction(android.R.drawable.ic_media_previous, "Previous", serviceAction(ACTION_PREV, 501))
            .addAction(toggleIcon, toggleLabel, serviceAction(ACTION_TOGGLE, 502))
            .addAction(android.R.drawable.ic_media_next, "Next", serviceAction(ACTION_NEXT, 503))
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Close", serviceAction(ACTION_STOP, 505))
            .setStyle(
                new MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2)
            );

        return b.build();
    }
}
