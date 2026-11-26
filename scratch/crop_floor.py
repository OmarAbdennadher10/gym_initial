import cv2
import numpy as np

img = cv2.imread(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png", cv2.IMREAD_UNCHANGED)
h, w = img.shape[:2]

# Remove floor shadow below the bottom of the left shoe (y > 1075)
img[1076:, :, 3] = 0

# Remove floor shadow between the two legs in the lower area (y > 800, x > 230)
# Check where the front shoe is: x: 600..790, y: 670..765
# Below the front shoe (y > 775, x > 230) there should be no pixels except background!
img[775:, 230:, 3] = 0

# Also clean any tiny lingering pixels on the left margin (x < 70)
img[:, :70, 3] = 0

# Remove any isolated floating pixels using connected components
alpha = img[:, :, 3]
num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(alpha, connectivity=8)
# Keep only component with largest area (the athlete)
largest_label = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
alpha_clean = np.where(labels == largest_label, alpha, 0).astype(np.uint8)

img[:, :, 3] = alpha_clean

cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png", img)

# Create dark composite to verify
dark_bg = np.full((h, w, 3), [14, 11, 10], dtype=np.uint8)
a_norm = (alpha_clean / 255.0)[:, :, np.newaxis]
comp = (img[:, :, :3] * a_norm + dark_bg * (1 - a_norm)).astype(np.uint8)
cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\scratch\preview_on_dark.jpg", comp)
print("Floor cleaned! Non-zero alpha:", np.sum(alpha_clean > 128))
