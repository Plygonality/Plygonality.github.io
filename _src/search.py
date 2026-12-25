"""Writes js/data/search.json, the index behind the site search (js/search.js).
It reads the finished pages, so every page that build.py writes is searchable. There is no list to maintain."""
import html, json, re
from html.parser import HTMLParser

SKIP = {"script", "style", "svg", "nav", "dialog", "button", "select", "label", "template"}
VOID = {"img", "br", "input", "hr", "source", "wbr", "col", "circle", "path", "rect", "line"}
INLINE = {"a", "abbr", "b", "code", "em", "i", "kbd", "small", "span", "strong", "sub", "sup", "time"}

class Text(HTMLParser):
    """The readable text of a page, one line per block. Leaves out menus, controls, drawings, section numbers and hidden labels."""
    def __init__(self):
        super().__init__(); self.off, self.stack, self.out, self.closed = 0, [], [""], False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs); cls = (a.get("class") or "").split()
        if tag not in VOID:
            skip = tag in SKIP or a.get("aria-hidden") == "true" or bool({"visually-hidden", "noscript", "no", "btns"} & set(cls))
            self.stack.append((tag, skip)); self.off += skip
        if self.off: return
        if self.closed and tag in INLINE: self.out[-1] += " "  # two labels side by side are separate words
        self.closed = False
        if tag in ("td", "th", "dd") and self.out[-1].strip(): self.out[-1] += ": " if tag == "dd" else " · "
        elif tag == "br": self.out[-1] += " "
        elif tag not in INLINE and tag != "img": self.out.append("")
    def handle_endtag(self, tag):
        if tag not in (t for t, _ in self.stack): return
        while self.stack:
            t, skip = self.stack.pop(); self.off -= skip
            if t == tag: break
        self.closed = True
        if tag == "dd" and self.out[-1].endswith(": "): self.out[-1] = ""  # a readout that a script fills in
        if not self.off and tag not in INLINE and tag not in ("dt", "td", "th"): self.out.append("")
    def handle_data(self, s):
        if not self.off: self.out[-1] += s; self.closed = False

def read(path, kind, tags):
    s = open(path, encoding="utf-8").read()
    meta = lambda pattern: html.unescape(re.search(pattern, s, re.S)[1])
    main = re.search(r'<main id="main">(.*)</main>', s, re.S)[1]
    if '<article class="post">' in main: main = main.split("</article>")[0]  # the list of related posts is not part of the post
    t = Text(); t.feed(main); t.close()
    title = meta(r"<title>(.*?)</title>").removesuffix(" | Emil van Dam")
    lines = [" ".join(x.split()) for x in t.out]
    return {"url": path, "type": kind, "title": title,
            "text": meta(r'<meta name="description" content="(.*?)">').removesuffix(" By Emil van Dam."), "tags": tags, "body": "\n".join(x for x in lines if x and x != title)}

def write(pages, info):
    """info maps a path to (type, tags). A path that is not in it is a Page."""
    rows = [json.dumps(read(p, *info.get(p, ("Page", ""))), ensure_ascii=False) for p in pages]
    open("js/data/search.json", "w", encoding="utf-8").write("[\n" + ",\n".join(rows) + "\n]\n")
