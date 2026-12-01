"""Devuelve en JSON la página (1-based) donde aparece por primera vez cada marcador §X§."""
import json
import re
import sys

from pypdf import PdfReader

reader = PdfReader(sys.argv[1])
pat = re.compile(r"§\s*([HFT])\s*(\d+)\s*§")
markers = {}
for i, page in enumerate(reader.pages, start=1):
    text = page.extract_text() or ""
    for kind, num in pat.findall(text):
        markers.setdefault(f"{kind}{num}", i)
print(json.dumps({"total": len(reader.pages), "markers": markers}))
