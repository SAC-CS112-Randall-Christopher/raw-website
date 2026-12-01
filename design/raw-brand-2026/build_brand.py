#!/usr/bin/env python3
"""Build RAW's deterministic, outlined brand assets from its existing fonts.

Run from any directory: python3 design/raw-brand-2026/build_brand.py
Requires: fonttools[woff], brotli, cairosvg, reportlab, svglib, pillow.
No raster artwork is edited. PNGs are exports of the native SVG masters.
"""
from __future__ import annotations

import base64
import hashlib
import html
import io
import json
import math
import shutil
import sys
from pathlib import Path

import cairosvg
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as RLFont
from reportlab.pdfgen import canvas
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
IN_REPO = (REPO_ROOT / "public/fonts/manrope-81401990.woff2").exists()
ROOT = REPO_ROOT if IN_REPO else HERE
ASSETS = ROOT / "public/brand" if IN_REPO else HERE / "assets"
BUILD = HERE / "build"
REVIEW = ROOT.parent / "output/raw-brand" if IN_REPO else HERE
FONT_DIR = ROOT / "public/fonts" if IN_REPO else HERE / "fonts"
for p in (ASSETS, BUILD, REVIEW):
    p.mkdir(parents=True, exist_ok=True)

C = {
    "charcoal": "#111617", "charcoalRaised": "#1B2427",
    "paper": "#EEECE7", "copper": "#DFAD86", "copperDeep": "#92552F",
    "blue": "#73B5D9", "blueDeep": "#245F79", "blueGray": "#527889",
    "mutedDark": "#B6C0C3", "mutedLight": "#4D5E63", "lineDark": "#354347",
    "lineLight": "#CBCBC4",
}
FONT_PATHS = {
    "sans": FONT_DIR / "manrope-81401990.woff2",
    "serif": FONT_DIR / "source-serif-4-f81edfa3.woff2",
}
FONT_INSTANCES = {}


def font(family="sans", weight=500):
    key = (family, weight)
    if key not in FONT_INSTANCES:
        f = instantiateVariableFont(TTFont(FONT_PATHS[family]), {"wght": weight})
        f.flavor = None
        FONT_INSTANCES[key] = f
    return FONT_INSTANCES[key]


def measure(text, size, family="sans", weight=500, tracking=0):
    f = font(family, weight)
    cm = f.getBestCmap()
    return sum(f["hmtx"][cm[ord(ch)]][0] for ch in text) * size / f["head"].unitsPerEm + max(len(text)-1, 0) * tracking


def outlined(text, x, y, size, fill, family="sans", weight=500, tracking=0):
    f = font(family, weight)
    gs = f.getGlyphSet()
    cm = f.getBestCmap()
    scale = size / f["head"].unitsPerEm
    pen = SVGPathPen(gs)
    current = x
    for ch in text:
        glyph_name = cm.get(ord(ch))
        if glyph_name is None:
            raise ValueError(f"Missing glyph {ch!r} in {family}")
        gs[glyph_name].draw(TransformPen(pen, (scale, 0, 0, -scale, current, y)))
        current += f["hmtx"][glyph_name][0] * scale + tracking
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>'


def svg(w, h, body, title, desc):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc">
<title id="title">{html.escape(title)}</title><desc id="desc">{html.escape(desc)}</desc>
{body}
</svg>\n'''


def rect(x, y, w, h, fill, rx=0, stroke=None, sw=1):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '')+'/>'


def line(x1, y1, x2, y2, stroke, sw=1):
    return f'<path d="M{x1} {y1}H{x2}" stroke="{stroke}" stroke-width="{sw}"/>' if y1 == y2 else f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{stroke}" stroke-width="{sw}"/>'


def mark(color=C["copper"], detail=True):
    # Source Serif 4 preserves the existing serif identity; manual spacing is intentional.
    body = outlined("RAW", 23, 169, 150, color, "serif", 750, -12)
    if detail:
        body = '<path d="M162 57A78 78 0 0 1 310 88" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round"/>'+body
        body += '<path d="M34 193L94 183L115 189L164 176L183 185L210 177L247 191L279 182L310 189L379 175" fill="none" stroke="'+color+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'
    return body


def horizontal(dark=True, mono=False):
    ink = C["paper"] if dark else C["charcoal"]
    accent = ink if mono else (C["copper"] if dark else C["copperDeep"])
    body = '<g transform="translate(0 -2) scale(.77)">'+mark(accent)+'</g>'
    body += line(343, 38, 343, 143, accent, 1.6)
    body += outlined("RANDALL", 378, 80, 58, ink, weight=700, tracking=2.6)
    body += outlined("AUTOMATION WORKS", 380, 140, 44, ink, weight=550, tracking=1.2)
    return body


def export(name, w, h, body, title, desc, png_scale=2):
    source = svg(w, h, body, title, desc)
    (ASSETS / (name+".svg")).write_text(source)
    cairosvg.svg2png(bytestring=source.encode(), write_to=str(ASSETS / (name+".png")), output_width=round(w*png_scale), output_height=round(h*png_scale))
    return source


def contour(x=0, y=0, scale=1, opacity=.4):
    # Decorative contour geometry; no location data or geographic claims.
    paths = []
    for i in range(13):
        offset = i*19
        paths.append(f'<path d="M{480+offset} -70C{195+offset} 35,{440+offset} 110,{230+offset} 215S{440+offset} 365,{170+offset} 490S{320+offset} 730,{90+offset} 830"/>')
    return f'<g transform="translate({x} {y}) scale({scale})" opacity="{opacity}" fill="none" stroke="{C["blue"]}" stroke-width="1.1">'+''.join(paths)+'</g>'


def ridge(x=0, y=0, scale=1, opacity=1):
    return f'<g transform="translate({x} {y}) scale({scale})" opacity="{opacity}"><path d="M0 280L82 245L119 251L207 172L243 188L281 160L325 205L358 190L409 235L464 199L526 215L615 128L651 150L728 70L774 104L842 72L917 122L1000 48" fill="none" stroke="{C["copper"]}" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 294L82 260L119 267L207 188L243 205L281 177L325 222L358 207L409 253L464 217L526 234L615 147L651 170L728 90L774 124L842 92L917 143L1000 70" fill="none" stroke="{C["copper"]}" stroke-width=".8" opacity=".35"/></g>'


def main_assets():
    for dark in [True, False]:
        tag = "dark" if dark else "light"
        export("raw-logo-horizontal-"+tag, 960, 180, horizontal(dark), "Randall Automation Works", "RAW serif mark with a copper mountain ridge and the full company name. Transparent background; use on "+tag+" surfaces.")
    export("raw-logo-mono-white",960,180,horizontal(True,True),"Randall Automation Works - white","One-color white horizontal logo on transparent background.")
    export("raw-logo-mono-black",960,180,horizontal(False,True),"Randall Automation Works - charcoal","One-color charcoal horizontal logo on transparent background.")
    for name, color, detail in [("raw-mark",C["copper"],True),("raw-mark-light",C["charcoal"],True),("raw-mark-mono-white",C["paper"],True),("raw-mark-simple",C["copper"],False)]:
        export(name,420,220,mark(color,detail),"RAW - Randall Automation Works","Portable outlined RAW serif mark"+(" with a mountain ridge and partial arc." if detail else "; simplified for small use."),3)
    fbody=favicon()
    export("raw-favicon",64,64,fbody,"RAW","Copper serif R and a restrained arc on charcoal.",4)
    Image.open(ASSETS/"raw-favicon.png").save(ASSETS/"raw-favicon.ico",sizes=[(16,16),(32,32),(48,48),(64,64)])
    for size in [16,32,48,180,192,512]:
        cairosvg.svg2png(url=str(ASSETS/"raw-favicon.svg"),write_to=str(ASSETS/f"raw-favicon-{size}.png"),output_width=size,output_height=size)

    body=rect(0,0,1200,630,C["charcoal"])
    body+=contour(760,-25,.9,.19)
    body+=ridge(650,195,.62,.7)
    body+='<g transform="translate(66 26) scale(.46)">'+horizontal(True)+'</g>'
    body+=outlined("MONTROSE  /  WESTERN COLORADO",72,161,15,C["blue"],weight=650,tracking=2)
    body+=outlined("AI & IT services.",68,253,72,C["paper"],weight=700,tracking=-1.6)
    body+=outlined("For your business.",68,336,72,C["copper"],weight=700,tracking=-1.6)
    body+=outlined("Computers. Networks. Email. Backups. Practical AI.",72,407,22,C["paper"],weight=500)
    body+=line(72,460,1128,460,C["lineDark"],1)
    body+=outlined("Tell us what you need help with.",72,511,26,C["paper"],weight=650)
    body+=outlined("randallautomationworks.com",72,557,18,C["blue"],weight=550)
    body+=outlined("970 787 2161",937,557,18,C["paper"],weight=550)
    export("raw-social-share",1200,630,body,"AI and IT services for Western Colorado businesses","Randall Automation Works: computers, networks, email, backups, and practical AI. Montrose, Western Colorado. randallautomationworks.com. 970 787 2161.",1)

    body=rect(0,0,1080,1080,C["charcoal"])+contour(660,20,1.1,.14)+ridge(350,720,.75,.7)
    body+='<g transform="translate(60 35) scale(.53)">'+horizontal(True)+'</g>'
    body+=outlined("AI & IT services",60,268,76,C["paper"],weight=700,tracking=-1.5)
    body+=outlined("for your business.",60,354,76,C["copper"],weight=700,tracking=-1.5)
    body+=outlined("Local help. Clear advice. Practical tools.",64,423,28,C["mutedDark"],weight=500)
    items=[("IT SETUP & SUPPORT","Computers, email, networks, and more."),("AI SETUP & TRAINING","Put useful AI tools to work."),("CLOUD & BACKUPS","Move, protect, and recover your files."),("BUSINESS SOFTWARE","Better tools for the way you work.")]
    for i,(a,b) in enumerate(items):
        yy=510+i*93
        body+=line(64,yy-24,1016,yy-24,C["lineDark"],1)
        body+=outlined(a,64,yy+8,21,C["paper"],weight=700,tracking=.9)
        body+=outlined(b,64,yy+44,23,C["mutedDark"],weight=500)
    body+=outlined("MONTROSE  /  WESTERN COLORADO",64,958,17,C["blue"],weight=650,tracking=1.7)
    body+=outlined("randallautomationworks.com",64,1008,21,C["paper"],weight=550)
    export("raw-social-square",1080,1080,body,"RAW AI and IT services","Four service families for Western Colorado small businesses: IT setup and support, AI setup and training, cloud and backups, and business software.",1)

    # Stationery is intentionally clean; no tiny service list in the logo.
    body=rect(0,0,1125,675,C["charcoal"])+contour(785,-40,.65,.2)+ridge(600,390,.55,.6)
    body+='<g transform="translate(58 40) scale(.79)">'+horizontal(True)+'</g>'
    body+=line(72,236,1053,236,C["lineDark"],1)
    body+=outlined("AI & IT SERVICES",72,311,38,C["copper"],weight=650,tracking=2)
    body+=outlined("FOR SMALL BUSINESSES",73,359,28,C["paper"],weight=600,tracking=1)
    body+=outlined("Chris Randall",72,452,31,C["paper"],weight=650)
    body+=outlined("970 787 2161",72,505,24,C["paper"],weight=500)
    body+=outlined("chris@randallautomationworks.com",72,549,24,C["blue"],weight=500)
    body+=outlined("randallautomationworks.com",72,604,23,C["paper"],weight=500)
    export("raw-contact-card",1125,675,body,"RAW contact card layout","Digital contact card for Chris Randall, Randall Automation Works. This is a digital layout, not a printer-approved bleed file.",1)


def tokens():
    data={"brand":"Randall Automation Works","shortName":"RAW","descriptor":"AI & IT Services for Small Businesses","region":"Montrose · Western Colorado","version":"2026-12-01","colors":C,"fonts":{"sans":{"family":"Manrope","fallback":"Arial, sans-serif","source":"/fonts/manrope-81401990.woff2","weights":[400,500,600,650,700]},"serif":{"family":"Source Serif 4","fallback":"Georgia, serif","source":"/fonts/source-serif-4-f81edfa3.woff2","weights":[500,600,700,750]}},"type":{"body":"1rem","bodyLineHeight":1.65,"label":"0.875rem","hero":"clamp(2.5rem, 5.6vw, 5rem)","heading":"clamp(2rem, 3.6vw, 3.5rem)"},"spacing":[4,8,12,16,24,32,48,64,96],"radius":{"button":"4px","card":"8px","badge":"999px"},"services":["IT Setup & Support","AI Setup & Training","Cloud & Backups","Business Software"],"voice":{"verbs":["set up","fix","connect","back up","teach","build","maintain"],"primaryCTA":"Tell us what you need help with","support":"Describe actual service hours and covered systems in the agreement."}}
    (ASSETS/"raw-brand-tokens.json").write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
    css='''/* RAW brand foundation. Import once; values are semantic and reusable. */
:root {
  --raw-charcoal: #111617;
  --raw-charcoal-raised: #1B2427;
  --raw-paper: #EEECE7;
  --raw-copper: #DFAD86;
  --raw-copper-deep: #92552F;
  --raw-blue: #73B5D9;
  --raw-blue-deep: #245F79;
  --raw-blue-gray: #527889;
  --raw-text-on-dark: #EEECE7;
  --raw-muted-on-dark: #B6C0C3;
  --raw-text-on-light: #111617;
  --raw-muted-on-light: #4D5E63;
  --raw-line-on-dark: #354347;
  --raw-line-on-light: #CBCBC4;
  --raw-font-sans: "Manrope", Arial, sans-serif;
  --raw-font-serif: "Source Serif 4", Georgia, serif;
  --raw-radius-button: 4px;
  --raw-radius-card: 8px;
  --raw-space-1: 4px;
  --raw-space-2: 8px;
  --raw-space-3: 12px;
  --raw-space-4: 16px;
  --raw-space-6: 24px;
  --raw-space-8: 32px;
  --raw-space-12: 48px;
  --raw-space-16: 64px;
  --raw-space-24: 96px;
}
/* Copper and clear blue are accents/text on charcoal. On paper, use
   charcoal body text and deep blue links. Blue-gray is decorative. */
'''
    (ASSETS/"raw-brand-tokens.css").write_text(css)


def email():
    template='''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Chris Randall - RAW email signature</title></head><body>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif;color:#111617;background:#ffffff;max-width:540px;">
<tr><td style="padding:0 0 16px;"><a href="https://randallautomationworks.com/" style="text-decoration:none;"><img src="LOGO_URL" width="320" height="60" alt="Randall Automation Works" style="display:block;border:0;max-width:100%;height:auto;"></a></td></tr>
<tr><td style="border-top:2px solid #DFAD86;padding:14px 0 5px;font-size:18px;font-weight:bold;">Chris Randall</td></tr>
<tr><td style="padding:0 0 12px;font-size:13px;color:#4D5E63;">Founder &amp; Principal Consultant<br><span style="color:#245F79;">AI &amp; IT services for small businesses</span></td></tr>
<tr><td style="padding:2px 0;font-size:14px;"><a href="tel:+19707872161" style="color:#245F79;text-decoration:none;">(970) 787-2161</a></td></tr>
<tr><td style="padding:2px 0;font-size:14px;"><a href="mailto:chris@randallautomationworks.com" style="color:#245F79;text-decoration:none;">chris@randallautomationworks.com</a></td></tr>
<tr><td style="padding:2px 0;font-size:14px;"><a href="https://randallautomationworks.com/" style="color:#245F79;text-decoration:none;">randallautomationworks.com</a></td></tr>
<tr><td style="padding-top:10px;font-size:12px;color:#4D5E63;">Montrose, Colorado · Serving Western Colorado</td></tr>
</table></body></html>'''
    (ASSETS/"raw-email-signature.html").write_text(template.replace("LOGO_URL","https://randallautomationworks.com/brand/raw-logo-horizontal-light.png"))
    data="data:image/png;base64,"+base64.b64encode((ASSETS/"raw-logo-horizontal-light.png").read_bytes()).decode()
    (REVIEW/"RAW_Email_Signature_Preview.html").write_text(template.replace("LOGO_URL",data))


def setup_pdf_fonts():
    for name, family, weight in [("RAWsans","sans",500),("RAWbold","sans",700),("RAWserif","serif",650)]:
        path=BUILD/(name+".ttf")
        font(family,weight).save(path)
        pdfmetrics.registerFont(RLFont(name,str(path)))


def pdf_guide():
    setup_pdf_fonts()
    W,H=864,648
    path=REVIEW/"RAW_Brand_Guide.pdf"
    cv=canvas.Canvas(str(path),pagesize=(W,H),pageCompression=1)
    cv.setTitle("Randall Automation Works | AI & IT Brand Guide")
    cv.setAuthor("Randall Automation Works")
    def box(x,y,w,h,fill,stroke=None):
        cv.setFillColor(colors.HexColor(fill));cv.setStrokeColor(colors.HexColor(stroke or fill));cv.rect(x,H-y-h,w,h,fill=1,stroke=int(bool(stroke)))
    def txt(text,x,y,size=12,color=C["charcoal"],face="RAWsans"):
        cv.setFillColor(colors.HexColor(color));cv.setFont(face,size);cv.drawString(x,H-y,text)
    def para(text,x,y,width,size=12,color=C["charcoal"],face="RAWsans",leading=None):
        leading=leading or size*1.5
        words=text.split();lines=[];line=""
        for word in words:
            proposed=(line+" "+word).strip()
            if pdfmetrics.stringWidth(proposed,face,size)>width and line:lines.append(line);line=word
            else:line=proposed
        if line:lines.append(line)
        for i,s in enumerate(lines):txt(s,x,y+i*leading,size,color,face)
        return y+len(lines)*leading
    def asset(name,x,y,w):
        dr=svg2rlg(str(ASSETS/(name+".svg")))
        factor=w/dr.width
        height=dr.height*factor
        dr.scale(factor,factor)
        cv.saveState()
        clipping=cv.beginPath();clipping.rect(x,H-y-height,w,height)
        cv.clipPath(clipping,stroke=0,fill=0)
        renderPDF.draw(dr,cv,x,H-y-height)
        cv.restoreState()
    def header(kicker,title,subtitle=None,dark=False):
        bg=C["charcoal"] if dark else C["paper"];ink=C["paper"] if dark else C["charcoal"]
        box(0,0,W,H,bg);txt("RAW  /  BRAND GUIDE",48,36,10,C["copper"] if dark else C["copperDeep"],"RAWbold")
        txt(kicker.upper(),48,91,11,C["blue"] if dark else C["blueDeep"],"RAWbold")
        txt(title,48,135,32,ink,"RAWbold")
        if subtitle:para(subtitle,48,165,750,12,C["mutedDark"] if dark else C["mutedLight"])
    def footer(n,dark=False):
        color=C["mutedDark"] if dark else C["mutedLight"]
        txt("Randall Automation Works  |  Montrose, Colorado",48,620,9,color)
        txt(f"DECEMBER 2026  /  {n:02}",696,620,9,color)
        cv.showPage()

    # 1: A finished identity, not a list of rules.
    header("The brand","Practical technology. Local help.","A clear, consistent identity for RAW's AI and small-business IT services.",True)
    asset("raw-mark",225,185,414)
    txt("RANDALL AUTOMATION WORKS",194,430,24,C["paper"],"RAWbold")
    txt("AI & IT SERVICES FOR SMALL BUSINESSES",189,468,17,C["blue"],"RAWbold")
    para("Inspired by the original copper, charcoal, blue, and mountain business card. Built for clear websites, dependable documents, and consistent everyday marketing.",153,525,558,13,C["mutedDark"])
    footer(1,True)

    # 2: Identity variants, proportions, and actual-size samples.
    header("Identity","One mark. Clear at every size.","Outlined vector masters preserve the serif RAW identity without relying on installed fonts.")
    box(48,208,768,140,C["charcoal"]);asset("raw-logo-horizontal-dark",79,220,700)
    box(48,360,768,132,"#FFFFFF");asset("raw-logo-horizontal-light",79,369,700)
    box(48,500,170,85,C["charcoal"]);asset("raw-mark",55,500,156);asset("raw-mark-light",233,500,156)
    asset("raw-favicon",432,514,48);asset("raw-favicon",501,526,24)
    para("Keep clear space of at least 1/5 of the RAW letter height on every side. Use the full lockup from 240 px wide; use the compact mark below that. At icon sizes, use the dedicated favicon.",555,515,251,10.4,leading=15)
    footer(2)

    # 3: Exact color rules, accessible pairs, typography.
    header("Color & type","Copper warmth. Technical clarity.","Use charcoal and paper for the foundation, copper for identity and action, and blue for helpful accents.")
    palette=[("Charcoal",C["charcoal"]),("Paper",C["paper"]),("Copper",C["copper"]),("Blue",C["blue"]),("Deep blue",C["blueDeep"])]
    for i,(name,col) in enumerate(palette):
        xx=48+i*156
        box(xx,211,144,77,col,C["lineLight"] if name=="Paper" else None)
        txt(name,xx,312,12,C["charcoal"],"RAWbold");txt(col,xx,331,10,C["mutedLight"])
    box(48,360,370,92,C["charcoal"]);txt("Readable by design",66,391,17,C["paper"],"RAWbold");txt("Paper on charcoal 15.45:1",66,418,11,C["paper"]);txt("Copper on charcoal 9.09:1",66,438,11,C["copper"])
    box(438,360,378,92,"#FFFFFF");txt("Clear links on light pages",456,391,17,C["charcoal"],"RAWbold");txt("Deep blue on paper 5.95:1",456,418,11,C["blueDeep"]);txt("Use charcoal text on copper buttons.",456,438,10.5,C["mutedLight"])
    txt("Manrope",48,504,31,C["charcoal"],"RAWbold");para("Navigation, headings, body copy, buttons. Use a minimum 16 px body size on the website; keep labels readable.",48,531,353,11,C["mutedLight"])
    txt("Source Serif 4",438,504,31,C["charcoal"],"RAWserif");para("The RAW mark and occasional editorial accents. Preserve the letterforms; never recreate the logo by typing RAW.",438,531,370,11,C["mutedLight"])
    footer(3)

    # 4: Business message and coherent services.
    header("Message","Say what the customer can hire you for.","The recognizable category is AI and IT. Explain the work in ordinary, specific language.")
    box(48,210,768,106,C["charcoal"])
    txt("AI & IT Services for",67,252,27,C["paper"],"RAWbold");txt("Western Colorado Businesses",67,288,27,C["copper"],"RAWbold")
    services=[("IT Setup & Support","Computers, printers, Wi-Fi, networks, business email, Microsoft 365, and Google Workspace."),("AI Setup & Training","Choose useful tools, set them up for your business, and help your team use them."),("Cloud & Backups","Move files and applications, set up backups, check recovery, and improve account access."),("Business Software","Set up applications, connect programs, improve reports, or build custom and GIS tools.")]
    for i,(name,body) in enumerate(services):
        yy=353+i*54
        txt(name,48,yy,13,C["charcoal"],"RAWbold");para(body,272,yy,541,11,C["mutedLight"],leading=15)
    txt("PRIMARY ACTION",48,591,9,C["blueDeep"],"RAWbold");txt("Tell us what you need help with.",175,592,14,C["charcoal"],"RAWbold")
    footer(4)

    # 5: Real assets, not an unrelated design exercise.
    header("Applications","Keep the same identity everywhere.","Repeat the mark, palette, typography, and service language across customer touchpoints.")
    asset("raw-social-share",48,212,515)
    box(587,212,229,270,"#FFFFFF")
    asset("raw-logo-horizontal-light",600,228,204)
    txt("Chris Randall",605,295,15,C["charcoal"],"RAWbold")
    para("Founder & Principal Consultant",605,317,194,10,C["mutedLight"])
    para("AI & IT services for small businesses",605,352,189,10,C["blueDeep"])
    txt("(970) 787-2161",605,399,10,C["blueDeep"])
    para("chris@randallautomationworks.com",605,420,194,8.5,C["blueDeep"])
    txt("Montrose, Colorado",605,458,9,C["mutedLight"])
    txt("SOCIAL / WEBSITE SHARING",48,507,10,C["blueDeep"],"RAWbold");txt("EMAIL SIGNATURE",587,507,10,C["blueDeep"],"RAWbold")
    para("Use the 1200 x 630 share graphic or the 1080 x 1080 social layout. The contact card is a digital layout; obtain a printer-specific proof before physical production.",48,542,360,11,C["mutedLight"])
    para("Keep textures in larger artwork. Customer documents, forms, proposals, and signatures should remain clean and easy to read.",438,542,365,11,C["mutedLight"])
    footer(5)

    # 6: Exact rules and an asset map, compact enough to be usable.
    header("Use & handoff","A brand system you can keep using.","SVG masters are portable outlines. PNG exports, source code, tokens, and font notices are included.")
    txt("USE",48,220,11,C["blueDeep"],"RAWbold")
    y=251
    for s in ["The supplied logo files with their original proportions.","The dark-surface logo on charcoal; the light-surface logo on paper.","Specific services: set up, fix, connect, back up, teach, build, maintain.","One main call to action and a clear contact route."]:
        y=para(s,48,y,359,12,C["charcoal"],leading=18)+15
    txt("AVOID",438,220,11,C["copperDeep"],"RAWbold")
    y=251
    for s in ["Stretching, distressing, outlining, or adding shadows to the master mark.","Light copper or pale blue body text on a light background.","Tiny service lists baked into the logo.","Unverified claims about response times, certifications, savings, or results."]:
        y=para(s,438,y,359,12,C["charcoal"],leading=18)+15
    box(48,459,768,111,C["charcoal"])
    txt("ASSET MAP",66,484,10,C["blue"],"RAWbold")
    para("Logos & icons: raw-logo-* / raw-mark* / raw-favicon*",66,509,725,11,C["paper"])
    para("Marketing: raw-social-share / raw-social-square / raw-contact-card",66,533,725,11,C["paper"])
    para("System: raw-brand-tokens.css + .json / raw-email-signature.html / build_brand.py",66,557,725,10.5,C["paper"])
    footer(6)
    cv.save()
    if path.resolve() != (HERE/"RAW_Brand_Guide.pdf").resolve():
        shutil.copy2(path,HERE/"RAW_Brand_Guide.pdf")


def board():
    # A self-contained, readable overview with the exact native logos.
    def embed(name):return "data:image/svg+xml;base64,"+base64.b64encode((ASSETS/(name+".svg")).read_bytes()).decode()
    font_data=base64.b64encode(FONT_PATHS["sans"].read_bytes()).decode()
    content=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RAW | AI & IT Brand System</title><style>
@font-face{{font-family:Manrope;src:url(data:font/woff2;base64,{font_data}) format("woff2");font-weight:200 800;font-style:normal;font-display:swap}}*{{box-sizing:border-box}}body{{margin:0;background:{C['paper']};color:{C['charcoal']};font:16px/1.6 Manrope,Arial,sans-serif}}main{{max-width:1200px;margin:auto}}header{{background:{C['charcoal']};color:{C['paper']};padding:64px}}header img{{width:min(700px,100%);display:block}}.eyebrow{{letter-spacing:.13em;font-size:12px;font-weight:bold;text-transform:uppercase;color:{C['blueDeep']}}}header .eyebrow{{color:{C['blue']}}}h1{{font-size:clamp(36px,5vw,64px);line-height:1.08;letter-spacing:-.04em;margin:45px 0 20px}}h1 span{{color:{C['copper']}}}h2{{font-size:32px;letter-spacing:-.03em;line-height:1.15;margin:0 0 18px}}section{{padding:48px 64px;border-bottom:1px solid {C['lineLight']}}}.grid{{display:grid;grid-template-columns:1fr 1fr;gap:24px}}.plate{{padding:26px;background:white;display:flex;align-items:center;justify-content:center;min-height:170px}}.plate.dark{{background:{C['charcoal']}}}.plate img{{width:100%}}.colors{{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}}.swatch{{height:90px;border:1px solid #ccc;margin-bottom:12px}}.caption{{font-size:13px;color:{C['mutedLight']}}}.service{{border-top:2px solid {C['copper']};padding:20px 0}}.service h3{{margin:0 0 8px;font-size:21px}}.service p{{margin:0;color:{C['mutedLight']}}}.share{{width:100%;display:block}}footer{{padding:32px 64px;font-size:13px;color:{C['mutedLight']}}}@media(max-width:700px){{header,section,footer{{padding:32px 24px}}.grid{{grid-template-columns:1fr}}.colors{{grid-template-columns:repeat(2,1fr)}}}}
</style></head><body><main><header><img src="{embed('raw-logo-horizontal-dark')}" alt="Randall Automation Works"><h1>AI & IT services.<br><span>For your business.</span></h1><p>Montrose · Western Colorado</p><p>Computers, networks, business email, backups, and practical AI.</p></header>
<section><p class="eyebrow">The identity</p><h2>Familiar character. Clear execution.</h2><div class="grid"><div class="plate dark"><img src="{embed('raw-logo-horizontal-dark')}" alt="Logo for dark surfaces"></div><div class="plate"><img src="{embed('raw-logo-horizontal-light')}" alt="Logo for light surfaces"></div></div><p class="caption">Outlined SVG masters. Copper and serif lettering carry forward the business card; a simple mountain ridge keeps the Western Colorado connection.</p></section>
<section><p class="eyebrow">Color</p><h2>Charcoal, copper, and a clear blue accent.</h2><div class="colors">{''.join(f'<div><div class="swatch" style="background:{v}"></div><strong>{k}</strong><br><span class="caption">{v}</span></div>' for k,v in [('Charcoal',C['charcoal']),('Paper',C['paper']),('Copper',C['copper']),('Blue',C['blue']),('Deep blue',C['blueDeep'])])}</div><p class="caption">Use copper and clear blue on charcoal. On light surfaces, use charcoal text and deep blue links. Do not place light copper or pale blue body text on paper.</p></section>
<section><p class="eyebrow">The offering</p><h2>What customers can hire RAW to do.</h2><div class="grid"><div class="service"><h3>IT Setup & Support</h3><p>Computers, printers, Wi-Fi, networks, business email, Microsoft 365, and Google Workspace.</p></div><div class="service"><h3>AI Setup & Training</h3><p>Choose useful tools, set them up for your business, and help your team use them.</p></div><div class="service"><h3>Cloud & Backups</h3><p>Move files and applications, set up backups, check recovery, and improve account access.</p></div><div class="service"><h3>Business Software</h3><p>Set up applications, connect programs, improve reports, or build custom and GIS tools.</p></div></div></section>
<section><p class="eyebrow">Marketing</p><h2>One recognizable look.</h2><img class="share" src="{embed('raw-social-share')}" alt="RAW AI and IT services marketing graphic"></section><footer>Randall Automation Works · December 2026 · Contact: chris@randallautomationworks.com · (970) 787-2161</footer></main></body></html>'''
    (REVIEW/"RAW_Brand_Overview.html").write_text(content)
    (HERE/"RAW_Brand_Overview.html").write_text(content)


def favicon():
    return (rect(0,0,64,64,C["charcoal"],12)
            + '<path d="M19 14A18 18 0 0 1 49 22" fill="none" stroke="'+C["copper"]+'" stroke-width="1.7" stroke-linecap="round"/>'
            + outlined("R",12,54,51,C["copper"],"serif",750))


def proof():
    body=rect(0,0,1200,820,C["paper"])+rect(0,0,1200,260,C["charcoal"])
    body+=outlined("RAW / BRAND IDENTITY",44,38,15,C["blue"],weight=650,tracking=1.4)
    body+='<g transform="translate(120 61)">'+horizontal(True)+'</g>'
    body+=outlined("LIGHT SURFACE",44,304,13,C["blueDeep"],weight=650,tracking=1.3)
    body+='<g transform="translate(120 318)">'+horizontal(False)+'</g>'
    body+=line(44,534,1156,534,C["lineLight"],1)
    body+=outlined("COMPACT MARK",44,574,13,C["blueDeep"],weight=650,tracking=1.2)
    body+=rect(44,595,320,178,C["charcoal"])
    body+='<g transform="translate(52 598) scale(.72)">'+mark()+'</g>'
    body+=outlined("240 PX HEADER SAMPLE",409,574,13,C["blueDeep"],weight=650,tracking=1.2)
    body+=rect(409,595,300,102,C["charcoal"])
    body+='<g transform="translate(439 623) scale(.25)">'+horizontal(True)+'</g>'
    body+=outlined("AI & IT SERVICES FOR SMALL BUSINESSES",409,740,13,C["charcoal"],weight=650)
    body+=outlined("Montrose / Western Colorado",409,769,14,C["mutedLight"],weight=500)
    body+=outlined("FAVICON",892,574,13,C["blueDeep"],weight=650,tracking=1.2)
    for x,scale in [(892,1),(980,.5),(1044,.25)]:
        body+='<g transform="translate('+str(x)+' 609) scale('+str(scale)+')">'+favicon()+'</g>'
    body+=outlined("64 / 32 / 16 PX",892,707,12,C["mutedLight"],weight=500,tracking=.5)
    source=svg(1200,820,body,"RAW brand identity proof","Native vector logo system, light and dark versions, 240-pixel header sample, compact mark and R favicon.")
    (REVIEW/"RAW_Logo_Proof.svg").write_text(source)
    cairosvg.svg2png(bytestring=source.encode(),write_to=str(REVIEW/"RAW_Logo_Proof.png"))


def manifest():
    assets=[]
    for p in sorted(ASSETS.glob("*")):
        if p.is_file():
            assets.append({"filename":p.name,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()})
    (HERE/"asset-manifest.json").write_text(json.dumps({"brandVersion":"2026-12-01","assets":assets},indent=2)+"\n")
    (REVIEW/"assets").mkdir(exist_ok=True)
    for item in assets:
        source=ASSETS/item["filename"];dest=REVIEW/"assets"/item["filename"]
        if source.resolve()!=dest.resolve():shutil.copy2(source,dest)
    for p in [HERE/"README.md",HERE/"brand-voice.md",HERE/"asset-manifest.json",HERE/"build_brand.py"]:
        if p.exists() and p.resolve() != (REVIEW/p.name).resolve():shutil.copy2(p,REVIEW/p.name)
    if (HERE/"licenses").exists() and (HERE/"licenses").resolve() != (REVIEW/"licenses").resolve():
        shutil.copytree(HERE/"licenses",REVIEW/"licenses",dirs_exist_ok=True)
    (REVIEW/"fonts").mkdir(exist_ok=True)
    for p in FONT_PATHS.values():
        if p.resolve() != (REVIEW/"fonts"/p.name).resolve():shutil.copy2(p,REVIEW/"fonts"/p.name)


if __name__ == "__main__":
    main_assets();tokens();email();pdf_guide();board();proof();manifest()
    print(json.dumps({"assets":str(ASSETS),"review":str(REVIEW),"guide":str(REVIEW/"RAW_Brand_Guide.pdf"),"source":str(HERE/"build_brand.py")}))
