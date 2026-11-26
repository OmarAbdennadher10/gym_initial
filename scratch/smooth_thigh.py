import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_chromakey_white_1791472321441.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]
b, g, r = cv2.split(img.astype(np.float32))

is_bg = (g > r + 18) & (g > b + 18) & (g > 60)
fg_mask = (~is_bg).astype(np.uint8) * 255

# Fill the green shadow notch on the inner rear thigh:
# In the region x: 390..480, y: 530..620:
# The runner's rear leg is solid white. Any green shadow inside that region belongs to the white leggings!
# Define a polygon for the inner thigh area that connects smoothly:
pts = np.array([[380, 520], [470, 530], [450, 600], [360, 640]], np.int32)
# Inside this quad, fill fg_mask so the leg contour is completely solid and smooth
cv2.fillPoly(fg_mask, [pts], 255)

# Also fix the color inside that filled quad: replace green spill with realistic white legging color (~[235, 230, 230])
mask_notch = np.zeros((h, w), np.uint8)
cv2.fillPoly(mask_notch, [pts], 255)
notch_pixels = (mask_notch == 255) & is_bg

# Antialias alpha
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

# Green spill suppression on edges
spill = (g > np.maximum(r, b)) & (alpha > 0)
g_clean = g.copy()
g_clean[spill] = (r[spill] + b[spill]) / 2.0

# Set notch pixels to white legging shading
b_clean = b.copy()
r_clean = r.copy()
b_clean[notch_pixels] = 230
g_clean[notch_pixels] = 230
r_clean[notch_pixels] = 232

result = cv2.merge([b_clean.astype(np.uint8), g_clean.astype(np.uint8), r_clean.astype(np.uint8), alpha])
cv2.imwrite(out_path, result)

# Create dark composite to verify
dark_bg = np.full((h, w, 3), [14, 11, 10], dtype=np.uint8)
a_norm = (alpha / 255.0)[:, :, np.newaxis]
comp = (result[:, :, :3] * a_norm + dark_bg * (1 - a_norm)).astype(np.uint8)
cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\scratch\preview_on_dark.jpg", comp)
print("Smooth thigh complete!")
