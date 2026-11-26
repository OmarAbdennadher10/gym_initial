import cv2
import numpy as np

img_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
out_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

img = cv2.imread(img_path)
h, w = img.shape[:2]

# Background is any pixel connected to borders that is light/near-white:
# Let's create an exterior binary mask
mask = np.zeros((h + 2, w + 2), np.uint8)

# FloodFill from all 4 borders with FLOODFILL_FIXED_RANGE
diff = (18, 18, 18)
flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)

for x in range(0, w, 5):
    cv2.floodFill(img, mask, (x, 0), (255, 255, 255), diff, diff, flags)
    cv2.floodFill(img, mask, (x, h - 1), (255, 255, 255), diff, diff, flags)

for y in range(0, h, 5):
    cv2.floodFill(img, mask, (0, y), (255, 255, 255), diff, diff, flags)
    cv2.floodFill(img, mask, (w - 1, y), (255, 255, 255), diff, diff, flags)

# Also flood fill the triangular areas between limbs:
# e.g., between the two legs, between arm and chest, etc.
# We can find components of non-foreground that are white:
bg_mask = (mask[1:-1, 1:-1] == 255)

# Foreground is everything not flooded
fg_mask = (~bg_mask).astype(np.uint8) * 255

# Fill small interior holes
contours, _ = cv2.findContours(fg_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
# Find largest contour which is the athlete
max_c = max(contours, key=cv2.contourArea)

# Mask of athlete's silhouette
silhouette = np.zeros((h, w), np.uint8)
cv2.drawContours(silhouette, [max_c], -1, 255, -1)

# Inside the silhouette, find negative spaces (e.g. between arm and body, between legs)
# Negative spaces are where silhouette == 255 but image is pure white (R > 230, G > 230, B > 230)
interior_white = (silhouette == 255) & (img[:,:,0] > 232) & (img[:,:,1] > 232) & (img[:,:,2] > 232)

# But protect the white leggings:
# The white leggings are in the lower half (y > 450) and have subtle shading (R,G,B not exactly identical)
# Actually, the hole between the arm and torso is around x: 250-450, y: 250-400
# The hole between the two legs is around x: 450-650, y: 600-850
# Let's flood fill interior white holes that don't touch leggings
fg_final = np.where(bg_mask, 0, 255).astype(np.uint8)

# Check if there's any huge white chunk in the negative space between legs:
# Specifically between back leg and front leg: (x: 480-600, y: 600-750)
cv2.floodFill(img, mask, (530, 680), (255, 255, 255), diff, diff, flags)
# And between arm and back: (x: 300, y: 350)
cv2.floodFill(img, mask, (300, 350), (255, 255, 255), diff, diff, flags)

bg_mask_final = (mask[1:-1, 1:-1] == 255)
fg_mask_final = (~bg_mask_final).astype(np.uint8) * 255

# Smooth edges for natural anti-aliasing
alpha = cv2.GaussianBlur(fg_mask_final, (3, 3), 0)

b, g, r = cv2.split(img)
rgba = cv2.merge([b, g, r, alpha])

cv2.imwrite(out_path, rgba)
print("Finished! Non-zero alpha:", np.sum(alpha > 0))
