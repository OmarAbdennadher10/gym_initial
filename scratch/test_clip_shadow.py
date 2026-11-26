import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def render_html_equivalent(shift_x=-40, shadow_dx=6, shadow_dy=2, clip_top_percent=0.62, theme='dark'):
    W, H = 420, 840
    
    if theme == 'light':
        img = np.zeros((H, W, 3), dtype=np.uint8)
        for y in range(H):
            ratio = y / H
            if ratio < 0.4:
                r1, g1, b1 = 188, 239, 242
                r2, g2, b2 = 215, 225, 251
                t = ratio / 0.4
            else:
                r1, g1, b1 = 215, 225, 251
                r2, g2, b2 = 248, 250, 252
                t = (ratio - 0.4) / 0.6
            r = int(r1 + (r2 - r1) * t)
            g = int(g1 + (g2 - g1) * t)
            b = int(b1 + (b2 - b1) * t)
            img[y, :] = [r, g, b]
        pil_bg = Image.fromarray(img)
    else:
        # Pure obsidian #0A0B0E, zero radial glow
        pil_bg = Image.new('RGB', (W, H), (10, 11, 14))

    draw = ImageDraw.Draw(pil_bg)
    
    try:
        font_large = ImageFont.truetype("arialbd.ttf", 68)
        font_mid = ImageFont.truetype("arialbd.ttf", 20)
        font_btn = ImageFont.truetype("arialbd.ttf", 15)
    except:
        font_large = font_mid = font_btn = ImageFont.load_default()
        
    draw.text((36, 68), "FIT", fill=(255, 255, 255), font=font_large)
    draw.text((215, 250), "NESS", fill=(255, 255, 255), font=font_large)

    card_x1 = 20
    card_x2 = W - 20
    card_y1 = 300
    card_y2 = H - 30
    card_radius = 28
    
    card_color = (255, 255, 255) if theme == 'light' else (18, 21, 27)
    card_border = (226, 232, 240) if theme == 'light' else (30, 35, 46)
    
    # Draw Card
    draw.rounded_rectangle([card_x1, card_y1, card_x2, card_y2], radius=card_radius, fill=card_color, outline=card_border, width=1)
    
    # Card Header
    header_color = (15, 23, 42) if theme == 'light' else (255, 255, 255)
    draw.text((W // 2 - 120, card_y1 + 40), "FIND YOUR STRENGTH", fill=header_color, font=font_mid)
    
    # Athlete
    athlete_raw = Image.open("public/images/athlete_transparent.png").convert("RGBA")
    target_h = 295
    target_w = int(athlete_raw.width * (target_h / athlete_raw.height))
    athlete_resized = athlete_raw.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    ath_x = (W - target_w) // 2 + shift_x
    ath_y = card_y1 - target_h + 85  # ~85px overlaps card

    # SHADOW with clip_top
    # 1. Silhouette
    alpha = np.array(athlete_resized.split()[3])
    # Clip top portion
    clip_y = int(target_h * clip_top_percent)
    alpha[:clip_y, :] = 0
    
    # Smooth transition near clip line (5px)
    for i in range(10):
        y_line = clip_y + i
        if y_line < target_h:
            alpha[y_line, :] = (alpha[y_line, :] * (i / 10.0)).astype(np.uint8)

    shadow_mask = Image.fromarray(alpha)
    shadow_img = Image.new('RGBA', athlete_resized.size, (0, 0, 0, 255))
    shadow_img.putalpha(shadow_mask)
    
    # Blur
    blurred_shadow = shadow_img.filter(ImageFilter.GaussianBlur(radius=6))
    
    # Opacity
    alpha_mult = 0.5 if theme == 'dark' else 0.2
    sh_arr = np.array(blurred_shadow)
    sh_arr[:, :, 3] = (sh_arr[:, :, 3] * alpha_mult).astype(np.uint8)
    blurred_shadow = Image.fromarray(sh_arr)
    
    # Paste shadow BEHIND athlete
    # dx=6, dy=2 means slightly to the right, almost no downward drop
    pil_bg.paste(blurred_shadow, (ath_x + shadow_dx, ath_y + shadow_dy), blurred_shadow)
    
    # Paste Athlete on top
    pil_bg.paste(athlete_resized, (ath_x, ath_y), athlete_resized)

    # Button
    btn_color = (204, 255, 0)
    btn_y1 = card_y1 + 250
    btn_y2 = btn_y1 + 48
    draw.rounded_rectangle([card_x1 + 20, btn_y1, card_x2 - 20, btn_y2], radius=24, fill=btn_color)
    draw.text((W // 2 - 35, btn_y1 + 16), "Start Now", fill=(0, 0, 0), font=font_btn)

    pil_bg.save(f"scratch/sim_{theme}.jpg")
    print(f"Saved scratch/sim_{theme}.jpg")

if __name__ == '__main__':
    render_html_equivalent(shift_x=-42, shadow_dx=6, shadow_dy=2, clip_top_percent=0.62, theme='dark')
    render_html_equivalent(shift_x=-42, shadow_dx=6, shadow_dy=2, clip_top_percent=0.62, theme='light')
