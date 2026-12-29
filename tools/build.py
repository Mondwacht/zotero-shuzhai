"""Reproducible Shuzhai XPI build. Python 3.9+ standard library only."""
from pathlib import Path
import hashlib
import json
import re
from xml.etree import ElementTree
from zipfile import ZipFile, ZipInfo, ZIP_STORED

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
ORDER = ("templates", "exchange", "topics", "sharing", "screen", "decisions",
         "formats", "editor", "view")
ID = "shuzhai@mondwacht.github.io"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def filename():
    version = json.loads(read("manifest.json"))["version"]
    tag = re.sub(r"b(\d+)$", r"-beta.\1", version)
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-beta\.\d+)?", tag):
        raise ValueError("Unsupported version")
    return "zotero-shuzhai-" + tag + ".xpi"


def build():
    manifest = read("manifest.json")
    meta = json.loads(manifest)
    assert meta["applications"]["zotero"]["id"] == ID
    assert meta["author"] == "Mondwacht"
    assert ID in json.loads((ROOT / "updates.json").read_text(encoding="utf-8"))["addons"]
    panel = read("panel.xhtml")
    ids = [el.get("id") for el in ElementTree.fromstring(panel).iter() if el.get("id")]
    assert len(ids) == len(set(ids))
    example = (ROOT / "samples/art-reading-group.json").read_text(encoding="utf-8")
    assert json.loads(example)["kind"] == "shuzhai-template"
    js = "const exampleJSON=" + json.dumps(example, ensure_ascii=False) + ";\n"
    js += "\n".join(read(k + ".js") for k in ORDER + ("transport", "inspect", "plugin"))
    assets = {"manifest.json": manifest.encode(), "bootstrap.js": js.encode(),
              "panel.xhtml": panel.encode()}
    for icon in meta["icons"].values():
        assert re.fullmatch(r"icons/shuzhai-(?:48|96)\.png", icon)
        assets[icon] = (SRC / icon).read_bytes()
    out = ROOT / "dist" / filename()
    out.parent.mkdir(exist_ok=True)
    with ZipFile(out, "w") as archive:
        for name, data in assets.items():
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_STORED)
    with ZipFile(out) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(assets)
    digest = hashlib.sha256(out.read_bytes()).hexdigest()
    (out.parent / "SHA256SUMS.txt").write_bytes(f"{digest}  {out.name}\n".encode())
    print(f"{out.name}  {digest}")
    return out


if __name__ == "__main__":
    build()
