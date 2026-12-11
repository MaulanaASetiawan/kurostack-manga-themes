import json
import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
THEMES_DIR = ROOT / "themes"
SPRITES_DIR = ROOT / "assets" / "sprites"
MEDIA_DIR = ROOT / "assets" / "media"
SCRATCH_PREVIEW = Path(
    r"C:\Users\Svenn\.gemini\antigravity\brain\ddac3a28-f2c6-4cc6-85bf-9f7a10107bda\scratch\gif_preview_sheet_v2.png"
)

MEDIA_DIR.mkdir(parents=True, exist_ok=True)
SCRATCH_PREVIEW.parent.mkdir(parents=True, exist_ok=True)


def load_font(path_candidates, size):
    for p in path_candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


FONT_CODE = load_font(["C:/Windows/Fonts/consola.ttf"], 14)
FONT_CODE_B = load_font(["C:/Windows/Fonts/consolab.ttf"], 14)
FONT_UI = load_font(["C:/Windows/Fonts/segoeui.ttf"], 13)
FONT_UI_SM = load_font(["C:/Windows/Fonts/segoeui.ttf"], 11)
FONT_UI_B = load_font(["C:/Windows/Fonts/segoeuib.ttf"], 13)
FONT_UI_B_SM = load_font(["C:/Windows/Fonts/segoeuib.ttf"], 11)
FONT_JP = load_font(["C:/Windows/Fonts/YuGothB.ttc", "C:/Windows/Fonts/msgothic.ttc"], 18)
FONT_JP_SM = load_font(["C:/Windows/Fonts/YuGothB.ttc", "C:/Windows/Fonts/msgothic.ttc"], 11)


def hex_rgb(value, fallback=(20, 20, 28)):
    if not isinstance(value, str) or not value.startswith("#"):
        return fallback
    s = value.lstrip("#")
    if len(s) >= 6:
        return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))
    return fallback


def hex_rgba(value, alpha=255, fallback=(20, 20, 28)):
    r, g, b = hex_rgb(value, fallback)
    return (r, g, b, alpha)


def load_theme(filename):
    data = json.loads((THEMES_DIR / filename).read_text(encoding="utf-8"))
    colors = data.get("colors", {})
    tok_map = {}
    for rule in data.get("tokenColors", []):
        name = (rule.get("name") or "").lower()
        fg = (rule.get("settings") or {}).get("foreground")
        if name and fg:
            tok_map[name] = hex_rgb(fg)
    return {
        "name": data.get("name", filename),
        "bg": hex_rgb(colors.get("editor.background", "#0F0F13")),
        "side": hex_rgb(colors.get("sideBar.background", "#14141A")),
        "act": hex_rgb(colors.get("activityBar.background", "#0B0B0E")),
        "tab_act": hex_rgb(colors.get("tab.activeBackground", "#181820")),
        "tab_inact": hex_rgb(colors.get("tab.inactiveBackground", "#111117")),
        "line_hi": hex_rgb(colors.get("editor.lineHighlightBackground", "#1C1C26")),
        "border": hex_rgb(colors.get("panel.border", "#2B2B38")),
        "fg": hex_rgb(colors.get("editor.foreground", "#F2F2F7")),
        "muted": hex_rgb(colors.get("editorLineNumber.foreground", "#6E7085")),
        "accent": hex_rgb(colors.get("activityBarBadge.background", "#FF3B5C")),
        "badge_bg": hex_rgb(colors.get("activityBarBadge.background", "#FF3B5C")),
        "badge_fg": hex_rgb(colors.get("activityBarBadge.foreground", "#0B0B0E")),
        "status_bg": hex_rgb(colors.get("statusBar.background", "#0B0B0E")),
        "kw": tok_map.get("keywords and control flow", (255, 59, 92)),
        "fn": tok_map.get("functions and methods", (255, 209, 102)),
        "tp": tok_map.get("types, classes, and interfaces", (0, 229, 255)),
        "str": tok_map.get("strings", (126, 224, 129)),
        "num": tok_map.get("numbers, booleans, and constants", (255, 140, 97)),
        "cmt": tok_map.get("comments", (125, 128, 150)),
        "var": tok_map.get("variables", (242, 242, 247)),
    }


def slice_sheet(filename, fw=48, fh=48, scale=3):
    sheet = Image.open(SPRITES_DIR / filename).convert("RGBA")
    count = max(1, sheet.width // fw)
    frames = []
    for i in range(count):
        crop = sheet.crop((i * fw, 0, (i + 1) * fw, fh))
        if scale != 1:
            crop = crop.resize((fw * scale, fh * scale), Image.Resampling.NEAREST)
        frames.append(crop)
    return frames


def save_gif(path, frames, durations):
    q_frames = []
    for fr in frames:
        rgb = fr.convert("RGB")
        q = rgb.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        q_frames.append(q)
    q_frames[0].save(
        path,
        save_all=True,
        append_images=q_frames[1:],
        duration=durations,
        loop=0,
        optimize=True,
        disposal=2,
    )


def build_themes_showcase(themes):
    w, h = 640, 300
    frames = []
    durations = []
    code_lines = [
        [("cmt", "// KuroStack syntax contrast preview")],
        [("kw", "class "), ("tp", "SamuraiDuel"), ("fg", " {")],
        [("kw", "  constructor"), ("fg", "("), ("var", "style"), ("fg", ") { ")],
        [("kw", "    this"), ("fg", "."), ("var", "combo"), ("fg", " = "), ("num", "8"), ("fg", ";")],
        [("kw", "    this"), ("fg", "."), ("var", "banner"), ("fg", " = "), ("str", '"seinen-ink"'), ("fg", ";")],
        [("fg", "  }")],
        [("fn", "  strike"), ("fg", "("), ("var", "target"), ("fg", ") {")],
        [("kw", "    return "), ("var", "target"), ("fg", "."), ("fn", "parry"), ("fg", "("), ("num", "true"), ("fg", ");")],
        [("fg", "  }")],
        [("fg", "}")],
    ]
    theme_list = [
        ("Seinen Ink Dark", themes["seinen"], (255, 59, 92), (255, 209, 102)),
        ("Shonen Pop Dark", themes["shonen"], (0, 229, 255), (255, 230, 0)),
        ("Screentone Night", themes["screentone"], (126, 224, 129), (255, 140, 97)),
    ]
    for title, th, accent, sec in theme_list:
        for step in range(8):
            img = Image.new("RGB", (w, h), th["bg"])
            dr = ImageDraw.Draw(img)
            # Top tab header
            dr.rectangle([0, 0, w, 34], fill=th["side"])
            dr.line([0, 34, w, 34], fill=th["border"], width=1)
            dr.rectangle([0, 0, 230, 34], fill=th["bg"])
            dr.rectangle([0, 32, 230, 34], fill=accent)
            dr.text((16, 10), "duelEngine.js", font=FONT_UI_B, fill=th["fg"])
            # Pill badge showing active theme
            dr.rounded_rectangle([w - 176, 6, w - 12, 28], radius=4, fill=accent)
            dr.text((w - 166, 10), title, font=FONT_UI_B_SM, fill=th["badge_fg"])

            # Highlighted active line
            active_row = 3 + (step // 3)
            ay = 52 + active_row * 22
            dr.rectangle([42, ay - 2, w - 12, ay + 19], fill=th["line_hi"])
            dr.rectangle([42, ay - 2, 44, ay + 19], fill=sec)

            # Line numbers + syntax tokens
            for idx, tokens in enumerate(code_lines):
                y = 52 + idx * 22
                dr.text((14, y), f"{idx + 1:2d}", font=FONT_CODE, fill=th["muted"])
                x = 58
                for kind, text in tokens:
                    dr.text((x, y), text, font=FONT_CODE, fill=th[kind])
                    x += int(dr.textlength(text, font=FONT_CODE))

            # Animated gliding cursor
            cx = 212 + int(math.sin(step * 0.8) * 28)
            dr.rectangle([cx, ay, cx + 2, ay + 16], fill=accent)

            # Bottom swatch strip
            dr.rectangle([0, h - 30, w, h], fill=th["status_bg"])
            swatches = [th["kw"], th["fn"], th["tp"], th["str"], th["num"], accent, sec]
            for si, sw in enumerate(swatches):
                sx = 16 + si * 28
                dr.rectangle([sx, h - 20, sx + 18, h - 10], fill=sw, outline=th["border"])
            dr.text((225, h - 22), f"Theme: KuroStack {title} (WCAG AA >= 4.5:1)", font=FONT_UI_SM, fill=th["fg"])
            frames.append(img)
            durations.append(160)
    save_gif(MEDIA_DIR / "themes-showcase.gif", frames, durations)
    return frames[1], frames[9], frames[17]


def build_manga_icons(th):
    w, h = 640, 240
    entries = [
        ("src/", "FOLDER", (255, 209, 102), None),
        ("extension.js", "JS", (255, 209, 102), "カチ"),
        ("duelEngine.ts", "TS", (0, 229, 255), "シュ"),
        ("buildIcons.py", "PY", (126, 224, 129), "パチ"),
        ("package.json", "{}", (255, 140, 97), "ドン"),
        ("README.md", "MD", (242, 242, 247), "ズバ"),
        ("manga-ui.css", "CS", (255, 59, 92), "バシ"),
    ]
    frames = []
    durations = []
    for active in range(len(entries)):
        for sub in range(3):
            img = Image.new("RGB", (w, h), th["side"])
            dr = ImageDraw.Draw(img)
            # Explorer panel left + preview card right
            dr.rectangle([0, 0, 320, h], fill=th["side"])
            dr.line([320, 0, 320, h], fill=th["border"])
            dr.text((16, 10), "EXPLORER - KUROSTACK", font=FONT_UI_B_SM, fill=th["muted"])

            for idx, (label, badge_txt, col, kata) in enumerate(entries):
                ry = 38 + idx * 27
                is_act = idx == active
                indent = 4 if is_act else 0
                if is_act:
                    dr.rectangle([0, ry, 319, ry + 24], fill=th["line_hi"])
                    dr.rectangle([0, ry, 3, ry + 24], fill=th["accent"])
                # Crisp Manga Ink SVG-style icon tile
                ix = 16 + indent
                dr.rounded_rectangle([ix, ry + 4, ix + 18, ry + 20], radius=2, fill=th["act"], outline=col, width=1)
                if badge_txt == "FOLDER":
                    dr.rectangle([ix + 2, ry + 6, ix + 10, ry + 10], fill=col)
                    dr.rectangle([ix + 2, ry + 9, ix + 16, ry + 18], fill=col)
                else:
                    dr.text((ix + 3, ry + 5), badge_txt[:2], font=FONT_UI_B_SM, fill=col)
                dr.text((ix + 26, ry + 5), label, font=FONT_UI_B if is_act else FONT_UI, fill=th["fg"])
                if is_act and kata and sub in (0, 1):
                    dr.rounded_rectangle([264, ry + 4, 306, ry + 20], radius=3, fill=th["act"], outline=th["fn"], width=1)
                    dr.text((272, ry + 5), kata, font=FONT_JP_SM, fill=th["fn"])

            # Right column info preview showing enlarged Manga Ink Icon badge
            _, act_tag, act_col, act_kata = entries[active]
            dr.rectangle([321, 0, w, h], fill=th["bg"])
            dr.text((344, 18), "Manga Ink Icons & Explorer Badge", font=FONT_UI_B, fill=th["fg"])
            dr.rounded_rectangle([344, 52, 412, 120], radius=6, fill=th["side"], outline=act_col, width=3)
            dr.text((358, 74), act_tag[:3], font=FONT_CODE_B, fill=act_col)
            dr.text((430, 62), entries[active][0], font=FONT_UI_B, fill=th["fg"])
            dr.text((430, 88), "Ink SVG outline + language badge", font=FONT_UI_SM, fill=th["muted"])
            if act_kata:
                dr.text((344, 148), f"Active Explorer badge: {act_kata}", font=FONT_JP, fill=th["fn"])
            else:
                dr.text((344, 148), "Folder ink icon highlight", font=FONT_UI, fill=th["fn"])
            dr.text((344, 192), "Badge Katakana 2 huruf muncul 1 detik saat aksi", font=FONT_UI_SM, fill=th["muted"])
            frames.append(img)
            durations.append(160)
    save_gif(MEDIA_DIR / "manga-icons.gif", frames, durations)
    return frames[4]


def draw_samurai(canvas, sprite_rgba, center_x, bottom_y, flip=False, alpha_mul=1.0):
    sp = sprite_rgba.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else sprite_rgba
    if alpha_mul < 0.99:
        sp = sp.copy()
        a = sp.getchannel("A").point(lambda v: int(v * alpha_mul))
        sp.putalpha(a)
    px = int(center_x - sp.width // 2)
    py = int(bottom_y - sp.height)
    canvas.alpha_composite(sp, (px, py))


def build_samurai_duel(th, kuro_frames, kage_frames, vfx_frames):
    w, h = 640, 240
    # Sequences using actual 0..13 samurai + 0..11 VFX indices
    choreos = [
        ("Move 1: Rush & Parry", [
            (4, 4, -1, 0.24, 0, 0.76, 0, False, False, None, None),
            (12, 10, -1, 0.41, 0, 0.70, 0, False, False, None, "after"),
            (6, 10, 6, 0.44, 0, 0.56, 0, False, False, (255, 209, 102), "ring_shake"),
            (6, 5, 7, 0.43, 0, 0.57, 0, False, False, (255, 209, 102), None),
            (11, 6, 8, 0.37, 0, 0.54, 0, False, False, (0, 229, 255), "shake"),
            (9, 9, -1, 0.27, 0, 0.73, 0, False, False, None, None),
        ]),
        ("Move 2: Aerial Cleave", [
            (10, 4, -1, 0.28, 0, 0.74, 0, False, False, None, None),
            (10, 13, -1, 0.32, 0, 0.56, -42, False, False, None, "after"),
            (8, 13, 6, 0.34, 0, 0.49, -10, False, False, (255, 209, 102), "ring_shake"),
            (9, 9, 7, 0.28, 0, 0.71, 0, False, False, None, None),
        ]),
        ("Move 3: Iaijutsu Cross", [
            (4, 4, -1, 0.25, 0, 0.75, 0, False, False, None, None),
            (12, 12, 9, 0.74, 0, 0.26, 0, False, False, (255, 59, 92), "slash_h"),
            (9, 9, 10, 0.74, 0, 0.26, 0, True, True, None, None),
            (11, 11, 3, 0.78, 0, 0.22, 0, True, True, (255, 59, 92), "ring_shake"),
            (13, 13, -1, 0.27, -24, 0.73, -24, False, False, None, "after"),
            (9, 9, -1, 0.27, 0, 0.73, 0, False, False, None, None),
        ]),
        ("Move 4: Twin Blade Cyclone", [
            (4, 4, -1, 0.25, 0, 0.75, 0, False, False, None, None),
            (13, 13, -1, 0.39, -40, 0.61, -40, False, False, None, "after"),
            (6, 6, 3, 0.45, -30, 0.55, -30, False, False, (255, 209, 102), "ring_shake"),
            (9, 9, 5, 0.28, 0, 0.72, 0, False, False, None, None),
        ]),
        ("Move 5: Counter-Parry Finisher", [
            (10, 12, -1, 0.29, 0, 0.55, 0, False, False, None, "after"),
            (10, 6, 6, 0.32, 0, 0.47, 0, False, False, (0, 229, 255), "ring_shake"),
            (4, 11, 7, 0.30, 0, 0.56, 0, False, False, None, None),
            (12, 11, 9, 0.72, 0, 0.55, 0, True, False, (255, 59, 92), "slash_h"),
            (9, 11, 10, 0.74, 0, 0.58, 0, True, False, (255, 59, 92), "ring_shake"),
            (9, 9, -1, 0.27, 0, 0.73, 0, False, False, None, None),
        ]),
    ]

    frames = []
    durations = []
    ember_t = 0
    for move_label, steps in choreos:
        # 2 idle frames before move
        for idle_i in (0, 2):
            fr = Image.new("RGBA", (w, h), (*th["bg"], 255))
            dr = ImageDraw.Draw(fr)
            dr.line([110, 206, w - 110, 206], fill=(*th["fg"], 120), width=2)
            draw_samurai(fr, kuro_frames[idle_i], int(w * 0.34), 210)
            draw_samurai(fr, kage_frames[(idle_i + 1) % 4], int(w * 0.66), 210)
            dr.rounded_rectangle([14, 12, 240, 36], radius=4, fill=(*th["side"], 230), outline=(*th["accent"], 255))
            dr.text((24, 17), move_label, font=FONT_UI_B_SM, fill=th["fg"])
            frames.append(fr)
            durations.append(160)

        prev = (0.27, 0, 0.73, 0)
        for kf, gf, vf, kx, ky, gx, gy, kflip, gflip, ring_col, fx_tag in steps:
            for sub in range(2):
                t = (sub + 1) / 2.0
                ckx = prev[0] + (kx - prev[0]) * t
                cky = prev[1] + (ky - prev[1]) * t
                cgx = prev[2] + (gx - prev[2]) * t
                cgy = prev[3] + (gy - prev[3]) * t
                shake_x = 4 if (fx_tag in ("ring_shake", "shake") and sub == 0) else 0
                shake_y = -3 if (fx_tag in ("ring_shake", "shake") and sub == 0) else 0

                fr = Image.new("RGBA", (w, h), (*th["bg"], 255))
                dr = ImageDraw.Draw(fr)
                dr.line([110 + shake_x, 206 + shake_y, w - 110 + shake_x, 206 + shake_y], fill=(*th["fg"], 120), width=2)

                # Ambient embers
                for ei in range(4):
                    ex = 160 + ((ember_t * 23 + ei * 83) % 320)
                    ey = 195 - ((ember_t * 9 + ei * 37) % 110)
                    ec = th["accent"] if ei % 2 == 0 else th["fn"]
                    dr.rectangle([ex, ey, ex + 3, ey + 3], fill=(*ec, 170))
                ember_t += 1

                # Motion afterimage
                if fx_tag == "after":
                    draw_samurai(fr, kuro_frames[kf], int(w * (0.20 + ckx * 0.56)) - 22, 210 + cky, flip=kflip, alpha_mul=0.35)
                    draw_samurai(fr, kage_frames[gf], int(w * (0.20 + cgx * 0.56)) + 22, 210 + cgy, flip=gflip, alpha_mul=0.35)

                draw_samurai(fr, kuro_frames[kf], int(w * (0.20 + ckx * 0.56)) + shake_x, 210 + cky + shake_y, flip=kflip)
                draw_samurai(fr, kage_frames[gf], int(w * (0.20 + cgx * 0.56)) + shake_x, 210 + cgy + shake_y, flip=gflip)

                if vf >= 0:
                    vx = int(w * 0.50) + shake_x
                    vy = 200 + int((cky + cgy) * 0.5) + shake_y
                    draw_samurai(fr, vfx_frames[vf], vx, vy)

                if ring_col:
                    rx = int(w * 0.50) + shake_x
                    ry = 140 + int((cky + cgy) * 0.5) + shake_y
                    rad = 22 + sub * 24
                    dr.ellipse([rx - rad, ry - rad, rx + rad, ry + rad], outline=(*ring_col, 230 if sub == 0 else 130), width=3 - sub)
                    # Sparks
                    for si in range(8):
                        ang = si * (math.pi / 4.0) + sub * 0.2
                        sx = rx + int(math.cos(ang) * (18 + sub * 22))
                        sy = ry + int(math.sin(ang) * (18 + sub * 22))
                        dr.line([sx, sy, sx + int(math.cos(ang) * 8), sy + int(math.sin(ang) * 8)], fill=(255, 255, 255, 230), width=2)

                if fx_tag == "slash_h":
                    dr.line([80, 146, w - 80, 142], fill=(255, 59, 92, 230), width=5)
                    dr.line([80, 146, w - 80, 142], fill=(255, 255, 255, 255), width=2)

                dr.rounded_rectangle([14, 12, 240, 36], radius=4, fill=(*th["side"], 230), outline=(*th["accent"], 255))
                dr.text((24, 17), move_label, font=FONT_UI_B_SM, fill=th["fg"])
                frames.append(fr)
                durations.append(95 if sub == 0 else 105)
            prev = (kx, ky, gx, gy)

    save_gif(MEDIA_DIR / "samurai-duel-choreography.gif", frames, durations)
    return frames[6]


def draw_starburst(dr, cx, cy, outer_r, inner_r, fill_col, stroke_col):
    pts = []
    rays = 10
    for i in range(rays * 2):
        ang = (i / (rays * 2.0)) * math.pi * 2.0
        r = outer_r if i % 2 == 0 else inner_r
        pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r * 0.52))
    dr.polygon(pts, fill=fill_col, outline=stroke_col)


def draw_ide_shell(dr, w, h, th, active_tab="extension.js"):
    # Activity bar + crisp vector-style icons
    dr.rectangle([0, 0, 34, h - 22], fill=th["act"])
    # Icon 1: Explorer files
    dr.rectangle([10, 16, 22, 30], outline=th["fg"], width=1)
    dr.rectangle([13, 19, 24, 33], fill=th["act"], outline=th["fg"], width=1)
    # Icon 2: Search lens
    dr.ellipse([10, 54, 21, 65], outline=th["muted"], width=1)
    dr.line([19, 63, 24, 68], fill=th["muted"], width=2)
    # Icon 3: Extensions grid
    dr.rectangle([10, 92, 16, 98], outline=th["muted"], width=1)
    dr.rectangle([18, 92, 24, 98], outline=th["muted"], width=1)
    dr.rectangle([10, 100, 16, 106], outline=th["muted"], width=1)

    # Sidebar
    dr.rectangle([34, 0, 210, h - 22], fill=th["side"])
    dr.line([210, 0, 210, h - 22], fill=th["border"])
    dr.text((46, 8), "EXPLORER", font=FONT_UI_B_SM, fill=th["muted"])
    files = ["assets/", "overlay/", "src/", "extension.js", "themePalettes.js"]
    for i, name in enumerate(files):
        fy = 32 + i * 24
        if name == active_tab:
            dr.rectangle([34, fy - 2, 209, fy + 18], fill=th["line_hi"])
        dr.text((48, fy), name, font=FONT_UI_SM, fill=th["fg"])

    # Top tabs
    dr.rectangle([211, 0, w, 30], fill=th["side"])
    dr.line([211, 30, w, 30], fill=th["border"])
    dr.rectangle([211, 0, 355, 30], fill=th["bg"])
    dr.text((226, 8), active_tab, font=FONT_UI_B_SM, fill=th["fg"])

    # Editor area (untouched code lines)
    dr.rectangle([211, 31, w, h - 22], fill=th["bg"])
    sample = [
        "const sfx = pickSfx(kind);",
        "floatingOverlay.notifyAction(kind, sfx);",
        "explorerBadgeProvider.flash(uri, kind);",
    ]
    for i, txt in enumerate(sample):
        dr.text((228, 52 + i * 22), txt, font=FONT_CODE, fill=th["fg"])

    # Status Bar
    dr.rectangle([0, h - 22, w, h], fill=th["status_bg"])
    dr.text((12, h - 18), "KuroStack Manga v0.7.0", font=FONT_UI_SM, fill=th["fg"])


def build_katakana_motion(th, kuro_frames, kage_frames):
    w, h = 640, 300
    kuro_sm = kuro_frames[0].resize((64, 64), Image.Resampling.NEAREST)
    kage_sm = kage_frames[0].resize((64, 64), Image.Resampling.NEAREST)
    frames = []
    durations = []
    # Phase 1: Click Explorer file -> Katakana burst + Explorer badge + Tab Sweep + Status Bar
    # Phase 2: Save -> 4-Corner Speedlines + Outer Border Pulse + SAVE Burst
    for t in range(36):
        fr = Image.new("RGBA", (w, h), (*th["bg"], 255))
        dr = ImageDraw.Draw(fr)
        draw_ide_shell(dr, w, h, th)

        # Resting floating samurai at explorer-bottom
        dr.line([54, h - 30, 186, h - 30], fill=(*th["fg"], 130), width=1)
        draw_samurai(fr, kuro_sm, 92, h - 28)
        draw_samurai(fr, kage_sm, 152, h - 28)

        if t < 18:
            p = t / 17.0
            # Explorer badge on extension.js
            dr.rounded_rectangle([170, 103, 204, 119], radius=2, fill=(*th["act"], 255), outline=(*th["fn"], 255))
            dr.text((175, 104), "カチ", font=FONT_JP_SM, fill=th["fn"])
            # Katakana starburst outside editor
            if t < 14:
                draw_starburst(dr, 128, 86 - int(p * 10), 46, 26, (*th["act"], 230), (*th["accent"], 255))
                dr.text((92, 74 - int(p * 10)), "カチッ!", font=FONT_JP, fill=th["fg"])
                dr.rounded_rectangle([152, 54 - int(p * 10), 182, 69 - int(p * 10)], radius=2, fill=th["accent"])
                dr.text((156, 55 - int(p * 10)), ".JS", font=FONT_UI_B_SM, fill=th["badge_fg"])
            # Top Tab-Bar Ink Sweep
            if t < 12:
                sx = 216 + int((t / 11.0) * (w - 310))
                dr.rectangle([sx, 28, sx + 92, 32], fill=(*th["accent"], 230))
                dr.rectangle([sx + 18, 29, sx + 92, 31], fill=(255, 255, 255, 255))
            dr.text((470, h - 18), "カチッ! .JS", font=FONT_JP_SM, fill=th["fn"])
        else:
            p = (t - 18) / 17.0
            # 4-Corner Speedlines + Outer Border Pulse
            if t < 31:
                alpha = int(240 * (1.0 - p))
                dr.rectangle([1, 1, w - 2, h - 2], outline=(*th["fn"], alpha), width=2)
                for cx, cy, dx, dy in [(0, 0, 1, 1), (w, 0, -1, 1), (0, h, 1, -1), (w, h, -1, -1)]:
                    dr.line([cx + dx * 8, cy + dy * 4, cx + dx * 58, cy + dy * 22], fill=(*th["fn"], alpha), width=2)
                    dr.line([cx + dx * 4, cy + dy * 12, cx + dx * 32, cy + dy * 50], fill=(255, 255, 255, alpha), width=2)
                draw_starburst(dr, 122, 198 - int(p * 10), 48, 27, (*th["act"], 230), (*th["fn"], 255))
                dr.text((88, 186 - int(p * 10)), "ドン!!", font=FONT_JP, fill=th["fn"])
            dr.text((468, h - 18), "ドン!! SAVE", font=FONT_JP_SM, fill=th["fn"])

        frames.append(fr)
        durations.append(95)

    save_gif(MEDIA_DIR / "katakana-sfx-and-motion.gif", frames, durations)
    return frames[4], frames[22]


def build_ui_layer2(th):
    w, h = 640, 300
    frames = []
    durations = []
    icon_ys = [15, 52, 90]
    for t in range(36):
        fr = Image.new("RGBA", (w, h), (*th["bg"], 255))
        dr = ImageDraw.Draw(fr)
        draw_ide_shell(dr, w, h, th)

        # Activity Bar icon hover highlight + left accent bar
        act_y = icon_ys[(t // 12) % 3]
        dr.rounded_rectangle([5, act_y - 2, 29, act_y + 22], radius=4, outline=th["accent"], width=2)
        dr.rectangle([0, act_y - 2, 3, act_y + 22], fill=th["accent"])

        # Explorer row 4px indent + crimson left bar on hovered file
        hov_row = 3 + ((t // 9) % 2)
        hy = 32 + hov_row * 24
        dr.rectangle([34, hy - 2, 209, hy + 18], fill=th["line_hi"])
        dr.rectangle([34, hy - 2, 37, hy + 18], fill=th["accent"])
        lbl = "extension.js" if hov_row == 3 else "themePalettes.js"
        dr.text((52, hy), lbl, font=FONT_UI_B_SM, fill=th["fg"])

        # Active Tab Flowing Katana-Sheen gradient underline
        sheen_x = 211 + (t * 8) % 110
        dr.rectangle([211, 28, 355, 30], fill=th["accent"])
        dr.rectangle([sheen_x, 28, min(355, sheen_x + 34), 30], fill=th["fn"])

        # Command Palette slide-in & hard manga shadow
        cp_progress = min(1.0, (t % 18) / 5.0)
        if t % 18 < 14:
            drop_y = int(12 + (1.0 - cp_progress) * -12)
            dr.rectangle([184, drop_y + 4, 464, drop_y + 94], fill=th["act"])
            dr.rectangle([180, drop_y, 460, drop_y + 90], fill=th["side"], outline=th["border"])
            dr.rectangle([180, drop_y, 460, drop_y + 2], fill=th["accent"])
            dr.text((192, drop_y + 10), "> KuroStack Manga: Setup UI CSS", font=FONT_UI_B_SM, fill=th["fg"])
            dr.rectangle([186, drop_y + 34, 454, drop_y + 54], fill=th["line_hi"])
            dr.text((194, drop_y + 38), "Apply Manga Preset", font=FONT_UI_SM, fill=th["fn"])
            dr.text((194, drop_y + 62), "Trigger Samurai Clash", font=FONT_UI_SM, fill=th["muted"])

        # Gliding cursor with crisp crimson bar + subtle soft halo
        cx = 230 + int((math.sin(t * 0.45) * 0.5 + 0.5) * 140)
        dr.rectangle([cx - 2, 115, cx + 4, 133], outline=th["accent"], width=1)
        dr.rectangle([cx, 116, cx + 2, 132], fill=th["accent"])

        # Bottom-right manga toast slide-in
        if t >= 6 and t < 32:
            slide = min(1.0, (t - 6) / 4.0)
            tx = int(w - 18 - slide * 212)
            dr.rectangle([tx + 3, h - 68, tx + 213, h - 32], fill=th["act"])
            dr.rectangle([tx, h - 71, tx + 210, h - 35], fill=th["side"], outline=th["border"])
            dr.rectangle([tx, h - 71, tx + 3, h - 35], fill=th["accent"])
            dr.text((tx + 12, h - 60), "Manga UI CSS connected!", font=FONT_UI_B_SM, fill=th["fg"])

        frames.append(fr)
        durations.append(95)

    save_gif(MEDIA_DIR / "ui-animations-layer2.gif", frames, durations)
    return frames[10]


def main():
    themes = {
        "seinen": load_theme("kurostack-seinen-ink-dark.json"),
        "shonen": load_theme("kurostack-shonen-pop-dark.json"),
        "screentone": load_theme("kurostack-screentone-night.json"),
    }
    kuro_frames = slice_sheet("kuro-samurai.png", 48, 48, 3)
    kage_frames = slice_sheet("kage-samurai.png", 48, 48, 3)
    vfx_frames = slice_sheet("manga-vfx.png", 48, 48, 3)

    t1, t2, t3 = build_themes_showcase(themes)
    ic1 = build_manga_icons(themes["seinen"])
    du1 = build_samurai_duel(themes["seinen"], kuro_frames, kage_frames, vfx_frames)
    km1, km2 = build_katakana_motion(themes["seinen"], kuro_frames, kage_frames)

    # Contact sheet preview for visual inspection
    tiles = [t1.convert("RGB"), t2.convert("RGB"), ic1.convert("RGB"), du1.convert("RGB"), km1.convert("RGB"), km2.convert("RGB")]
    cols = 2
    rows = math.ceil(len(tiles) / cols)
    sheet = Image.new("RGB", (640 * cols, 300 * rows), (15, 15, 19))
    for idx, tile in enumerate(tiles):
        r, c = divmod(idx, cols)
        sheet.paste(tile, (c * 640, r * 300))
    sheet.save(SCRATCH_PREVIEW)

    for gif_file in sorted(MEDIA_DIR.glob("*.gif")):
        print(f"GIF {gif_file.name}: {gif_file.stat().st_size} bytes")


if __name__ == "__main__":
    main()
