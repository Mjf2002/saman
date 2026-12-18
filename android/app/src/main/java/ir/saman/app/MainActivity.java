package ir.saman.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.util.ArrayList;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://mjf2002.github.io/saman/";
    private static final int REQ_VOICE = 202;
    private WebView webView;
    private boolean pageLoaded = false;
    private String pendingShareJson = null;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            window.setStatusBarColor(Color.parseColor("#0F5C52"));
        }

        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 101);
            }
        }

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                deliverPendingShare();
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new SamanBridge(), "SamanAndroid");

        setContentView(webView);
        captureShareFromIntent(getIntent());

        String quick = getIntent() != null ? getIntent().getStringExtra("quick_action") : null;
        if (quick != null && !quick.isEmpty()) {
            webView.loadUrl(APP_URL + "#quick=" + quick);
        } else {
            webView.loadUrl(APP_URL);
        }
    }

    private void captureShareFromIntent(Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_SEND.equals(intent.getAction()) && "text/plain".equals(intent.getType())) {
            String sharedText = intent.getStringExtra(Intent.EXTRA_TEXT);
            String sharedSubject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            if ((sharedText != null && !sharedText.isEmpty()) || (sharedSubject != null && !sharedSubject.isEmpty())) {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("title", sharedSubject != null ? sharedSubject : "");
                    obj.put("text", sharedText != null ? sharedText : "");
                    pendingShareJson = obj.toString();
                } catch (Exception ignored) {}
            }
        }
    }

    private void deliverPendingShare() {
        if (webView != null && pageLoaded && pendingShareJson != null) {
            final String payload = pendingShareJson;
            pendingShareJson = null;
            webView.post(new Runnable() {
                @Override
                public void run() {
                    String js = "window.onSamanSharedContent && window.onSamanSharedContent(" + JSONObject.quote(payload) + ");";
                    webView.evaluateJavascript(js, null);
                }
            });
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureShareFromIntent(intent);
        deliverPendingShare();
        if (webView != null && intent != null) {
            String quick = intent.getStringExtra("quick_action");
            if (quick != null && !quick.isEmpty()) {
                webView.loadUrl(APP_URL + "#quick=" + quick);
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_VOICE && resultCode == RESULT_OK && data != null) {
            ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (matches != null && !matches.isEmpty() && webView != null) {
                final String spoken = matches.get(0);
                webView.post(new Runnable() {
                    @Override
                    public void run() {
                        String js = "window.onSamanVoiceResult && window.onSamanVoiceResult(" + JSONObject.quote(spoken) + ");";
                        webView.evaluateJavascript(js, null);
                    }
                });
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class SamanBridge {
        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        @JavascriptInterface
        public void syncReminders(String json) {
            ReminderScheduler.saveAndSchedule(MainActivity.this, json);
        }

        @JavascriptInterface
        public void testNotification(String title, String body) {
            ReminderReceiver.showNotification(MainActivity.this, 99999, title, body);
        }

        @JavascriptInterface
        public void startVoiceInput() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fa-IR");
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "fa-IR");
                    intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "فرمان خود را به فارسی بگویید...");
                    try {
                        startActivityForResult(intent, REQ_VOICE);
                    } catch (ActivityNotFoundException e) {
                        if (webView != null) {
                            String err = JSONObject.quote("سرویس تشخیص گفتار گوگل روی دستگاه فعال نیست");
                            webView.evaluateJavascript("window.onSamanVoiceError && window.onSamanVoiceError(" + err + ");", null);
                        }
                    }
                }
            });
        }
    }
}
