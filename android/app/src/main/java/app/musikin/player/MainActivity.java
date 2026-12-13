package app.musikin.player;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private String sentInsets = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applyFontScale(getResources().getConfiguration());

        WebView web = getBridge().getWebView();
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                sentInsets = ""; // a new page has none yet
                sendInsets();
            }
        });
        // Rotation, the keyboard and Capacitor's own padding all move or resize the WebView.
        web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> v.post(this::sendInsets));
    }

    // The WebView ignores the system font size by default; follow it like any other Android app.
    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        applyFontScale(config);
    }

    private void applyFontScale(Configuration config) {
        if (getBridge() == null) return;
        WebSettings settings = getBridge().getWebView().getSettings();
        settings.setTextZoom(Math.round(config.fontScale * 100));
    }

    // How much of the status bar, camera cutout and navigation bar actually overlaps the WebView,
    // measured from where the WebView sits, so it is right whether or not the window is already padded.
    // The page reads these as --app-inset-*; Capacitor's own variables are not always set in time.
    private void sendInsets() {
        WebView web = getBridge() == null ? null : getBridge().getWebView();
        View root = getWindow().getDecorView();
        WindowInsetsCompat all = ViewCompat.getRootWindowInsets(root);
        if (web == null || all == null || web.getWidth() == 0) return;
        Insets bars = all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
        int[] at = new int[2];
        web.getLocationInWindow(at);
        float d = getResources().getDisplayMetrics().density;
        int top = css(bars.top - at[1], d);
        int left = css(bars.left - at[0], d);
        int right = css(bars.right - (root.getWidth() - at[0] - web.getWidth()), d);
        int bottom = css(bars.bottom - (root.getHeight() - at[1] - web.getHeight()), d);
        String js = String.format(
            Locale.US,
            "(function(s){s.setProperty('--app-inset-top','%dpx');s.setProperty('--app-inset-right','%dpx');" +
            "s.setProperty('--app-inset-bottom','%dpx');s.setProperty('--app-inset-left','%dpx');})(document.documentElement.style)",
            top, right, bottom, left
        );
        if (js.equals(sentInsets)) return;
        sentInsets = js;
        web.evaluateJavascript(js, null);
    }

    // Rounded up like Chromium does for env(safe-area-inset-*), never negative.
    private static int css(int px, float density) {
        return Math.max(0, (int) Math.ceil(px / density));
    }
}
