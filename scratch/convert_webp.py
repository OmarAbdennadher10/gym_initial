from PIL import Image
import os

images_to_convert = [
    ('public/images/athlete_login_3d.jpg', 'public/images/athlete_login_3d.webp', 82),
    ('public/images/athlete_portrait_3d.jpg', 'public/images/athlete_portrait_3d.webp', 82),
    ('public/images/athlete_runner_3d.jpg', 'public/images/athlete_runner_3d.webp', 82),
    ('public/images/athlete_transparent.png', 'public/images/athlete_transparent.webp', 85),
    ('public/logo.png', 'public/logo.webp', 90)
]

total_orig = 0
total_webp = 0

print(f"{'Original File':<42} {'Orig (KB)':>10} {'WebP (KB)':>10} {'Savings':>10}")
print('-' * 76)

for orig, target, quality in images_to_convert:
    if os.path.exists(orig):
        img = Image.open(orig)
        orig_size = os.path.getsize(orig)
        
        # Save as webp
        img.save(target, 'WEBP', quality=quality, method=6)
            
        webp_size = os.path.getsize(target)
        savings = (1 - webp_size / orig_size) * 100
        total_orig += orig_size
        total_webp += webp_size
        print(f"{orig:<42} {orig_size/1024:>9.1f}K {webp_size/1024:>9.1f}K {savings:>9.1f}%")

total_savings = (1 - total_webp / total_orig) * 100
print('-' * 76)
print(f"{'TOTAL':<42} {total_orig/1024:>9.1f}K {total_webp/1024:>9.1f}K {total_savings:>9.1f}%")
