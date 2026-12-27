#!/usr/bin/env python3
"""Compresse l'interface et les icônes dans des en-têtes lisibles par le firmware."""

import gzip
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUI = ROOT / "gui"
FW = ROOT / "firmware" / "aube"


def emit_bytes(name, data):
    lines = []
    for i in range(0, len(data), 16):
        chunk = ", ".join(f"0x{b:02x}" for b in data[i:i + 16])
        lines.append("  " + chunk + ",")
    return (
        f"static const size_t {name}_LEN = {len(data)};\n"
        f"static const uint8_t {name}[] PROGMEM = {{\n"
        + "\n".join(lines)
        + "\n};\n"
    )


def gzip_file(path):
    raw = path.read_bytes()
    packed = gzip.compress(raw, compresslevel=9, mtime=0)
    print(f"{path.name}: {len(raw)} -> {len(packed)}")
    return packed


def write_png_header(src, dest, name):
    data = src.read_bytes()
    dest.write_text(
        "#pragma once\n#include <Arduino.h>\n" + emit_bytes(name, data)
    )
    print(f"{src.name}: {len(data)} octets")


def main():
    gui_h = FW / "gui_gz.h"
    gui_h.write_text(
        "#pragma once\n#include <Arduino.h>\n"
        + emit_bytes("INDEX_HTML_GZ", gzip_file(GUI / "index.html"))
        + emit_bytes("STYLE_CSS_GZ", gzip_file(GUI / "style.css"))
        + emit_bytes("APP_JS_GZ", gzip_file(GUI / "app.js"))
    )
    write_png_header(GUI / "apple-touch-icon.png", FW / "apple_touch_icon_png.h", "APPLE_TOUCH_ICON_PNG")
    write_png_header(GUI / "icon-192.png", FW / "icon_192_png.h", "ICON_192_PNG")


if __name__ == "__main__":
    main()
