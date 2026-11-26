import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

mask = np.zeros((h + 2, w + 2), np.uint8)
diff = (18, 18, 18)

seeds = [
    (0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
    (w // 2, 0), (w // 4, 0), (3 * w // 4, 0),
    (0, h // 4), (0, h // 2), (0, 3 * h // 4),
    (w - 1, h // 4), (w - 1, h // 2), (w - 1, 3 * h // 4),
    (w // 4, h - 1), (w // 2, h - 1), (3 * w // 4, h - 1)
]

for pt in seeds:
    cv2.floodFill(img, mask, pt, (255, 255, 255), diff, diff, flags=8 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))

bg_mask = (mask[1:-1, 1:-1] == 255)
fg_mask = (~bg_mask).astype(np.uint8) * 255

# Smooth / feather edge slightly
alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

b, g, r = cv2.split(img)
rgba = cv2.merge([b, g, r, alpha])

cv2.imwrite(out_path, rgba)
print("Success! Dimensions:", w, h)
