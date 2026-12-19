"""
Photo Beat – Galerie-Upload für die Fotobox
Liegt im selben Ordner wie die .env.

Einmalig installieren:
    pip install boto3 python-dotenv qrcode[pil]

Benutzung in der Eingabeaufforderung:
    python galerie.py neu <event-id> "<Titel>" <Datum> [Passwort]
        Legt ein neues Event an, merkt es sich als aktuelles Event und
        speichert einen QR-Code zur Galerie als PNG (für Tischkärtchen).
        Beispiel: python galerie.py neu hochzeit-anna-max "Hochzeit Anna & Max" 14.06.2027 sonnenschein

    python galerie.py beobachten
        Lädt jedes neue Foto aus BREEZE_ORDNER automatisch hoch (Strg+C beendet).

    python galerie.py hochladen <datei> [fotos|ki]
        Lädt eine einzelne Datei hoch, z. B. ein KI-Bild.

    python galerie.py zip
        Nach dem Event: packt alle Bilder des aktuellen Events in eine ZIP-Datei
        und lädt sie hoch. In der Galerie erscheint dann „Alle Bilder herunterladen“.

    python galerie.py design [Optionen]
        Personalisiert die Galerie des aktuellen Events (Farbe, Logo, Text, Links).
        Ohne Angaben bleibt das Photo-Beat-Design. Beispiele:
          python galerie.py design --farbe "#c79a5b" --logo "C:\\Kunden\\anna-max\\logo.png"
          python galerie.py design --text "Danke, dass ihr mit uns gefeiert habt!" --hell
          python galerie.py design --link "Hochzeitswebsite|https://anna-und-max.de"
          python galerie.py design --zuruecksetzen
        Optionen: --farbe, --logo, --text, --link (mehrfach möglich), --hell, --dunkel,
                  --links-loeschen, --zuruecksetzen

    python galerie.py drucken
        Druck-Warteschlange: druckt Aufträge aus der Galerie (Gäste am Handy oder
        die Verwaltung) auf dem Drucker am Box-PC. Läuft neben "beobachten".
        Drucker in der .env:  DRUCKER=Name des Windows-Druckers (leer = Standarddrucker)
        Einmalig:  pip install pywin32

    python galerie.py gaestebuch
        Gästebuch für den hinteren Touchscreen: http://localhost:8765 im Vollbild öffnen.
        Läuft auch ohne Internet, Grüße werden später hochgeladen (siehe gaestebuch.py).

    python galerie.py links
        Zeigt die Adressen von Galerie und Live-Diashow für das aktuelle Event.

Aus dem Flask-Server heraus:
    import galerie
    galerie.ki_ankuendigen(dateiname)      # "KI-Bild kommt noch" auf der Bildseite
    galerie.hochladen(pfad, "ki")          # KI-Bild hochladen
    galerie.ki_abbrechen(dateiname)        # Vormerkung entfernen
    link = galerie.foto_link(dateiname)    # Link für den QR-Code zum Einzelfoto
    png  = galerie.qr_bild(dateiname)      # QR-Code zum Einzelfoto als PNG-Datei
"""
import json
import os
import re
import sys
import time
from pathlib import Path

import boto3
from dotenv import load_dotenv

HIER = Path(__file__).resolve().parent
load_dotenv(HIER / ".env")

BUCKET = os.environ.get("R2_BUCKET", "photobeat-galerie")
GALERIE_URL = os.environ.get("GALERIE_URL", "https://galerie.photo-beat.de").rstrip("/")
EVENT_DATEI = HIER / ".aktuelles_event"
ENDUNGEN = {".jpg", ".jpeg", ".png"}
# Breeze-Unterordner mit Kopien, die nicht in die Galerie sollen
UNTERORDNER_AUS = {"prints", "originals", "copy", "thumbnails", "qr"}

_s3 = None


def s3():
    global _s3
    if _s3 is None:
        _s3 = boto3.client(
            "s3",
            endpoint_url=os.environ["R2_ENDPOINT"],
            aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
            aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
            region_name="auto",
        )
    return _s3


_AKTIV_CACHE = {"t": 0, "ev": ""}


def aktuelles_event(ohne_abbruch=False):
    """Welches Event gerade an der Box läuft.
    Zuerst aus der Verwaltung (galerie.photo-beat.de/admin, Datei _aktiv.json im Bucket),
    sonst aus der lokalen Datei .aktuelles_event (wird bei jeder erfolgreichen Abfrage aktualisiert,
    damit die Box auch ohne Internet weiß, welches Event läuft). Wird 30 Sekunden zwischengespeichert."""
    if time.time() - _AKTIV_CACHE["t"] < 30 and _AKTIV_CACHE["ev"]:
        return _AKTIV_CACHE["ev"]
    ev = ""
    try:
        o = s3().get_object(Bucket=BUCKET, Key="_aktiv.json")
        ev = (json.loads(o["Body"].read().decode("utf-8")).get("event") or "").strip()
        if ev:
            try:
                if not EVENT_DATEI.exists() or EVENT_DATEI.read_text(encoding="utf-8").strip() != ev:
                    EVENT_DATEI.write_text(ev, encoding="utf-8")
            except OSError:
                pass
    except Exception:
        pass
    if not ev and EVENT_DATEI.exists():
        ev = EVENT_DATEI.read_text(encoding="utf-8").strip()
    if not ev:
        if ohne_abbruch:
            return ""
        sys.exit("Kein aktives Event. In der Verwaltung ein Event anlegen oder:  python galerie.py neu <event-id> \"<Titel>\" <Datum>")
    _AKTIV_CACHE.update(t=time.time(), ev=ev)
    return ev


def galerie_link(event=None):
    return f"{GALERIE_URL}/e/{event or aktuelles_event()}"


def foto_link(dateiname, event=None):
    return f"{GALERIE_URL}/f/{event or aktuelles_event()}/{Path(dateiname).name}"


def live_link(event=None):
    return f"{GALERIE_URL}/live/{event or aktuelles_event()}"


def qr_bild(dateiname, event=None):
    """Erzeugt einen QR-Code zum Einzelfoto und gibt den Pfad der PNG-Datei zurück."""
    import qrcode
    ordner = HIER / "qr"
    ordner.mkdir(exist_ok=True)
    ziel = ordner / f"{Path(dateiname).stem}.png"
    qrcode.make(foto_link(dateiname, event), box_size=10, border=2).save(ziel)
    return ziel


def _vorschau(pfad):
    """Kleines Vorschaubild (600 px) für die Galerie, damit sie auf dem Handy schnell lädt."""
    try:
        from PIL import Image, ImageOps
    except ImportError:
        return None
    import io
    with Image.open(pfad) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((600, 600))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=80)
        return buf.getvalue()


def neu(event, titel, datum, passwort=""):
    if not re.fullmatch(r"[a-z0-9-]+", event):
        sys.exit("Event-ID nur mit Kleinbuchstaben, Zahlen und Bindestrich, z. B. hochzeit-anna-max")
    cfg = {"title": titel, "date": datum, "password": passwort}
    s3().put_object(Bucket=BUCKET, Key=f"events/{event}/_config.json",
                    Body=json.dumps(cfg, ensure_ascii=False).encode("utf-8"), ContentType="application/json")
    EVENT_DATEI.write_text(event, encoding="utf-8")
    s3().put_object(Bucket=BUCKET, Key="_aktiv.json", Body=json.dumps({"event": event}).encode("utf-8"), ContentType="application/json")
    _AKTIV_CACHE.update(t=time.time(), ev=event)
    link = galerie_link(event)
    try:
        import qrcode
        bild = HIER / f"qr_{event}.png"
        qrcode.make(link, box_size=12, border=2).save(bild)
        print(f"QR-Code gespeichert: {bild}")
    except ImportError:
        print("Hinweis: Für den QR-Code als Bild  pip install qrcode[pil]")
    print(f"Event angelegt: {titel}")
    print(f"Galerie: {link}" + ("  (mit Passwort)" if passwort else ""))
    print(f"Live-Diashow für den zweiten Monitor: {live_link(event)}")


def _config_lesen(event):
    try:
        o = s3().get_object(Bucket=BUCKET, Key=f"events/{event}/_config.json")
        return json.loads(o["Body"].read().decode("utf-8"))
    except Exception:
        sys.exit(f"Event {event} gibt es noch nicht. Erst  python galerie.py neu ...")


def design(farbe=None, logo=None, text=None, links=None, hell=None, links_loeschen=False, zuruecksetzen=False, event=None):
    event = event or aktuelles_event()
    cfg = _config_lesen(event)
    d = {} if zuruecksetzen else dict(cfg.get("design") or {})
    if farbe is not None:
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", farbe):
            sys.exit('Farbe bitte als Hex-Code, z. B. "#c79a5b"')
        d["farbe"] = farbe
    if logo:
        pfad = Path(logo)
        if not pfad.is_file():
            sys.exit(f"Logo nicht gefunden: {pfad}")
        endung = pfad.suffix.lower()
        if endung not in (".png", ".jpg", ".jpeg", ".webp", ".svg"):
            sys.exit("Logo bitte als PNG, JPG, WEBP oder SVG")
        typ = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml"}[endung]
        name = "logo" + endung
        s3().upload_file(str(pfad), BUCKET, f"events/{event}/branding/{name}", ExtraArgs={"ContentType": typ})
        d["logo"] = name
    if text is not None:
        d["text"] = text
    if hell is not None:
        d["hell"] = hell
    if links_loeschen:
        d["links"] = []
    for l in links or []:
        t, _, u = l.partition("|")
        if not u.startswith("https://"):
            sys.exit(f'Link bitte als "Text|https://...", nicht: {l}')
        d.setdefault("links", []).append({"text": t.strip(), "url": u.strip()})
    cfg["design"] = d
    s3().put_object(Bucket=BUCKET, Key=f"events/{event}/_config.json",
                    Body=json.dumps(cfg, ensure_ascii=False).encode("utf-8"), ContentType="application/json")
    print(f"Design für {event} gespeichert:")
    print(json.dumps(d, ensure_ascii=False, indent=2))
    print(f"Ansehen: {galerie_link(event)}")


def hochladen(pfad, ordner="fotos", event=None, name=None):
    pfad = Path(pfad)
    name = name or pfad.name
    event = event or aktuelles_event()
    typ = "image/png" if pfad.suffix.lower() == ".png" else "image/jpeg"
    s3().upload_file(str(pfad), BUCKET, f"events/{event}/{ordner}/{name}", ExtraArgs={"ContentType": typ})
    klein = _vorschau(pfad)
    if klein:
        s3().put_object(Bucket=BUCKET, Key=f"events/{event}/thumbs/{ordner}/{name}", Body=klein, ContentType="image/jpeg")
    return foto_link(name, event)


def galerie_name(datei, warten=20):
    """Name, unter dem ein Breeze-Foto in die Galerie kommt = {filename} im Breeze-QR-Code.
    Hat das Profil eine Ausgabe (z. B. „JPEG copy only“), setzt Breeze für {filename} den Namen der
    Ausgabedatei ein (prints\\261207_170111.jpg), nicht IMG_0017.JPG. Den Namen liest diese Funktion
    aus der .xml, die Breeze neben jedes Foto legt. Ohne Ausgabe bleibt es beim Fotonamen."""
    p = Path(datei)
    ende = time.time() + warten
    while True:
        if not p.is_absolute():
            ordner = Path(os.environ.get("BREEZE_ORDNER", ""))
            treffer = [x for x in ordner.rglob(p.name) if not (UNTERORDNER_AUS & {t.lower() for t in x.relative_to(ordner).parts[:-1]})] if ordner.is_dir() else []
            kandidat = max(treffer, key=lambda x: x.stat().st_mtime) if treffer else None
        else:
            kandidat = p
        xml = kandidat.with_suffix(".xml") if kandidat else None
        if xml and xml.exists():
            try:
                m = re.search(r"<output[^>]*>([^<]+)</output>", xml.read_text(encoding="utf-8", errors="replace"))
                if m and m.group(1).strip():
                    return Path(m.group(1).strip().replace("\\", "/")).name
            except OSError:
                pass
            return p.name
        if time.time() > ende:
            return p.name
        time.sleep(0.5)


def ki_ankuendigen(dateiname, event=None):
    """Merkt in der Galerie vor, dass zu diesem Foto noch ein KI-Bild kommt.
    Die Bildseite zeigt dann „Dein KI-Bild wird gerade erstellt“, bis es da ist."""
    event = event or aktuelles_event()
    s3().put_object(Bucket=BUCKET, Key=f"events/{event}/kiwarten/{Path(dateiname).name}", Body=b"1", ContentType="text/plain")


def ki_abbrechen(dateiname, event=None):
    """Entfernt die Vormerkung wieder (KI-Bild ist da oder hat nicht geklappt)."""
    event = event or aktuelles_event()
    s3().delete_object(Bucket=BUCKET, Key=f"events/{event}/kiwarten/{Path(dateiname).name}")


def zip_hochladen(event=None):
    import tempfile
    import zipfile
    event = event or aktuelles_event()
    keys = []
    for ordner in ("fotos", "ki"):
        weiter = None
        while True:
            args = {"Bucket": BUCKET, "Prefix": f"events/{event}/{ordner}/"}
            if weiter:
                args["ContinuationToken"] = weiter
            r = s3().list_objects_v2(**args)
            keys += [o["Key"] for o in r.get("Contents", [])]
            weiter = r.get("NextContinuationToken")
            if not weiter:
                break
    if not keys:
        sys.exit("Keine Bilder gefunden.")
    with tempfile.TemporaryDirectory() as tmp:
        ziel = Path(tmp) / "alle-fotos.zip"
        with zipfile.ZipFile(ziel, "w", zipfile.ZIP_STORED) as z:
            for i, k in enumerate(keys, 1):
                teile = k.split("/")
                datei = Path(tmp) / "x"
                s3().download_file(BUCKET, k, str(datei))
                z.write(datei, f"{'KI-Bilder' if teile[2] == 'ki' else 'Fotos'}/{teile[-1]}")
                print(f"\r{i}/{len(keys)} Bilder gepackt", end="")
        print("\nLade ZIP hoch …")
        s3().upload_file(str(ziel), BUCKET, f"events/{event}/alle-fotos.zip", ExtraArgs={"ContentType": "application/zip"})
    print(f"Fertig. In der Galerie gibt es jetzt „Alle Bilder herunterladen“: {galerie_link(event)}")


def _fertig(pfad, warten=1.0):
    """Wartet, bis Breeze die Datei fertig geschrieben hat."""
    try:
        a = pfad.stat().st_size
        time.sleep(warten)
        return a > 0 and a == pfad.stat().st_size
    except FileNotFoundError:
        return False


def beobachten():
    ordner = Path(os.environ.get("BREEZE_ORDNER", ""))
    if not ordner.is_dir():
        sys.exit("BREEZE_ORDNER in der .env fehlt oder stimmt nicht.")
    event = None
    erledigt, erledigt_datei = set(), None
    stat = {"heute": 0, "letztes_foto": None, "fehler": None, "tag": time.strftime("%Y-%m-%d")}
    letztes = 0
    while True:
        if time.time() - letztes > 30:
            if stat["tag"] != time.strftime("%Y-%m-%d"):
                stat.update(heute=0, tag=time.strftime("%Y-%m-%d"))
            lebenszeichen({"event": event, "uploads_heute": stat["heute"], "letztes_foto": stat["letztes_foto"], "fehler": stat["fehler"]})
            letztes = time.time()
            if box_pruefen(stat["letztes_foto"]):
                return
        neu_ev = aktuelles_event()
        if neu_ev != event:
            wechsel = event is not None
            event = neu_ev
            erledigt_datei = HIER / f".hochgeladen_pfade_{event}.txt"
            erledigt = set(erledigt_datei.read_text(encoding="utf-8").split("\n")) if erledigt_datei.exists() else set()
            if wechsel:
                # Event in der Verwaltung gewechselt: Fotos, die schon im Ordner liegen, gehören zum alten Event.
                vorhanden = [str(f.relative_to(ordner)) for f in ordner.rglob("*") if f.is_file() and f.suffix.lower() in ENDUNGEN]
                erledigt.update(vorhanden)
                with erledigt_datei.open("a", encoding="utf-8") as d:
                    d.write("\n".join(vorhanden) + "\n")
            # Nur Fotos ab dem ersten Start für dieses Event hochladen (alte Events im Ordner bleiben draußen)
            start_datei = HIER / f".start_{event}.txt"
            if not start_datei.exists():
                start_datei.write_text(str(time.time()), encoding="utf-8")
            ab_zeit = float(start_datei.read_text(encoding="utf-8").strip() or 0)
            print(f"Beobachte {ordner} für Event „{event}“ … (Strg+C beendet)")
        for f in sorted((x for x in ordner.rglob("*") if x.is_file() and not (UNTERORDNER_AUS & {t.lower() for t in x.relative_to(ordner).parts[:-1]})), key=lambda x: x.stat().st_mtime):
            if f.stat().st_mtime < ab_zeit:
                continue
            schluessel = str(f.relative_to(ordner))  # Breeze zählt IMG_0001 … bei jedem Event neu, daher Pfad statt Name
            if f.suffix.lower() in ENDUNGEN and schluessel not in erledigt and _fertig(f):
                for versuch in range(3):
                    try:
                        hochladen(f, "fotos", event, name=galerie_name(f, warten=10))
                        erledigt.add(schluessel)
                        with erledigt_datei.open("a", encoding="utf-8") as d:
                            d.write(schluessel + "\n")
                        print(f"hochgeladen: {f.name}")
                        stat.update(heute=stat["heute"] + 1, letztes_foto=int(time.time() * 1000), fehler=None)
                        break
                    except Exception as e:
                        print(f"Fehler bei {f.name} (Versuch {versuch + 1}): {e}")
                        stat["fehler"] = f"{time.strftime('%H:%M')} {f.name}: {str(e)[:120]}"
                        time.sleep(5)
        time.sleep(2)

# ---------- Lebenszeichen für die Verwaltung ----------

def _breeze_laeuft():
    try:
        import subprocess
        out = subprocess.run(["tasklist"], capture_output=True, text=True, timeout=10).stdout.lower()
        return "dslrremote" in out or "breeze" in out
    except Exception:
        return None


def lebenszeichen(info):
    """Schickt alle 30 Sekunden einen Status an die Verwaltung (box/status.json)."""
    import shutil
    import socket
    try:
        frei = shutil.disk_usage(str(HIER)).free // (1024 ** 3)
    except Exception:
        frei = None
    status = {"t": int(time.time() * 1000), "pc": socket.gethostname(), "breeze": _breeze_laeuft(), "frei_gb": frei}
    status.update(info)
    try:
        s3().put_object(Bucket=BUCKET, Key="box/status.json", Body=json.dumps(status).encode("utf-8"), ContentType="application/json")
    except Exception as e:
        print(f"Lebenszeichen nicht gesendet: {e}")


_START = time.time()
_ERLEDIGTE_BEFEHLE = set()


def _herunterfahren(neustart=False, grund=""):
    import subprocess
    print(f"{'Neustart' if neustart else 'Herunterfahren'} in 60 Sekunden: {grund}  (Abbrechen: shutdown /a)")
    try:
        lebenszeichen({"aus": f"{'Neustart' if neustart else 'Herunterfahren'}: {grund}"})
    except Exception:
        pass
    subprocess.run(["shutdown", "/r" if neustart else "/s", "/t", "60", "/c", f"Photo Beat: {grund}"])


def box_pruefen(letztes_foto_ms):
    """Holt Befehle aus der Verwaltung ab und schaltet die Box nachts bei langer Ruhe ab."""
    try:
        o = s3().get_object(Bucket=BUCKET, Key="box/befehl.json")
        b = json.loads(o["Body"].read().decode("utf-8"))
        if b.get("id") not in _ERLEDIGTE_BEFEHLE and b.get("t", 0) / 1000 > _START - 600:
            _ERLEDIGTE_BEFEHLE.add(b.get("id"))
            s3().delete_object(Bucket=BUCKET, Key="box/befehl.json")
            _herunterfahren(b.get("befehl") == "neustart", "aus der Verwaltung")
            return True
    except Exception:
        pass
    try:
        e = json.loads(s3().get_object(Bucket=BUCKET, Key="box/einstellungen.json")["Body"].read().decode("utf-8"))
    except Exception:
        e = {"auto_aus": True, "ruhe_min": 90, "nicht_vor": "22:00"}
    if e.get("auto_aus", True):
        jetzt = time.localtime()
        hm = jetzt.tm_hour * 60 + jetzt.tm_min
        h, m = (int(x) for x in str(e.get("nicht_vor", "22:00")).split(":"))
        nachts = hm >= h * 60 + m or hm < 6 * 60
        letzte_aktivitaet = max(_START, (letztes_foto_ms or 0) / 1000)
        if nachts and time.time() - letzte_aktivitaet > int(e.get("ruhe_min", 90)) * 60:
            _herunterfahren(False, f"seit {int(e.get('ruhe_min', 90))} Minuten kein Foto mehr")
            return True
    return False


# ---------- Drucken ----------

def _drucken_windows(pfad, drucker=""):
    """Druckt ein Bild randlos auf das eingestellte Papier (z. B. 10 x 15) des Windows-Druckers.
    Nur win32print/win32gui + GDI über ctypes, ohne win32ui (braucht MFC, fehlt oft)."""
    import ctypes
    from ctypes import wintypes
    import win32print
    import win32gui
    from PIL import Image
    name = drucker or win32print.GetDefaultPrinter()
    gdi = ctypes.windll.gdi32
    gdi.GetDeviceCaps.argtypes = [wintypes.HDC, ctypes.c_int]
    gdi.StretchDIBits.argtypes = [wintypes.HDC] + [ctypes.c_int] * 8 + [ctypes.c_void_p, ctypes.c_void_p, wintypes.UINT, wintypes.DWORD]
    hdc = win32gui.CreateDC("WINSPOOL", name, None)
    h = int(hdc)
    try:
        breite, hoehe = gdi.GetDeviceCaps(h, 8), gdi.GetDeviceCaps(h, 10)  # HORZRES, VERTRES
        bild = Image.open(pfad).convert("RGB")
        # Ausrichtung an das Papier anpassen
        if (bild.width > bild.height) != (breite > hoehe):
            bild = bild.rotate(90, expand=True)
        # Füllen: so skalieren, dass das Papier ganz bedeckt ist, Überstand mittig abschneiden
        f = max(breite / bild.width, hoehe / bild.height)
        neu = (round(bild.width * f), round(bild.height * f))
        bild = bild.resize(neu, Image.LANCZOS)
        links, oben = (neu[0] - breite) // 2, (neu[1] - hoehe) // 2
        bild = bild.crop((links, oben, links + breite, oben + hoehe))
        w, hh = bild.size
        stride = (w * 3 + 3) & ~3
        daten = bild.tobytes("raw", "BGR", stride, -1)  # DIB: unten beginnend, Zeilen auf 4 Byte

        class BITMAPINFOHEADER(ctypes.Structure):
            _fields_ = [("biSize", wintypes.DWORD), ("biWidth", wintypes.LONG), ("biHeight", wintypes.LONG),
                        ("biPlanes", wintypes.WORD), ("biBitCount", wintypes.WORD), ("biCompression", wintypes.DWORD),
                        ("biSizeImage", wintypes.DWORD), ("biXPelsPerMeter", wintypes.LONG),
                        ("biYPelsPerMeter", wintypes.LONG), ("biClrUsed", wintypes.DWORD), ("biClrImportant", wintypes.DWORD)]

        bih = BITMAPINFOHEADER(ctypes.sizeof(BITMAPINFOHEADER), w, hh, 1, 24, 0, len(daten), 0, 0, 0, 0)
        win32print.StartDoc(h, ("Photo Beat", None, None, 0))
        win32print.StartPage(h)
        ok = gdi.StretchDIBits(h, 0, 0, breite, hoehe, 0, 0, w, hh, daten, ctypes.byref(bih), 0, 0x00CC0020)
        win32print.EndPage(h)
        win32print.EndDoc(h)
        if not ok:
            raise RuntimeError("Bild konnte nicht an den Drucker gegeben werden (StretchDIBits)")
    finally:
        win32gui.DeleteDC(hdc)
    return name


def _json_lesen(key, standard):
    try:
        return json.loads(s3().get_object(Bucket=BUCKET, Key=key)["Body"].read().decode("utf-8"))
    except Exception:
        return standard


def _json_schreiben(key, wert):
    s3().put_object(Bucket=BUCKET, Key=key, Body=json.dumps(wert).encode("utf-8"), ContentType="application/json")


def drucken():
    import tempfile
    drucker = os.environ.get("DRUCKER", "").strip()
    try:
        import win32print
        name = drucker or win32print.GetDefaultPrinter()
    except ImportError:
        sys.exit("Für das Drucken bitte einmal:  pip install pywin32")
    print(f"Druck-Warteschlange läuft, Drucker: {name}  (Strg+C beendet)")
    letztes_lebenszeichen = 0
    while True:
        if time.time() - letztes_lebenszeichen > 30:
            box = _json_lesen("druck/box.json", {})
            box.update(t=int(time.time() * 1000), drucker=name)
            box.setdefault("papier", 0)
            _json_schreiben("druck/box.json", box)
            letztes_lebenszeichen = time.time()
        try:
            r = s3().list_objects_v2(Bucket=BUCKET, Prefix="druck/offen/", MaxKeys=20)
            auftraege = sorted(o["Key"] for o in r.get("Contents", []))
        except Exception as e:
            print(f"Keine Verbindung: {e}")
            time.sleep(5)
            continue
        for key in auftraege:
            job = _json_lesen(key, None)
            s3().delete_object(Bucket=BUCKET, Key=key)
            if not job:
                continue
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    datei = Path(tmp) / job["name"]
                    s3().download_file(BUCKET, job["key"], str(datei))
                    _drucken_windows(datei, drucker)
                _json_schreiben(f"druck/status/{job['id']}.json", {"status": "fertig"})
                box = _json_lesen("druck/box.json", {})
                box["papier"] = int(box.get("papier", 0)) + 1
                box["t"] = int(time.time() * 1000)
                _json_schreiben("druck/box.json", box)
                print(f"gedruckt: {job['name']} ({job.get('von', '')}), Papier seit Wechsel: {box['papier']}")
            except Exception as e:
                _json_schreiben(f"druck/status/{job['id']}.json", {"status": "fehler", "text": str(e)[:200]})
                # Fehlgeschlagener Druck zählt nicht: Zähler pro Foto und pro Event wieder runter
                try:
                    teile = job["key"].split("/")  # events/<ev>/<sub>/<name>
                    for zk in (f"druck/zaehler/{teile[1]}/{teile[2]}-{job['name']}.json", f"druck/gesamt/{teile[1]}.json"):
                        z = _json_lesen(zk, {"n": 0})
                        _json_schreiben(zk, {"n": max(0, int(z.get("n", 0)) - 1)})
                except Exception:
                    pass
                print(f"Druckfehler bei {job.get('name')}: {e}")
        time.sleep(3)


def zaehler_zuruecksetzen(event):
    """Setzt alle Druckzähler eines Events auf 0 (pro Foto und gesamt), z. B. nach Tests."""
    n = 0
    weiter = None
    while True:
        args = dict(Bucket=BUCKET, Prefix=f"druck/zaehler/{event}/")
        if weiter:
            args["ContinuationToken"] = weiter
        r = s3().list_objects_v2(**args)
        for o in r.get("Contents", []):
            s3().delete_object(Bucket=BUCKET, Key=o["Key"])
            n += 1
        if not r.get("IsTruncated"):
            break
        weiter = r.get("NextContinuationToken")
    _json_schreiben(f"druck/gesamt/{event}.json", {"n": 0})
    print(f"Druckzähler für '{event}' zurückgesetzt ({n} Fotos).")


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 4 and a[0] == "neu":
        neu(a[1], a[2], a[3], a[4] if len(a) > 4 else "")
    elif a[:1] == ["beobachten"]:
        try:
            beobachten()
        except KeyboardInterrupt:
            print("\nBeendet.")
    elif a[:1] == ["gaestebuch"]:
        import gaestebuch
        try:
            gaestebuch.starten()
        except KeyboardInterrupt:
            print("\nBeendet.")
    elif a[:1] == ["drucken"]:
        try:
            drucken()
        except KeyboardInterrupt:
            print("\nBeendet.")
    elif a[:1] == ["zaehler_zuruecksetzen"]:
        zaehler_zuruecksetzen(a[1] if len(a) > 1 else aktuelles_event())
    elif a[:1] == ["zip"]:
        zip_hochladen()
    elif a[:1] == ["design"]:
        o = {"links": []}
        k = 1
        while k < len(a):
            x = a[k]
            if x in ("--farbe", "--logo", "--text") and k + 1 < len(a):
                o[x[2:]] = a[k + 1]; k += 2; continue
            if x == "--link" and k + 1 < len(a):
                o["links"].append(a[k + 1]); k += 2; continue
            if x == "--hell": o["hell"] = True
            elif x == "--dunkel": o["hell"] = False
            elif x == "--links-loeschen": o["links_loeschen"] = True
            elif x == "--zuruecksetzen": o["zuruecksetzen"] = True
            else: sys.exit(f"Unbekannte Option: {x}")
            k += 1
        design(**o)
    elif a[:1] == ["links"]:
        print("Galerie:     ", galerie_link())
        print("Live-Diashow:", live_link())
    elif len(a) >= 2 and a[0] == "hochladen":
        print(hochladen(a[1], a[2] if len(a) > 2 else "fotos"))
    else:
        print(__doc__)
