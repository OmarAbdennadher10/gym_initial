import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

# Compute background color from corners
corners = np.concatenate([img[:30, :30], img[:30, -30:], img[-30:, :30], img[-30:, -30:]], axis=0)
bg_color = np.median(corners.reshape(-1, 3), axis=0)
print("BG Color median:", bg_color)

# Color distance from pure background
color_dist = np.linalg.norm(img.astype(np.float32) - bg_color.astype(np.float32), axis=-1)

# Flood fill from all perimeter pixels that are close to bg_color
mask_flood = np.zeros((h + 2, w + 2), np.uint8)
# Threshold for flood fill: strict so it only flows through genuine background
for x in range(0, w, 20):
    if color_dist[0, x] < 12:
        cv2.floodFill(img, mask_flood, (x, 0), (255, 255, 255), (10, 10, 10), (10, 10, 10), flags=8 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    if color_dist[h - 1, x] < 12:
        cv2.floodFill(img, mask_flood, (x, h - 1), (255, 255, 255), (10, 10, 10), (10, 10, 10), flags=8 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

for y in range(0, h, 20):
    if color_dist[y, 0] < 12:
        cv2.floodFill(img, mask_flood, (0, y), (255, 255, 255), (10, 10, 10), (10, 10, 10), flags=8 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    if color_dist[y, w - 1] < 12:
        cv2.floodFill(img, mask_flood, (w - 1, y), (255, 255, 255), (10, 10, 10), (10, 10, 10), flags=8 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

is_exterior_bg = (mask_flood[1:-1, 1:-1] == 255)

# Also any pixel where color_dist < 6 is background
is_pure_bg = color_dist < 8.0

# Definite foreground is where color_dist > 25 AND not in exterior flood
fg_mask = (~is_exterior_bg) & (~is_pure_bg)

# Clean tiny holes inside foreground (morphology)
fg_uint = fg_mask.astype(np.uint8) * 255
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
fg_uint = cv2.morphologyEx(fg_uint, cv2.MORPH_CLOSE, kernel)

# Antialias alpha
alpha = cv2.GaussianBlur(fg_uint, (3, 3), 0)

b, g, r = cv2.split(img)
rgba = cv2.merge([b, g, r, alpha])

cv2.imwrite(out_path, rgba)
print("Finished perfect cutout! Non-zero alpha:", np.sum(alpha > 0))
