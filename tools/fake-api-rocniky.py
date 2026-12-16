#!/usr/bin/env python3
"""
Víc ročníků naráz: aktuální 2027, minulý 2026 nanečisto a testovací pohár.

`fake-api.py` drží jediný ročník, takže se na něm nedá vidět přepnutí do
historie a do tréninku (NA11). Tenhle skript pustí tři jeho kopie a požadavky
mezi ně rozděluje podle ročníku v adrese; co ročník nemá, jde do aktuálního.

    PORT=8099 python3 tools/fake-api-rocniky.py

Tokeny jsou jako v `fake-api.py`. Navíc `jen-trenink`: role jen v testovacím
poháru, nic v ročnících ani na celém webu.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8080"))
KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def soubor_treninku():
    with open(os.path.join(KOREN, "data/2026-nanecisto.json"), encoding="utf-8") as f:
        d = json.load(f)
    d.update(slug="trenink", nazev="Trénovací pohár 2026")
    cesta = os.path.join(tempfile.mkdtemp(), "trenink.json")
    with open(cesta, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False)
    return cesta


# Pořadí jako v `/serie`: aktuální první, trénink jen na vyžádání.
ROCNIKY = [(slug, PORT + 10 + i, soubor) for i, (slug, soubor) in enumerate([
    ("2027", "data/2027-kalendar.json"),
    ("2026-nanecisto", "data/2026-nanecisto.json"),
    ("trenink", soubor_treninku()),
])]


class Brana(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def zeptej(self, port, cesta, telo=None):
        hlavicky = {k: v for k, v in self.headers.items() if k.lower() not in ("host", "connection")}
        if self.headers.get("authorization") == "Bearer jen-trenink":
            hlavicky = {k: v for k, v in hlavicky.items() if k.lower() != "authorization"}
            hlavicky["Authorization"] = "Bearer filip"
        p = urllib.request.Request(f"http://127.0.0.1:{port}{cesta}", telo, hlavicky, method=self.command)
        try:
            with urllib.request.urlopen(p) as o:
                return o.status, o.headers.get("content-type"), o.read()
        except urllib.error.HTTPError as e:
            return e.code, e.headers.get("content-type"), e.read()

    def obsluz(self):
        delka = int(self.headers.get("content-length") or 0)
        telo = self.rfile.read(delka) if delka else None
        cesta = self.path.split("?")[0]

        if cesta == "/serie" and self.command == "GET":
            vse = ROCNIKY if "trenink=true" in self.path else ROCNIKY[:2]
            return self.odpovez(200, "application/json", json.dumps(
                [json.loads(self.zeptej(port, "/serie")[2])[0] for _, port, _ in vse]).encode())

        if cesta == "/ja" and self.command == "GET":
            odpovedi = [self.zeptej(port, "/ja") for _, port, _ in ROCNIKY]
            if odpovedi[0][0] != 200:
                return self.odpovez(*odpovedi[0])
            ja = [json.loads(o[2]) for o in odpovedi]
            jen_trenink = self.headers.get("authorization") == "Bearer jen-trenink"
            ja[0]["opravneni"] = [{"role": "Spravce", "serie": "trenink", "zavod": None}] if jen_trenink \
                else [p for j in ja for p in j["opravneni"]]
            if jen_trenink:
                ja[0]["web"] = []
            return self.odpovez(200, "application/json", json.dumps(ja[0]).encode())

        v_adrese = re.search(r"/serie/([^/]+)", cesta)
        port = next((p for s, p, _ in ROCNIKY if v_adrese and s == v_adrese.group(1)), ROCNIKY[0][1])
        self.odpovez(*self.zeptej(port, self.path, telo))

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = obsluz

    def odpovez(self, stav, typ, telo):
        self.send_response(stav)
        if typ:
            self.send_header("Content-Type", typ)
        self.send_header("Content-Length", str(len(telo)))
        self.end_headers()
        self.wfile.write(telo)


if __name__ == "__main__":
    kopie = [subprocess.Popen([sys.executable, "tools/fake-api.py", soubor], cwd=KOREN,
                              env={**os.environ, "PORT": str(port)}) for _, port, soubor in ROCNIKY]
    try:
        ThreadingHTTPServer(("", PORT), Brana).serve_forever()
    finally:
        for k in kopie:
            k.terminate()
