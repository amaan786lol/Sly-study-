package volthold.game;

import android.app.Activity;
import android.net.Uri;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.util.Collections;

/** One full-screen web view that plays the game from files on the phone, and fetches newer versions of them. */
public class MainActivity extends Activity {
    /** Address reserved by Android for files packed in an app. Nothing is fetched from it. */
    private static final String HOST = "appassets.androidplatform.net";
    /** Where new versions come from. Written into every installed app, so this address has to stay alive. */
    private static final String SOURCE = "https://raw.githubusercontent.com/amaan786lol/Sly-study-/refs/heads/claude/jolly-ptolemy-8mioxc/volthold/";
    private static final long CHECK_EVERY = 60000;
    private static Live live;
    private static boolean checking;
    private static long checkedAt = -CHECK_EVERY;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Live.Build waiting;
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (live == null) try {
            live = new Live(p -> getAssets().open("game/" + p), new File(getFilesDir(), "live"), SOURCE);
        } catch (IOException e) { throw new IllegalStateException(e); }
        web = new WebView(this);
        web.setBackgroundColor(0xFFE2AB87);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        if (getPackageName().endsWith(".tester")) { // the tester app switches on the report button and the powers
            s.setUserAgentString(s.getUserAgentString() + " VoltholdTester");
            web.addJavascriptInterface(new Share(), "VoltShare");
        }
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                try {
                    return new WebResourceResponse(type(path), null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), live.open(path.substring(1)));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        hideBars();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Opens the phone's own share screen with a test report. Nothing is sent until the tester picks an app. */
    private class Share {
        @JavascriptInterface public void text(String report) {
            main.post(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, "Volthold test report").putExtra(Intent.EXTRA_TEXT, report), "Send report")));
        }
    }

    /** Look for a newer game in the background. With no internet, the version on the phone keeps working. */
    private void check() {
        if (checking || waiting != null || SystemClock.elapsedRealtime() - checkedAt < CHECK_EVERY) return;
        checking = true; checkedAt = SystemClock.elapsedRealtime();
        new Thread(() -> {
            Live.Build b = null;
            try { b = live.fetch(); } catch (IOException e) { Log.i("Volthold", "No update: " + e.getMessage()); }
            final Live.Build got = b;
            main.post(() -> { checking = false; waiting = got; swap(); });
        }).start();
    }

    /** Change to the new version, but never in the middle of a match or an online room. */
    private void swap() {
        if (waiting == null || isDestroyed()) return;
        web.evaluateJavascript("window.voltBusy ? voltBusy() : false", busy -> {
            if (waiting == null || isDestroyed()) return;
            if ("true".equals(busy)) { main.postDelayed(this::swap, 3000); return; }
            try { live.use(waiting); web.reload(); } catch (IOException e) { Log.w("Volthold", "Update not saved", e); }
            waiting = null;
        });
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".jpg")) return "image/jpeg";
        return "application/octet-stream";
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); check(); }
    @Override protected void onDestroy() { main.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }

    /** Android 12 and older. Newer versions use the callback set in onCreate. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { goBack(); }

    private void goBack() {
        web.evaluateJavascript("window.voltBack ? voltBack() : false", handled -> { if (!"true".equals(handled)) finish(); });
    }
}
