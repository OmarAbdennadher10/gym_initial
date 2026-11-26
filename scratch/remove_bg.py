import os
import sys
from PIL import Image

input_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
output_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

try:
    from rembg import remove
    print("Using rembg for AI segmentation...")
    with open(input_path, 'rb') as f:
        input_data = f.read()
    output_data = remove(input_data)
    with open(output_path, 'wb') as f:
        f.write(output_data)
    print("Background removed successfully with rembg!")
except Exception as e:
    print("rembg not available or failed:", e)
    print("Using edge-aware floodfill with Pillow...")
    img = Image.open(input_path).convert("RGBA")
    import numpy as np
    # Simple fallback if rembg isn't ready
    data = np.array(img)
    # Background is near pure white: R, G, B all > 240
    white_mask = (data[:, :, 0] > 242) & (data[:, :, 1] > 242) & (data[:, :, 2] > 242)
    # Alpha becomes 0 for background
    data[white_mask, 3] = 0
    res = Image.fromarray(data)
    res.save(output_path, "PNG")
    print("Fallback saved!")
