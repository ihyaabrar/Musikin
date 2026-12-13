package app.musikin.player;

import android.content.res.Configuration;
import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applyFontScale(getResources().getConfiguration());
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
}
