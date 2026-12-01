"""Generate brand assets for PinkyM3U: icons, favicon.ico, README banner, OG image."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

OUT = "assets/img"
os.makedirs(OUT, exist_ok=True)

# Brand palette
PINK = (255, 79, 216)
VIOLET = (139, 92, 246)
DEEP = (24, 12, 46)
DARK = (13, 11, 26)
WHITE = (255, 255, 255)

FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SEMI = r"C:\Windows\Fonts\segoeui.ttf"


def diag_gradient(size, c1, c2, c3=None):
    """Diagonal gradient image."""
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    if c3 is None:
        c3 = c2
    for y in range(h):
        for x in range(w):
            t = (x / max(w - 1, 1) * 0.45) + (y / max(h - 1, 1) * 0.55)
            if t < 0.5:
                f = t / 0.5
                c = tuple(int(c1[i] + (c2[i] - c1[i]) * f) for i in range(3))
            else:
                f = (t - 0.5) / 0.5
                c = tuple(int(c2[i] + (c3[i] - c2[i]) * f) for i in range(3))
            px[x, y] = c
    return img


def rounded_triangle(draw, cx, cy, size, radius, color):
    """Rounded-corner triangle pointing right, centered at (cx, cy)."""
    s = size / 2
    pts = [(cx - s * 0.8, cy - s), (cx - s * 0.8, cy + s), (cx + s, cy)]
    # Rounded corners: polygon + corner circles
    draw.polygon(pts, fill=color)
    r = radius
    for p in pts:
        draw.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=color)
    # Smooth edges
    return pts


def make_icon(size, rounded_ratio=0.22, transparent=False):
    s = size * 4  # supersample
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    grad = diag_gradient((s, s), PINK, VIOLET, (99, 61, 245)).convert("RGBA")
    mask = Image.new("L", (s, s), 0)
    md = ImageDraw.Draw(mask)
    rad = int(s * rounded_ratio)
    md.rounded_rectangle([0, 0, s - 1, s - 1], radius=rad, fill=255)
    img.paste(grad, (0, 0), mask)

    d = ImageDraw.Draw(img)
    # Subtle top highlight
    hl = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.ellipse([s * 0.05, -s * 0.35, s * 0.95, s * 0.45], fill=(255, 255, 255, 45))
    hl = hl.filter(ImageFilter.GaussianBlur(s * 0.04))
    img = Image.alpha_composite(img, hl)

    d = ImageDraw.Draw(img)
    # Play triangle (white, rounded)
    tri_c = (255, 255, 255, 255)
    ts = s * 0.42
    cx, cy = s * 0.54, s * 0.5
    pts = [(cx - ts * 0.75, cy - ts * 0.82), (cx - ts * 0.75, cy + ts * 0.82), (cx + ts * 0.9, cy)]
    d.polygon(pts, fill=tri_c)
    r = int(s * 0.05)
    for p in pts:
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=tri_c)

    # Signal arcs top-right (suggests live/IPTV)
    arc_c = (255, 255, 255, 230)
    ax, ay = s * 0.76, s * 0.22
    d.ellipse([ax - s * 0.035, ay - s * 0.035, ax + s * 0.035, ay + s * 0.035], fill=arc_c)
    for rr, w in ((s * 0.09, int(s * 0.022)), (s * 0.15, int(s * 0.022))):
        d.arc([ax - rr, ay - rr, ax + rr, ay + rr], start=-85, end=15, fill=arc_c, width=w)

    if transparent:
        return img.resize((size, size), Image.LANCZOS)
    # Non-transparent: flatten onto transparent-rounded (keep alpha) — keep alpha anyway
    return img.resize((size, size), Image.LANCZOS)


def gradient_text(img, text, font, box, grad_colors=(PINK, VIOLET)):
    """Draw text with gradient fill inside box (x0,y0,x1,y1), centered."""
    mask = Image.new("L", img.size, 0)
    md = ImageDraw.Draw(mask)
    # measure
    tmp = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    bb = tmp.textbbox((0, 0), text, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    md.text((cx - tw // 2 - bb[0], cy - th // 2 - bb[1]), text, font=font, fill=255)
    grad = diag_gradient(img.size, *grad_colors)
    img.paste(grad, (0, 0), mask)


def make_banner():
    W, H = 1280, 320
    img = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(img)
    # Ambient glow blobs
    glow = Image.new("RGB", (W, H), DARK)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-200, -260, 420, 260], fill=(48, 20, 70))
    gd.ellipse([860, 120, 1500, 620], fill=(30, 16, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    img = Image.blend(img, glow, 0.9)
    d = ImageDraw.Draw(img)
    # Grid dots decorative (right side)
    for gy in range(4):
        for gx in range(10):
            x = 900 + gx * 34
            y = 70 + gy * 60
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(90, 70, 130))

    # Logo icon
    icon = make_icon(230, transparent=True)
    img.paste(icon, (70, 45), icon)

    # Title
    f_title = ImageFont.truetype(FONT_BOLD, 118)
    gradient_text(img, "PinkyM3U", f_title, (350, 20, 1000, 180))
    # Subtitle (plain white)
    f_sub = ImageFont.truetype(FONT_SEMI, 44)
    sub = "M3U Link Extractor & Playlist Builder"
    bb = ImageDraw.Draw(Image.new("RGB", (1, 1))).textbbox((0, 0), sub, font=f_sub)
    tw = bb[2] - bb[0]
    d.text((350 + (660 - tw) // 2, 200), sub, font=f_sub, fill=(190, 180, 220))
    # byline
    f_by = ImageFont.truetype(FONT_SEMI, 30)
    d.text((352, 262), "by MikePinku  •  pinkythegawd", font=f_by, fill=(150, 135, 190))
    img.save("assets/img/banner.png")
    print("banner.png done")


def make_og():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), DARK)
    glow = Image.new("RGB", (W, H), DARK)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-260, -320, 500, 300], fill=(52, 22, 76))
    gd.ellipse([700, 300, 1400, 900], fill=(34, 18, 66))
    img = Image.blend(img, glow.filter(ImageFilter.GaussianBlur(90)), 0.95)
    icon = make_icon(300, transparent=True)
    img.paste(icon, (450, 80), icon)
    d = ImageDraw.Draw(img)
    f_t = ImageFont.truetype(FONT_BOLD, 96)
    gradient_text(img, "PinkyM3U", f_t, (100, 380, 1100, 490))
    f_s = ImageFont.truetype(FONT_SEMI, 38)
    sub = "Extract M3U links • Build playlists • Channels, Movies & TV Shows"
    bb = ImageDraw.Draw(Image.new("RGB", (1, 1))).textbbox((0, 0), sub, font=f_s)
    tw = bb[2] - bb[0]
    d.text(((W - tw) // 2, 500), sub, font=f_s, fill=(185, 175, 215))
    f_by = ImageFont.truetype(FONT_SEMI, 30)
    by = "by MikePinku — pinkythegawd"
    bb2 = ImageDraw.Draw(Image.new("RGB", (1, 1))).textbbox((0, 0), by, font=f_by)
    d.text(((W - (bb2[2] - bb2[0])) // 2, 560), by, font=f_by, fill=(140, 125, 180))
    img.save("assets/img/og-image.png")
    print("og-image.png done")


# --- Generate ---
for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png"), (64, "icon-64.png"), (32, "favicon-32.png"), (16, "favicon-16.png")]:
    make_icon(size).save(f"{OUT}/{name}")
    print(name, "done")

# favicon.ico
base = Image.open(f"{OUT}/icon-64.png")
base.save(f"{OUT}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("favicon.ico done")

make_banner()
make_og()
print("ALL ASSETS DONE")
