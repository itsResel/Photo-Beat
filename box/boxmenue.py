"""
Photo Beat – Box-Menü
Sobald Breeze beendet wird (z. B. über deinen versteckten Ausgang), erscheint statt des
Windows-Desktops ein Vollbild-Menü mit großen Knöpfen:

    [ Box ausschalten ]   [ Fotobox neu starten ]        (klein: Zum Desktop – mit PIN)

Start:  python boxmenue.py    (läuft dauerhaft im Hintergrund, startet über fotobox-start.bat)
.env:   BREEZE_EXE=C:\\Pfad\\zu\\DSLRRemote.exe   (leer = wird automatisch gesucht)
        MENUE_PIN=1234                          (PIN für „Zum Desktop“)
"""
import glob
import os
import subprocess
import sys
import time
import tkinter as tk
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).with_name(".env"))
except ImportError:
    pass

TUERKIS, DUNKEL, HELL = "#2AAFB5", "#141518", "#f2f2f2"
PIN = os.environ.get("MENUE_PIN", "").strip()


def breeze_exe():
    p = os.environ.get("BREEZE_EXE", "").strip()
    if p and Path(p).is_file():
        return p
    for muster in (r"C:\Program Files*\Breeze*\**\DSLRRemote*.exe", r"C:\Program Files*\Breeze*\**\*Remote*Pro*.exe"):
        treffer = glob.glob(muster, recursive=True)
        if treffer:
            return treffer[0]
    return None


def breeze_laeuft():
    try:
        out = subprocess.run(["tasklist"], capture_output=True, text=True, timeout=10,
                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)).stdout.lower()
        return "dslrremote" in out
    except Exception:
        return True  # im Zweifel nicht stören


class Menue:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("Photo Beat")
        self.root.configure(bg=DUNKEL)
        self.root.attributes("-fullscreen", True)
        self.root.attributes("-topmost", True)
        self.root.protocol("WM_DELETE_WINDOW", lambda: None)  # nicht schließbar
        self.pause_bis = 0
        self.sichtbar = False
        self.frame = tk.Frame(self.root, bg=DUNKEL)
        self.frame.pack(expand=True, fill="both")
        self.start()
        self.root.withdraw()
        self.root.after(3000, self.pruefen)

    def leeren(self):
        for w in self.frame.winfo_children():
            w.destroy()

    def knopf(self, eltern, text, befehl, farbe=TUERKIS, schrift=34):
        return tk.Button(eltern, text=text, command=befehl, font=("Segoe UI", schrift, "bold"), bg=farbe, fg=DUNKEL if farbe == TUERKIS else HELL,
                         activebackground=farbe, relief="flat", bd=0, padx=40, pady=30, cursor="hand2")

    def start(self):
        self.leeren()
        tk.Label(self.frame, text="PHOTO BEAT", font=("Segoe UI", 28, "bold"), fg=TUERKIS, bg=DUNKEL).pack(pady=(70, 10))
        tk.Label(self.frame, text="Was möchtest du tun?", font=("Segoe UI", 26), fg=HELL, bg=DUNKEL).pack(pady=(0, 50))
        reihe = tk.Frame(self.frame, bg=DUNKEL)
        reihe.pack()
        self.knopf(reihe, "Box ausschalten", self.frage_aus, "#b3261e").grid(row=0, column=0, padx=30)
        self.knopf(reihe, "Fotobox neu starten", self.breeze_starten).grid(row=0, column=1, padx=30)
        tk.Label(self.frame, text="Nach dem Ausschalten geht alles andere (Blitz, Licht, Drucker) automatisch mit aus.",
                 font=("Segoe UI", 16), fg="#a9abb2", bg=DUNKEL).pack(pady=50)
        tk.Button(self.frame, text="Zum Desktop (PIN)", command=self.pin_eingabe, font=("Segoe UI", 12), bg=DUNKEL, fg="#6b6d74",
                  relief="flat", bd=0, activebackground=DUNKEL).pack(side="bottom", pady=20)

    def frage_aus(self):
        self.leeren()
        tk.Label(self.frame, text="Box wirklich ausschalten?", font=("Segoe UI", 34, "bold"), fg=HELL, bg=DUNKEL).pack(pady=(160, 60))
        reihe = tk.Frame(self.frame, bg=DUNKEL)
        reihe.pack()
        self.knopf(reihe, "Ja, ausschalten", self.ausschalten, "#b3261e").grid(row=0, column=0, padx=30)
        self.knopf(reihe, "Abbrechen", self.start).grid(row=0, column=1, padx=30)

    def ausschalten(self):
        self.leeren()
        tk.Label(self.frame, text="Die Box fährt herunter …\nBitte warten, bis der Bildschirm aus ist.", font=("Segoe UI", 30), fg=HELL, bg=DUNKEL, justify="center").pack(pady=220)
        self.root.update()
        subprocess.run(["shutdown", "/s", "/t", "5", "/c", "Photo Beat: Box wird ausgeschaltet"])

    def breeze_starten(self):
        exe = breeze_exe()
        if not exe:
            self.leeren()
            tk.Label(self.frame, text="Breeze wurde nicht gefunden.\nBitte die Box aus- und wieder einschalten.", font=("Segoe UI", 28), fg=HELL, bg=DUNKEL, justify="center").pack(pady=200)
            self.root.after(6000, self.start)
            return
        subprocess.Popen([exe], cwd=str(Path(exe).parent))
        self.pause_bis = time.time() + 60  # Breeze Zeit zum Starten geben
        self.verstecken()

    def pin_eingabe(self):
        if not PIN:
            return
        self.leeren()
        self.eingabe = ""
        tk.Label(self.frame, text="PIN", font=("Segoe UI", 26), fg=HELL, bg=DUNKEL).pack(pady=(80, 10))
        self.anzeige = tk.Label(self.frame, text="", font=("Segoe UI", 40), fg=TUERKIS, bg=DUNKEL)
        self.anzeige.pack(pady=10)
        feld = tk.Frame(self.frame, bg=DUNKEL)
        feld.pack()
        tasten = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "←", "0", "OK"]
        for i, t in enumerate(tasten):
            tk.Button(feld, text=t, width=4, font=("Segoe UI", 28, "bold"), bg="#1e2024", fg=HELL, relief="flat", bd=0,
                      command=lambda t=t: self.taste(t)).grid(row=i // 3, column=i % 3, padx=8, pady=8)
        tk.Button(self.frame, text="Zurück", command=self.start, font=("Segoe UI", 16), bg=DUNKEL, fg="#a9abb2", relief="flat").pack(pady=20)

    def taste(self, t):
        if t == "←":
            self.eingabe = self.eingabe[:-1]
        elif t == "OK":
            if self.eingabe == PIN:
                self.pause_bis = time.time() + 15 * 60  # 15 Minuten Desktop
                self.verstecken()
                return
            self.eingabe = ""
        else:
            self.eingabe += t
        self.anzeige.config(text="•" * len(self.eingabe))

    def zeigen(self):
        self.start()
        self.root.deiconify()
        self.root.attributes("-fullscreen", True)
        self.root.attributes("-topmost", True)
        self.root.focus_force()
        self.sichtbar = True

    def verstecken(self):
        self.root.withdraw()
        self.sichtbar = False

    def pruefen(self):
        if time.time() > self.pause_bis:
            laeuft = breeze_laeuft()
            if not laeuft and not self.sichtbar:
                self.zeigen()
            elif laeuft and self.sichtbar:
                self.verstecken()
        self.root.after(3000, self.pruefen)


if __name__ == "__main__":
    if sys.platform != "win32":
        print("Das Box-Menü läuft nur unter Windows.")
    Menue().root.mainloop()
