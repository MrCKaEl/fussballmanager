package io.github.mrckael.fussballmanager;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

/** Hülle um das Spiel: lädt es von seiner Adresse und hält den Spielstand im eigenen Speicher der App, getrennt von jedem Browser.
 *  Neue Spielversionen holt das Spiel selbst (sw.js), die Hülle ändert sich nur selten. SEITE, VERSION und TEST setzt bauen.sh ein (Datei Bau.java). */
public class Spiel extends Activity {
  static final int LADEN = 1, SICHERN = 2;
  static final Uri HEIM = Uri.parse(Bau.SEITE);
  WebView web;
  ValueCallback<Uri[]> wartet; // die Dateiauswahl der Seite
  volatile String datei; // aus „Öffnen mit“ oder „Teilen“, bis die Seite sie abholt
  static final int HOECHSTENS = 40 << 20;

  /** Nur die Adresse des Spiels, alles andere bleibt draußen. */
  static boolean erlaubt(Uri u) {
    return HEIM.getScheme().equals(u.getScheme()) && HEIM.getEncodedAuthority().equals(u.getEncodedAuthority())
        && u.getPath() != null && u.getPath().startsWith(HEIM.getPath());
  }
  static WebResourceResponse pruefen(Uri u) {
    String s = u.getScheme();
    if (erlaubt(u) || "data".equals(s) || "blob".equals(s)) return null; // null heißt: normal laden
    return new WebResourceResponse("text/plain", "utf-8", 403, "Gesperrt", null, new ByteArrayInputStream(new byte[0]));
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WebView.setWebContentsDebuggingEnabled(Bau.TEST);
    ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return pruefen(r.getUrl()); }
    });
    aufbauen(b);
    // Nicht noch einmal, wenn Android die App aus der Übersicht wiederherstellt
    if (b == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) annehmen(getIntent());
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); annehmen(i); }

  /** Eine Datei aus einer anderen App lesen und der Seite Bescheid geben. Was darin steht, prüft das Spiel. */
  void annehmen(Intent i) {
    Uri u = Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : null;
    if (u == null || !"content".equals(u.getScheme())) return;
    new Thread(() -> {
      String text = ""; // leer heißt: ließ sich nicht lesen
      try (InputStream von = getContentResolver().openInputStream(u)) {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] teil = new byte[65536]; int n;
        while ((n = von.read(teil)) > 0 && o.size() <= HOECHSTENS) o.write(teil, 0, n);
        if (o.size() <= HOECHSTENS) text = o.toString("UTF-8");
      } catch (IOException | RuntimeException e) { text = ""; }
      datei = text;
      runOnUiThread(() -> web.evaluateJavascript("window.fmDateiDa&&fmDateiDa()", null)); // lädt die Seite noch, fragt sie am Ende selbst nach
    }).start();
  }

  void aufbauen(Bundle b) {
    web = new WebView(this);
    web.setBackgroundColor(0xff0c3d24);
    WebSettings e = web.getSettings();
    e.setJavaScriptEnabled(true);
    e.setDomStorageEnabled(true);
    e.setDatabaseEnabled(true);
    e.setAllowFileAccess(false);
    e.setAllowContentAccess(true); // nur für die Datei, die man selbst auswählt
    e.setGeolocationEnabled(false);
    e.setTextZoom(100);
    e.setUserAgentString(e.getUserAgentString() + " FussballmanagerApp/" + Bau.VERSION);
    web.addJavascriptInterface(new Bruecke(), "FmApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return !erlaubt(r.getUrl()); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) { return pruefen(r.getUrl()); }
      @Override public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError f) { if (r.isForMainFrame()) ohneNetz(w); }
      @Override public void onReceivedHttpError(WebView w, WebResourceRequest r, WebResourceResponse a) { if (r.isForMainFrame()) ohneNetz(w); }
      // Räumt Android bei wenig Arbeitsspeicher die Anzeige weg, neu aufbauen statt abstürzen. Der Spielstand ist gespeichert.
      @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { w.destroy(); aufbauen(null); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> antwort, FileChooserParams p) {
        if (wartet != null) wartet.onReceiveValue(null);
        wartet = antwort;
        // Alle Dateien zeigen: Android erkennt heruntergeladene .json-Dateien oft nicht und würde sie sonst ausgrauen
        return starten(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), LADEN);
      }
    });
    setContentView(web);
    web.requestFocus();
    if (b == null || web.restoreState(b) == null) web.loadUrl(Bau.SEITE);
  }

  /** Nur beim allerersten Start ohne Internet zu sehen, danach liegt das Spiel auf dem Gerät. */
  void ohneNetz(WebView w) {
    w.loadDataWithBaseURL(null, "<!DOCTYPE html><html lang=de><meta charset=utf-8><meta name=viewport content='width=device-width'>"
      + "<body style='background:#0c3d24;color:#fff;font:18px/1.5 sans-serif;padding:32px;max-width:520px;margin:auto'><h1>Gerade nicht erreichbar</h1>"
      + "<p>Beim ersten Start lädt die App das Spiel einmal aus dem Internet. Danach läuft es auch ohne.</p>"
      + "<button onclick='FmApp.neuVersuchen()' style='font:inherit;padding:14px 22px;border:0;border-radius:10px'>Noch einmal versuchen</button>", "text/html", "utf-8", null);
  }

  boolean starten(Intent i, int was) {
    try { startActivityForResult(i, was); return true; }
    catch (RuntimeException e) { if (was == LADEN) wartet = null; else melden(false); return false; }
  }
  void melden(boolean gut) { web.evaluateJavascript("window.fmGesichert&&fmGesichert(" + gut + ")", null); }
  File ablage() { return new File(getCacheDir(), "sicherung"); } // auf der Platte, falls Android die App während der Dateiauswahl beendet

  class Bruecke {
    /** Die Datei aus „Öffnen mit“, null ohne. Nur einmal abzuholen. */
    @JavascriptInterface public String datei() { String d = datei; datei = null; return d; }
    @JavascriptInterface public void neuVersuchen() { runOnUiThread(() -> web.loadUrl(Bau.SEITE)); }
    /** Spielstand als Datei sichern, den Ort wählt man im Fenster von Android. */
    @JavascriptInterface public void sichern(String name, String daten) {
      try (OutputStream o = new FileOutputStream(ablage())) { o.write(daten.getBytes(StandardCharsets.UTF_8)); }
      catch (IOException e) { runOnUiThread(() -> melden(false)); return; }
      runOnUiThread(() -> starten(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
        .setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SICHERN));
    }
  }

  @Override protected void onActivityResult(int was, int wie, Intent i) {
    Uri u = wie == RESULT_OK && i != null ? i.getData() : null;
    if (was == LADEN && wartet != null) { wartet.onReceiveValue(u == null ? null : new Uri[]{u}); wartet = null; }
    if (was != SICHERN) return;
    if (u != null) new Thread(() -> {
      boolean gut = false;
      try (InputStream von = new FileInputStream(ablage()); OutputStream nach = getContentResolver().openOutputStream(u, "w")) {
        byte[] teil = new byte[65536]; int n;
        while ((n = von.read(teil)) > 0) nach.write(teil, 0, n);
        gut = true;
      } catch (IOException | RuntimeException e) { gut = false; }
      ablage().delete();
      boolean ok = gut; runOnUiThread(() -> melden(ok));
    }).start();
    else ablage().delete();
  }

  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); } // im Büro angekommen: App nur weglegen, nicht beenden
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
