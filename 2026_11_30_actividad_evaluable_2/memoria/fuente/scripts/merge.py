"""Superpone el pie de página (overlay) sobre cada página excepto la portada,
conservando enlaces internos, destinos y marcadores del PDF original."""
import sys

from pypdf import PdfReader, PdfWriter

base, overlay, out = sys.argv[1:4]
writer = PdfWriter(clone_from=base)
ov = PdfReader(overlay)
for i, page in enumerate(writer.pages):
    if i == 0:
        continue
    page.merge_page(ov.pages[i])
    page.compress_content_streams()
# El overlay repite las mismas fuentes en cada página: se deduplican.
writer.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
writer.add_metadata(
    {
        "/Title": "Construcción de Interfaces Híbridas Reactivas y Accesibles con Ionic & Angular — LogiTrack Express",
        "/Author": "Juan Giménez",
        "/Subject": "Desarrollo de Interfaces (0488) · Actividad evaluable 2",
        "/Keywords": "Ionic, Angular, Signals, WCAG 2.1, Lighthouse, MVVM",
    }
)
with open(out, "wb") as f:
    writer.write(f)
