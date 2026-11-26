import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_chromakey_white_1791472321441.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

# Convert to HSV for robust chroma keying
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

# Green screen range: Hue 35 to 85, Saturation > 50, Value > 50
lower_green = np.array([35, 45, 45])
upper_green = np.array([85, 255, 255])

# Mask where pixel is green screen
green_mask = cv2.inRange(hsv, lower_green, upper_green)

# Also check RGB: green significantly exceeds red and blue
b, g, r = cv2.split(img.astype(np.float32))
green_dominant = (g > r + 15) & (g > b + 15) & (g > 60)
bg_mask = (green_mask > 0) | green_dominant

# Foreground is inverse
fg_mask = (~bg_mask).astype(np.uint8) * 255

# Morphological clean up of any microscopic noise
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)
fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_CLOSE, kernel)

# Antialias alpha edge with subtle Gaussian blur
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

# Green spill suppression: on edge pixels where green might have reflected onto hair
edge = (alpha > 0) & (alpha < 250)
b_clean = b.copy()
g_clean = g.copy()
r_clean = r.copy()
# Where green exceeds max(r, b), reduce green to average of r and b
spill = (g_clean > np.maximum(r_clean, b_clean)) & (alpha > 0)
g_clean[spill] = (r_clean[spill] + b_clean[spill]) / 2.0

result = cv2.merge([b_clean.astype(np.uint8), g_clean.astype(np.uint8), r_clean.astype(np.uint8), alpha])

cv2.imwrite(out_path, result)
print("Chroma key extraction complete! Total athlete pixels:", np.sum(alpha > 128))
