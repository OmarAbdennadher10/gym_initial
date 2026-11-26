import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def create_preview(shift_x=-42, shadow_type='card_only', theme='dark', output_name='preview.jpg'):
    W, H = 420, 840
    
    # 1. Background
    if theme == 'light':
        # Smooth pastel gradient like reference
        img = np.zeros((H, W, 3), dtype=np.uint8)
        # Top #BCEFF2 (188, 239, 242) -> Mid #D7E1FB (215, 225, 251) -> Bottom #F8FAFC (248, 250, 252)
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
        # Dark obsidian background #0A0B0E (clean, NO radial glow hotspot)
        pil_bg = Image.new('RGB', (W, H), (10, 11, 14))

    draw = ImageDraw.Draw(pil_bg)
    
    # 2. "FIT" and "NESS" text
    # In reference: bold white italic text
    # FIT at top left, NESS at mid-right
    try:
        font_large = ImageFont.truetype("arialbd.ttf", 68)
        font_mid = ImageFont.truetype("arialbd.ttf", 20)
        font_btn = ImageFont.truetype("arialbd.ttf", 15)
    except:
        font_large = font_mid = font_btn = ImageFont.load_default()
        
    text_color = (255, 255, 255)
    draw.text((36, 68), "FIT", fill=text_color, font=font_large)
    draw.text((215, 250), "NESS", fill=text_color, font=font_large)

    # 3. Card specifications
    card_x1 = 20
    card_x2 = W - 20
    card_y1 = 300
    card_y2 = H - 30
    card_radius = 28
    
    # Draw Card
    card_color = (255, 255, 255) if theme == 'light' else (18, 21, 27)
    card_border = (226, 232, 240) if theme == 'light' else (30, 35, 46)
    
    # Card base
    draw.rounded_rectangle([card_x1, card_y1, card_x2, card_y2], radius=card_radius, fill=card_color, outline=card_border, width=1)
    
    # Card Header
    header_color = (15, 23, 42) if theme == 'light' else (255, 255, 255)
    draw.text((W // 2 - 120, card_y1 + 40), "FIND YOUR STRENGTH", fill=header_color, font=font_mid)
    
    # Button
    btn_color = (204, 255, 0) # Electric lime
    btn_y1 = card_y1 + 250
    btn_y2 = btn_y1 + 48
    draw.rounded_rectangle([card_x1 + 20, btn_y1, card_x2 - 20, btn_y2], radius=24, fill=btn_color)
    draw.text((W // 2 - 35, btn_y1 + 16), "Start Now", fill=(0, 0, 0), font=font_btn)

    # 4. Load Athlete image
    athlete_raw = Image.open("public/images/athlete_transparent.png").convert("RGBA")
    # Target height: ~290px
    target_h = 295
    target_w = int(athlete_raw.width * (target_h / athlete_raw.height))
    athlete_resized = athlete_raw.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    # Athlete position
    # Center X + shift_x
    ath_x = (W - target_w) // 2 + shift_x
    ath_y = card_y1 - target_h + 85  # Overlaps the card by ~85px (feet/shoes over card)
    
    # 5. Shadows
    if shadow_type == 'card_only':
        # Shadow exists ONLY behind the athlete where she overlaps the card
        # Create shadow mask of athlete
        shadow_mask = athlete_resized.split()[3]
        # Create black silhouette
        shadow_img = Image.new('RGBA', athlete_resized.size, (0, 0, 0, 255))
        shadow_img.putalpha(shadow_mask)
        # Blur shadow
        blurred_shadow = shadow_img.filter(ImageFilter.GaussianBlur(radius=8))
        
        # We only want the shadow to appear on the card (y >= card_y1)
        # Offset: 8px to right, 4px down (behind character, slightly down)
        shadow_x = ath_x + 8
        shadow_y = ath_y + 4
        
        # Make a layer for shadow clipped to the card
        card_mask = Image.new('L', (W, H), 0)
        card_mask_draw = ImageDraw.Draw(card_mask)
        card_mask_draw.rounded_rectangle([card_x1, card_y1, card_x2, card_y2], radius=card_radius, fill=255)
        
        # Create full shadow layer
        shadow_canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        # Reduce opacity: 0.5 in dark, 0.2 in light
        alpha_mult = 0.55 if theme == 'dark' else 0.25
        # Scale alpha of blurred shadow
        sh_arr = np.array(blurred_shadow)
        sh_arr[:, :, 3] = (sh_arr[:, :, 3] * alpha_mult).astype(np.uint8)
        blurred_shadow = Image.fromarray(sh_arr)
        
        shadow_canvas.paste(blurred_shadow, (shadow_x, shadow_y), blurred_shadow)
        
        # Clip shadow to card
        shadow_canvas.putalpha(Image.composite(shadow_canvas.split()[3], Image.new('L', (W, H), 0), card_mask))
        
        # Paste shadow onto background
        pil_bg.paste(shadow_canvas, (0, 0), shadow_canvas)
        
    elif shadow_type == 'behind_body':
        # Direct shadow BEHIND the character (offset right: 6px, down: 2px, blurred 6px)
        shadow_mask = athlete_resized.split()[3]
        shadow_img = Image.new('RGBA', athlete_resized.size, (0, 0, 0, 255))
        shadow_img.putalpha(shadow_mask)
        blurred_shadow = shadow_img.filter(ImageFilter.GaussianBlur(radius=6))
        
        # Low opacity so no glow around head
        alpha_mult = 0.35 if theme == 'dark' else 0.15
        sh_arr = np.array(blurred_shadow)
        sh_arr[:, :, 3] = (sh_arr[:, :, 3] * alpha_mult).astype(np.uint8)
        blurred_shadow = Image.fromarray(sh_arr)
        
        pil_bg.paste(blurred_shadow, (ath_x + 6, ath_y + 2), blurred_shadow)

    # 6. Paste athlete
    pil_bg.paste(athlete_resized, (ath_x, ath_y), athlete_resized)
    
    pil_bg.save(f"scratch/{output_name}")
    print(f"Saved scratch/{output_name}")

if __name__ == '__main__':
    # Test card_only shadow at shift_x = -38
    create_preview(-38, 'card_only', 'dark', 'var_card_dark_38.jpg')
    create_preview(-38, 'card_only', 'light', 'var_card_light_38.jpg')
    # Test card_only shadow at shift_x = -45
    create_preview(-45, 'card_only', 'dark', 'var_card_dark_45.jpg')
    create_preview(-45, 'card_only', 'light', 'var_card_light_45.jpg')
    # Test behind_body shadow at shift_x = -42
    create_preview(-42, 'behind_body', 'dark', 'var_behind_dark_42.jpg')
    create_preview(-42, 'behind_body', 'light', 'var_behind_light_42.jpg')
