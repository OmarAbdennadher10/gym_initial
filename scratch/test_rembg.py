import os
import urllib.request
from rembg import remove
from PIL import Image

input_path = r"C:\Users\dusty\.gemini\antigravity-ide\brain\bdad0b8e-3cac-4205-8327-566a4b927361\athlete_realistic_white_1791471494665.jpg"
output_path = r"c:\Users\dusty\Desktop\FlutterApp\gymagine_web\public\images\athlete_transparent.png"

print("Reading input image...")
img = Image.open(input_path)
print("Running rembg...")
res = remove(img)
res.save(output_path, "PNG")
print("rembg finished successfully!")
