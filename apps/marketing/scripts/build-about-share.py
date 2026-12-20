#!/usr/bin/env python3
"""Build the About share document. One command, run from anywhere:

    python3 apps/marketing/scripts/build-about-share.py

Reads docs/_about-bundle.json, writes docs/about-share.html (fonts embedded, images in
docs/about-pdf-assets/opt/) and then prints docs/About-Buffr-Sandbox.pdf by calling
apps/marketing/scripts/render-about-pdf.mjs (headless Chromium via Playwright).
Schematics are inline SVG drawn here from facts in the bundle, docs/PRD.md and docs/ARCHITECTURE.md."""
import base64, html, json, math, os, pathlib, re, subprocess, textwrap
from typing import Any
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[3]
DOCS = ROOT / "docs"
ASSETS = DOCS / "about-pdf-assets"
OPT = ASSETS / "opt"
OPT.mkdir(exist_ok=True)
B = json.loads((DOCS / "_about-bundle.json").read_text())
A = B["about"]
E = html.escape

INK, BLUE, STONE, MIST, SOFT, PAPER, LINE = "#171d35", "#0029d6", "#596073", "#c3c9d9", "#edf1ff", "#f7f6f2", "#e5e7eb"
CRED = "B.Eng | MBA : Data Analytics, Innovation & Strategy (Brandeis University)"


def face(fam, weight, path):
    b = base64.b64encode((ROOT / path).read_bytes()).decode()
    return f"@font-face{{font-family:'{fam}';font-weight:{weight};font-style:normal;src:url(data:font/woff2;base64,{b}) format('woff2');}}"


FONTS = "\n".join([
    face("DM Sans", 400, "apps/marketing/public/fonts/DMSans-400Regular.woff2"),
    face("DM Sans", 500, "apps/marketing/public/fonts/DMSans-500Medium.woff2"),
    face("DM Sans", 600, "apps/marketing/public/fonts/DMSans-600SemiBold.woff2"),
    face("DM Sans", 700, "apps/marketing/public/fonts/DMSans-700Bold.woff2"),
    face("IBM Plex Mono", 400, "apps/marketing/public/fonts/IBMPlexMono-Regular.woff2"),
    face("Outfit", 600, "brand/fonts/Outfit.woff2"),
])


def img_opt(name, maxw=1400, q=84):
    """Slide comps to progressive JPEG at source resolution (1400 px over 182 mm is about 195 dpi)."""
    out = OPT / (pathlib.Path(name).stem + ".jpg")
    if out.exists() and out.stat().st_mtime > (ASSETS / name).stat().st_mtime:
        return "about-pdf-assets/opt/" + out.name
    im = Image.open(ASSETS / name).convert("RGB")
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.Resampling.LANCZOS)
    im.save(out, "JPEG", quality=q, optimize=True, progressive=True)
    return "about-pdf-assets/opt/" + out.name


def logo(id_):
    """Logos: keep SVG, shrink wide PNGs (ipn is 3116 px)."""
    # The two ministries use the national coat of arms, supplied as a transparent PNG (the older traced SVG is not used for them).
    coat = id_ in ("mict", "mohss")
    id_ = {"hkma": "hkma-mark", "mict": "namibia-coat-of-arms", "mohss": "namibia-coat-of-arms"}.get(id_, id_)
    p = ASSETS / "logos" / f"{id_}.png"
    ext = "png"
    if not coat and (ASSETS / "logos" / f"{id_}.svg").exists():
        ext = "svg"
        p = ASSETS / "logos" / f"{id_}.svg"
    if ext == "svg":
        return f"about-pdf-assets/logos/{id_}.svg"
    out = OPT / f"logo-{id_}.png"
    im = Image.open(p)
    if im.width > 700:
        im = im.resize((700, round(im.height * 700 / im.width)), Image.Resampling.LANCZOS)
    im.save(out, optimize=True)
    return "about-pdf-assets/opt/" + out.name


# ---------- SVG helpers: 1.5 px strokes, DM Sans labels, 720 unit viewBox shown about 175 mm wide ----------
# 12 units print at about 8.3 pt, so no label goes below 12.
TS, NS = 15, 13.6


def wrap(t, n):
    return textwrap.wrap(t, max(6, int(n))) or [""]


def text(x, y, lines, size=NS, weight=400, fill=INK, anchor="start", lh=None):
    lh = lh or size * 1.28
    return "".join(
        f'<text x="{x}" y="{y + i * lh:.1f}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{E(ln)}</text>'
        for i, ln in enumerate(lines))


def lines_for(w, title, note):
    return wrap(title, (w - 20) / (TS * 0.6)), (wrap(note, (w - 20) / (NS * 0.58)) if note else [])


def need(w, title, note):
    tl, nl = lines_for(w, title, note)
    return int(math.ceil(24 + len(tl) * TS * 1.28 + len(nl) * NS * 1.3))


def box(x, y, w, h, title, note="", kind="plain"):
    fill = {"plain": "#fff", "blue": SOFT, "dash": "none"}[kind]
    stroke = BLUE if kind == "blue" else INK
    dash = ' stroke-dasharray="5 4"' if kind == "dash" else ""
    tl, nl = lines_for(w, title, note)
    h = max(h, need(w, title, note))
    ty = y + 10 + TS
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="{fill}" stroke="{stroke}" stroke-width="1.5"{dash}/>'
    s += text(x + 10, ty, tl, TS, 600)
    s += text(x + 10, ty + len(tl) * TS * 1.28 + 2, nl, NS, 400, STONE, lh=NS * 1.3)
    return s


def arrow(x1, y1, x2, y2, color=BLUE):
    a = math.atan2(y2 - y1, x2 - x1)
    hx, hy = x2 - 7 * math.cos(a), y2 - 7 * math.sin(a)
    p1 = (hx - 4 * math.sin(a), hy + 4 * math.cos(a))
    p2 = (hx + 4 * math.sin(a), hy - 4 * math.cos(a))
    return (f'<line x1="{x1}" y1="{y1}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="{color}" stroke-width="1.5"/>'
            f'<path d="M{x2} {y2} L{p1[0]:.1f} {p1[1]:.1f} L{p2[0]:.1f} {p2[1]:.1f} Z" fill="{color}"/>')


def svg(vh, title, desc, body):
    return (f'<svg class="schem" viewBox="0 0 720 {int(vh)}" role="img" aria-labelledby="t d" xmlns="http://www.w3.org/2000/svg">'
            f'<title id="t">{E(title)}</title><desc id="d">{E(desc)}</desc>{body}</svg>')


def figure(inner, caption, label=None, cls=""):
    lab = f'<p class="vis-label">{E(label)}</p>' if label else ""
    return f'<figure class="diagram {cls}">{lab}{inner}<figcaption><span class="tech">Illustration</span> {E(caption)}</figcaption></figure>'


def row_boxes(items, w, gap, y, kinds=None, arrows=True, ah=None):
    """Equal-height row of boxes. Returns (svg, height)."""
    h = max(need(w, t, n) for t, n in items)
    out = ""
    for i, (t, n) in enumerate(items):
        x = i * (w + gap)
        out += box(x, y, w, h, t, n, (kinds or {}).get(i, "plain"))
        if arrows and i < len(items) - 1:
            out += arrow(x + w, y + (ah or h / 2), x + w + gap, y + (ah or h / 2))
    return out, h


# (a) the test path
def schem_test_path():
    steps = [("Question", "What the team wants to test"), ("Test", "Synthetic data, simulated services"),
             ("Result", "Behaviour recorded in the sandbox"), ("Evidence", "Shown in context to authorised reviewers"),
             ("Human review", "A named person")]
    b, h = row_boxes(steps, 128, 20, 8, {3: "blue", 4: "dash"})
    y = 8 + h + 16
    b += f'<rect x="0" y="{y}" width="720" height="40" rx="9" fill="{SOFT}"/>'
    b += text(360, y + 25, ["The platform records and presents evidence. It does not decide."], 15, 600, "#0021ad", "middle")
    return figure(svg(y + 48, "The test path", "Five steps: Question, Test, Result, Evidence, Human review. The platform records and presents evidence and does not decide.", b),
                  "The test path, from a question to human review.")


# (b) layered framework
def schem_layers():
    L = B["layerCopy"]["layers"]
    b = ""
    for i, l in enumerate(L):
        y = i * 56
        b += f'<rect x="0" y="{y}" width="650" height="46" rx="9" fill="{SOFT if l["shared"] else "#fff"}" stroke="{BLUE if l["shared"] else INK}" stroke-width="1.5"/>'
        b += text(14, y + 29, [l["label"]], 16, 600)
        b += text(636, y + 29, [l["note"]], 13.6, 400, STONE, "end")
        b += f'<circle cx="690" cy="{y + 23}" r="5" fill="{BLUE}"/>'
    b += f'<line x1="690" y1="23" x2="690" y2="{3 * 56 + 23}" stroke="{BLUE}" stroke-width="1.5"/>'
    b += text(716, 3 * 56 + 62, ["Assurance"], 13.6, 600, BLUE, "end")
    return figure(svg(3 * 56 + 70, "The layered national framework",
                      "Four layers: Regulatory process (each supervisor), Testing (shared), Supervision (each supervisor), Policy analysis (human reviewed). An assurance line runs through all four.", b),
                  "The four framework layers. " + B["layerCopy"]["caption"])


# (c) how a payment moves
def schem_payment():
    rail = B["flowCopy"]["rail"]
    st = [("Initiated", "Open banking payment initiation"), (rail["steps"][0]["label"], rail["steps"][0]["note"]),
          (rail["steps"][1]["label"] + ", where applicable", rail["steps"][1]["note"]), (rail["steps"][2]["label"], rail["steps"][2]["note"])]
    b = f'<path d="M205 24 H515 M205 24 v10 M515 24 v10" fill="none" stroke="{INK}" stroke-width="1.5"/>'
    b += text(360, 14, ["Accepted is not settled"], 15, 600, INK, "middle")
    rb, h = row_boxes(st, 150, 40, 36, {3: "blue"})
    y = 36 + h
    ry = y + 26
    b += rb
    b += arrow(645, y, 645, ry, INK)
    b += box(380, ry, 340, 40, rail["outcomesTitle"], ". ".join(rail["outcomes"]) + ".", "dash")
    b += text(0, ry + 18, wrap("Simulated rails. Not connected to live operators.", 30), 14.5, 600, BLUE, lh=18)
    return figure(svg(ry + max(need(340, rail["outcomesTitle"], ". ".join(rail["outcomes"]) + "."), 40) + 8, "How a payment moves in the simulation",
                      "Initiated, Accepted, Cleared where applicable, Settled. Accepted is not settled. A reversal is a new row and the original stays on record. Simulated rails, not connected to live operators.", b),
                  "The payment states in the simulation.")


# (d) who is involved, who decides
def schem_roles():
    top = [("Innovators and institutions", "They run the tests"),
           ("Buffr Sandbox platform", "Records and presents evidence. Never decides."),
           ("Supervisors decide for themselves", "Bank of Namibia, NAMFISA, CRAN")]
    b, h = row_boxes(top, 210, 45, 6, {1: "blue"})
    y2 = 6 + h + 34
    bot = [("NamRA: advisory", "Tax, customs and electronic invoicing"), ("Buffr RegLens", "Drafts policy findings for review"),
           ("A named person approves", "Before any finding is published")]
    h2 = max(need(210, t, n) for t, n in bot)
    for i, (t, n) in enumerate(bot):
        b += box(i * 255, y2, 210, h2, t, n, "dash" if i != 1 else "plain")
    b += arrow(360, 6 + h, 360, y2, INK)
    b += arrow(465, y2 + h2 / 2, 510, y2 + h2 / 2)
    return figure(svg(y2 + h2 + 6, "Who is involved and who decides",
                      "Innovators and institutions test. The platform records evidence. Bank of Namibia, NAMFISA and CRAN decide for themselves. RegLens drafts findings and a named person approves before publication. NamRA is advisory.", b),
                  "Who is involved and who decides.")


# (e) platform map
def schem_map():
    groups = [
        ("Data and open banking", [("Synthetic data", "Customers, accounts, merchants, transactions"), ("Open banking", "Reference services: consent, AIS, PIS, CoF, CoP")]),
        ("Simulated payment rails", [("Namclear", "Batch clearing with Windhoek cut-offs"), ("IPN", "Instant Payments Namibia always-on switch"), ("NISS and SADC-RTGS", "Domestic and regional settlement"), ("Channels", "NAMQR, ATM and related surfaces")]),
        ("Identity and trust", [("Digital identity", "Synthetic e-KYC match and failure states"), ("Registers", "Population and company checks"), ("Electronic trust", "PKI, certificates, e-signature")]),
        ("Build and revenue", [("Workspaces", "Governed browser test environments"), ("Marketplace", "Listings, evaluations, scorecards"), ("Revenue chain", "Tax, customs, e-invoicing rehearsal")]),
        ("Review and evidence", [("Observation Deck", "Supervisor evidence view"), ("RegLens", "Findings reviewed by a named person"), ("Evidence and policy", "Packs, exit records, human-reviewed sludge")]),
    ]
    assert B["mapCopy"]["groups"][0]["title"] == groups[0][0]
    cw, gap, nw = 226, 21, 210

    def nh(n):
        return 38 + 16 * len(wrap(n, (nw - 16) / (NS * 0.58)))

    gh = [42 + sum(nh(n) + 6 for _, n in nodes) for _, nodes in groups]
    row_h = [max(gh[:3]), max(gh[3:5])]
    pos = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1)]
    b = ""
    for gi, (title, nodes) in enumerate(groups):
        col, row = pos[gi]
        x = col * (cw + gap)
        y = 0 if row == 0 else row_h[0] + 14
        b += f'<rect x="{x}" y="{y}" width="{cw}" height="{row_h[row]}" rx="11" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>'
        b += text(x + 12, y + 24, [title.upper()], 13.6, 600, BLUE)
        cy = y + 38
        for t, n in nodes:
            h = nh(n)
            b += f'<rect x="{x + 8}" y="{cy}" width="{cw - 16}" height="{h}" rx="7" fill="#fff" stroke="{MIST}" stroke-width="1.5"/>'
            b += text(x + 16, cy + 19, [t], 14.5, 600)
            b += text(x + 16, cy + 36, wrap(n, (nw - 16) / (NS * 0.58)), NS, 400, STONE, lh=16)
            cy += h + 6
    x, y = 2 * (cw + gap), row_h[0] + 14
    b += f'<rect x="{x}" y="{y}" width="{cw}" height="{row_h[1]}" rx="11" fill="{SOFT}" stroke="{BLUE}" stroke-width="1.5"/>'
    b += text(x + 12, y + 24, ["EVERYTHING IS SIMULATED"], 13.6, 600, BLUE)
    b += text(x + 12, y + 48, wrap("All data is synthetic. Nothing connects to live national infrastructure.", 24), 14.5, 600, "#0021ad", lh=18)
    return figure(svg(row_h[0] + 14 + row_h[1] + 2, "What the sandbox contains",
                      "Grouped boxes: data and open banking, simulated payment rails, identity and trust, build and revenue surfaces, and review and evidence. Everything is simulated and synthetic.", b),
                  "What the sandbox contains.", B["mapCopy"]["label"])


# (g) record keeping
def schem_record():
    st = [("A request enters", "A change of state is asked for"), ("Audit record written first", "Tamper-evident trail"),
          ("The action runs", "Only after the record exists"), ("Status log row added", "A new row, never an edit")]
    b, h = row_boxes(st, 150, 40, 6, {1: "blue"})
    ry = 6 + h + 34
    b += f'<path d="M265 {6 + h} V{ry}" stroke="{INK}" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/>'
    b += arrow(265, ry - 8, 265, ry, INK)
    b += box(150, ry, 300, 40, "Refused", "The record could not be written", "dash")
    return figure(svg(ry + max(need(300, "Refused", "The record could not be written"), 40) + 6, "Record keeping before an action",
                      "A request enters, the audit record is written first, then the action runs, then a status log row is added. If the record cannot be written the action is refused.", b),
                  B["governance"]["caption"])


# ---------- HTML pieces ----------
def icon_bar():
    return '<svg class="bar" width="34" height="4" viewBox="0 0 34 4" aria-hidden="true"><rect width="34" height="4" rx="2" fill="#0029d6"/></svg>'


def rows(rs):
    return '<ul class="rows">' + "".join(f'<li class="card"><h3>{E(r["title"])}</h3><p>{E(r["line"])}</p></li>' for r in rs) + "</ul>"


def logo_rows(rs, ids):
    out = '<ul class="rows">'
    for r, i in zip(rs, ids):
        lg = f'<img src="{logo(i)}" alt=""/>' if i else ""
        out += f'<li class="card lg"><span class="lgbox">{lg}</span><div><h3>{E(r["title"])}</h3><p>{E(r["line"])}</p></div></li>'
    return out + "</ul>"


def callouts(cs):
    return "".join(f'<p class="callout">{E(c)}</p>' for c in cs)


PATH_CAPTIONS = {"dpi": "Four public services the sandbox simulates.", "world": "The five layers of the payment model."}


def path(key, logos=None):
    P = B["pathVisuals"][key]
    out = f'<figure class="diagram"><p class="vis-label">{E(P["label"])}</p><ol class="steps">'
    for i, s in enumerate(P["steps"]):
        node = f'<span class="node lg"><img src="{logo(logos[i])}" alt=""/></span>' if logos else f'<span class="node">{i + 1:02d}</span>'
        out += f'<li class="step">{node}<div><h3>{E(s["title"])}</h3><p>{E(s["body"])}</p></div></li>'
    return out + f'</ol><figcaption><span class="tech">Illustration</span> {E(PATH_CAPTIONS.get(key, P["caption"]))}</figcaption></figure>'


def strip(key, label, note="", named=False):
    # named=True prints the acronym and full name beside each mark, for marks that look alike (the two ministries share the coat of arms)
    def cap(x):
        if not named:
            return ""
        short = {"mict": "MICT", "mohss": "MoHSS"}.get(x["id"], x["id"].upper())
        return "<b>" + E(short) + "</b><span>" + E(x["label"]) + "</span>"
    cls = " class=named" if named else ""
    items = "".join(f'<li{cls}><img src="{logo(x["id"])}" alt="{E(x["label"])}"/>{cap(x)}</li>' for x in B["logoStrips"][key])
    return f'<figure class="strip"><p class="vis-label">{E(label)}</p><ul>{items}</ul>{f"<figcaption>{E(note)}</figcaption>" if note else ""}</figure>'


GALLERY = [(2, "Code workspace with file explorer and integrated terminal."), (3, "Remote desktop view of the code-server workspace."),
           (6, "API reference view with a request and a decision response."), (7, "Playground for asking questions of synthetic data."),
           (8, "Notebook screen. Today the notebook mode runs a fixed pipeline. JupyterLab is used only where it is provisioned.")]


def comp(n, cap, lead="Concept"):
    w_, h_ = Image.open(ASSETS / f"slide-{n}.png").size
    return (f'<figure class="comp" data-r="{h_ / w_:.4f}"><img src="{img_opt(f"slide-{n}.png")}" alt="Design comp: {E(cap)}"/>'
            f'<figcaption><span class="tech">{lead}</span> {E(cap)}</figcaption></figure>')


def head(s):
    return f'<header class="sh">{icon_bar()}<p class="eyebrow">{E(s["eyebrow"])}</p><h2>{E(s["title"])}</h2></header>'


S = A["sections"]
G = B["governance"]
SANDBOX_LOGOS = ["fca", "mas", "asic", "adgm", "hkma-mark"]
COVER = f'''<header class="cover">
<div class="lockup"><img src="about-pdf-assets/buffr-wordmark.png" alt="Buffr"/><span class="lockup-text">Sandbox</span></div>
<p class="eyebrow">{E(A["eyebrow"])}</p>
<h1>{E(A["headline"])}</h1>
<p class="lede">Notes from George Nekwaya, who builds Buffr Sandbox.<span class="cred">{E(CRED)}</span></p>
<p class="boundary">{E(A["boundary"])}</p>
{comp(1, "Workspace modes: choose a connected mode.")}
<p class="meta"><strong>Contact</strong> &middot; <a href="mailto:team@buffranalytics.com">team@buffranalytics.com</a> &nbsp;&middot;&nbsp; sandbox.buffr.ai &middot; Share copy for discussion</p>
</header>'''


# ---------- atoms: the smallest unbreakable pieces. A page is a list of atoms. ----------
_N = [0]


def A_(kind, html_, keep=False):
    _N[0] += 1
    a = {"id": _N[0], "kind": kind, "html": html_, "keep": keep, "flex": None}
    m = re.search(r'class="comp" data-r="([0-9.]+)"', html_)
    v = re.search(r'viewBox="0 0 720 (\d+)"', html_)
    if kind == "fig" and m and 'class="cover"' not in html_:
        a["flex"] = {"type": "comp", "r": float(m.group(1))}
    elif kind == "fig" and v:
        a["flex"] = {"type": "schem", "vh": int(v.group(1))}
    return a


def sec_head(s):
    return A_("head", head(s), True)


def paras(s):
    return [A_("p", f'<div class="prose"><p>{E(p)}</p></div>') for p in s["paragraphs"]]


def row_atoms(rs, ids=None):
    out = []
    for i in range(0, len(rs), 2):
        cards = ""
        for j, r in enumerate(rs[i:i + 2]):
            if ids:
                lg = f'<img src="{logo(ids[i + j])}" alt=""/>' if ids[i + j] else ""
                cards += f'<li class="card lg"><span class="lgbox">{lg}</span><div><h3>{E(r["title"])}</h3><p>{E(r["line"])}</p></div></li>'
            else:
                cards += f'<li class="card"><h3>{E(r["title"])}</h3><p>{E(r["line"])}</p></li>'
        out.append(A_("rows", f'<ul class="rows">{cards}</ul>'))
    return out


def call_atoms(cs):
    return [A_("call", f'<p class="callout">{E(c)}</p>') for c in cs]


def build_atoms():
    """Sections as ordered groups. Within a section the extras after the prose are interchangeable,
    so pack() tries orders to find the layout with the least blank page space."""
    sec: dict[str, Any] = {"COVER": A_("cover", COVER)}
    sec["S1"] = ([sec_head(S[1])] + paras(S[1]), {"rows1": row_atoms(S[1]["rows"]), "test": [A_("fig", schem_test_path())]})
    sec["S2"] = ([sec_head(S[2])] + paras(S[2]), {"rows2": row_atoms(S[2]["rows"]), "path_sb": [A_("fig", path("sandboxes", SANDBOX_LOGOS))],
                                                 "strip_res": [A_("fig", strip("research", "Programmes studied in the independent research", "Marks identify organisations named here. They do not imply endorsement. This applies to every logo strip in this document."))]})
    sec["S3"] = ([sec_head(S[3])] + paras(S[3]), {"rows3": row_atoms(S[3]["rows"], SANDBOX_LOGOS), "call3": call_atoms(S[3]["callouts"])})
    sec["S4"] = ([sec_head(S[4])] + paras(S[4]), {"map": [A_("fig", schem_map())], "call4": call_atoms(S[4]["callouts"]),
                                                 "banks": [A_("fig", strip("banks", "Reference banks in the synthetic data packs"))]})
    sec["GAL"] = ([A_("head", head({"eyebrow": "Interface concepts", "title": "Concept screens of the workspace surfaces."}), True),
                   A_("note", '<p class="intro">These screens are design concepts, not captures of a live national system. Any data shown is synthetic.</p>', True)],
                  {f"c{n}": [A_("fig", comp(n, c))] for n, c in GALLERY})
    sec["S5"] = ([sec_head(S[5])] + paras(S[5]), {"dpi": [A_("fig", path("dpi"))]})
    sec["S6"] = ([sec_head(S[6])] + paras(S[6]), {"world": [A_("fig", path("world"))], "pay": [A_("fig", schem_payment())],
                                                 "rows6": row_atoms(S[6]["rows"], ["namclear", "ipn", None, None]),
                                                 "rails": [A_("fig", strip("rails", "Payment and postal operators modelled in the simulation"))]})
    sec["S7"] = ([sec_head(S[7])] + paras(S[7]), {"call7": call_atoms(S[7]["callouts"]), "layers": [A_("fig", schem_layers())],
                                                 "sup": [A_("fig", strip("supervisors", "Supervisors named in the shared technical layer")),
                                                         A_("fig", strip("ministries", "Ministries named in the framework working-group list", "", True))]})
    sec["S8"] = ([sec_head(S[8])] + paras(S[8]), {"roles": [A_("fig", schem_roles())]})
    sec["GOV"] = ([sec_head(G)] + paras(G), {"govrows": row_atoms(G["rows"]), "govsch": [A_("fig", schem_record())]})
    sec["S0"] = ([sec_head(S[0])] + paras(S[0]), {})
    sec["S9"] = ([sec_head(S[9])] + paras(S[9]), {})
    sec["S10"] = ([sec_head(S[10])] + paras(S[10]), {})
    return sec


ORDER = ["S0", "S1", "S2", "S3", "S4", "GAL", "S5", "S6", "S7", "S8", "GOV", "S9", "S10"]
# Tuned order of extras inside sections. Edit and rerun to change the layout.
EXTRAS = {"S1": ["rows1", "test"], "S2": ["rows2", "path_sb", "strip_res"], "S3": ["rows3", "call3"], "S4": ["map", "call4", "banks"],
          "GAL": ["c2", "c3", "c6", "c7", "c8"], "S5": ["dpi"], "S6": ["world", "pay", "rows6", "rails"], "S7": ["call7", "layers", "sup"],
          "S8": ["roles"], "GOV": ["govrows", "govsch"], "S0": [], "S9": [], "S10": []}
PAGE_H = 262.0  # printable height in mm (A4 297 less 14 top and 18 bottom margin, minus 1)


def gap_before(prev, cur):
    k = cur["kind"]
    if prev is None:
        return 0
    if k == "head":
        return 12
    if k == "p":
        return 5 if prev["kind"] == "head" else 6
    if k == "rows":
        return 5 if prev["kind"] == "rows" else 8
    if k in ("call", "note"):
        return 5
    return 5 if prev["kind"] == "head" and prev.get("gal") else 8


def flatten(sec, extras, comp_slots):
    """comp_slots maps a section key to the gallery comps shown after that section."""
    out = [sec["COVER"]]
    for key in ORDER:
        if key == "GAL":
            continue
        base, ex = sec[key]
        out += base
        for e in extras[key]:
            out += ex[e]
        for c in comp_slots.get(key, []):
            if c == comp_slots["_first"]:
                out += sec["GAL"][0]
            out += sec["GAL"][1][c]
    return out


SCHEM_W = (150.0, 175.0)  # printed width range of a schematic in mm
COMP_W = (128.0, 182.0)   # printed width range of a design comp in mm (caption beside up to 146, below after)


def height_at(a, h0, t):
    """Height in mm of atom a at flex position t in 0..1. h0 is its measured default height."""
    f = a["flex"]
    if not f:
        return h0
    if f["type"] == "schem":
        extras = h0 - f["vh"] * SCHEM_W[1] / 720
        return extras + f["vh"] * (SCHEM_W[0] + t * (SCHEM_W[1] - SCHEM_W[0])) / 720
    w = COMP_W[0] + t * (COMP_W[1] - COMP_W[0])
    return w * f["r"] + 2 + (20 if w > 146 else 0)


def flex_width(a, t):
    f = a["flex"]
    lo, hi = SCHEM_W if f["type"] == "schem" else COMP_W
    return lo + t * (hi - lo)


def pack(atoms, h):
    """Greedy fill of pages. Returns list of pages, each a list of atom indexes, and the blank mm of every page."""
    pages, cur, used, prev = [], [], 0.0, None
    i = 0
    while i < len(atoms):
        a = atoms[i]
        # an atom that must stay with the next one is placed together with it
        chain = [i]
        while atoms[chain[-1]]["keep"] and chain[-1] + 1 < len(atoms):
            chain.append(chain[-1] + 1)
        g = gap_before(prev, a) if cur else 0
        need_h = g + sum(h[atoms[j]["id"]] for j in chain) + 5 * (len(chain) - 1)
        if a["kind"] == "head" and cur:
            need_h = max(need_h, 40)  # a section never starts in the last 15 percent of a page
        if cur and used + need_h > PAGE_H:
            pages.append(cur)
            cur, used, prev = [], 0.0, None
            continue
        for j in chain:
            gg = gap_before(prev, atoms[j]) if cur else 0
            used += gg + h[atoms[j]["id"]]
            cur.append(j)
            prev = atoms[j]
        i = chain[-1] + 1
    pages.append(cur)
    return pages


def page_used(pg, atoms, h):
    used, prev = 0.0, None
    for j in pg:
        used += (gap_before(prev, atoms[j]) if prev else 0) + h[atoms[j]["id"]]
        prev = atoms[j]
    return used


def layout_html(atoms, pages, h, hx, h0):
    """Pages as fixed blocks. Spare height on a page first grows the flexible figures together,
    then is spread over the gaps (capped). Paragraph text and cards never change size."""
    out = []
    for pi, pg in enumerate(pages):
        last = pi == len(pages) - 1
        spare = PAGE_H - page_used(pg, atoms, h)
        rng = sum(hx[atoms[j]["id"]] - h[atoms[j]["id"]] for j in pg)
        t = 0.0 if last or rng <= 0 else min(1.0, spare / rng)
        spare -= t * rng
        slots = sum(1 for j in pg[1:] if atoms[j]["kind"] in ("head", "fig", "call"))  # never between paragraphs or after a heading
        extra = 0.0 if last or slots < 1 else min(spare / slots, 8.0)
        inner, prev = "", None
        for j in pg:
            a = atoms[j]
            g = (gap_before(prev, a) + (extra if a["kind"] in ("head", "fig", "call") else 0)) if prev else 0
            sty, cls = f"margin-top:{g:.2f}mm", "a"
            if a["flex"]:
                w = flex_width(a, t)
                sty += f";--w:{w:.1f}mm"
                if a["flex"]["type"] == "comp" and w > 146:
                    cls += " below"
            inner += f'<div class="{cls}" style="{sty}">{a["html"]}</div>'
            prev = a
        out.append(f'<div class="pg">{inner}</div>')
    return "".join(out)


def measure(atoms):
    """Height in mm of every atom at the printed content width, measured in Chromium."""
    inner = "".join(f'<div class="a" data-id="{a["id"]}">{a["html"]}</div>' for a in atoms)
    (DOCS / "_about-measure.html").write_text(page_html(inner))
    r = subprocess.run(["node", str(pathlib.Path(__file__).with_name("render-about-pdf.mjs")), "measure"], capture_output=True, text=True, check=True)
    (DOCS / "_about-measure.html").unlink()
    return {int(k): v for k, v in json.loads(r.stdout).items()}


def capacity(pg, atoms, h, hx):
    """Height a page can still absorb: flexible figures growing to full size plus 5 mm on every gap."""
    return sum(hx[atoms[j]["id"]] - h[atoms[j]["id"]] for j in pg) + 6 * sum(1 for j in pg[1:] if atoms[j]["kind"] in ("head", "fig", "call"))


def score(atoms, h, hx):
    pages = pack(atoms, h)
    blank = [max(0.0, PAGE_H - page_used(pg, atoms, h) - capacity(pg, atoms, h, hx)) for pg in pages[:-1]]
    return (len(pages), sum(b * b for b in blank), max(blank) if blank else 0), pages


def search(sec, h, hx, tries=40000, seed=7):
    import random
    rnd = random.Random(seed)
    sections = [k for k in ORDER if k != "GAL"]
    comps = ["c2", "c3", "c6", "c7", "c8"]

    def slots_from(cuts):
        d: dict[str, Any] = {"_first": comps[0]}
        for c, k in zip(comps, cuts):
            d.setdefault(k, []).append(c)
        return d

    def cost(sc):
        return sc[0] * 1000 + sc[1] / 10 + sc[2]

    cur = ({k: list(v) for k, v in EXTRAS.items()}, ["S4"] * 5)
    cur_sc, _ = score(flatten(sec, cur[0], slots_from(cur[1])), h, hx)
    best = (cur_sc, cur[0], cur[1])
    for t in range(tries):
        temp = max(0.01, 1.0 - t / tries) * 40
        e = {k: list(v) for k, v in cur[0].items()}
        cuts = list(cur[1])
        if rnd.random() < 0.5:
            k = rnd.choice([k for k in e if len(e[k]) > 1 and k != "GAL"])
            rnd.shuffle(e[k])
        else:
            i = rnd.randrange(5)
            lo = sections.index("S3")  # comps never lead the document
            idx = max(lo, min(len(sections) - 1, sections.index(cuts[i]) + rnd.choice([-1, 1])))
            cuts[i] = sections[idx]
            cuts = [sections[x] for x in sorted(sections.index(c) for c in cuts)]
        sc, _ = score(flatten(sec, e, slots_from(cuts)), h, hx)
        d = cost(sc) - cost(cur_sc)
        if d <= 0 or rnd.random() < math.exp(-d / temp):
            cur, cur_sc = (e, cuts), sc
            if cost(sc) < cost(best[0]):
                best = (sc, e, cuts)
    return best, slots_from(best[2])


def page_html(inner):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>About Buffr Sandbox</title>
<style>{CSS}</style></head><body>{inner}</body></html>'''


CSS = f'''
{FONTS}
@page {{ size: A4; margin: 14mm 14mm 18mm;
  @bottom-left {{ content: "Buffr Sandbox"; font: 400 8.3pt "DM Sans", sans-serif; color: #596073; vertical-align: middle; }}
  @bottom-right {{ content: counter(page); font: 400 8.3pt "DM Sans", sans-serif; color: #596073; vertical-align: middle; }} }}
* {{ box-sizing: border-box; }}
html {{ background: {PAPER}; }}
body {{ margin: 0; color: {INK}; background: {PAPER}; font-family: "DM Sans", system-ui, sans-serif; font-size: 10pt; line-height: 1.5;
  hyphens: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
img {{ display: block; max-width: 100%; height: auto; }}
a {{ color: {BLUE}; text-decoration: none; }}
h1,h2,h3,p,ul,ol,figure {{ margin: 0; }}
h2, h3, .eyebrow, .vis-label {{ break-after: avoid; }}
.cover .lockup {{ display: flex; align-items: center; gap: 3.5mm; margin-bottom: 5mm; }}
.lockup img {{ height: 12mm; width: auto; }}
.lockup-text {{ font-family: "Outfit", "DM Sans", sans-serif; font-weight: 600; font-size: 12pt; line-height: 1; letter-spacing: 0.26em; text-transform: uppercase; color: #596073; }}
.eyebrow {{ font-family: "IBM Plex Mono", monospace; font-size: 7.8pt; letter-spacing: 0.08em; text-transform: uppercase; color: {BLUE}; margin-bottom: 2mm; line-height: 1.3; }}
h1 {{ font-size: 30pt; line-height: 1.08; letter-spacing: -0.02em; font-weight: 700; margin-bottom: 3mm; }}
h2 {{ font-size: 19pt; line-height: 1.15; letter-spacing: -0.015em; font-weight: 700; }}
h3 {{ font-size: 12.5pt; font-weight: 600; line-height: 1.3; }}
.lede {{ font-size: 12pt; color: #3a4158; max-width: 120mm; margin-bottom: 4mm; }}
.cred {{ display: block; font-size: 8.5pt; color: #596073; margin-top: 1mm; }}
.boundary {{ display: inline-block; padding: 2mm 4mm; border-radius: 3mm; background: {SOFT}; color: #0021ad; font-size: 9pt; font-weight: 600; margin-bottom: 4mm; }}
.cover .comp {{ --w: 127mm; }}
.meta {{ font-size: 8.5pt; color: #596073; border-top: 1px solid {LINE}; padding-top: 3mm; margin-top: 0; }}
.meta strong {{ color: {INK}; }}
.a > * {{ margin-top: 0 !important; }}
.pg {{ break-after: page; }}
.pg:last-child {{ break-after: auto; }}
@media screen {{ body {{ width: 182mm; }} }}
.sh {{ break-after: avoid; break-inside: avoid; }}
.sh .bar {{ display: block; margin-bottom: 3mm; }}
.prose {{ max-width: 160mm; }}
.prose p {{ orphans: 3; widows: 3; }}
.rows {{ list-style: none; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 8mm; }}
.rows + * {{ margin-top: 8mm; }}
.card {{ background: #fff; border: 1px solid {LINE}; border-radius: 3.2mm; padding: 3.5mm 4mm; break-inside: avoid; }}
.card p {{ font-size: 10pt; color: #4a5168; margin-top: 1.2mm; line-height: 1.45; }}
.card.lg {{ display: grid; grid-template-columns: 24mm 1fr; gap: 4mm; align-items: start; }}
.lgbox {{ display: block; width: 24mm; min-height: 14mm; }}
.lgbox img {{ max-height: 14mm; max-width: 24mm; width: auto; object-fit: contain; }}
.callout {{ margin-top: 5mm; padding: 3mm 4mm; border-radius: 3mm; background: {SOFT}; color: #0021ad; font-size: 10pt; font-weight: 500; break-inside: avoid; }}
.diagram, .comp, .strip {{ margin-top: 8mm; break-inside: avoid; }}
.diagram {{ background: #fff; border: 1px solid {LINE}; border-radius: 3.2mm; padding: 4mm 3.5mm; }}
.comp {{ display: grid; grid-template-columns: var(--w, 136mm) 1fr; border: 1px solid {LINE}; border-radius: 3.2mm; overflow: hidden; background: #fff; }}
.a.below .comp {{ display: block; }}
.a.below .comp img {{ width: var(--w); border-right: 0; border-bottom: 1px solid {LINE}; }}
.comp img {{ width: var(--w, 136mm); height: auto; border-right: 1px solid {LINE}; }}
.comp figcaption {{ margin: 0; padding: 3.5mm 3.5mm; align-self: end; }}
.intro {{ font-size: 10pt; color: #4a5168; }}
.galh + .comp {{ margin-top: 0; }}
figcaption {{ break-before: avoid; font-size: 8.3pt; color: #596073; line-height: 1.4; margin-top: 4mm; }}
.tech {{ font-family: "IBM Plex Mono", monospace; font-size: 7.8pt; letter-spacing: 0.05em; text-transform: uppercase; color: {BLUE}; margin-right: 1.5mm; }}
.vis-label {{ font-family: "IBM Plex Mono", monospace; font-size: 7.8pt; letter-spacing: 0.05em; text-transform: uppercase; color: {BLUE}; margin-bottom: 3mm; }}
.schem {{ display: block; width: var(--w, 100%); height: auto; font-family: "DM Sans", sans-serif; }}
.steps {{ list-style: none; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 6mm; }}
.step {{ display: grid; grid-template-columns: 13mm 1fr; gap: 3mm; align-items: start; padding: 2.5mm 0; border-bottom: 1px solid {LINE}; break-inside: avoid; }}
.step p {{ font-size: 10pt; color: #4a5168; margin-top: 0.8mm; line-height: 1.45; }}
.node {{ display: grid; place-items: center; width: 10mm; height: 10mm; border-radius: 50%; background: {SOFT}; border: 1.5px solid {BLUE}; color: {BLUE}; font-family: "IBM Plex Mono", monospace; font-size: 8pt; }}
.node.lg {{ border: 0; background: transparent; width: 13mm; height: auto; border-radius: 0; place-items: start; }}
.node.lg img {{ max-width: 13mm; max-height: 14mm; width: auto; }}
.strip {{ background: #fff; border: 1px solid {LINE}; border-radius: 3.2mm; padding: 4mm; }}
.strip ul {{ list-style: none; padding: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4mm 9mm; }}
.strip img {{ height: 14mm; width: auto; max-width: 52mm; object-fit: contain; }}
.strip li.named {{ display: flex; flex-direction: column; align-items: center; gap: 2.5mm; width: 62mm; text-align: center; }}
.strip li.named img {{ height: 24mm; }}
.strip li.named b {{ font-size: 13pt; color: {INK}; letter-spacing: .04em; }}
.strip li.named span {{ font-size: 8.6pt; line-height: 1.3; color: {STONE}; }}
.strip figcaption {{ margin-top: 4mm; }}
'''

sec = build_atoms()
all_atoms = [sec["COVER"]]
for k in ORDER:
    all_atoms += sec[k][0]
    for v in sec[k][1].values():
        all_atoms += v
H0 = measure(all_atoms)
H = {a["id"]: height_at(a, H0[a["id"]], 0.0) for a in all_atoms}
HX = {a["id"]: height_at(a, H0[a["id"]], 1.0) for a in all_atoms}
best, slots = min((search(sec, H, HX, seed=sd) for sd in range(6)), key=lambda r: (r[0][0], -0))
atoms = flatten(sec, best[1], slots)
pages = pack(atoms, H)
print("pages", len(pages), "blank mm at minimum size", [round(PAGE_H - page_used(pg, atoms, H), 1) for pg in pages])
(DOCS / "about-share.html").write_text(page_html(layout_html(atoms, pages, H, HX, H0)))
subprocess.run(["node", str(pathlib.Path(__file__).with_name("render-about-pdf.mjs"))], check=True)
print("wrote about-share.html and About-Buffr-Sandbox.pdf")
