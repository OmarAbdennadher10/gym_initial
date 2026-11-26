import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
cur_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"
out_path = cur_path

cur = cv2.imread(cur_path, cv2.IMREAD_UNCHANGED)
img = cv2.imread(img_path)
h, w = img.shape[:2]

alpha = cur[:, :, 3].copy()

# The artifact on the right:
# In the original image, all background pixels are very light (R > 230, G > 230, B > 230)
# Flood fill from the right border (w-1, y) to find all exterior white pixels
mask_flood = np.zeros((h + 2, w + 2), np.uint8)

# Flood fill from borders with generous range for studio white
for y in range(0, h, 20):
    for x in [0, w - 1]:
        if np.min(img[y, x]) > 220:
            cv2.floodFill(img, mask_flood, (x, y), 255, (25, 25, 25), (25, 25, 25), flags=4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

for x in range(0, w, 20):
    for y in [0, h - 1]:
        if np.min(img[y, x]) > 220:
            cv2.floodFill(img, mask_flood, (x, y), 255, (25, 25, 25), (25, 25, 25), flags=4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

# Extra seeds specifically on the right side artifact area
for y in range(100, 700, 30):
    for x in range(w - 150, w, 20):
        if np.min(img[y, x]) > 235:
            cv2.floodFill(img, mask_flood, (x, y), 255, (15, 15, 15), (15, 15, 15), flags=4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

exterior_bg = (mask_flood[1:-1, 1:-1] == 255)

# Alpha is 0 wherever exterior_bg is True
alpha[exterior_bg] = 0

# Clean up any lingering isolated tiny pixels
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
alpha = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, kernel)

# Ensure interior of athlete is completely solid (no holes in leggings)
# Fill holes in the athlete mask
thresh = (alpha > 128).astype(np.uint8) * 255
cnts, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
solid_mask = np.zeros((h, w), np.uint8)
cv2.drawContours(solid_mask, cnts, -1, 255, -1)

# Inside the negative space between arm and torso (x: 250 to 450, y: 250 to 400):
# If it was marked as exterior_bg, keep it 0
solid_mask[exterior_bg] = 0

# Soften outer edge
alpha_smooth = cv2.GaussianBlur(solid_mask, (3, 3), 0)

b, g, r = cv2.split(img)
result = cv2.merge([b, g, r, alpha_smooth])

cv2.imwrite(out_path, result)
print("Updated! Non-zero alpha:", np.sum(alpha_smooth > 0))
