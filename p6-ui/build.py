"""รวมไฟล์ใน src/ เป็น index.html ไฟล์เดียว: python build.py"""
from pathlib import Path

here = Path(__file__).parent
jsx = "\n".join(p.read_text(encoding="utf-8") for p in sorted((here / "src").glob("*.jsx")))
html = (here / "src" / "shell.html").read_text(encoding="utf-8").replace("/*__APP__*/", jsx)
(here / "index.html").write_text(html, encoding="utf-8", newline="\n")
print(len(html), "chars")
