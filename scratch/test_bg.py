from PIL import Image
import numpy as np

img = Image.open(r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg")
arr = np.array(img)
print("Shape:", arr.shape)
print("Top left pixel:", arr[0, 0])
print("Top right pixel:", arr[0, -1])
print("Bottom left pixel:", arr[-1, 0])
print("Bottom right pixel:", arr[-1, -1])
print("Min/Max in border 10px:")
border = np.concatenate([arr[:10, :, :], arr[-10:, :, :], arr[:, :10, :], arr[:, -10:, :]], axis=None)
print("Border min:", border.min(), "max:", border.max(), "mean:", border.mean())
