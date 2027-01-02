"""Write the always-resident images beside each neural texture.

    python3 tools/surfaces/tails.py WORK dist/assets/surfaces

albedo.webp   512 px, sRGB               surface.webp  512 px, normal XY + roughness
relief.webp   1024 px, height (R) + ambient occlusion (G); this one is marched
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
work, out = Path(sys.argv[1]), Path(sys.argv[2]); total = 0
for first in sorted(work.glob('*-4.npy')):
    layer = first.stem[:-2]; d = out; d.mkdir(parents=True, exist_ok=True)
    a = np.load(first)[::-1]; b = np.load(work / f'{layer}-3.npy')[::-1]
    relief = np.stack([b[..., 7], b[..., 6], b[..., 7]], 2)
    for name, px, q in (('albedo', a[..., :3], 86), ('surface', a[..., 3:6], 88), ('relief', relief, 80)):
        f = d / f'{layer}-{name}.webp'; Image.fromarray(px.copy()).save(f, quality=q, method=6); total += f.stat().st_size
        print(f.name, f.stat().st_size // 1024, 'KiB')
print('total', total // 1024, 'KiB')
