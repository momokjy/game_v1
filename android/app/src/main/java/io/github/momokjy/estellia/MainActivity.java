package io.github.momokjy.estellia;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 게임(index.html과 dist 묶음)을 앱 안의 파일에서 읽어 전체 화면으로 띄운다.
 * 파일은 https://appassets.androidplatform.net/assets/www/ 주소로 읽어, 브라우저와 같은 방식으로 저장(localStorage)이 남는다.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/www/index.html";
    private static final int BG = 0xFF0D0705;

    // 뒤로 가기: 타이틀 첫 화면에서는 앱을 뒤로 보내고, 그 밖에서는 게임에 Esc(메뉴 열기·취소)를 넘긴다.
    // 저장 백업 창이 떠 있으면 그 창을 한 단계 닫는다.
    // 타이틀의 난이도·이어하기·조작 안내 창(titleModal)이 열려 있으면 Esc로 그 창을 닫는다
    private static final String BACK_JS = "(function(){var g=globalThis.__GAME__;"
            + "if(!g||!g.getState)return 'none';"
            + "var b=g.app.backupPanel;if(b&&b.isOpen&&b.isOpen()){b.back();return 'esc';}"
            + "var s=g.getState().scene;"
            + "if(s==='TITLE'&&!(g.app.menuUI&&g.app.menuUI.titleModal))return 'title';"
            + "g.app.input.tapKey('Escape');return 'esc';})()";

    // 저장 백업: 게임이 EstelliaAndroid.saveFile/openFile을 부르면 휴대폰의 "저장할 곳"·"파일 고르기" 창을 띄운다
    private static final int REQ_SAVE_BACKUP = 41;
    private static final int REQ_OPEN_BACKUP = 42;
    // 게임의 백업 파일 한도와 같다
    private static final int MAX_BACKUP_BYTES = 8 * 1024 * 1024;
    private String pendingBackupText;

    private WebView web;
    private OnBackInvokedCallback backCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // 카메라 구멍이나 노치 아래로 게임 화면이 들어가지 않게 그만큼 비운다
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int l = 0, t = 0, r = 0, b = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = insets.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.systemBars());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = insets.getDisplayCutout();
                if (c != null) {
                    l = c.getSafeInsetLeft(); t = c.getSafeInsetTop(); r = c.getSafeInsetRight(); b = c.getSafeInsetBottom();
                }
            }
            v.setPadding(l, t, r, b);
            return insets;
        });

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // 휴대폰의 글자 크기 설정이 게임 화면 배치를 흐트러뜨리지 않게 한다
        s.setTextZoom(100);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (HOST.equals(url.getHost())) return false;
                // 게임 밖의 주소는 브라우저로 연다
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (ActivityNotFoundException ignored) {
                    // 열 앱이 없으면 그냥 둔다
                }
                return true;
            }
        });

        web.addJavascriptInterface(new BackupBridge(), "EstelliaAndroid");

        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }

        hideSystemBars();
        web.loadUrl(HOME);
    }

    /** 게임 페이지가 부르는 다리. 앱 안의 게임 주소만 읽으므로 다른 페이지가 부를 일은 없다 */
    private final class BackupBridge {
        @JavascriptInterface
        public void saveFile(String name, String text) {
            if (text == null || text.length() > MAX_BACKUP_BYTES) {
                runOnUiThread(() -> sendSaveResult("error"));
                return;
            }
            String safe = name == null ? "" : name.replaceAll("[^A-Za-z0-9._-]", "");
            final String fileName = safe.endsWith(".json") ? safe : "estellia-save.json";
            runOnUiThread(() -> startSaveBackup(fileName, text));
        }

        @JavascriptInterface
        public void openFile() {
            runOnUiThread(MainActivity.this::startOpenBackup);
        }
    }

    private void startSaveBackup(String fileName, String text) {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE, fileName);
        pendingBackupText = text;
        try {
            startActivityForResult(i, REQ_SAVE_BACKUP);
        } catch (ActivityNotFoundException e) {
            pendingBackupText = null;
            sendSaveResult("error");
        }
    }

    private void startOpenBackup() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        // 파일 앱마다 .json의 종류를 다르게 붙인다. 모두 보여 주고 게임이 내용을 확인한다
        i.setType("*/*");
        try {
            startActivityForResult(i, REQ_OPEN_BACKUP);
        } catch (ActivityNotFoundException e) {
            sendOpenedText(null);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri uri = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
        if (requestCode == REQ_SAVE_BACKUP) {
            String text = pendingBackupText;
            pendingBackupText = null;
            if (uri == null || text == null) {
                sendSaveResult("cancel");
                return;
            }
            try (OutputStream out = getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IllegalStateException("no stream");
                out.write(text.getBytes(StandardCharsets.UTF_8));
                sendSaveResult("saved");
            } catch (Exception e) {
                sendSaveResult("error");
            }
        } else if (requestCode == REQ_OPEN_BACKUP) {
            if (uri == null) {
                sendOpenedText(null);
                return;
            }
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in == null) throw new IllegalStateException("no stream");
                ByteArrayOutputStream buf = new ByteArrayOutputStream();
                byte[] chunk = new byte[16 * 1024];
                int n;
                while ((n = in.read(chunk)) != -1) {
                    buf.write(chunk, 0, n);
                    // 너무 큰 파일은 끝까지 읽지 않는다. 게임이 크기를 보고 거절한다
                    if (buf.size() > MAX_BACKUP_BYTES) break;
                }
                sendOpenedText(buf.toString(StandardCharsets.UTF_8.name()));
            } catch (Exception e) {
                sendOpenedText("");
            }
        }
    }

    private void sendSaveResult(String result) {
        if (web == null) return;
        web.evaluateJavascript("(function(){var g=globalThis.__GAME__;var b=g&&g.app.backupPanel;"
                + "if(b)b.onNativeSaveResult(" + JSONObject.quote(result) + ");})()", null);
    }

    /** 고른 파일의 글을 게임에 넘긴다. null이면 고르기를 그만둔 것이다 */
    private void sendOpenedText(String text) {
        if (web == null) return;
        String arg = text == null ? "null" : JSONObject.quote(text);
        web.evaluateJavascript("(function(){var g=globalThis.__GAME__;var b=g&&g.app.backupPanel;"
                + "if(b)b.receiveText(" + arg + ");})()", null);
    }

    private void handleBack() {
        if (web == null) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript(BACK_JS, result -> {
            if (result == null || !result.contains("esc")) moveTaskToBack(true);
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        // 안드로이드 12 이하에서만 불린다. 13부터는 handleBack이 받는다
        handleBack();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onPause() {
        // 앱을 내리면 소리를 멈춘다. 게임도 화면이 가려지면 스스로 멈추지만, 확실히 하려고 직접 알린다
        if (web != null) {
            web.evaluateJavascript("globalThis.__GAME__&&globalThis.__GAME__.app.soundEngine.setPaused(true)", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("globalThis.__GAME__&&globalThis.__GAME__.app.soundEngine.setPaused(false)", null);
        }
        hideSystemBars();
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
