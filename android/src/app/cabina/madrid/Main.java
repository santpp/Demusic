package app.cabina.madrid;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/** The game in a full screen of its own. Every file comes out of the package, so it needs no network. */
public class Main extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private WebView web;
  private Voice voice;
  private ValueCallback<Uri[]> picked;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { // draw beside the camera hole too
      WindowManager.LayoutParams p = w.getAttributes();
      p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1);
      w.setAttributes(p);
    } catch (Exception e) { /* older system */ }
    web = new WebView(this);
    web.setBackgroundColor(0xff000000);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setLayerType(View.LAYER_TYPE_NONE, null);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true);
    s.setSupportZoom(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " CabinaApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !HOST.equals(Uri.parse(url).getHost()); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = done;
        try { startActivityForResult(p.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true), 1); } catch (Exception e) { picked = null; return false; }
        return true;
      }
    });
    // the pedals sit in the corners: the system's own edge gestures must not hold a finger back there
    if (Build.VERSION.SDK_INT >= 29) web.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
      @Override public void onLayoutChange(View v, int l, int t, int r, int b, int ol, int ot, int or, int ob) {
        int h = (int) (200 * getResources().getDisplayMetrics().density), x = r - l, y = b - t;
        try { View.class.getMethod("setSystemGestureExclusionRects", java.util.List.class).invoke(v, java.util.Arrays.asList(new android.graphics.Rect(0, y - h, h, y), new android.graphics.Rect(x - h, y - h, x, y))); } catch (Exception e) { /* older system */ }
      }
    });
    voice = new Voice();
    web.addJavascriptInterface(voice, "CabinaVoice");
    setContentView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private WebResourceResponse serve(Uri u) {
    if ("data".equals(u.getScheme()) || "blob".equals(u.getScheme())) return null;
    String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
    if (p.isEmpty()) p = "index.html";
    if (HOST.equals(u.getHost()) && p.matches("voice/[0-9]+\\.wav")) try {
      return new WebResourceResponse("audio/wav", null, new FileInputStream(new File(getCacheDir(), p.substring(6))));
    } catch (IOException e) { /* already gone */ }
    if (HOST.equals(u.getHost())) try {
      WebResourceResponse r = new WebResourceResponse(type(p), null, getAssets().open("www/" + p));
      r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
      return r;
    } catch (IOException e) { /* not in the package */ }
    return new WebResourceResponse("text/plain", null, 404, "Not found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  /** The tablet's own Spanish voice: it writes each phrase to a file, and the game plays it through the train's loudspeakers. */
  private final class Voice {
    private TextToSpeech tts;
    private int state; // 0 starting, 1 ready, 2 none
    private final java.util.ArrayList<String[]> waiting = new java.util.ArrayList<String[]>();

    @JavascriptInterface public synchronized void say(int id, String text) {
      final String[] q = { String.valueOf(id), text };
      if (state == 1) write(q); else if (state == 2) done(q[0], false); else waiting.add(q);
      if (tts == null) tts = new TextToSpeech(Main.this, new TextToSpeech.OnInitListener() { @Override public void onInit(int s) { ready(s); } });
    }
    private synchronized void ready(int s) {
      state = s == TextToSpeech.SUCCESS && tts.setLanguage(new Locale("es", "ES")) >= TextToSpeech.LANG_AVAILABLE ? 1 : 2;
      if (state == 1) {
        tts.setSpeechRate(.95f);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
          @Override public void onStart(String id) { }
          @Override public void onDone(String id) { done(id, true); }
          @Override public void onError(String id) { done(id, false); }
        });
      }
      for (String[] q : waiting) if (state == 1) write(q); else done(q[0], false);
      waiting.clear();
    }
    private void write(String[] q) { if (tts.synthesizeToFile(q[1], null, new File(getCacheDir(), q[0] + ".wav"), q[0]) != TextToSpeech.SUCCESS) done(q[0], false); }
    private void done(final String id, final boolean ok) {
      runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("window.cabinaVoice&&cabinaVoice(" + id + "," + ok + ")", null); } });
    }
    synchronized void stop() { if (tts != null) tts.shutdown(); state = 2; }
  }

  private static String type(String p) {
    String e = p.substring(p.lastIndexOf('.') + 1);
    switch (e) {
      case "html": return "text/html";
      case "js": return "text/javascript";
      case "css": return "text/css";
      case "json": return "application/json";
      case "svg": return "image/svg+xml";
      case "png": return "image/png";
      case "webp": return "image/webp";
      case "jpg": return "image/jpeg";
      case "wav": return "audio/wav";
      case "mp3": return "audio/mpeg";
      case "woff2": return "font/woff2";
      case "txt": return "text/plain";
      default: return "application/octet-stream";
    }
  }

  @Override protected void onActivityResult(int code, int result, Intent d) {
    if (picked == null) return;
    Uri[] o = null;
    if (result == RESULT_OK && d != null) {
      if (d.getClipData() != null) {
        o = new Uri[d.getClipData().getItemCount()];
        for (int i = 0; i < o.length; i++) o[i] = d.getClipData().getItemAt(i).getUri();
      } else if (d.getData() != null) o = new Uri[] { d.getData() };
    }
    picked.onReceiveValue(o);
    picked = null;
  }

  @Override public void onWindowFocusChanged(boolean on) {
    super.onWindowFocusChanged(on);
    if (on) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  /** Back pauses the journey, or closes what is open; from the menu it leaves. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return 1}if(document.querySelector('.hud')){dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return 1}return 0})()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); }
    });
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); playing(); }
  /** Tell Android 13 and later that a game is being played, so that it keeps its best cores and clock speeds for it. */
  private void playing() {
    if (Build.VERSION.SDK_INT >= 33) try {
      Class<?> c = Class.forName("android.app.GameState");
      Object m = getSystemService("game"), s = c.getConstructor(boolean.class, int.class).newInstance(false, 3); // gameplay that must not be interrupted
      m.getClass().getMethod("setGameState", c).invoke(m, s);
    } catch (Exception e) { /* not on this system */ }
  }
  @Override protected void onDestroy() { voice.stop(); web.destroy(); super.onDestroy(); }
}
