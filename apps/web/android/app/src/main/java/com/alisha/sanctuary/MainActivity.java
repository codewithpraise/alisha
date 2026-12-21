package com.alisha.sanctuary;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    private static WeakReference<MainActivity> activeInstance = new WeakReference<>(null);
    private static final int REQ_POST_NOTIF = 7001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SalahBridgePlugin.class);
        super.onCreate(savedInstanceState);
        activeInstance = new WeakReference<>(this);
        ensureNotificationPermissionAndStart();
        handleRouteIntent(getIntent());
    }

    @Override
    public void onResume() {
        super.onResume();
        activeInstance = new WeakReference<>(this);
        if (hasNotifPermission() && SalahPrefs.isLiveEnabled(this)) {
            SalahCountdownService.startOrUpdate(this);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleRouteIntent(intent);
    }

    private boolean hasNotifPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            return ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private void ensureNotificationPermissionAndStart() {
        if (Build.VERSION.SDK_INT >= 33 && !hasNotifPermission()) {
            ActivityCompat.requestPermissions(
                this,
                new String[] { Manifest.permission.POST_NOTIFICATIONS },
                REQ_POST_NOTIF
            );
            return;
        }
        if (SalahPrefs.isLiveEnabled(this)) {
            SalahCountdownService.startOrUpdate(this);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_POST_NOTIF && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            if (SalahPrefs.isLiveEnabled(this)) {
                SalahCountdownService.startOrUpdate(this);
            }
            SalahBridgePlugin.scheduleFromStorage(this);
        }
    }

    /** Called by QuranMediaService when user taps Play/Pause/Prev/Next/Seek in Notification Center */
    public static void dispatchMediaEvent(final String action, final long seekMs) {
        MainActivity act = activeInstance.get();
        if (act == null || act.getBridge() == null || act.getBridge().getWebView() == null) return;
        final WebView wv = act.getBridge().getWebView();
        final String js = "window.dispatchEvent(new CustomEvent('alisha:native-media',{detail:{action:'"
            + action.replace("'", "") + "',seekMs:" + seekMs + "}}));";
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    private void handleRouteIntent(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("alisha_route");
        if (route == null || route.isEmpty()) return;
        if (!route.startsWith("/")) route = "/" + route;
        final String target = route.replace("'", "");
        SalahPrefs.savePendingRoute(this, target);
        if (getBridge() != null && getBridge().getWebView() != null) {
            final WebView wv = getBridge().getWebView();
            wv.postDelayed(() -> wv.evaluateJavascript(
                "window.location.href='" + target + "';",
                null
            ), 350);
        }
    }
}
