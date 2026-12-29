"""Generate a self-contained demo with synthetic documents and browser-only I/O."""
from build import ROOT, ORDER, read
import json
import re


def generate():
    def tool(name):
        return (ROOT / "tools" / name).read_text(encoding="utf-8")
    html = read("panel.xhtml")
    html = html.replace("书斋 · 文献收件箱</title>", "书斋 · 离线体验 | Mondwacht</title>")
    html = html.replace("书斋 · Shuzhai　/　Mondwacht", "书斋 · 示例书目　/　Mondwacht")
    html = html.replace("入库写入「书斋 · Shuzhai」。", "仅模拟归档。")
    html = html.replace("</head>", '<meta name="viewport" content="width=device-width, initial-scale=1"/></head>')
    intro = """
const prefs=new Map(),scope="mondwacht.shuzhai.demo.";
const Services={prefs:{
 getStringPref(k,f){try{return localStorage.getItem(scope+k)??prefs.get(k)??f}catch{return prefs.get(k)??f}},
 setStringPref(k,v){prefs.set(k,v);try{localStorage.setItem(scope+k,v)}catch{
  document.querySelector("header small").textContent="临时体验 · 关闭后设置可能丢失";
 }}
}};
const sizeText=()=>"示例文件";
"""
    example = (ROOT / "samples/art-reading-group.json").read_text(encoding="utf-8")
    js = intro + tool("demo-transport.js") + "\nconst exampleJSON=" + json.dumps(example,ensure_ascii=False) + ";\n"
    for module in ORDER:
        js += re.sub(r"// ZOTERO_ONLY_BEGIN.*?// ZOTERO_ONLY_END", "", read(module + ".js"), flags=re.S) + "\n"
    js += tool("demo-data.js")
    assert not any(x in js for x in ("Zotero.", "IOUtils.", "ChromeUtils.", "wechatDirs(", "</script"))
    html = html.replace("</body>", "<script>\n(()=>{\n" + js + "})();\n</script></body>")
    (ROOT / "demo.html").write_bytes(html.encode("utf-8"))
    print("demo.html")


if __name__ == "__main__":
    generate()
