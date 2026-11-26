import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_chromakey_white_1791472321441.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]
b, g, r = cv2.split(img.astype(np.float32))

# Real green screen detection:
# Green is strictly higher than Red and Blue, AND Green is genuine green
is_bg = (g > r + 22) & (g > b + 22) & (g > 70)
fg_mask = (~is_bg).astype(np.uint8) * 255

# Antialias edge
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

# Green spill suppression on edges
spill = (g > np.maximum(r, b)) & (alpha > 0)
g_clean = g.copy()
g_clean[spill] = (r[spill] + b[spill]) / 2.0

result = cv2.merge([b.astype(np.uint8), g_clean.astype(np.uint8), r.astype(np.uint8), alpha])
cv2.imwrite(out_path, result)

# Create dark composite to verify
dark_bg = np.full((h, w, 3), [14, 11, 10], dtype=np.uint8)
a_norm = (alpha / 255.0)[:, :, np.newaxis]
comp = (result[:, :, :3] * a_norm + dark_bg * (1 - a_norm)).astype(np.uint8)
cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\scratch\preview_on_dark.jpg", comp)
print("No morph run complete!")
