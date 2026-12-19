"""
Photo Beat – KI-Stile über deinen eigenen OpenAI-Zugang testen
Nimmt genau die Texte aus ki-stile.json, die auch die Box nutzen soll, und legt die Ergebnisse
nebeneinander in ki-test/ergebnis.html ab. So sehen die Bilder aus wie später auf der Feier.

    python ki_test.py                 alle Stile (kostet 22 Bilder bei OpenAI, fragt vorher nach)
    python ki_test.py tresor dino     nur diese Stile
    python ki_test.py --foto C:\\Bilder\\test.jpg comicheld     mit eigenem Testfoto

.env:   OPENAI_API_KEY=...            derselbe Schlüssel wie in deinem KI-Server
        KI_MODELL=...                 derselbe Modellname wie in deinem KI-Server
        KI_QUALITAET=medium           dieselbe Qualität wie in deinem KI-Server (low, medium, high)
        KI_BASE_URL=                  leer = https://api.openai.com/v1
"""
import base64
import html
import json
import os
import sys
import time
from pathlib import Path

import requests

HIER = Path(__file__).parent
try:
    from dotenv import load_dotenv
    load_dotenv(HIER / ".env")
except ImportError:
    pass

DATEN = json.loads((HIER / "ki-stile.json").read_text(encoding="utf-8"))
STILE = {s["id"]: s for s in DATEN["stile"]}
FAMILIE = {"trickfilm", "maerchen", "dino", "taucher", "astronaut", "stadion", "papier"}


def prompt(stil):
    """Fertiger Text für einen Stil. Auch für den KI-Server gedacht: from ki_test import prompt"""
    return STILE[stil].get("fertig") or DATEN["vorspann"] + STILE[stil]["stil"]


def ki_bild(foto, stil):
    """Schickt ein Foto an OpenAI und gibt das fertige Bild als Bytes zurück."""
    basis = (os.environ.get("KI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    with open(foto, "rb") as f:
        r = requests.post(
            basis + "/images/edits",
            headers={"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]} if os.environ.get("OPENAI_API_KEY") else {},
            data={"model": os.environ["KI_MODELL"], "prompt": prompt(stil), "size": "1536x1024",
                  "quality": os.environ.get("KI_QUALITAET") or "medium"},
            files={"image": (Path(foto).name, f, "image/jpeg")}, timeout=300)
    if r.status_code != 200:
        try:
            grund = r.json()["error"]["message"]
        except Exception:
            grund = r.text[:200]
        raise RuntimeError(f"{r.status_code}: {grund}")
    return base64.b64decode(r.json()["data"][0]["b64_json"])


def main():
    noetig = ["KI_MODELL"] if os.environ.get("KI_SCHLUESSEL_EXTERN") else ["OPENAI_API_KEY", "KI_MODELL"]
    fehlt = [k for k in noetig if not os.environ.get(k)]
    if fehlt:
        sys.exit("In der .env fehlt: " + ", ".join(fehlt) + ". Beides steht in deinem KI-Server.")
    arg, eigenes = sys.argv[1:], None
    if "--foto" in arg:
        i = arg.index("--foto")
        eigenes = arg[i + 1]
        del arg[i:i + 2]
    falsch = [a for a in arg if a not in STILE]
    if falsch:
        sys.exit("Unbekannt: " + ", ".join(falsch) + "\nEs gibt: " + ", ".join(STILE))
    wahl = arg or list(STILE)
    if len(wahl) > 3 and input(f"{len(wahl)} Bilder über dein OpenAI-Konto erstellen? (j/n) ").strip().lower() != "j":
        return
    ziel = HIER / "ki-test"
    ziel.mkdir(exist_ok=True)
    for stil in wahl:
        foto = eigenes or ziel / ("familie.jpg" if stil in FAMILIE else "erwachsene.jpg")
        start = time.time()
        try:
            (ziel / f"{stil}.png").write_bytes(ki_bild(foto, stil))
            print(f"{STILE[stil]['name']}: fertig in {time.time() - start:.0f} Sekunden")
        except Exception as e:
            print(f"{STILE[stil]['name']}: nicht geklappt ({e})")
    karten = "".join(
        f'<figure><img src="{s}.png" alt=""><figcaption>{html.escape(STILE[s]["name"])}</figcaption></figure>'
        for s in STILE if (ziel / f"{s}.png").exists())
    (ziel / "ergebnis.html").write_text(
        '<!doctype html><meta charset="utf-8"><title>KI-Test</title><style>body{font:18px sans-serif;background:#141518;color:#fff;'
        'display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:16px;padding:16px}figure{margin:0}img{width:100%}</style>'
        + karten, encoding="utf-8")
    print("Übersicht: " + str(ziel / "ergebnis.html"))


if __name__ == "__main__":
    main()
