import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_chromakey_white_1791472321441.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

# HSV Chroma Key
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
h_chan, s_chan, v_chan = cv2.split(hsv)

# Green screen has high saturation (s > 50) and green hue (35 <= h <= 85)
# In RGB: Green is high, Red and Blue are low (r < 110, b < 110)
b, g, r = cv2.split(img.astype(np.float32))

is_green_hsv = (h_chan >= 32) & (h_chan <= 88) & (s_chan > 45) & (v_chan > 40)
is_green_rgb = (g > 100) & (r < 120) & (b < 120) & (g > r + 30) & (g > b + 30)

bg_mask = is_green_hsv | is_green_rgb

# Foreground is inverse
fg_mask = (~bg_mask).astype(np.uint8) * 255

# Fill any tiny holes inside the foreground
contours, hierarchy = cv2.findContours(fg_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
for i in range(len(contours)):
    # If it's an internal hole of small size (< 500 px), fill it
    if hierarchy[0][i][3] != -1: # has a parent (it's a hole)
        area = cv2.contourArea(contours[i])
        if area < 800:
            cv2.drawContours(fg_mask, contours, i, 255, -1)

# Smooth edges for photorealistic alpha
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

# Green spill suppression on edges
spill = (g > np.maximum(r, b)) & (alpha > 0)
g_clean = g.copy()
g_clean[spill] = (r[spill] + b[spill]) / 2.0

result = cv2.merge([b.astype(np.uint8), g_clean.astype(np.uint8), r.astype(np.uint8), alpha])

cv2.imwrite(out_path, result)
print("Perfect extraction saved! Total alpha pixels:", np.sum(alpha > 128))

# Also create dark composite to verify
dark_bg = np.full((h, w, 3), [14, 11, 10], dtype=np.uint8)
a_norm = (alpha / 255.0)[:, :, np.newaxis]
comp = (result[:, :, :3] * a_norm + dark_bg * (1 - a_norm)).astype(np.uint8)
cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\scratch\preview_on_dark.jpg", comp)
print("Dark preview saved!")
