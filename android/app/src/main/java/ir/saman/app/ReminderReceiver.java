package ir.saman.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderReceiver extends BroadcastReceiver {
    private static final String CHANNEL_ID = "saman_reminders";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (ctx == null || intent == null) return;
        int reqCode = intent.getIntExtra("reqCode", 2001);
        String id = intent.getStringExtra("id");
        String kind = intent.getStringExtra("kind");
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String time = intent.getStringExtra("time");
        int weekday = intent.getIntExtra("weekday", 0);
        String dateKey = intent.getStringExtra("dateKey");

        showNotification(ctx, reqCode, title != null ? "سامان — " + title : "یادآور سامان", body != null ? body : "زمان برنامه شما فرا رسید");

        if (("weekly".equals(kind) || "daily".equals(kind)) && id != null && time != null) {
            ReminderScheduler.scheduleSingle(ctx, reqCode, id, kind, title, body, time, weekday, dateKey, true);
        }
    }

    public static void showNotification(Context ctx, int notifId, String title, String body) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "یادآوری‌های سامان",
                NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("اعلان یادآور کلاس‌ها و برنامه‌های زمان‌بندی‌شده سامان");
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                ctx, notifId, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification notif = new Notification.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title != null ? title : "سامان")
                .setContentText(body != null ? body : "زمان برنامه شما فرا رسید")
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .build();

        nm.notify(notifId, notif);
    }
}
