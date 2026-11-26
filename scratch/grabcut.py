import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

# Define bounding box around the athlete with margin
# Athlete is roughly from x: 50 to 800, y: 70 to 950
rect = (50, 70, w - 100, int(h * 0.8))

mask = np.zeros((h, w), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

print("Running GrabCut...")
cv2.grabCut(img, mask, rect, bgdModel, fgdModel, 5, cv2.GC_INIT_WITH_RECT)

# In mask, 0 and 2 are background, 1 and 3 are foreground
fg_mask = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)

# Refine: clean small noise
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)
fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_CLOSE, kernel)

# Smooth edges
alpha = cv2.GaussianBlur(fg_mask, (5, 5), 0)

b, g, r = cv2.split(img)
rgba = cv2.merge([b, g, r, alpha])

cv2.imwrite(out_path, rgba)
print("GrabCut complete! Non-zero alpha count:", np.sum(alpha > 0))
