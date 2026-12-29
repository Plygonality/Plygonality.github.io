"""Regenerates js/data/tools.js from local clones of the tool repositories.
Usage: python _src/data.py <folder that holds the clones>"""
import csv, glob, json, math, re, sys
R = sys.argv[1].rstrip("/") + "/"
read = lambda p: open(R + p, encoding="utf-8").read()

# Plygon-mcp: tool names and read/write class, straight from each server module
APPS = [("Blender","blender",9876,"3.0+",0,1,"First release"),("Houdini","houdini",9877,"19.5+",0,1,"First release"),
 ("SOLIDWORKS","solidworks",9878,"2022+, Windows",0,0,"0.2.1"),("Unreal Engine","unreal",9879,"5.4+",0,1,"0.2.2"),
 ("ZBrush","zbrush",9880,"2026+",1,0,"0.2.3"),("Substance Painter","substance-painter",9881,"10.1+",1,0,"0.2.4"),
 ("Substance Designer","substance-designer",9882,"11.2.1+",1,0,"0.2.4")]
mcp = []
for name, d, port, ver, exp, undo, since in APPS:
    s = open(glob.glob(R + f"Plygon-mcp/{d}-mcp/src/*/server.py")[0], encoding="utf-8").read()
    t = re.findall(r'"([a-z_0-9]+)":\s*"(read|write)"', s)
    mcp.append(dict(name=name, port=port, version=ver, experimental=bool(exp), undo=bool(undo), since=since,
        read=[a for a, b in t if b == "read"], write=[a for a, b in t if b == "write"]))

# NodeBridge: expected reports and generated scripts of the four bundled examples
def report(ex, target):
    s = read(f"NodeBridge/examples/{ex}/expected_report_{target}.txt")
    ops = []
    for m in re.finditer(r"^  (.) (EXACT|EQUIVALENT|APPROXIMATE|UNSUPPORTED)\s+(.+?)\s{2,}([A-Z_]+)\s+->\s*(.*)$", s, re.M):
        ops.append(dict(cls=m[2], name=m[3].strip(), kind=m[4], to=m[5].strip()))
    if not ops: raise SystemExit("no ops in " + ex)
    why, cur = {}, None
    for line in s.split("\n"):
        m = re.match(r"^  (\S.*?) \(([A-Za-z, ]+)\)$", line)
        if m: cur = m[1]; why.setdefault(cur, dict(nodes=m[2], reason="", limits=[])); continue
        if cur and line.startswith("    Reason: "): why[cur]["reason"] = line[12:]
        elif cur and line.startswith("    - "): why[cur]["limits"].append(line[6:])
        elif not line.strip(): cur = None
    code = read(f"NodeBridge/examples/{ex}/generated_{target}.py").split("\n")
    marks = [i for i, l in enumerate(code) if re.match(r"\s*# .+: [A-Z_]+ \[", l)]
    for o in ops:
        w = why.get(o["name"])
        if w: o.update(w)
        short = o["name"].split("] ")[-1]
        for i in marks:
            m = re.match(r"\s*# (.+?): ([A-Z_]+) \[", code[i])
            if m and m[1] == short and m[2] == o["kind"]:
                out, ind = [code[i]], len(code[i]) - len(code[i].lstrip())
                for l in code[i+1:i+15]:
                    if re.match(r"\s*# .+: [A-Z_]+ \[", l) or (l.strip() and len(l) - len(l.lstrip()) < ind): break
                    if "nb_meta(" in l: continue
                    out.append(l)
                o["code"] = "\n".join(x[ind:] for x in out).rstrip()
                break
    m = re.search(r"(\d+) source nodes", s)
    return dict(nodes=int(m[1]), ops=ops)
nb = {ex: {t: report(ex, t) for t in ("houdini", "unreal")} for ex in ("scatter", "building", "shader", "compositor")}

# RomanArtifactLens: the pixel data-quality dictionary
src = read("RomanArtifactLens/src/romanartifactlens/dq/definitions.py")
import types
mod = types.ModuleType("dq"); sys.modules["dq"] = mod
exec(compile(src, "dq", "exec"), mod.__dict__)
import math
dq = [dict(bit=int(math.log2(v)), name=k, text=mod.FLAG_MEANINGS.get(k, "")) for k, v in mod.DOCUMENTED_PIXEL_FLAGS.items()]

rows = lambda p: list(csv.DictReader(open(R + p)))
truth = [[r["source_id"], float(r["x"]), float(r["y"])] for r in rows("RomanRecover/examples/points_truth.csv")]
det = [[r["detection_id"], float(r["x_centroid"]), float(r["y_centroid"])] for r in rows("RomanRecover/examples/points_catalog.csv")]

inj = json.loads(read("ASTRON_Observatory_tools/examples/demo_outputs/validation/injection_recovery.json"))
comp = [dict(lo=b["flux_lo"], hi=b["flux_hi"], n=b["eligible"], k=b["recovered"], w=b["wilson_95"], snr=b["snr_proxy_mid"]) for b in inj["completeness_by_flux"]]

wcs = [l.split() for l in read("WCSScene/examples/reference_sources.ecsv").split("\n") if l.startswith("SRC-") and '""' not in l.split()[1:5]]
wcs = [[a[0], float(a[1]), float(a[2]), float(a[3]), float(a[4])] for a in wcs]

# Almagest: the Pleiades demo, with the distances the add-on calculates. [source_id, G, east, north, depth from the cluster (pc), distance, its uncertainty]
def pleiades(near=115, far=157):
    ra0, dec0, d0, out = math.radians(56.75), math.radians(24.12), 135.7, []
    for r in rows("Almagest/demo/gaia_dr4_pleiades.csv"):
        if not r["parallax"]: continue
        plx, err = float(r["parallax"]) - float(r["tentative_parallax_bias"] or 0), float(r["parallax_error"])
        if plx <= 0 or plx / err < 10 or not near < 1000 / plx < far: continue
        d, a, b = 1000 / plx, math.radians(float(r["ra"])) - ra0, math.radians(float(r["dec"]))
        out.append([r["source_id"], round(float(r["phot_g_mean_mag"]), 2), round(d * math.cos(b) * math.sin(a), 2), round(d * (math.sin(b) * math.cos(dec0) - math.cos(b) * math.sin(dec0) * math.cos(a)), 2), round(d * (math.sin(b) * math.sin(dec0) + math.cos(b) * math.cos(dec0) * math.cos(a)) - d0, 2), round(d, 1), round(d * err / plx, 1)])
    return sorted(out, key=lambda r: r[1])
stars = pleiades()

out = dict(mcp=mcp, nodebridge=nb, dq=dq, truth=truth, detections=det, completeness=comp, wcs=wcs, pleiades=stars)
s = json.dumps(out, separators=(",", ":"), ensure_ascii=False)
open("js/data/tools.js", "w", encoding="utf-8").write("/* Generated by _src/data.py from the public tool repositories. Do not edit by hand. */\nwindow.TOOLS=" + s + ";\n")
print(len(s), [len(a["read"]) + len(a["write"]) for a in mcp], {k: {t: [sum(o["cls"] == c for o in v["ops"]) for c in ("EXACT","EQUIVALENT","APPROXIMATE","UNSUPPORTED")] + [sum("code" in o for o in v["ops"])] for t, v in e.items()} for k, e in nb.items()}, len(dq), wcs)
