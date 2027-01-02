"""Builds every page of plygonality.github.io. Python standard library only.
Run from the repository root:  python _src/build.py
Page text is in _src/content.py, article text in _src/posts/. The output is plain HTML that GitHub Pages serves as is.
The contact address is read from the environment variable CONTACT_EMAIL. The build stops without it, so the email links can't disappear unnoticed."""
import math, html, json, os, re, datetime
import search
from content import *

SITE = "https://plygonality.github.io/"
V = "66"
EMAIL = os.environ.get("CONTACT_EMAIL", "").strip()
if not EMAIL: raise SystemExit("CONTACT_EMAIL is not set, so nothing was built. Set it to the contact address, or to none to leave the email links out.")
EMAIL = "" if EMAIL == "none" else EMAIL
NAV = [("work.html", "Work"), ("tools.html", "Tools"), ("astronomy.html", "Astronomy"), ("blog.html", "Blog"), ("about.html", "About"), ("contact.html", "Contact")]
SIZES = json.load(open("_src/sizes.json"))
esc = html.escape
PAGES = []

LABELS = {"Software and methods": "Skills", "Epektasis Cosmica": "Setting", "What I do": "Profile", "Skills by project": "Skills", "Experience": "2021 to 2025", "Education": "2021 to 2028", "Links between the projects": "Connections", "Certainty symbols": "Key", "Results in detail": "Records", "Gaia and TESS companions compared": "Comparison", "Software and data": "Sources", "Landscape and material nodes": "Scene file", "Timelapse and ArtStation": "Links", "Real and fictional parts": "Accuracy", **{t["how_h"]: "Method" for t in TOOLS}, "Limits": "Known issues", "Installation": "Setup", "More posts": "Related", "Socials": "Profiles"}
LABELS.update({p["sci_h"]: "Calculator" for p in PROJECTS}); LABELS.update({p["story"][0]: "Epektasis Cosmica" for p in PROJECTS if "story" in p}); LABELS.update({t["demo_h"]: "Demo" for t in TOOLS}); LABELS.update({t["video"][0]: "Video" for t in TOOLS if "video" in t}); LABELS.update({k: "Output" for k in ("Example and releases", "In Blender", "The test field", "Output of the demo", "Stars, gas and dust in Blender")})
def number(body):
    """Numbers the sections of a page (01 / Label) and the images in it (1/12). Headings inside articles are left alone."""
    n = 0; parts = re.split(r'(<article class="post">.*?</article>)', body, flags=re.S)
    def mark_(m):
        nonlocal n
        if "visually-hidden" in m[2] and not m[1]: return m[0]
        n += 1; label = re.sub("<.*?>", "", m[1] or "") or LABELS.get(m[3]) or print("no label:", m[3]) or m[3]
        return f'<p class="tag no"><b>{n:02d}</b> <i>/</i> {label}</p><h2{m[2]}>{m[3]}</h2>'
    for i in range(0, len(parts), 2): parts[i] = re.sub(r'(<p class="tag">[^<]*</p>)?<h2([^>]*)>(.*?)</h2>', mark_, parts[i])
    body = re.sub(r'(<div class="(?:wrap split|head)">)(<p class="tag no">.*?</h2>)', r"\1<div>\2</div>", "".join(parts)); total = body.count('class="piece"'); k = 0
    def count(m):
        nonlocal k
        k += 1; return m[0] + f'<span class="count" aria-hidden="true">{k}/{total}</span>'
    return re.sub(r'<button class="piece"[^>]*>', count, body) if total > 1 else body, n
def CONTACT(n, mail, up): return f'''<section class="sec contact"><div class="wrap"><p class="tag no"><b>{n:02d}</b> <i>/</i> Contact</p><h2>Open to internships, junior roles and freelance work</h2><div class="btns"><a class="btn" href="{mail}">{"Send an email" if EMAIL else "Get in touch"}</a>{f'<a class="mono" href="{mail}">{EMAIL}</a>' if EMAIL else ""}</div></div></section>'''

def page(path, title, desc, body, ground="black", scripts=(), section=None, og="art/projects/penrose-array/0006-1600.jpg", kind="website", ld=None, post=False, index=True):
    up = "/" if path == "404.html" else "../" * path.count("/")
    mail = "mailto:" + EMAIL if EMAIL else up + "contact.html"
    body, n = number(body)
    if path == "index.html": body = body.replace('class="sec about"', 'class="sec about plus"', 1)
    elif post: body = body.replace('"><div class="wrap post-head">', ' plus"><div class="wrap post-head">', 1)
    else: body = re.sub(r'<section class="(g-\w+ sec)"', r'<section class="\1 plus"', body, count=1)
    r = lambda s: s.replace("{{EMAIL_LINK}}", mail).replace("{{", up).replace("}}", "")
    cur = section or path
    nav = "".join(f'<a href="{up}{h}"{" aria-current=page" if h == cur else ""}>{t}</a>' for h, t in NAV)
    url = SITE + ("" if path == "index.html" else path)
    colour = "#050505"
    out = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="author" content="Emil Ramon van Dam">
{'' if index else '<meta name="robots" content="noindex">'}
<link rel="canonical" href="{url}">
<link rel="icon" href="{up}favicon.ico" sizes="16x16 24x24 32x32 48x48">
<link rel="apple-touch-icon" href="{up}apple-touch-icon.png">
<link rel="alternate" type="application/atom+xml" title="Emil van Dam, blog" href="{up}feed.xml">
<meta property="og:type" content="{kind}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="{colour}">
<link rel="preload" href="{up}fonts/JetBrainsMono-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{up}fonts/FunnelSans-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{up}css/site.css?v={V}">
<link rel="stylesheet" href="{up}css/search.css?v={V}">
<script>document.documentElement.classList.add("js")</script>
{'<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>' if ld else ''}
</head>
<body id="top" class="g-{ground}{" home" if path == "index.html" else ""}">
<a class="skip" href="#main">Skip to content</a>
<header class="top g-{ground}"><div class="wrap top-in">
<a class="brand" href="{up}index.html"{' aria-current="page"' if path == 'index.html' else ''}><img src="{up}logo.svg" alt="" width="48" height="48"><span>Emil van Dam</span></a>
<button class="search-open" type="button" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="/ Control+K Meta+K"><span>Search</span><kbd>/</kbd></button>
<button class="burger" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Site">{nav}</nav></div><div class="progress" aria-hidden="true"></div></header>
<main id="main">
{r(body)}
</main>
{"" if path in ("contact.html", "404.html") else CONTACT(n + 1, mail, up)}
<footer class="foot"><div class="wrap"><p class="tag">© 2026 Emil van Dam. All artwork rights reserved</p><ul class="links tag">{"".join(f'<li><a class="out" href="{u}">{t}</a></li>' for t, u, _ in PROFILES)}<li><a href="{up}feed.xml">Feed</a></li></ul><a class="circle up" href="#top" aria-label="Back to top"></a></div></footer>
{"".join(f'<script src="{up}js/{s}.js?v={V}"></script>' + chr(10) for s in ("site", "search") + tuple(scripts))}</body>
</html>
'''
    out = re.sub(r"\n\s*\n+", "\n", out)
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    open(path, "w", encoding="utf-8").write(out)
    if index: PAGES.append(path)

def pic(src, alt, sizes="100vw", lazy=True, cls=""):
    w, h = SIZES[src]; base = src.rsplit(".", 1)[0]
    big = f", {{{{{base}-1600.webp}}}} {min(w, 1600)}w" if w > 800 else ""
    first = f"{base}-1600.webp" if w > 800 else f"{base}-800.webp"
    load = ' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"'
    return f'<img src="{{{{{first}}}}}" srcset="{{{{{base}-800.webp}}}} {min(800, w)}w{big}" sizes="{sizes}" alt="{esc(alt)}" width="{w}" height="{h}"{load}{f" class={cls}" if cls else ""}>'

mark = lambda n, t: f'<span class="mark m{n}">{t}</span>'
facts = lambda rows: '<dl class="facts">' + "".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in rows) + "</dl>"
tag = lambda t: f'<p class="tag">{t}</p>'
head = lambda h, p, el="h2", label="": f'<div class="head"><div>{tag(label) if label else ""}<{el}>{h}</{el}></div><p class="lede">{p}</p></div>'
def claims(rows, first="Claim"):
    return f'<table class="proof"><thead><tr><th scope="col">{first}</th><th scope="col">Status</th></tr></thead><tbody>' + "".join(f'<tr><th scope="row">{a}</th><td>{mark(n, s)}<br><span class="soft">{t}</span></td></tr>' for a, n, s, t in rows) + "</tbody></table>"
sources = lambda rows: '<h3 style="margin-bottom:.8rem">Sources</h3><ul class="small">' + "".join(f'<li><a href="{u}">{t}</a></li>' for t, u in rows) + "</ul>"
date = lambda d: datetime.date.fromisoformat(d)
nice = lambda d: f"{date(d).day} {date(d):%B %Y}"
LIGHTBOX = '<dialog id="lightbox" aria-label="Artwork"><img alt=""><p class="lightbox-caption"></p><div class="lightbox-bar"><button type="button" data-prev>Previous</button><button type="button" data-close>Close</button><button type="button" data-next>Next</button></div></dialog>'

def piece(src, cap, alt, full=False, detail=None, lazy=True):
    d = ""
    if detail: d = " data-detail='" + json.dumps([dict(x, src="{{" + x["src"] + "}}") for x in detail]) + "'"
    s = "100vw" if full else "(min-width: 48rem) 50vw, 100vw"
    more = ". Open it to zoom into the sharper close-ups" if detail else ""
    return f'<figure{" class=full" if full else ""}><button class="piece" type="button" data-full="{{{{{src}}}}}" data-caption="{esc(cap)}"{d}>{pic(src, alt, s, lazy)}</button><figcaption>{cap}{more}</figcaption></figure>'

series = lambda p: tag("Epektasis Cosmica" if "epektasis" in p["tags"] else "NASA mission")
def chips(F, items=()):
    """Filter pills. Each shows how many entries it leaves"""
    c = lambda a: sum(not a or a in x["tags"].split() for x in items)
    return "".join(f'<button type="button" data-tag="{a}">{b}<small>{c(a):02d}</small></button>' for a, b in F)
FILTERS = [("", "All"), ("epektasis", "Epektasis"), ("procedural", "Procedural"), ("nasa", "NASA"), ("landscape", "Landscapes"), ("spacecraft", "Spacecraft")]
def workcard(p, big=False):
    s = "100vw" if big else "(min-width: 48rem) 50vw, 100vw"
    return f'<a class="work{" big" if big or p.get("wide") else ""}"{' style="grid-column:1 / -1"' if p.get("wide") else ""} href="{{{{projects/{p["slug"]}.html}}}}" data-tags="{p["tags"]}" data-text="{esc(p["method"])}"><div class="pic">{pic(p["cover"], p["cover_alt"], s)}<span class="count" aria-hidden="true">1/{1 + len(p["images"])}</span></div>{series(p)}<h3>{p["title"]}</h3><p>{p["line"]}</p>{mark(*p["mark"])}</a>'

STAMPS = {"at-2026anlz": ("at", [("4", "4°", "DSS2"), ("0_11", "6.6′", "Webb"), ("0_004", "14″", "Webb"), ("hst", "14″", "Hubble")]), "tic-259784884": ("tic", None), "tic-127799366": ("t1", None), "tic-227364383": ("t2", None), "tic-33593420": ("t3", None)}
def stamps(key, up="{{"):
    """Four real survey images of one object, from wide to close. Each one opens the zoomable viewer at that scale."""
    k, S = STAMPS[key]; name = next(o["name"] for o in OBJECTS if o.get("sky") == key); deep = "DECaPS2" if k in ("t1", "t2") else "Legacy Surveys"
    S = S or [("4", "4°", "DSS2"), ("0_66", "40′", deep), ("0_11", "6.6′", deep), ("m", "14′", "2MASS")]
    tel = {"2MASS": "Infrared", "Legacy Surveys": "Visible", "DECaPS2": "Visible"}; lev = {"m": .23, "4": 4, "0_66": .66, "0_11": .11, "0_004": .003, "hst": .003}
    return '<div class="stamps">' + "".join(f'<button type="button" data-sky="{key}" data-level="{lev[a]}" data-tel="{tel.get(t, t)}" aria-label="{name}, {t} image {w} wide. Open and zoom"><img src="{{{{art/sky/zoom/{k}-{a}-s.webp}}}}" alt="" width="240" height="240" loading="lazy"><i aria-hidden="true"></i><span>{t}<br>{w}</span></button>' for a, w, t in S) + "</div>"

# ---------- small figures ----------
def eclipse_svg():
    x = lambda p: 10 + (p + .1) * 400
    y = lambda f: 24 + f / .024 * 84
    d = f"M{x(-.1):.1f} {y(0)}"
    for c, hw, dep in ((0, .0055, .024), (.67, .0112, .003)):
        d += f"L{x(c-hw):.1f} {y(0)}L{x(c-hw*.7):.1f} {y(dep):.1f}L{x(c+hw*.7):.1f} {y(dep):.1f}L{x(c+hw):.1f} {y(0)}"
    d += f"L{x(.9):.1f} {y(0)}"
    return f'<svg viewBox="0 0 420 150" role="img" aria-label="Model light curve: a 2.4 percent dip at phase 0 and a 0.3 percent dip at phase 0.67"><path d="{d}" class="trace" pathLength="1" fill="none" stroke="var(--data)" stroke-width="2.5" stroke-linejoin="round"/><text x="{x(0)+10}" y="104" font-size="15">2.4% deep</text><text x="{x(.67)}" y="60" font-size="15" text-anchor="middle">0.3% deep</text><text x="{x(0)}" y="142" font-size="15" text-anchor="middle">phase 0</text><text x="{x(.67)}" y="142" font-size="15" text-anchor="middle">0.67</text></svg>'
def mass_svg():
    x = lambda m: round(10 + (m - 50) / 45 * 400, 1)
    o = f'<svg viewBox="0 0 420 150" role="img" aria-label="Companion masses: 75, 82 and 88 Jupiter masses, near the 75 to 80 boundary between brown dwarfs and stars"><rect x="{x(75)}" y="26" width="{x(80)-x(75):.1f}" height="82" rx="6" fill="var(--data)" opacity=".2"/><text x="{x(74)}" y="18" text-anchor="end" font-size="15">Brown dwarfs</text><text x="{x(81)}" y="18" font-size="15">Stars</text><line x1="10" x2="410" y1="108" y2="108" stroke="var(--fg)"/>'
    for i, m in enumerate((75, 82, 88)): o += f'<circle class="dot" style="--i:{i}" cx="{x(m)}" cy="{46+i*20}" r="7" fill="var(--bg)" stroke="var(--data)" stroke-width="3"/><text class="t" x="{x(m)-13:.1f}" y="{51+i*20}" text-anchor="end" font-size="15">{m}</text>'
    for t in (50, 60, 70, 80, 90): o += f'<text x="{x(t)}" y="126" text-anchor="{"start" if t == 50 else "middle"}" font-size="15">{t}</text>'
    return o + '<text x="410" y="146" text-anchor="end" font-size="15">Jupiter masses</text></svg>'
def fade_svg():
    x = lambda d: 24 + d / 45 * 330
    y = lambda m: 18 + (m - 23.1) / 2.1 * 90
    A = [(0, 23.23), (19, 24.46), (45, 25.05)]; B = [(0, 23.36), (19, 23.83), (45, 24.54)]
    o = '<svg viewBox="0 0 420 150" role="img" aria-label="Brightness on three dates: F062 magnitude 23.23, 24.46, 25.05; F158 magnitude 23.36, 23.83, 24.54">'
    for S, c, n in ((A, "var(--data)", "F062"), (B, "var(--data2)", "F158")):
        o += f'<polyline points="{" ".join(f"{x(a):.1f},{y(b):.1f}" for a, b in S)}" class="trace" pathLength="1" fill="none" stroke="{c}" stroke-width="2.5" stroke-linejoin="round"/>' + "".join(f'<circle class="dot" style="--i:{j * 2}" cx="{x(a):.1f}" cy="{y(b):.1f}" r="6" fill="{c}"/>' for j, (a, b) in enumerate(S))
        o += f'<text class="t" x="{x(45)+13}" y="{y(S[2][1])+5:.1f}" font-size="15">{n}</text>'
    for d, t, a in ((0, "24 Oct", "start"), (19, "12 Nov", "middle"), (45, "8 Dec", "middle")): o += f'<text x="{x(d) if d else 10:.1f}" y="142" text-anchor="{a}" font-size="15">{t}</text>'
    return o + "</svg>"

for rec in RECORDS:
    if rec["fig"] == "MASS": rec["fig"] = f'<figure style="margin:0 0 2rem">{mass_svg()}<figcaption class="small soft" style="padding-top:.6rem">Approximate masses of the new signals. The shaded band is the rough limit between brown dwarf and star.</figcaption></figure>'

# ---------- posts ----------
def load_post(p):
    s = open(f"_src/posts/{p['slug']}.html", encoding="utf-8").read()
    def addid(m):
        return f'<h2 id="{re.sub(r"[^a-z0-9]+", "-", re.sub("<.*?>", "", m[1]).lower()).strip("-")}">{m[1]}</h2>'
    s = re.sub(r"<h2>(.*?)</h2>", addid, s)
    s = re.sub(r'<table class="post-table">.*?</table>', lambda m: f'<div class="scroll">{m[0]}</div>', s, flags=re.S)
    s = s.replace('src="../art/11.jpg"', 'src="../art/11-1600.webp"').replace("plygon-mcp-chess-1600.jpg", "plygon-mcp-chess-1600.webp")
    for t in ("tic-259784884", "tic-127799366", "tic-227364383", "tic-33593420"): s = s.replace(f'src="../art/sky/{t}.jpg"', f'src="../art/sky/{t}-{1600 if t.endswith("4884") else 800}.webp"')
    if p["slug"] == "tic-259784884":
        P = [dict(x0=.0881, x1=.9837, y0=.0711, y1=.4978, p0=-.2509, p1=1.2509, d=3), dict(x0=.0881, x1=.4993, y0=.5627, y1=.9138, p0=-.02198, p1=.02206, d=4), dict(x0=.5719, x1=.9837, y0=.5627, y1=.9138, p0=.64794, p1=.69206, d=4)]
        s = re.sub(r'(<figure>\s*)(<img src="\.\./phase_plot_mono\.png".*?>)', lambda m: m[1] + "<div class=\"plot\" data-plot='" + json.dumps(P) + "'>" + m[2] + '<i aria-hidden="true"></i></div>', s, flags=re.S)
        s = s.replace("<figcaption>All seven TESS sectors", '<figcaption><strong class="num" data-phase>Move over the plot to read the phase.</strong> All seven TESS sectors')
    if p["slug"] == "gaia-tess-brown-dwarfs":
        for key in ("tic-127799366", "tic-227364383", "tic-33593420"):
            s = re.sub(rf'(data-sky="{key}".*?</button>)', lambda m: m[1] + stamps(key).replace('class="stamps"', 'class="stamps two"'), s, count=1, flags=re.S)
    if p["slug"] in STAMPS: s = re.sub(r'(<figure[^>]*>(?:(?!</figure>).)*data-sky=)', lambda m: stamps(p["slug"]) + m[1], s, count=1, flags=re.S)
    words = len(re.sub(r"<svg.*?</svg>|<[^>]+>", " ", s, flags=re.S).split())
    toc = [(a, re.sub("<.*?>", "", b)) for a, b in re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', s)]
    return s, max(1, round(words / 220)), toc
for p in POSTS:
    wrong = set(p["tags"].split()) - {a for a, _ in TAGS}
    if wrong or not p["tags"].split(): raise SystemExit(f'{p["slug"]}: {"unknown tag " + ", ".join(sorted(wrong)) if wrong else "no tag"}. The tags are in TAGS in _src/content.py.')
    p["body"], p["mins"], p["toc"] = load_post(p)
def postrow(p):
    text = " ".join(re.sub(r"<svg.*?</svg>|<[^>]+>|\{\{.*?\}\}", " ", f'{p["title"]} {p["desc"]} {p["tags"]} {nice(p["date"])} {p["body"]}', flags=re.S).split())  # everything the search box looks through
    return f'<li data-tags="{p["tags"]}" data-text="{esc(text)}"><a class="row post" href="{{{{blog/{p["slug"]}.html}}}}"><span class="soft num"><time datetime="{p["date"]}">{nice(p["date"])}</time></span><h3>{p["title"]}</h3><p class="soft">{p["desc"]} {p["mins"]} min read.</p></a></li>'
def tool(t, i): return f'<li class="item"><details{" open" if i == 1 else ""}><summary><span class="tag">{i:02d}</span><h3>{t["name"]}</h3><b aria-hidden="true"></b></summary><div><p>{t["line"]}</p>{mark(*t["mark"])}<a class="mono" href="{{{{tools/{t["slug"]}.html}}}}">Open the demo</a></div></details><a class="circle go" href="{t["repo"]}" aria-label="{t["name"]} on GitHub" title="GitHub"></a></li>'
SPLIT = [t["slug"] for t in TOOLS].index("achird")  # the first tool of the Astronomy column
TOOLSETS = [("3D software", TOOLS[:SPLIT]), ("Astronomy", TOOLS[SPLIT:])]
toolsets = '<div class="toolsets">' + "".join(f'<div><p class="tag">{n}</p><ul>{"".join(tool(t, j * SPLIT + i) for i, t in enumerate(ts, 1))}</ul></div>' for j, (n, ts) in enumerate(TOOLSETS)) + "</div>"
def postline(p): return f'<li><a href="{{{{blog/{p["slug"]}.html}}}}"><time class="tag" datetime="{p["date"]}">{nice(p["date"])}</time><span>{p["title"]}</span></a></li>'
PIECES = [("art/11.jpg", "Nancy Grace Roman Space Telescope", "Roman Space Telescope with a silver, crinkled sunshield and an open hexagonal baffle"), ("art/05.jpg", "Cratered asteroid", "A lumpy, cratered asteroid lit against black space"), ("art/09.jpg", "Sunlit mountain ridge", "A thin sunlit mountain ridge curving through darkness, with a distant star"), ("art/12.jpg", "Charybdis Interplanetary Transport Freighter", "Labelled side-view diagram of the Charybdis freighter, a 900-metre ship with a deuterium and helium-3 fusion drive, fuel tanks, cargo bays and spinning crew habitats")]
def tile(src, cap, alt, label="", detail=None, wide=False):
    """One image in the full gallery. The label names the project it belongs to."""
    f = piece(src, cap, alt, False, detail); f = f.replace('data-caption="', f'data-caption="{esc(label)}: ' if label else 'data-caption="', 1)
    return re.sub(r"<figcaption>.*</figcaption>", f"<figcaption>{tag(label) if label else ''}{cap}</figcaption>", f).replace("<figure", f'<figure class="{"wide" if wide else "two" if src.endswith("0168.jpg") and "europa" in src else ""}"', 1).replace("(min-width: 48rem) 50vw, 100vw", "100vw" if wide else "(min-width: 60rem) 33vw, 50vw")

# ---------- home ----------
person = {"@context": "https://schema.org", "@type": "Person", "name": "Emil Ramon van Dam", "alternateName": ["Emil van Dam", "Plygon", "Plygonality"], "url": SITE, "image": SITE + "pfp.jpg", "jobTitle": "3D Environment Artist", "knowsAbout": ["3D environment art", "Procedural content generation", "Blender Geometry Nodes", "Houdini", "Unreal Engine 5", "Variable stars"], "sameAs": [u for _, u, _ in PROFILES]}
P = {p["slug"]: p for p in PROJECTS}
def webcol(title, items): return f"<div><h3>{title}</h3><ul>" + "".join(f'<li><button type="button" data-n="{a}" data-href="{{{{{h}}}}}" aria-pressed="false">{b}</button></li>' for a, b, h in items) + "</ul></div>"
# Renders and tools are counted from the content, so these numbers follow new work
RENDERS = sum(1 + sum(not x[1].startswith("Detail") and "/img-" not in x[0] for x in p["images"]) for p in PROJECTS) + len(PIECES)
STARS = sum(n for _, n in SEARCHES)
STATS = [(RENDERS, "renders", "Blender"), (len(TOOLS), "open-source tools", "Python"), (f'{STARS:,}', "stars analysed", "Gaia and TESS")]
# The opening of the live site, markup unchanged. Its styles are under "Home: opening" in site.css
HERO = '''<div class="hero">
  <div class="wrap">
    <img class="pfp" src="{{pfp.jpg}}" alt="Black-and-white portrait of Emil Ramon van Dam" width="260" height="260">
    <h1>Emil van Dam</h1>
    <p class="handle">Emil Ramon van Dam · Plygon</p>
    <p class="tagline">3D Environment Art · Procedural Tools · Astronomy</p>
    <nav class="hero-links" aria-label="External links">
      <a href="https://www.artstation.com/emil_van_dam" target="_blank" rel="noreferrer">ArtStation <span class="arrow" aria-hidden="true">↗</span></a>
      <a href="https://github.com/Plygonality" target="_blank" rel="noreferrer">GitHub <span class="arrow" aria-hidden="true">↗</span></a>
      <a href="https://www.linkedin.com/in/emil-van-dam-220731198" target="_blank" rel="noreferrer">LinkedIn <span class="arrow" aria-hidden="true">↗</span></a>
      <a href="https://youtube.com/@plygonality" target="_blank" rel="noreferrer">YouTube <span class="arrow" aria-hidden="true">↗</span></a>
      <a href="https://www.instagram.com/er_vandam" target="_blank" rel="noreferrer">Instagram <span class="arrow" aria-hidden="true">↗</span></a>
      <a href="{{EMAIL_LINK}}">Email<span class="arrow" aria-hidden="true">↗</span></a>
    </nav>
    <a class="scroll-down" href="#about">Scroll down <span class="arrow" aria-hidden="true">↓</span></a>
  </div>
</div>'''
body = f'''{HERO}
<section class="sec about" id="about"><div class="wrap"><p class="tag">About</p><h2 class="visually-hidden">About</h2><div class="about-in"><div><p class="say">I make procedural space environments in Blender and write tools for 3D software. I also search public telescope data for eclipses and fading sources.</p>
<p class="measure soft">I'm Emil Ramon van Dam, also known as Plygon. I study Game Graphics Production at Howest DAE in Kortrijk, and I'm open to internships, junior roles and freelance work.</p><div class="btns"><a class="mono" href="{{{{about.html}}}}">Experience and skills</a></div></div></div>
<ul class="stats">{"".join(f'<li><p class="tag"><span>{i:02d}</span><span>{c}</span></p><strong>{a}</strong><span>{b}</span></li>' for i, (a, b, c) in enumerate(STATS, 1))}</ul></div></section>
<section class="sec" id="projects-top"><div class="wrap">{tag("Projects")}<h2>Space scenes and spacecraft</h2><div data-filter="projects" data-noun="projects" hidden><div class="chips" role="group" aria-label="Filter projects">{chips(FILTERS[:4], PROJECTS)}</div><p class="visually-hidden" data-count aria-live="polite"></p></div><div class="works" id="projects">{"".join(workcard(p, i == 0) for i, p in enumerate(PROJECTS))}</div></div></section>
<section class="sec"><div class="wrap">{tag("Gallery")}<h2>Other work</h2><div class="btns"><a class="btn" href="{{{{work.html}}}}#gallery">Open full gallery</a><a class="mono out" href="{PROFILES[0][1]}">ArtStation</a></div><div class="gal trio">{"".join(tile(*x, wide=i == 3) for i, x in enumerate(PIECES))}</div></div></section>
<section class="sec"><div class="wrap">{head("Open-source tools", "Written in Python, for 3D software and telescope data. The demos run in your browser.", label="Tools")}{toolsets}</div></section>
<section class="sec"><div class="wrap">{head("Recent results", "From public telescope data. I call a signal a candidate until someone else has confirmed it.", label="Astronomy")}
<div class="finds">
<article class="find"><h3><a href="{{{{blog/tic-259784884.html}}}}">TIC 259784884 eclipses</a></h3>{eclipse_svg()}<p>Gaia had already listed this star as a binary. In TESS data the two stars also eclipse each other, every 28.63 days. Two of those dips were noticed in 2019, but I found no earlier report that links them to the binary.</p>{mark(3, "Measured, not yet confirmed by others")}</article>
<article class="find"><h3><a href="{{{{blog/gaia-tess-brown-dwarfs.html}}}}">Companions near the brown dwarf limit</a></h3>{mass_svg()}<p>Stars with a Gaia DR4 orbit where TESS shows a dip in brightness at the predicted time. They are on no TESS candidate list. I put the chance of a false alarm at 10 to 15 percent for each.</p>{mark(1, "Candidates")}</article>
<article class="find"><h3><a href="{{{{blog/at-2026anlz.html}}}}">AT 2026anlz, a fading source</a></h3>{fade_svg()}<p>A point source that became fainter and redder in Roman's commissioning images. Quinten Tomaro reported it first, and I reported it independently on the same day.</p>{mark(4, "Independently reported, type unknown")}</article>
</div><div class="btns"><a class="btn" href="{{{{astronomy.html}}}}">Sky map and records</a></div></div></section>
<section class="sec"><div class="wrap">{tag("Blog")}<h2>Recent posts</h2><ul class="lines">{"".join(postline(p) for p in POSTS[:5])}</ul><div class="btns"><a class="mono" href="{{{{blog.html}}}}">All posts</a></div></div></section>{LIGHTBOX}'''
page("index.html", "Emil van Dam, 3D environment artist", "Emil van Dam (Plygon) builds procedural space environments in Blender, writes open-source tools for 3D software, and studies stars in public telescope data.", body, "black", ("ascii",), ld=person, kind="profile")

# ---------- work ----------

GALLERY = [(*x, "", None, i == 3) for i, x in enumerate(PIECES)]
for p in reversed(PROJECTS):
    GALLERY[:0] = [(p["cover"], p["cover_cap"], p["cover_alt"], p["title"], p.get("cover_detail"))] + [(x[0], x[1], x[2], p["title"], x[4] if len(x) > 4 else None) for x in p["images"] if not x[1].startswith("Detail") and "/img-" not in x[0]]
one = 'style="grid-template-columns:minmax(0,1fr)"'
body = f'''<section class="g-black sec"><div class="wrap">{head("Space scenes and spacecraft", "Rendered in Blender. Penrose Array, the Kepler-62 swarm and Earth 2250 belong to Epektasis Cosmica, my own hard science fiction setting.", "h1", "<b>Plygon</b> <i>/</i> Work")}
<div data-filter="projects" data-noun="projects" hidden><div class="chips" role="group" aria-label="Filter projects">{chips(FILTERS, PROJECTS)}</div><p class="soft" data-count aria-live="polite" style="margin-top:1rem"></p></div>
<div class="works" id="projects" style="margin-top:2.5rem">{"".join(workcard(p, i == 0) for i, p in enumerate(PROJECTS))}</div></div></section>
<section class="g-black sec same" id="epektasis-cosmica"><div class="wrap split"><h2>Epektasis Cosmica</h2><div><p class="lede">A setting about how a civilisation spreads from Earth to other stars, and what it turns into along the way.</p><p class="measure">It starts between 2085 and 2095, when about one billion small probes are launched from the Solar System. The name comes from epektasis, a term linked to Gregory of Nyssa for progress that never reaches an end point.</p><p class="measure">The structures are invented. The places they are built around are real or physically possible. Each project page says which parts are real, and has a calculator for the physics.</p><ul class="rows" style="margin-top:2rem">{"".join(f'<li><a class="row" {one} href="{{{{projects/{s}.html}}}}"><h3>{P[s]["title"]}</h3><p class="soft">{P[s]["idea"]}</p></a></li>' for s in ("penrose-array", "kepler-62-swarm", "earth-2250"))}</ul></div></div></section>
<section class="g-black sec same" id="gallery"><div class="wrap">{head("All renders", "Open one, then use the arrow keys for the next.", label="Gallery")}<div class="gal all">{"".join(tile(*x) for x in GALLERY)}</div></div></section>{LIGHTBOX}'''
page("work.html", "Work | Emil van Dam", "Space environments and spacecraft by Emil van Dam, built and rendered in Blender.", body, "black")

def story(p):
    """Where the project sits in Epektasis Cosmica. Only the projects from that setting have one."""
    if "story" not in p: return ""
    h, ps = p["story"]; return f'<section class="g-black sec same"><div class="wrap split"><h2>{h}</h2><div class="post">{"".join(f"<p>{x}</p>" for x in ps)}</div></div></section>'
for i, p in enumerate(PROJECTS):
    prev, nxt = PROJECTS[i - 1], PROJECTS[(i + 1) % len(PROJECTS)]
    body = f'''<section class="g-black"><div class="bleed cover">{piece(p["cover"], p["cover_cap"], p["cover_alt"], True, p.get("cover_detail"), False)}</div><div class="wrap" style="padding-block:2.5rem var(--s5)"><div class="split"><div>{tag("<b>Work</b> <i>/</i> " + ("Epektasis Cosmica" if "epektasis" in p["tags"] else "NASA mission"))}<h1{" class=\"long\"" if max(map(len, p["title"].split())) > 12 else ""}>{p["title"]}</h1></div><div><p class="lede">{p["intro"]}</p>{facts(p["facts"])}</div></div></div></section>
<section class="g-black sec same"><div class="wrap"><h2 class="visually-hidden">Images</h2><div class="gal">{"".join(piece(*x) for x in p["images"])}</div></div></section>
{p.get("extra", "")}{story(p)}
<section class="g-slate sec"><div class="wrap">{head(p["sci_h"], p["sci_p"])}{p["lab"]}</div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Real and fictional parts</h2><div>{claims(p["claims"], "Element")}<div style="margin-top:2.5rem">{sources(p["sources"])}</div></div></div></section>
<nav class="pager g-black" aria-label="Projects"><a href="{prev["slug"]}.html"><span>Previous project</span>{prev["title"]}</a><a href="{nxt["slug"]}.html"><span>Next project</span>{nxt["title"]}</a></nav>{LIGHTBOX}'''
    page(f"projects/{p['slug']}.html", f"{p['title']} | Emil van Dam", p["line"] + " By Emil van Dam.", body, "black", (p.get("script", "labs-art"),), "work.html", og=p["cover"].replace(".jpg", "-1600.jpg"), kind="article")

# ---------- tools ----------
body = f'''<section class="g-graphite sec"><div class="wrap">{head("Open-source tools", "Python tools for 3D software and telescope data. The demos run in your browser, and each page lists what the tool can't do.", "h1", "<b>Plygon</b> <i>/</i> Tools")}{toolsets}<ul class="marks" aria-label="Status symbols"><li>{mark(3, "Released")}</li><li>{mark(2, "Usable, partly untested")}</li><li>{mark(1, "Experimental")}</li></ul></div></section>
<section class="g-slate sec same"><div class="wrap">{head("Software and methods", "Geometry Nodes is my main specialty. In Houdini I'm expanding into VEX.")}<div class="split even">{facts(SKILLS[0])}{facts(SKILLS[1])}</div></div></section>'''
page("tools.html", "Tools | Emil van Dam", "Open-source Python tools for 3D software and telescope data, by Emil van Dam.", body, "graphite")
for i, t in enumerate(TOOLS):
    prev, nxt = TOOLS[i - 1], TOOLS[(i + 1) % len(TOOLS)]
    lim = "".join(f'<li><p style="padding:1rem 0;margin:0" class="measure">{x}</p></li>' for x in t["limits"])
    body = f'''<section class="g-graphite sec"><div class="wrap split"><div>{tag("<b>Tools</b> <i>/</i> " + ("3D software" if i < SPLIT else "Astronomy"))}<h1 class="long">{t["name"]}</h1><p style="margin-top:1.5rem">{mark(*t["mark"])}</p></div><div><p class="lede">{t["intro"]}</p>{facts(t["facts"])}<div class="btns"><a class="btn" href="{t["repo"]}">Repository</a>{t.get("btn", "")}</div></div></div></section>
{f'<section class="g-graphite sec same"><div class="wrap">{head(*t["video"][:2])}{t["video"][2]}</div></section>' if "video" in t else ""}
<section class="g-graphite sec same"><div class="wrap">{head(t["demo_h"], t["demo_p"])}{t["lab"]}</div></section>
<section class="g-slate sec"><div class="wrap split"><h2>{t["how_h"]}</h2><div class="post">{t["how"]}</div></div></section>
{t.get("media", "")}
<section class="g-slate sec same"><div class="wrap split"><h2>Limits</h2><div><ul class="rows">{lim}</ul></div></div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Installation</h2><div><pre tabindex="0"><code>{esc(t["install"])}</code></pre><p class="small soft" style="margin-top:1rem">{t["install_note"]}</p></div></div></section>
<nav class="pager g-graphite" aria-label="Tools"><a href="{prev["slug"]}.html"><span>Previous tool</span>{prev["name"]}</a><a href="{nxt["slug"]}.html"><span>Next tool</span>{nxt["name"]}</a></nav>'''
    ld = {"@context": "https://schema.org", "@type": "SoftwareSourceCode", "name": t["name"], "description": t["line"], "codeRepository": t["repo"], "programmingLanguage": "Python", "license": t.get("licence", "https://opensource.org/license/mit"), "author": {"@type": "Person", "name": "Emil Ramon van Dam"}}
    page(f"tools/{t['slug']}.html", f"{t['name']} | Emil van Dam", t["line"], body, "graphite", ("data/tools", "labs-tools"), "tools.html", kind="article", ld=ld)

# ---------- astronomy ----------
def hammer(ra, dec):
    """Position on the oval sky map (1000 by 500, RA 180 in the middle, RA growing to the left)"""
    l, b = math.radians(180 - ra) / 2, math.radians(dec); q = math.sqrt(1 + math.cos(b) * math.cos(l))
    return 500 + 500 * math.cos(b) * math.sin(l) / q, 250 - 250 * math.sin(b) / q
dots = objs = ""
for i, o in enumerate([o for o in OBJECTS if o.get("sky")], 1):
    x, y = hammer(o["ra"], o["dec"]); link = f'href="{{{{{o["href"]}}}}}" data-sky="{o["sky"]}"'
    dots += f'<a {link} aria-label="{o["name"]} in {o["con"]}"><circle class="hit" cx="{x:.1f}" cy="{y:.1f}" r="44"/><rect class="dot" x="{x-17:.1f}" y="{y-17:.1f}" width="34" height="34"/><text x="{x:.1f}" y="{y:.1f}" text-anchor="middle" dominant-baseline="central">{i}</text></a>'
    objs += f'<li><a class="sky-item" {link}><span class="num">{i}</span><span><strong>{o["name"]}</strong><br>{o["what"]}, in {o["con"]}</span></a><a class="sky-post" href="{{{{{o["href"]}}}}}" aria-label="Post about {o["name"]}">Post</a></li>'
recs = "".join(f'<article class="rec" id="{r["id"]}"><div class="rec-top"><h3 style="font-size:clamp(1.6rem,3vw,2.6rem)">{r["title"]}</h3><span class="soft">Published <time datetime="{r["date"]}">{nice(r["date"])}</time></span></div><div class="split"><div>{facts(r["facts"])}<div class="btns">{r["links"]}</div></div><div>{r["fig"]}{claims(r["claims"])}</div></div></article>' for r in RECORDS)
cands = "".join(f'<tr><th scope="row" data-v="{i}">{n}</th><td data-v="{p or ""}">{ps}</td><td data-v="{m or ""}">{ms}</td><td data-v="{v}">{mark(v, s)}</td><td>{note}</td></tr>' for i, (n, p, ps, m, ms, v, s, note) in enumerate(CANDS))
links = "".join(f'<li><a class="row" style="grid-template-columns:minmax(0,1fr)" href="{u}"><h3>{a}</h3><p class="soft">{b}</p></a></li>' for a, b, u in ASTRO_LINKS)
body = f'''<section class="g-slate sec"><div class="wrap">{head("Searching public telescope data", "I look for things that change, such as eclipses and fading sources. None of my results is a confirmed discovery.", "h1", "<b>Plygon</b> <i>/</i> Astronomy")}
<figure class="sky-map"><div class="sky-globe"><img src="{{{{art/sky/gaia-sky.webp}}}}" alt="Map of the whole sky from the Gaia space telescope, with the Milky Way running across it" width="2000" height="1000"><svg viewBox="0 0 1000 500" role="group" aria-label="Objects on the map">{dots}</svg></div><ol class="sky-list">{objs}</ol></figure>
<div class="btns"><button class="btn" type="button" data-sky="at-2026anlz" data-level="180" data-tel="Ground" disabled>Explore the whole sky</button></div>
<p class="small soft measure" style="margin-top:1.4rem">Tap an object to fly there, or explore the whole sky and zoom in anywhere. Map: ESA/Gaia/DPAC, Gaia DR3. The viewer uses DSS2, DESI Legacy Surveys, DECaPS, 2MASS, Euclid and COSMOS-Web (Webb and Hubble), with Aladin Lite, from the CDS in Strasbourg.</p></div></section>
<section class="g-slate sec same"><div class="wrap">{head("Certainty symbols", "A fuller mark means a firmer claim. The marks are the same on every page.")}<ul class="key"><li>{mark(0, "Hypothesis")}<span>An explanation that would fit. Not tested.</span></li><li>{mark(1, "Candidate")}<span>A signal that passed my checks and could still be a false alarm.</span></li><li>{mark(2, "Derived")}<span>Calculated from measurements through a model or an assumption.</span></li><li>{mark(3, "Measured")}<span>Read directly from the data.</span></li><li>{mark(4, "Independent")}<span>Someone else found or measured the same thing separately.</span></li></ul></div></section>
<section class="g-slate sec same" id="records"><div class="wrap">{head("Results in detail", f"The question, data, method and result of each project. So far I've analysed {STARS:,} stars: " + ", ".join(f"{n:,} in {w}" for w, n in SEARCHES[:-1]) + f" and {SEARCHES[-1][1]:,} in {SEARCHES[-1][0]}. A star that was in two searches counts twice.")}{recs}</div></section>
<section class="g-slate sec same" id="candidates"><div class="wrap">{head("Gaia and TESS companions compared", "The masses are approximate and come from Gaia DR4 orbits. Select a column heading to sort.")}<div class="scroll"><table data-sort><thead><tr><th scope="col">Object</th><th scope="col">Period</th><th scope="col">Mass</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead><tbody>{cands}</tbody></table></div></div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Software and data</h2><div><p class="measure">I design and direct the astronomy projects, with AI assistance for the data analysis. The dataset, the software and the write-ups are public, so you can check them.</p><ul class="rows" style="margin-top:1.5rem">{links}</ul></div></div></section>'''
page("astronomy.html", "Astronomy | Emil van Dam", "Results by Emil van Dam from public telescope data: the eclipses of TIC 259784884, a brown dwarf search with Gaia and TESS, and the transient AT 2026anlz.", body, "slate", ("sky",), og="phase_plot_mono.png")

# ---------- blog ----------
body = f'''<section class="g-slate sec"><div class="wrap">{head("Release notes and write-ups", "What changed in my tools, and what I found in telescope data.", "h1", "<b>Plygon</b> <i>/</i> Blog")}
<div data-filter="posts" data-noun="posts" hidden><div class="split even" style="align-items:end"><div class="chips" role="group" aria-label="Filter posts">{chips([("", "All")] + TAGS, POSTS)}</div><div><label for="q" class="visually-hidden">Search posts</label><input class="field" id="q" type="search" placeholder="Search the full text"></div></div><p class="soft" data-count aria-live="polite" style="margin:1rem 0"></p></div>
<ul class="rows" id="posts">{"".join(postrow(p) for p in POSTS)}</ul></div></section>'''
page("blog.html", "Blog | Emil van Dam", "Release notes and write-ups by Emil van Dam: Plygon-mcp versions, and astronomy with TESS, Gaia and Roman data.", body, "slate")
for p in POSTS:
    tools = "tools" in p["tags"].split()
    toc = ("<p>On this page</p><ol>" + "".join(f'<li><a href="#{a}">{b}</a></li>' for a, b in p["toc"]) + "</ol>") if p["toc"] else ""
    if p.get("short"): toc += '<p style="margin-top:1.5rem">Releases</p><ol>' + "".join(f'<li><a href="{q["slug"]}.html"{" aria-current=page" if q is p else ""}>{q["short"]}</a></li>' for q in POSTS if q.get("short")) + "</ol>"
    rel = [q for q in POSTS if q["slug"] in p["related"]]
    body = f'''<div class="g-{"graphite" if tools else "slate"}"><div class="wrap post-head"><div>{tag("<b>Blog</b> <i>/</i> " + p["tags"].replace(" ", ", "))}<h1>{p["title"]}</h1></div><p class="meta"><span>Emil van Dam</span><time datetime="{p["date"]}">{nice(p["date"])}</time><span>{p["mins"]} min read</span>{mark(*p["mark"]) if p.get("mark") else ""}</p></div></div>
<div class="g-slate" style="padding-block:{"var(--s5)" if tools else "0"} var(--s6)"><div class="wrap post-grid"><nav class="toc" aria-label="Contents">{toc}</nav><article class="post">{p["body"]}</article></div></div>
<section class="g-slate sec same"><div class="wrap"><h2>More posts</h2><ul class="rows">{"".join(postrow(q) for q in rel)}</ul></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p["title"], "datePublished": p["date"], "author": {"@type": "Person", "name": "Emil Ramon van Dam", "url": SITE}, "description": p["desc"], "url": f"{SITE}blog/{p['slug']}.html"}
    page(f"blog/{p['slug']}.html", f"{p['title']} | Emil van Dam", p["desc"], body, "graphite" if tools else "slate", () if tools else ("blog", "sky"), "blog.html", kind="article", ld=ld, post=True, og=p.get("og", "art/11.jpg"))

# ---------- about, contact, 404 ----------
timeline = lambda rows: '<ol class="time">' + "".join(f'<li><span class="when">{w}</span><h3>{a}</h3><p class="soft">{o}</p><p class="measure" style="margin-top:.4rem">{d}</p></li>' for w, a, o, d in rows) + "</ol>"
body = f'''<section class="g-black sec"><div class="wrap split" style="align-items:end"><div>{pic("pfp.jpg", "Black-and-white portrait of Emil van Dam", "26rem", False, "portrait")}</div><div>{tag("<b>Plygon</b> <i>/</i> About")}<h1>Emil Ramon van Dam</h1><p class="lede" style="margin-top:1.5rem">Also known as Plygon. I'm a 3D environment artist who mostly works procedurally, and an amateur astronomer. I study Game Graphics Production at Howest DAE in Kortrijk, Belgium.</p></div></div></section>
<section class="g-slate sec"><div class="wrap split"><h2>What I do</h2><div class="post"><p>I work in Blender, mostly with Geometry Nodes, and in Houdini and Unreal Engine 5. When a step in the pipeline gets repetitive, I write a Python add-on for it.</p><p>Most of my personal work is set in space: planets, moons, spacecraft and hard sci-fi megastructures. I render telescopes, and I also search the data they publish.</p></div></div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Skills by project</h2><div><table class="proof"><thead><tr><th scope="col">Skill</th><th scope="col">Where you can see it</th></tr></thead><tbody>{"".join(f'<tr><th scope="row">{a}</th><td>{b}</td></tr>' for a, b in PROOF)}</tbody></table></div></div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Experience</h2>{timeline(JOBS)}</div></section>
<section class="g-slate sec same"><div class="wrap split"><h2>Education</h2>{timeline(SCHOOL)}</div></section>
<section class="g-black sec"><div class="wrap">{head("Links between the projects", "Choose a project to see how it connects to the others.")}
<div class="web" data-edges="{esc(json.dumps(EDGES))}"><svg aria-hidden="true" preserveAspectRatio="none"></svg>{webcol("Renders", WEB[0])}{webcol("Tools", WEB[1])}{webcol("Research", WEB[2])}</div>
<div class="web-say" aria-live="polite"><p class="lede measure">Several projects share a subject or a data source. I rendered the Roman Space Telescope, for example, and some of my tools read its images.</p></div></div></section>'''
page("about.html", "About | Emil van Dam", "Emil Ramon van Dam: 3D environment artist focused on procedural content generation, Game Graphics Production student at Howest DAE, and amateur astronomer.", body, "black", ("home",), og="pfp.jpg", kind="profile", ld=person)
body = f'''<section class="g-black sec"><div class="wrap">{tag("<b>Plygon</b> <i>/</i> Contact")}<h1>{"Contact me by email" if EMAIL else "Contact"}</h1><p class="lede" style="margin-top:1.5rem">{"Email is the best way to reach me. " if EMAIL else ""}I'm open to internships, junior roles and freelance work, and to corrections on the astronomy.</p>{f'<div class="btns"><a class="btn" href="{{{{EMAIL_LINK}}}}">Send an email</a><a class="mono" href="{{{{EMAIL_LINK}}}}">{EMAIL}</a></div>' if EMAIL else ""}</div></section>
<section class="g-black sec same" id="socials"><div class="wrap split"><h2>Socials</h2><div><ul class="big-links">{"".join(f'<li><a href="{u}"><b>{t}</b><span>{n}</span></a></li>' for t, u, n in PROFILES)}</ul></div></div></section>'''
page("contact.html", "Contact | Emil van Dam", "Contact Emil van Dam by email. Also on ArtStation, LinkedIn, GitHub, YouTube and Instagram.", body, "black", og="pfp.jpg")
body = '<section class="g-black lost"><div class="wrap"><h1>Page not found</h1><p class="lede" style="margin:1.5rem 0 2rem">The page may have moved, or the address may contain a typo.</p><div class="btns"><a class="btn" href="/index.html">Home</a><a class="btn" href="/work.html">Work</a><a class="btn" href="/blog.html">Blog</a></div></div></section>'
page("404.html", "Page not found | Emil van Dam", "Page not found.", body, "black", ("ascii",), index=False)

# ---------- old addresses ----------
# A tool or post that got another name has "was", its earlier address. That page forwards to the new one.
for folder, items in (("tools", TOOLS), ("blog", POSTS)):
    for x in items:
        if "was" in x: open(f"{folder}/{x['was']}.html", "w", encoding="utf-8").write(f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>This page has moved | Emil van Dam</title>
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={x["slug"]}.html">
<link rel="canonical" href="{SITE}{folder}/{x["slug"]}.html">
</head>
<body><p>This page has moved: <a href="{x["slug"]}.html">{esc(x.get("name") or x["title"])}</a></p></body>
</html>
''')

# ---------- feed, sitemap, robots ----------
last = max(p["date"] for p in POSTS)
entries = "".join(f'<entry><title>{esc(p["title"])}</title><link href="{SITE}blog/{p["slug"]}.html"/><id>{SITE}blog/{p.get("was", p["slug"])}.html</id><updated>{p["date"]}T12:00:00Z</updated><summary>{esc(p["desc"])}</summary></entry>\n' for p in POSTS)
open("feed.xml", "w", encoding="utf-8").write(f'<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n<title>Emil van Dam</title>\n<link href="{SITE}"/>\n<link rel="self" href="{SITE}feed.xml"/>\n<id>{SITE}</id>\n<updated>{last}T12:00:00Z</updated>\n<author><name>Emil van Dam</name></author>\n{entries}</feed>\n')
open("sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{SITE}{'' if p == 'index.html' else p}</loc></url>\n" for p in PAGES) + "</urlset>\n")
open("robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n")

# ---------- search index ----------
# Read from the pages written above, so new projects, tools and posts are included. Posts about a tool are "Post", research write-ups are "Article"
INFO = {f"projects/{p['slug']}.html": ("Work", f"{p['tags']} {p['method']}") for p in PROJECTS}
INFO.update({f"blog/{p['slug']}.html": ("Post" if "tools" in p["tags"].split() else "Article", p["tags"]) for p in POSTS})
INFO.update({f"tools/{t['slug']}.html": ("Page", "tools") for t in TOOLS})
search.write(PAGES, INFO)
print(len(PAGES) + 1, "pages;", "contact address set" if EMAIL else "email links left out")
