"""
Photo Beat – Gästebuch für den hinteren Touchscreen

Läuft auf dem Box-PC und funktioniert auch ohne Internet:
- Die Seite für den hinteren Bildschirm kommt von diesem Rechner (http://localhost:8765).
- Fotos werden direkt aus dem Breeze-Ordner gelesen.
- Grüße werden zuerst hier gespeichert (Ordner gaestebuch_daten) und hochgeladen,
  sobald Internet da ist. Danach sieht das Paar sie in seiner Galerie unter /gb/<event>.

Start:  python galerie.py gaestebuch      (oder: python gaestebuch.py)
Dann auf dem hinteren Bildschirm  http://localhost:8765  im Vollbild öffnen
(fotobox-start.bat macht das automatisch mit Microsoft Edge im Kiosk-Modus).

Schalter in der Verwaltung: Event bearbeiten → „Gästebuch auf dem hinteren Bildschirm“.
Ist er aus, zeigt der hintere Bildschirm nur die Diashow.
"""
import base64
import io
import json
import os
import re
import threading
import time
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import galerie

HIER = Path(__file__).resolve().parent
DATEN = HIER / "gaestebuch_daten"
SEITE = HIER / "gaestebuch.html"
PORT = int(os.environ.get("GAESTEBUCH_PORT", "8765"))
NAME_OK = re.compile(r"^[\w.() -]+\.(jpe?g|png)$", re.I)

_cfg_cache = {"t": 0, "ev": "", "cfg": {}}


# ---------- Event und Einstellungen (online, sonst aus dem Zwischenspeicher) ----------

def event_id():
    try:
        return galerie.aktuelles_event(ohne_abbruch=True)
    except Exception:
        return ""


def event_cfg(ev):
    """_config.json des Events. Online alle 30 s frisch, offline die zuletzt gespeicherte Fassung."""
    if _cfg_cache["ev"] == ev and time.time() - _cfg_cache["t"] < 30:
        return _cfg_cache["cfg"]
    datei = DATEN / ev / "_config.json"
    cfg = None
    try:
        o = galerie.s3().get_object(Bucket=galerie.BUCKET, Key=f"events/{ev}/_config.json")
        cfg = json.loads(o["Body"].read().decode("utf-8"))
        datei.parent.mkdir(parents=True, exist_ok=True)
        datei.write_text(json.dumps(cfg, ensure_ascii=False), encoding="utf-8")
    except Exception:
        if datei.exists():
            try:
                cfg = json.loads(datei.read_text(encoding="utf-8"))
            except Exception:
                cfg = None
    cfg = cfg or {}
    _cfg_cache.update(t=time.time(), ev=ev, cfg=cfg)
    return cfg


def gaestebuch_an(cfg):
    if os.environ.get("GAESTEBUCH", "").lower() in ("an", "1", "ja"):
        return True
    return bool((cfg.get("gaestebuch") or {}).get("an"))


# ---------- Fotos aus dem Breeze-Ordner ----------

def nummer(name):
    """Fotonummer = letzte Zahl im Dateinamen (IMG_0012.jpg → 12). Steht auch auf der Bildseite in der Galerie."""
    z = re.findall(r"\d+", Path(name).stem)
    return int(z[-1]) if z else None


def zeitfenster(cfg):
    """Fotos dieses Events: vom Feiertag 0 Uhr bis zum nächsten Morgen 8 Uhr. Ohne Datum: die letzten 24 Stunden."""
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", cfg.get("date") or "")
    if m:
        try:
            tag = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)))
            return tag.timestamp(), (tag + timedelta(days=1, hours=8)).timestamp()
        except ValueError:
            pass
    jetzt = time.time()
    return jetzt - 86400, jetzt + 3600


def fotos(cfg):
    ordner = Path(os.environ.get("BREEZE_ORDNER", ""))
    if not ordner.is_dir():
        return []
    von, bis = zeitfenster(cfg)
    alle = os.environ.get("GAESTEBUCH_ALLE", "").lower() in ("an", "1", "ja")
    out = []
    for f in ordner.rglob("*"):
        if not f.is_file() or f.suffix.lower() not in galerie.ENDUNGEN or not NAME_OK.match(f.name):
            continue
        t = f.stat().st_mtime
        if alle or von <= t <= bis:
            out.append((t, f))
    out.sort(reverse=True)
    return [{"name": f.name, "t": int(t * 1000), "nr": nummer(f.name)} for t, f in out]


def foto_pfad(name):
    ordner = Path(os.environ.get("BREEZE_ORDNER", ""))
    if not NAME_OK.match(name) or not ordner.is_dir():
        return None
    for f in ordner.rglob(name):
        if f.is_file():
            return f
    return None


def vorschau(pfad, breite):
    """Verkleinertes Bild (zwischengespeichert), damit die Auswahl auf dem Touchscreen flüssig läuft."""
    breite = max(200, min(1600, breite))
    ziel = DATEN / "_vorschau" / str(breite) / pfad.name
    if ziel.exists() and ziel.stat().st_mtime >= pfad.stat().st_mtime:
        return ziel.read_bytes()
    from PIL import Image, ImageOps
    with Image.open(pfad) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((breite, breite))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82)
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_bytes(buf.getvalue())
    return buf.getvalue()


def mosaik_motiv(ev, cfg):
    """Motiv fürs Fotomosaik (lädt Theres in der Verwaltung hoch). Wird einmal geladen und offline aus dem Zwischenspeicher genommen."""
    name = (cfg.get("gaestebuch") or {}).get("mosaik") or ""
    if not re.fullmatch(r"[\w.-]+", name):
        return None
    ziel = DATEN / ev / "mosaik" / name
    if ziel.exists():
        return ziel
    try:
        o = galerie.s3().get_object(Bucket=galerie.BUCKET, Key=f"events/{ev}/branding/{name}")
        ziel.parent.mkdir(parents=True, exist_ok=True)
        ziel.write_bytes(o["Body"].read())
        return ziel
    except Exception:
        return None


# ---------- Grüße (lokal speichern, später hochladen) ----------

def eintrag_dir(ev):
    d = DATEN / ev / "eintraege"
    d.mkdir(parents=True, exist_ok=True)
    return d


def eintraege(ev):
    out = []
    for f in sorted(eintrag_dir(ev).glob("*.json")):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
            e.pop("_sync", None)
            out.append(e)
        except Exception:
            pass
    out.sort(key=lambda e: e.get("t", 0))
    return out


def sauber(e):
    """Nur erlaubte Felder in vernünftiger Größe übernehmen."""
    def farbe(c):
        return c if isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c) else "#1f4e9c"
    strokes = []
    for s in (e.get("strokes") or [])[:300]:
        pts = [[int(p[0]), int(p[1])] for p in (s.get("pts") or [])[:2000] if isinstance(p, list) and len(p) == 2]
        if pts:
            strokes.append({"c": farbe(s.get("c")), "w": max(2, min(40, int(s.get("w") or 12))), "pts": pts})
    stickers = []
    for s in (e.get("stickers") or [])[:40]:
        stickers.append({"e": str(s.get("e", ""))[:8], "x": int(s.get("x", 0)), "y": int(s.get("y", 0)), "s": max(40, min(240, int(s.get("s", 90))))})
    return {"name": str(e.get("name", ""))[:40], "text": str(e.get("text", ""))[:300], "strokes": strokes, "stickers": stickers}


def speichern(ev, foto, daten):
    e = sauber(daten)
    d = eintrag_dir(ev)
    alt = d / f"{foto}.json"
    erstellt = int(time.time() * 1000)
    if alt.exists():
        try:
            erstellt = json.loads(alt.read_text(encoding="utf-8")).get("erstellt", erstellt)
        except Exception:
            pass
    e.update(foto=foto, nr=nummer(foto), erstellt=erstellt, t=int(time.time() * 1000), _sync=False)
    bild = daten.get("bild") or ""
    if bild.startswith("data:image/jpeg;base64,"):
        roh = base64.b64decode(bild.split(",", 1)[1])
        if len(roh) < 3 * 1048576:
            (d / f"{foto}.seite.jpg").write_bytes(roh)
    tmp = d / f"{foto}.json.tmp"
    tmp.write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")
    tmp.replace(alt)
    e.pop("_sync")
    return e


def sync_schleife():
    """Lädt neue oder geänderte Grüße hoch, sobald Internet da ist. Ohne Netz wird einfach später nochmal versucht."""
    while True:
        try:
            for evdir in DATEN.iterdir():
                ed = evdir / "eintraege"
                if not ed.is_dir():
                    continue
                for f in ed.glob("*.json"):
                    e = json.loads(f.read_text(encoding="utf-8"))
                    if e.get("_sync"):
                        continue
                    ev, foto = evdir.name, e["foto"]
                    seite = ed / f"{foto}.seite.jpg"
                    if seite.exists():
                        galerie.s3().put_object(Bucket=galerie.BUCKET, Key=f"events/{ev}/gaestebuch/{foto}.seite.jpg",
                                                Body=seite.read_bytes(), ContentType="image/jpeg")
                    roh = {k: v for k, v in e.items() if k != "_sync"}
                    galerie.s3().put_object(Bucket=galerie.BUCKET, Key=f"events/{ev}/gaestebuch/{foto}.json",
                                            Body=json.dumps(roh, ensure_ascii=False).encode("utf-8"), ContentType="application/json")
                    e["_sync"] = True
                    # nur als hochgeladen markieren, wenn er inzwischen nicht nochmal geändert wurde
                    neu = json.loads(f.read_text(encoding="utf-8"))
                    if neu.get("t") == e.get("t"):
                        f.write_text(json.dumps(e, ensure_ascii=False), encoding="utf-8")
                    print(f"Gästebuch hochgeladen: {ev} / {foto}")
        except Exception as ex:
            if "Could not connect" not in str(ex) and "EndpointConnectionError" not in type(ex).__name__:
                print(f"Gästebuch-Upload wartet: {str(ex)[:120]}")
        time.sleep(15)


def offene_uploads():
    n = 0
    if DATEN.exists():
        for f in DATEN.glob("*/eintraege/*.json"):
            try:
                n += 0 if json.loads(f.read_text(encoding="utf-8")).get("_sync") else 1
            except Exception:
                pass
    return n


# ---------- Webserver (nur für diesen Rechner) ----------

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, typ="application/json", cache="no-store"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Cache-Control", cache)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        p = unquote(u.path)
        q = parse_qs(u.query)
        if p in ("/", "/index.html"):
            return self.send(200, SEITE.read_text(encoding="utf-8"), "text/html; charset=utf-8")
        if p == "/api/status":
            ev = event_id()
            cfg = event_cfg(ev) if ev else {}
            d = cfg.get("design") or {}
            return self.send(200, {"event": ev, "titel": cfg.get("title", ""), "datum": cfg.get("date", ""),
                                   "an": bool(ev) and gaestebuch_an(cfg), "farbe": d.get("farbe") or "",
                                   "welt": (cfg.get("gaestebuch") or {}).get("welt", ""), "offen": offene_uploads(),
                                   "mosaik": (cfg.get("gaestebuch") or {}).get("mosaik", "") if ev and mosaik_motiv(ev, cfg) else ""})
        if p == "/mosaik-motiv":
            ev = event_id()
            f = mosaik_motiv(ev, event_cfg(ev)) if ev else None
            return self.send(200, f.read_bytes(), "image/jpeg", "max-age=3600") if f else self.send(404, {})
        if p == "/api/fotos":
            ev = event_id()
            return self.send(200, fotos(event_cfg(ev)) if ev else [])
        if p == "/api/eintraege":
            ev = event_id()
            return self.send(200, eintraege(ev) if ev else [])
        if p.startswith("/schrift/") and re.fullmatch(r"/schrift/[\w.-]+\.woff2", p):
            f = HIER / "schriften" / p[9:]
            return self.send(200, f.read_bytes(), "font/woff2", "max-age=86400") if f.exists() else self.send(404, {})
        if p.startswith("/foto/"):
            f = foto_pfad(p[6:])
            if not f:
                return self.send(404, {"fehler": "nicht gefunden"})
            try:
                return self.send(200, vorschau(f, int((q.get("w") or ["600"])[0])), "image/jpeg", "max-age=3600")
            except Exception:
                return self.send(500, {"fehler": "Bild kaputt"})
        return self.send(404, {"fehler": "nicht gefunden"})

    def do_POST(self):
        p = unquote(urlparse(self.path).path)
        m = re.match(r"^/api/eintrag/(.+)$", p)
        if not m or not NAME_OK.match(m.group(1)):
            return self.send(404, {"fehler": "nicht gefunden"})
        ev = event_id()
        if not ev or not gaestebuch_an(event_cfg(ev)):
            return self.send(403, {"fehler": "Gästebuch ist bei diesem Event nicht gebucht"})
        if not foto_pfad(m.group(1)):
            return self.send(404, {"fehler": "Foto nicht gefunden"})
        n = int(self.headers.get("Content-Length") or 0)
        if n > 6 * 1048576:
            return self.send(413, {"fehler": "zu groß"})
        try:
            daten = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self.send(400, {"fehler": "ungültig"})
        return self.send(200, speichern(ev, m.group(1), daten))


def starten():
    DATEN.mkdir(exist_ok=True)
    threading.Thread(target=sync_schleife, daemon=True).start()
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Gästebuch läuft: http://localhost:{PORT}  (Strg+C beendet)")
    srv.serve_forever()


if __name__ == "__main__":
    try:
        starten()
    except KeyboardInterrupt:
        print("\nBeendet.")
