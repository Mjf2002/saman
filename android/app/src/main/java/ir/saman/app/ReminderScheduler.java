package ir.saman.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

public class ReminderScheduler {
    private static final String PREFS = "saman_native_reminders";
    private static final String KEY_JSON = "reminders_json";
    private static final String KEY_CODES = "alarm_codes";
    // Map Persian weekday 0=Sat .. 6=Fri to Calendar constants
    private static final int[] FA_TO_CAL = {
        Calendar.SATURDAY, Calendar.SUNDAY, Calendar.MONDAY,
        Calendar.TUESDAY, Calendar.WEDNESDAY, Calendar.THURSDAY, Calendar.FRIDAY
    };

    public static void saveAndSchedule(Context ctx, String json) {
        if (ctx == null || json == null) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);

        Set<String> oldCodes = sp.getStringSet(KEY_CODES, new HashSet<String>());
        if (am != null && oldCodes != null) {
            for (String c : oldCodes) {
                try {
                    int code = Integer.parseInt(c);
                    Intent intent = new Intent(ctx, ReminderReceiver.class);
                    PendingIntent pi = PendingIntent.getBroadcast(
                            ctx, code, intent,
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                    }
                } catch (Exception ignored) {}
            }
        }

        Set<String> newCodes = new HashSet<String>();
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String id = obj.optString("id", "r-" + i);
                String kind = obj.optString("kind", "weekly");
                String title = obj.optString("title", "یادآور سامان");
                String body = obj.optString("body", "زمان برنامه شما فرا رسید");
                String time = obj.optString("time", "09:00");
                int weekday = obj.optInt("weekday", 0);
                String dateKey = obj.optString("dateKey", "");
                int reqCode = Math.abs(id.hashCode() % 80000) + 2000;
                if (scheduleSingle(ctx, reqCode, id, kind, title, body, time, weekday, dateKey, false)) {
                    newCodes.add(String.valueOf(reqCode));
                }
            }
        } catch (Exception ignored) {}

        sp.edit()
                .putString(KEY_JSON, json)
                .putStringSet(KEY_CODES, newCodes)
                .apply();
    }

    public static boolean scheduleSingle(Context ctx, int reqCode, String id, String kind, String title, String body, String time, int weekday, String dateKey, boolean forceNextWeek) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null || time == null || !time.contains(":")) return false;

        String[] parts = time.split(":");
        int hour, minute;
        try {
            hour = Math.max(0, Math.min(23, Integer.parseInt(parts[0].trim())));
            minute = Math.max(0, Math.min(59, Integer.parseInt(parts[1].trim())));
        } catch (Exception e) {
            return false;
        }

        Calendar cal = Calendar.getInstance();
        if ("once".equals(kind) && dateKey != null && dateKey.matches("\\d{4}-\\d{2}-\\d{2}")) {
            String[] dp = dateKey.split("-");
            cal.set(Calendar.YEAR, Integer.parseInt(dp[0]));
            cal.set(Calendar.MONTH, Integer.parseInt(dp[1]) - 1);
            cal.set(Calendar.DAY_OF_MONTH, Integer.parseInt(dp[2]));
            cal.set(Calendar.HOUR_OF_DAY, hour);
            cal.set(Calendar.MINUTE, minute);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            if (cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
                return false;
            }
        } else if ("daily".equals(kind)) {
            cal.set(Calendar.HOUR_OF_DAY, hour);
            cal.set(Calendar.MINUTE, minute);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            if (forceNextWeek || cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
                cal.add(Calendar.DAY_OF_YEAR, 1);
            }
        } else {
            int targetDow = FA_TO_CAL[((weekday % 7) + 7) % 7];
            cal.set(Calendar.HOUR_OF_DAY, hour);
            cal.set(Calendar.MINUTE, minute);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            int curDow = cal.get(Calendar.DAY_OF_WEEK);
            int diff = (targetDow - curDow + 7) % 7;
            cal.add(Calendar.DAY_OF_YEAR, diff);
            if (forceNextWeek || cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
                cal.add(Calendar.DAY_OF_YEAR, 7);
            }
        }

        Intent intent = new Intent(ctx, ReminderReceiver.class);
        intent.putExtra("reqCode", reqCode);
        intent.putExtra("id", id);
        intent.putExtra("kind", kind);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        intent.putExtra("time", time);
        intent.putExtra("weekday", weekday);
        intent.putExtra("dateKey", dateKey);

        PendingIntent pi = PendingIntent.getBroadcast(
                ctx, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            if (Build.VERSION.SDK_INT >= 31 && am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            } else if (Build.VERSION.SDK_INT < 31) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            }
        } catch (SecurityException se) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
        return true;
    }

    public static void rescheduleAll(Context ctx) {
        if (ctx == null) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = sp.getString(KEY_JSON, null);
        if (json != null && !json.isEmpty()) {
            saveAndSchedule(ctx, json);
        }
    }
}
