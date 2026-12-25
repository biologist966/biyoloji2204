package com.biologist966.vucutyarisi;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Cebimdeki Biyoloji: oyun (assets/www/index.html) tam ekran bir WebView içinde açılır.
 * Oyun dosyası "npm run android" komutuyla bu klasöre kopyalanır.
 */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#FFF4E6"));
        WebSettings ayar = web.getSettings();
        ayar.setJavaScriptEnabled(true);
        ayar.setDomStorageEnabled(true);
        // Müzik ve sesler bir dokunuştan sonra çalabilsin
        ayar.setMediaPlaybackRequiresUserGesture(false);
        ayar.setAllowFileAccess(true);
        web.setWebViewClient(new WebViewClient() {
            // Dış bağlantılar (ör. "Yeni sürümü indir") oyunun içinde değil, telefonun tarayıcısında açılsın.
            // Android 5 ve 6 yalnızca bu eski biçimi tanır; yeni sürümler de çağırır.
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (!url.startsWith("https://") && !url.startsWith("http://")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                catch (ActivityNotFoundException e) { /* tarayıcı yok: oyun açık kalsın */ }
                return true;
            }
        });
        setContentView(web);
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Uygulama arka plana geçince ya da ekran kapanınca müziği durdur
        web.evaluateJavascript("window.sesArkaPlan && sesArkaPlan(true)", null);
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.sesArkaPlan && sesArkaPlan(false)", null);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
