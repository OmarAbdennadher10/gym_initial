import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_chromakey_white_1791472321441.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
h_chan, s_chan, v_chan = cv2.split(hsv)
b, g, r = cv2.split(img.astype(np.float32))

# Real green screen:
# R is low (< 70), B is low (< 70), G is high (> 120)
# and in HSV: S is high (> 80), H is green (32 to 88)
is_green = (g > 100) & (r < 75) & (b < 75) & (g > r + 40) & (g > b + 40)
is_green_hsv = (h_chan >= 32) & (h_chan <= 88) & (s_chan > 70) & (r < 80) & (b < 80)

bg_mask = is_green | is_green_hsv

# Foreground
fg_mask = (~bg_mask).astype(np.uint8) * 255

# Fill small interior holes if any
contours, hierarchy = cv2.findContours(fg_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
for i in range(len(contours)):
    if hierarchy[0][i][3] != -1: # interior hole
        area = cv2.contourArea(contours[i])
        if area < 1200:
            cv2.drawContours(fg_mask, contours, i, 255, -1)

# Feather edges
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

# Green spill suppression:
# Only suppress green if green is higher than both red and blue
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
print("Thigh fix complete! Alpha non-zero:", np.sum(alpha > 128))
