"""
Tests de lo que `extract.py` hace sin media/texturepacks (2026-12-11, el servidor dedicado): usa los íconos ya
publicados, no adivina uno y no borra ninguno; y de las direcciones que cambian con un parche (`moved_pages`).

Uso: python -m unittest discover -s games/zomboid/tools/tests -v
"""
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import extract  # noqa: E402


class SinTexturas(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.public = os.path.join(tmp.name, "public")
        os.makedirs(os.path.join(self.public, "items"))
        for name in ("Axe", "Old", "tile_1"):
            Image.new("RGBA", (2, 2), (9, 9, 9, 255)).save(os.path.join(self.public, "items", name + ".webp"), lossless=True)
        with open(os.path.join(tmp.name, "items.json"), "w", encoding="utf-8") as f:
            json.dump({"items": [{"id": "Base.Axe", "icon": "Axe"}, {"id": "Base.Was", "icon": "Old"}]}, f)
        for name, value in (("MEDIA", tmp.name), ("PUBLIC", self.public), ("DATA", tmp.name)):
            p = mock.patch.object(extract, name, value)
            p.start()
            self.addCleanup(p.stop)
        self.icons = extract.Icons()

    def test_usa_lo_publicado_y_no_adivina(self):
        icon = self.icons.item_icon
        self.assertEqual(icon("Axe", {"Icon": "Axe"}, "Base.Axe"), "Axe")
        self.assertEqual(icon("New", {"Icon": "axe"}, "Base.New"), "Axe")  # con el nombre que tiene en disco
        self.assertEqual(icon("Mov", {"Icon": "default", "WorldObjectSprite": "tile_01_1"}, "Base.Mov"), None)
        self.assertEqual(icon("Mov2", {"Icon": "default", "WorldObjectSprite": "tile_1"}, "Base.Mov2"), "tile_1")
        # Pide uno que no está: no vale el que se llama como el objeto, porque podría ser otro dibujo.
        self.assertIsNone(icon("Axe", {"Icon": "Nuevo"}, "Base.Otro"))
        # Uno que ya tenía ícono y ahora pide otro se queda con el suyo, y queda anotado.
        self.assertEqual(icon("Was", {"Icon": "Nuevo"}, "Base.Was"), "Old")
        self.assertEqual(self.icons.kept, ["Base.Was"])
        self.assertEqual(len(self.icons.pending), 3)
        self.assertIsNone(self.icons.sprite("traits", "trait_x"))

    def test_no_borra_ninguno(self):
        self.icons.item_icon("Axe", {"Icon": "Axe"}, "Base.Axe")
        _, n, removed = self.icons.write()
        self.assertEqual((n, removed), (1, 0))
        self.assertEqual(sorted(os.listdir(os.path.join(self.public, "items"))), ["Axe.webp", "Old.webp", "tile_1.webp"])


class Direcciones(unittest.TestCase):
    def test_cambia_vuelve_y_se_junta(self):
        row = lambda i, es, sec="items": {"sec": sec, "id": i, "es": es}  # noqa: E731
        a = [row("axe", "Hacha"), row("pan", "Olla"), row("saw-bar", "Aserrar barra", "recipes"), row("x", "Equis")]
        b = [row("axe", "Hacha grande"), row("pan", "Olla"), row("saw-into-halves", "Aserrar", "recipes")]
        moved, lost = extract.moved_pages(a, b, {})
        self.assertEqual(moved, {"en": {"recipes": {"saw-bar": "saw-into-halves"}},
                                 "es": {"items": {"hacha": "axe"}, "recipes": {"aserrar-barra": "saw-into-halves"}}})
        self.assertEqual(lost, ["items/x"])
        self.assertEqual(extract.moved_pages(b, b, moved)[0], moved)  # otra corrida no cambia nada
        # Otro parche le devuelve el nombre: la dirección vuelve a ser suya y la de en medio redirige.
        c = [row("axe", "Hacha"), *b[1:]]
        self.assertEqual(extract.moved_pages(b, c, moved)[0]["es"]["items"], {"hacha-grande": "axe"})


if __name__ == "__main__":
    unittest.main()
