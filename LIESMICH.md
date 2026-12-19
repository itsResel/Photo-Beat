# Photo Beat Galerie – Einrichtung

Das Paket hat zwei Teile:

- **site/** – die Galerie-Seite für Cloudflare Pages (nur die Datei `_worker.js`)
- **box/** – die Skripte für den Fotobox-PC (`galerie.py`, `r2_test.py`, Vorlage für die `.env`)

## 1. Galerie-Seite online stellen (Mittwoch)

Am einfachsten mit Wrangler, dem Kommandozeilen-Werkzeug von Cloudflare (braucht Node.js):

1. Eingabeaufforderung im entpackten Ordner öffnen.
2. `npx wrangler login` – öffnet den Browser, dort mit deinem Cloudflare-Konto bestätigen.
3. `npx wrangler pages deploy site --project-name photobeat-galerie`
   Beim ersten Mal fragt Wrangler, ob das Projekt angelegt werden soll: mit Ja bestätigen, Produktions-Branch `main`.

Danach im Cloudflare-Dashboard:

4. **Workers & Pages → photobeat-galerie → Einstellungen → Bindungen → Hinzufügen → R2-Bucket**
   Variablenname: `BUCKET`, Bucket: `photobeat-galerie`. Speichern.
5. Einmal neu veröffentlichen (Schritt 3 wiederholen), damit die Bindung greift.
6. Testen unter `https://photobeat-galerie.pages.dev` – es sollte „Photo Beat Fotobox“ erscheinen.

## 2. Eigene Domain galerie.photo-beat.de

1. **Workers & Pages → photobeat-galerie → Benutzerdefinierte Domains → Domain einrichten** → `galerie.photo-beat.de`
2. Cloudflare zeigt einen CNAME an. Bei deinem DNS-Anbieter eintragen:
   Name/Host: `galerie` · Typ: `CNAME` · Ziel: `photobeat-galerie.pages.dev`
3. Warten, bis Cloudflare „Aktiv“ anzeigt (meist wenige Minuten bis 1 Stunde). Das SSL-Zertifikat kommt automatisch.

## 3. Fotobox-PC

1. Ordner `box/` auf den Fotobox-PC kopieren, z. B. in den Ordner deines Flask-Servers.
2. `env-vorlage.txt` in `.env` umbenennen (oder deine fertige `.env` nehmen) und `BREEZE_ORDNER` eintragen (der Breeze-Ausgabeordner, z. B. `...\Dokumente\PhotoboothImages`; Tagesordner darin werden mit beobachtet).
3. `pip install boto3 python-dotenv qrcode[pil] pillow`
4. `python r2_test.py` – prüft die Verbindung.

## Ablauf bei einem Event

1. Event anlegen:
   `python galerie.py neu hochzeit-anna-max "Hochzeit Anna & Max" 14.06.2027 sonnenschein`
   → Galerie-Link + `qr_hochzeit-anna-max.png` für Tischkärtchen. Das Passwort ist optional.
2. Während des Events laufen lassen:
   `python galerie.py beobachten`
   → jedes neue Breeze-Foto wird automatisch hochgeladen.
3. KI-Bilder aus dem Flask-Server: `galerie.ki_ankuendigen(dateiname)` sofort nach dem Foto (die Bildseite zeigt dann „Dein KI-Bild wird gerade erstellt“), danach `galerie.hochladen(pfad, "ki")` und `galerie.ki_abbrechen(dateiname)`. Klappt die KI nicht, nur `ki_abbrechen`: Die Seite sagt dann Bescheid und zeigt das normale Foto.
   Link für den QR-Code zum Einzelfoto: `galerie.foto_link(dateiname)`, als Bild: `galerie.qr_bild(dateiname)` (landet im Ordner `qr/`). Einzelfotos brauchen kein Passwort.
4. Zweiter Bildschirm / Beamer: `/live/<event>` im Browser öffnen und F11 drücken. Läuft als Diashow, neue Fotos kommen sofort mit „Neu!“ dran, unten rechts steht der QR-Code zur Galerie.
5. Nach dem Event: `python galerie.py zip` packt alle Bilder in eine ZIP. In der Galerie erscheint dann der Knopf „Alle Bilder herunterladen“.
6. `python galerie.py links` zeigt jederzeit die Links zum aktuellen Event.

Für jedes Foto wird automatisch ein kleines Vorschaubild mit hochgeladen, damit die Galerie auf dem Handy schnell lädt.

Alle Bilder werden nach 90 Tagen automatisch gelöscht (Regel im Bucket).

## Adressen der Galerie

- `/e/<event>` – Gesamtgalerie (mit Passwort, falls gesetzt)
- `/live/<event>` – Diashow für den zweiten Bildschirm
- `/f/<event>/<datei>` – Einzelfoto mit „Bild speichern“, zeigt auch die KI-Version, sobald sie da ist

## Aktualisieren über GitHub

Die Galerie hängt an diesem Repo. Jede Änderung auf `main` wird von Cloudflare Pages automatisch neu veröffentlicht (Projekt `photobeat-galerie`, Ausgabeordner `site`, R2-Bindung `BUCKET`).

## Galerie personalisieren

Für jedes Event kann die Galerie ein eigenes Design bekommen. Ohne Angaben bleibt das Photo-Beat-Design.

```
python galerie.py design --farbe "#b08a55" --logo "C:\Kunden\anna-max\logo.png"
python galerie.py design --text "Danke, dass ihr mit uns gefeiert habt!" --hell
python galerie.py design --link "Unsere Hochzeitswebsite|https://..." --link "Instagram|https://..."
python galerie.py design --links-loeschen      # alle Links wieder raus
python galerie.py design --zuruecksetzen       # zurück zum Photo-Beat-Design
```

- `--farbe`: Akzentfarbe für Buttons und Überschriften (Hex-Code). Die Schrift auf den Buttons passt sich automatisch an (hell/dunkel).
- `--logo`: Logo des Kunden (PNG/WEBP mit transparentem Hintergrund am besten). Ersetzt oben das Photo-Beat-Logo, auch in der Live-Diashow.
- `--hell` / `--dunkel`: heller oder dunkler Hintergrund.
- `--text`: Begrüßung unter dem Titel.
- `--link`: Buttons zu eigenen Seiten, nur https-Adressen, höchstens 6.

Unten auf jeder Galerie steht immer „Fotobox & Galerie von Photo Beat“ mit Link zu photo-beat.de.

## Verwaltung

**https://photobeat-galerie.pages.dev/admin** (nur diese Adresse, unter galerie.photo-beat.de/admin ist sie gesperrt).
Anmeldung über Cloudflare Access mit einem Einmal-Code per Mail an theres.wostratzky@gmail.com.

- Events anlegen, bearbeiten, löschen
- Design pro Event (Farbe, Logo, hell/dunkel, Begrüßung, Links) mit Vorschau
- Bilder hochladen (Drag & Drop) und einzelne Bilder löschen
- „An der Box aktivieren“: Die Box (`python galerie.py beobachten`) lädt neue Fotos dann automatisch in dieses Event
- QR-Code zur Galerie als PNG
- Termine (`/admin/termine`): Pro Wochentag gilt buchbar, auf Anfrage oder nicht buchbar. Einzelne Tage und Zeiträume (Urlaub) gehen vor. Eine Anfrage blockt ihren Tag von selbst
- Tage vor dem 1.1.2027 sind auf der Website gesperrt (`ERSTER_TAG` in `site/_worker.js`), auch wenn die Verwaltung sie als buchbar zeigt
- Anfragen (`/admin/anfragen`): „Zusagen“ macht den Tag gebucht, „Absagen“ gibt ihn wieder frei
- Foto per E-Mail und Kontakte (Firmen): im Event unter „Foto per E-Mail und Kontakte“ einschalten. „Gast kann es sich schicken lassen“ zeigt das Foto sofort, „E-Mail vor dem Download“ hält es bis zur Eingabe unscharf. Listen unter `/admin/kontakte/<event>`. Neuigkeiten nur nach Bestätigung per E-Mail (Double-Opt-in). Versand an Gäste braucht in Cloudflare zusätzlich `MAIL_ABSENDER` mit einer bei Resend freigegebenen Domain, z. B. `fotobox@send.photo-beat.de`. Kostenloser Resend-Tarif: 100 E-Mails am Tag, der Rest bleibt liegen und lässt sich mit „Jetzt senden“ nachschicken
- Wechselnde Sprüche auf dem Druck: in `site/box/live/<welt>.html` im Feld `data-sp` der Druckvorlage, mit `|` getrennt, `/` = neue Zeile, `{name}` = Name. Auf der Box gibt es den Wechsel noch nicht: Breeze druckt pro Profil eine feste Vorlage, der Fotobox-Server muss sie nach jedem Foto austauschen
- Website photo-beat.de: alles in `site/box/`, Vorschau unter `/box-vorschau/` (Passwort). Hauptadresse ist **www.photo-beat.de** (im Pages-Projekt eingetragen, im KeyHelp per CNAME `www` → `photobeat-galerie.pages.dev`). photo-beat.de ohne www und photo-beat-box.de leitet der Keyweb-Server weiter. Alte Adressen der Fotoseite leitet `ALT` in `site/_worker.js` um
- Die frühere eigene Fotoseite liegt komplett im Git-Zweig `fotoseite`, die Texte zusätzlich in `quellen/foto/`
- E-Mail bei neuer Anfrage: Konto bei resend.com mit info@photo-beat.de anlegen, dort einen API-Schlüssel mit „Sending access“ erstellen und im Pages-Projekt als Secret `MAIL_SCHLUESSEL` eintragen, danach neu bereitstellen. Prüfen mit „Test-E-Mail senden“ unter Anfragen. Die E-Mail enthält keine Kundendaten, nur Datum und Anlass

Technik: Access-App „photobeat-galerie - Cloudflare Pages“ schützt `photobeat-galerie.pages.dev/admin` und `/api/admin`.
Im Pages-Projekt stehen dafür die Variablen `ACCESS_TEAM` (kleinwerk), `ACCESS_AUD` und `ADMIN_EMAIL`. Der Worker prüft das Access-Token selbst noch einmal.

## Breeze

In Breeze unter **File → Edit QR code…** diesen Text eintragen und in den Output Settings „Display QR code“ einschalten:

```
https://galerie.photo-beat.de/b/{filename}
```

Die Galerie sucht das Foto zuerst im aktiven Event, dann in allen anderen. Ist es noch nicht hochgeladen, wartet die Seite und lädt sich neu.

## Drucken vom Handy

1. Drucker per USB an den Box-PC, Mitsubishi-Treiber installieren, in den Druckereinstellungen 10 × 15 als Standard wählen.
2. `pip install pywin32`, in der `.env` optional `DRUCKER=` mit dem Namen aus „Drucker & Scanner“ (leer = Standarddrucker).
3. Neben `python galerie.py beobachten` ein zweites Fenster mit `python galerie.py drucken` starten.
4. In der Verwaltung beim Event „Drucker bei diesem Event benutzen“ anhaken, optional „Gäste dürfen selbst drucken“ und Limits setzen.

Gäste sehen dann auf ihrer Bildseite „Ausdrucken“. Du kannst in der Verwaltung jedes Bild über 🖨 drucken.
Die Übersicht zeigt, ob der Drucker verbunden ist und wie viel Papier ungefähr noch da ist (400 Blatt pro Rolle, „Neue Papierrolle eingelegt“ setzt den Zähler zurück).
Das Bild wird randlos auf das Papier gefüllt, ein schmaler Rand kann dabei abgeschnitten werden.

## Autostart und Fernwartung

**Autostart:** `box\fotobox-start.bat` in den Ordner mit `galerie.py` und `.env` legen, eine Verknüpfung davon in den Autostart-Ordner (`Windows + R` → `shell:startup`). Die Datei wartet auf Internet und startet `beobachten` und `drucken` minimiert. Stürzt eins ab, startet es nach 10 Sekunden neu.

Damit der Autostart ohne Tastatur klappt:
- Windows-Anmeldung ohne Passwort beim Start: `Windows + R` → `netplwiz` → Haken bei „Benutzer müssen Benutzernamen und Kennwort eingeben“ entfernen.
- Energieoptionen: Bildschirm und Ruhezustand auf „Nie“.
- Breeze: Verknüpfung zu Breeze ebenfalls in `shell:startup` legen und in Breeze das automatische Starten des Fotobox-Modus einschalten.

**Lebenszeichen:** `beobachten` meldet alle 30 Sekunden an die Verwaltung: Box online, Breeze läuft, aktives Event, Fotos heute, letztes Foto, letzter Fehler, freier Speicher. `drucken` meldet Drucker und Papier.

**Fernwartung:** Chrome Remote Desktop (remotedesktop.google.com → Fernzugriff einrichten, PIN festlegen). Damit Breeze beenden/neu starten oder den PC neu starten. Nach einem Neustart läuft dank Autostart alles wieder an.

## Box ausschalten

- **Vor Ort (Kunde/Ansprechperson):** über deinen versteckten Ausgang in Breeze. Statt des Desktops erscheint dann das **Box-Menü** (`box\boxmenue.py`, startet mit `fotobox-start.bat`) mit „Box ausschalten“ und „Fotobox neu starten“. „Zum Desktop“ geht nur mit `MENUE_PIN` aus der `.env` und gilt 15 Minuten.
- **Aus der Verwaltung:** „Box herunterfahren“ oder „Box neu starten“. Die Box holt den Befehl beim nächsten Lebenszeichen ab (max. 30 Sekunden) und fährt nach 60 Sekunden herunter.
- **Automatisch nachts:** In der Verwaltung unter „Automatisch ausschalten“: z. B. ab 22 Uhr (bis 6 Uhr) nach 90 Minuten ohne neues Foto.
- **Blitz, LEDs, Monitor, Drucker:** über eine Master-Slave-Steckdosenleiste. Der PC hängt am Master, alles andere an den Slave-Steckdosen und geht mit dem PC aus.

## Gästebuch auf dem hinteren Touchscreen (Erinnerungs-Paket)

Läuft auf dem Box-PC und funktioniert auch **ohne Internet**. Grüße werden zuerst auf dem Box-PC gespeichert (Ordner `gaestebuch_daten`) und automatisch hochgeladen, sobald Internet da ist.

**Einschalten pro Event:** Verwaltung → Event bearbeiten → „Gästebuch auf dem hinteren Bildschirm“ anhaken → Speichern. Die Box muss das einmal online mitbekommen (vor der Feier mit Internet starten), danach merkt sie es sich auch offline. Ohne Haken zeigt der hintere Bildschirm nur die Diashow.

**Start:** `fotobox-start.bat` startet alles automatisch und öffnet das Gästebuch mit Microsoft Edge im Vollbild auf dem hinteren Bildschirm. Steht der hintere Bildschirm in den Windows-Anzeigeeinstellungen nicht rechts neben dem Hauptbildschirm, oben in der Datei `GB_POS` anpassen. Von Hand: `python galerie.py gaestebuch`, dann `http://localhost:8765` öffnen und F11 drücken. Beenden im Kiosk-Modus: Alt+F4.

**Was die Gäste sehen:** Diashow mit „Tippt hier und schreibt einen Gruß“ → Foto aussuchen (alle Fotos der Feier, Filter nach Uhrzeit oder Fotonummer) → schreiben, malen, Sticker → speichern. Ein Gruß pro Foto: Wer sein Foto wieder antippt, ändert seinen Gruß. Nach 60 Sekunden ohne Tippen geht es zurück zur Diashow. Fertige Grüße bauen sich in der Diashow „lebendig“ auf.

**Fotonummer:** letzte Zahl im Dateinamen (`IMG_0012.jpg` → 12). Steht auch auf der Bildseite in der Galerie.

**Fürs Paar:** In der Galerie erscheint „Unser Gästebuch ansehen“ → `/gb/<event>`: alle Grüße, „Gästebuch abspielen“ (jede Seite baut sich auf) und „Als PDF speichern“.

**Fotomosaik:** In der Verwaltung beim Event ein Motiv hochladen (z. B. ein Paarfoto vom Brautpaar). An der Box wächst das Mosaik in der Diashow mit jedem Foto. In der Paar-Seite `/gb/<event>` entsteht es aus allen Fotos in groß zum Herunterladen.

**Video:** Auf der Paar-Seite „Als Video speichern“ nimmt das Abspielen als Video auf (Chrome oder Edge am Computer: MP4 oder WebM).

**Unpassende Grüße löschen:** Verwaltung → Event → „Grüße ansehen“ → ×. Das löscht den Gruß online. Auf dem Box-PC liegt er dann noch im Ordner `gaestebuch_daten`.

**Welche Fotos zur Auswahl stehen:** alle aus dem Breeze-Ordner vom Feiertag (laut Datum im Event) bis zum nächsten Morgen 8 Uhr. Zum Testen mit alten Fotos in der `.env`: `GAESTEBUCH_ALLE=an`. Zum Testen ohne Haken in der Verwaltung: `GAESTEBUCH=an`.

Einmalig: `pip install pillow` (für die Vorschaubilder), falls noch nicht installiert.

## KI-Stile

Alle KI-Texte stehen in `box/ki-stile.json`. Vorspann und Stil zusammen ergeben den Text für OpenAI. Gäste wählen nur aus dieser Liste, freie Eingaben gibt es nicht.

Test über den eigenen OpenAI-Zugang: `pip install requests`, in der `.env` `OPENAI_API_KEY` und `KI_MODELL` wie im KI-Server eintragen, dann `python ki_test.py tresor` oder `python ki_test.py` für alle. Die Übersicht liegt danach in `box/ki-test/ergebnis.html`.
Im KI-Server denselben Text benutzen: `from ki_test import prompt` und `prompt("tresor")`.
