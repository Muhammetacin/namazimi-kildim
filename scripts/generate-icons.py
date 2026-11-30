#!/usr/bin/env python3
"""App icon SVGs (NK-075): the welcome dial with a check mark, owner-approved
artwork derived from Final Design v1.3.

Usage: python3 scripts/generate-icons.py OUT_DIR
The PNGs in assets/images and public/icons were rendered from these SVGs
with headless Chrome at the sizes named in docs/pwa.md.
"""
import os
import sys

import math

def arc(cx,cy,r,a0,a1):
    # angles in degrees, 0 = 12 o'clock, clockwise
    p=lambda a:(cx+r*math.sin(math.radians(a)), cy-r*math.cos(math.radians(a)))
    (x0,y0),(x1,y1)=p(a0),p(a1)
    large=1 if (a1-a0)%360>180 else 0
    return f"M{x0:.1f} {y0:.1f} A{r} {r} 0 {large} 1 {x1:.1f} {y1:.1f}"
def mark(size=1024, scale=1.0, bg='#F5EEE3', ring='#CDBEAA', green='#086347', mono=None, ticks=True):
    c=size/2; r=300*scale*size/1024
    s=size/1024*scale
    ringc = mono or ring; g = mono or green
    parts=[]
    if bg: parts.append(f'<rect width="{size}" height="{size}" fill="{bg}"/>')
    parts.append(f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{ringc}" stroke-width="{22*s}"/>')
    if ticks:
        for i in range(12):
            a=math.radians(i*30); r1=r-48*s; r2=r-(78 if i%3==0 else 66)*s
            parts.append(f'<line x1="{c+r1*math.sin(a):.1f}" y1="{c-r1*math.cos(a):.1f}" x2="{c+r2*math.sin(a):.1f}" y2="{c-r2*math.cos(a):.1f}" stroke="{ringc}" stroke-width="{(12 if i%3==0 else 8)*s}" stroke-linecap="round"/>')
    parts.append(f'<path d="{arc(c,c,r,0,90)}" fill="none" stroke="{g}" stroke-width="{46*s}" stroke-linecap="round"/>')
    # check mark, centred slightly left/down like the welcome dial
    pts=[(-118,10),(-34,94),(132,-86)]
    d="M"+" L".join(f"{c+x*s*1.0:.1f} {c+y*s*1.0:.1f}" for x,y in pts)
    parts.append(f'<path d="{d}" fill="none" stroke="{g}" stroke-width="{62*s}" stroke-linecap="round" stroke-linejoin="round"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'+''.join(parts)+'</svg>'

FILES = {
    "icon.svg": mark(),  # iOS and generic, opaque
    "adaptive-fg.svg": mark(bg=None, scale=0.72),  # Android adaptive foreground
    "mono.svg": mark(bg=None, scale=0.72, mono="#FFFFFF"),  # Android themed icon
    "maskable.svg": mark(scale=0.78),  # PWA maskable (80 % safe zone)
    "splash.svg": mark(bg=None, scale=1.0),  # splash image on the paper colour
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(out, exist_ok=True)
    for name, svg in FILES.items():
        with open(os.path.join(out, name), "w") as f:
            f.write(svg)
