"""Decode a crop of a .ntc file on the CPU exactly as the shader does and set it beside the scan.

    python3 tools/surfaces/inspect.py WORK file.ntc out.png [mip x y size]
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

def load(path):
    raw = Path(path).read_bytes(); assert raw[:4] == b'NTC1'
    n, = struct.unpack_from('<I', raw, 4); head = json.loads(raw[8:8 + n]); at = 8 + n; layers = []
    for cols, rows in ((head['inputs'], head['hidden']), (head['hidden'],) * 2, (head['hidden'], 8)):
        w = np.frombuffer(raw, '<f2', rows * cols, at).reshape(rows, cols).astype(np.float32); at += 2 * rows * cols
        layers.append((w, np.frombuffer(raw, '<f2', rows, at).astype(np.float32))); at += 2 * rows
    data = np.frombuffer(gzip.decompress(raw[at:]), '<u2'); grids = []; at = 0
    for size, channels in (head['fine'], head['coarse']):
        parts = []
        for _ in range(channels // 4):
            p = data[at:at + size * size].reshape(size, size); at += size * size
            parts.append(np.stack([p >> 12, p >> 8 & 15, p >> 4 & 15, p & 15], -1) / 15)
        grids.append(np.concatenate(parts, -1).astype(np.float32))
    return head, layers, grids

def decode(codec, mip, x, y):
    head, layers, (fine, coarse) = codec; n, m = len(fine), len(coarse)
    scale = n / (8192 >> mip); fx, fy = (x + .5) * scale - .5, (y + .5) * scale - .5
    ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int); a, b = fx - ix, fy - iy
    cx, cy = (fx + .5) / 2 - .5, (fy + .5) / 2 - .5
    jx, jy = np.floor(cx).astype(int), np.floor(cy).astype(int); c, d = (cx - jx)[..., None], (cy - jy)[..., None]
    low = sum(coarse[(jy + j) % m, (jx + i) % m] * (c if i else 1 - c) * (d if j else 1 - d) for j in (0, 1) for i in (0, 1))
    level = np.zeros((*x.shape, 4)); level[..., mip - head['finest']] = 1
    h = np.concatenate([*(fine[(iy + j) % n, (ix + i) % n] for j in (0, 1) for i in (0, 1)), low,
        np.stack([a, b, np.sin(2 * np.pi * a) * .5, np.sin(2 * np.pi * b) * .5], -1), level], -1).astype(np.float32)
    act = lambda v: v * np.clip(v * .25 + .5, 0, 1)
    h = act(h @ layers[0][0].T + layers[0][1]); h = act(h @ layers[1][0].T + layers[1][1])
    return np.clip(h @ layers[2][0].T + layers[2][1], 0, 1)

if __name__ == '__main__':
    work, path, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    codec = load(path); head = codec[0]; mip, x0, y0, s = [int(v) for v in sys.argv[4:8]] or [head['finest'], 700, 900, 300]
    source = np.load(work / f"{head['layer']}-{mip}.npy", mmap_mode='r'); size = len(source)
    y, x = np.mgrid[y0:y0 + s, x0:x0 + s]
    want, got = source[y % size, x % size].astype(np.float32) / 255, decode(codec, mip, x, y)
    def show(v):
        nz = np.sqrt(np.clip(1 - ((v[..., 3:5] * 2 - 1) ** 2).sum(-1, keepdims=True), 0, 1)) * .5 + .5
        return np.concatenate([v[..., :3], np.concatenate([v[..., 3:5], nz], -1), np.stack([v[..., 5], v[..., 6], v[..., 7]], -1)], 1)
    print(head['layer'], 'mip', mip, 'PSNR', [round(float(-10 * np.log10(((want - got)[..., k] ** 2).mean() + 1e-9)), 1) for k in range(8)])
    Image.fromarray((np.concatenate([show(want), show(got)], 0)[::-1] * 255).round().astype(np.uint8)).save(out)
