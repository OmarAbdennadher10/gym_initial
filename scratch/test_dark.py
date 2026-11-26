import cv2
import numpy as np

# Load transparent athlete
athlete = cv2.imread(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png", cv2.IMREAD_UNCHANGED)
h, w = athlete.shape[:2]

# Create dark obsidian background (#0A0B0E -> BGR: [14, 11, 10])
dark_bg = np.full((h, w, 3), [14, 11, 10], dtype=np.uint8)

# Alpha blend
alpha = (athlete[:, :, 3] / 255.0)[:, :, np.newaxis]
bgr = athlete[:, :, :3]

composite = (bgr * alpha + dark_bg * (1 - alpha)).astype(np.uint8)
cv2.imwrite(r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\scratch\preview_on_dark.jpg", composite)
print("Saved preview to scratch/preview_on_dark.jpg!")
