import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

corners = np.concatenate([img[:40, :40], img[:40, -40:], img[-40:, :40], img[-40:, -40:]], axis=0)
bg_color = np.median(corners.reshape(-1, 3), axis=0)
color_dist = np.linalg.norm(img.astype(np.float32) - bg_color.astype(np.float32), axis=-1)

# Initialize mask: all probable foreground
mask = np.full((h, w), cv2.GC_PR_FGD, dtype=np.uint8)

# Outside border and pure white is definite background
mask[:30, :] = cv2.GC_BGD
mask[-30:, :] = cv2.GC_BGD
mask[:, :30] = cv2.GC_BGD
mask[:, -30:] = cv2.GC_BGD
mask[color_dist < 6.0] = cv2.GC_BGD

# Center of torso/sports bra is definite foreground (x: 480-550, y: 240-350)
mask[240:350, 480:550] = cv2.GC_FGD

bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

print("Running GrabCut...")
cv2.grabCut(img, mask, None, bgdModel, fgdModel, 5, cv2.GC_INIT_WITH_MASK)

# Foreground is FGD or PR_FGD
fg_mask = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# Filter out any lingering pure white pixels
fg_mask[color_dist < 8.0] = 0

# Keep largest connected component (athlete)
num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(fg_mask, connectivity=8)
if num_labels > 1:
    largest_label = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    runner_mask = (labels == largest_label).astype(np.uint8) * 255
else:
    runner_mask = fg_mask

# Feather edges
alpha = cv2.GaussianBlur(runner_mask, (3, 3), 0)

b, g, r = cv2.split(img)
rgba = cv2.merge([b, g, r, alpha])

cv2.imwrite(out_path, rgba)
print("Success! Non-zero alpha:", np.sum(alpha > 0))
