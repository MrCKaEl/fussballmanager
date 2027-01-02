# Android-App

Eine kleine Hülle um das Spiel, für alle, deren Browser Websitedaten sperrt oder löscht. Eine Klasse (`src/Spiel.java`), keine fremden Bibliotheken, kein Gradle.

- **Speicher:** Die WebView der App hat ihren eigenen Datenordner, getrennt von Chrome, Samsung-Browser und der installierten Web-App. Eine Trusted Web Activity hätte das nicht, sie zeigt das Spiel im Browser des Geräts an.
- **Neue Spielversionen** kommen wie in der Web-App über `sw.js` von GitHub Pages. Die App muss dafür nicht neu gebaut werden. Neu bauen nur, wenn sich in `android/` oder am Symbol etwas ändert.
- **Die Adresse des Spiels darf sich nicht ändern**, der Spielstand hängt auch in der App daran.
- **Berechtigung:** nur `INTERNET`. Andere Adressen als die des Spiels sperrt `pruefen`, auch für das Hintergrundprogramm.
- **Dateien von außen:** Die App meldet sich bei „Öffnen mit“ und „Teilen“ für JSON. `Spiel.annehmen` liest die Datei, `fmDateiDa` in `js/ui-app.js` holt sie ab: Datensatz geht an den Import, ein Spielstand fragt vorher.
- **Neue Fassung der App:** `VERSION` und `HUELLE` in `js/ui-app.js` gemeinsam erhöhen, ältere Fassungen zeigen dann in den Optionen einen Hinweis.
- **Brücke:** Die Seite erkennt die App an `window.FmApp` (`inHuelle` in `js/ui-app.js`). `FmApp.sichern(name, daten)` öffnet die Dateiauswahl von Android, das Ergebnis meldet `fmGesichert`. Herunterladen per Link kann die WebView nicht, neue Exporte müssen über die Brücke. „Text kopieren“ fehlt in der App, die WebView verweigert es.

## Bauen

1. Zahl in `VERSION` erhöhen, sonst nimmt Android die neue Datei nicht als Aktualisierung an.
2. `ANDROID_JAR=… R8_JAR=… SCHLUESSEL=… KENNWORT=… android/bauen.sh app/fussballmanager.apk`
3. `app/fussballmanager.apk` mit einchecken, von dort lädt man sie herunter.

Ohne Android-SDK geht es mit `apt install aapt zipalign apksigner`, `android-all` von Robolectric (Maven Central, Version 14) als `ANDROID_JAR` und `r8.jar` von `storage.googleapis.com/r8-releases/raw/8.7.18/`.

**Der Schlüssel gehört nie in dieses Repo.** Er muss bei jeder Fassung derselbe sein, sonst verweigert Android die Aktualisierung.

`android.yml` baut am Pull Request mit einem Wegwerfschlüssel und spielt `pruefen.mjs` auf einem simulierten Gerät durch.
