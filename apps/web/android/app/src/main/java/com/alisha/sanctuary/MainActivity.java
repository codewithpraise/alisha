package com.alisha.sanctuary;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SalahBridgePlugin.class);
        super.onCreate(savedInstanceState);
        handleRouteIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleRouteIntent(intent);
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
