package com.alisha.sanctuary;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class SalahActionReceiver extends BroadcastReceiver {
    public static final String ACTION_MARK_PRAYED = "com.alisha.sanctuary.ACTION_MARK_PRAYED";
    public static final String ACTION_TAP_DHIKR = "com.alisha.sanctuary.ACTION_TAP_DHIKR";
    public static final String ACTION_COMPLETE_TASK = "com.alisha.sanctuary.ACTION_COMPLETE_TASK";
    public static final String EXTRA_KEY = "key";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        String key = intent.getStringExtra(EXTRA_KEY);
        if (action == null || key == null) return;

        if (ACTION_MARK_PRAYED.equals(action)) {
            SalahPrefs.enqueueAction(context, "MARK_PRAYED", key);
            SalahPrefs.applyActionLocally(context, "MARK_PRAYED", key);
        } else if (ACTION_TAP_DHIKR.equals(action)) {
            SalahPrefs.enqueueAction(context, "TAP_DHIKR", key);
            SalahPrefs.applyActionLocally(context, "TAP_DHIKR", key);
        } else if (ACTION_COMPLETE_TASK.equals(action)) {
            SalahPrefs.enqueueAction(context, "COMPLETE_TASK", key);
            SalahPrefs.applyActionLocally(context, "COMPLETE_TASK", key);
        }

        SalahBridgePlugin.refreshAllWidgets(context);
        if (SalahPrefs.isLiveEnabled(context)) {
            SalahCountdownService.startOrUpdate(context);
        }
    }
}
