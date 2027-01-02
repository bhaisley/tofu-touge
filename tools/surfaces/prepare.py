"""Turn CC0 Poly Haven scans into the eight-channel targets the neural codec learns.

    python3 tools/surfaces/prepare.py SCANS WORK [layer ...]

SCANS holds <asset>-{Diffuse,nor_gl,arm}.jpg and <asset>-Displacement.png exactly as
downloaded (see fetch.py). WORK receives one uint8 .npy per mip: rows run bottom to
top, so row 0 is v = 0. Channels: sRGB albedo, tangent normal XY, roughness, ambient
occlusion, height.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
# asset, finest mip in the shared 8192 address space, width of the height high-pass
# (fraction of a tile), and the colour grade already used by the game for this scan.
LAYERS = {
    'asphalt': ('asphalt_04', 0, .06, None),
    'gravel': ('gravel_floor_03', 1, .10, None),
    'forest': ('forrest_ground_01', 1, .12, None),
    'masonry': ('mossy_stone_wall', 1, .5, None),
    'rock': ('rock_face_03', 1, .35, 'haruna-volcanic.webp'),
    'grass': ('leafy_grass', 1, .12, None),
    'concrete': ('concrete_wall_008', 1, .08, None),
}
ART = Path(__file__).resolve().parents[2] / 'dist/assets/art'

def to_linear(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def to_srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)

def halve(a): return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) * .25

def low_pass(h, width):
    """Periodic Gaussian on a reduced copy: the undulation a flat receiver cannot show."""
    n = 256
    small = np.asarray(Image.fromarray(h).resize((n, n), Image.BOX))
    f = np.fft.fftfreq(n)
    kernel = np.exp(-2 * (np.pi * width * n) ** 2 * (f[:, None] ** 2 + f[None] ** 2))
    small = np.fft.ifft2(np.fft.fft2(small) * kernel).real.astype(np.float32)
    wrap = np.pad(small, 4, mode='wrap')
    size = h.shape[0]
    big = Image.fromarray(wrap).resize((size * (n + 8) // n,) * 2, Image.BICUBIC)
    m = 4 * size // n
    return np.asarray(big)[m:m + size, m:m + size]

def grade(albedo, reference):
    """The game tints this scan. Match mean and contrast per channel in the display domain."""
    ref = np.asarray(Image.open(ART / reference).convert('RGB'), np.float32) / 255
    for c in range(3):
        src = albedo[..., c]
        src -= src.mean(); src *= ref[..., c].std() / src[::4, ::4].std(); src += ref[..., c].mean()
    return np.clip(albedo, 0, 1, out=albedo)

def prepare(layer, scans, work):
    asset, finest, width, tint = LAYERS[layer]
    def load(kind, ext='jpg'): return Image.open(scans / f'{asset}-{kind}.{ext}')
    albedo = np.asarray(load('Diffuse').convert('RGB'), np.float32)[::-1] / 255
    if tint: albedo = grade(albedo.copy(), tint)
    normal = np.asarray(load('nor_gl').convert('RGB'), np.float32)[::-1] / 127.5 - 1
    arm = np.asarray(load('arm').convert('RGB'), np.float32)[::-1] / 255
    height = np.asarray(load('Displacement', 'png'))
    height = (height[..., 0] if height.ndim == 3 else height).astype(np.float32)[::-1].copy()
    if width < .5: height -= low_pass(height, width)
    lo, hi = np.percentile(height[::4, ::4], [.5, 99.5])
    height = np.clip((height - lo) / (hi - lo), 0, 1)
    size = albedo.shape[0]
    assert size == 8192 >> finest, (layer, size)
    light = to_linear(albedo); normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    gloss = arm[..., 1] ** 4                                  # GGX alpha squared
    ao = arm[..., 0]
    for mip in range(finest, 8):
        length = np.linalg.norm(normal, axis=2)
        # Relief that no longer fits in a texel still scatters light: move the lost
        # normal length into roughness, so highlights neither sparkle nor sharpen with distance.
        spread = np.minimum(.18, (1 - length) / np.maximum(length, .2))
        rough = (gloss + spread) ** .25
        out = np.empty((size, size, 8), np.uint8)
        out[..., :3] = np.round(255 * to_srgb(light))
        out[..., 3:5] = np.round(127.5 + 127.5 * normal[..., :2] / np.maximum(length, 1e-4)[..., None])
        out[..., 5] = np.round(255 * np.clip(rough, 0, 1))
        out[..., 6] = np.round(255 * ao)
        out[..., 7] = np.round(255 * height)
        np.save(work / f'{layer}-{mip}.npy', out)
        light, normal, gloss, ao, height = (halve(a) for a in (light, normal, gloss, ao, height))
        size //= 2
    print(layer, 'prepared from', asset, flush=True)

if __name__ == '__main__':
    scans, work = Path(sys.argv[1]), Path(sys.argv[2]); work.mkdir(parents=True, exist_ok=True)
    for layer in sys.argv[3:] or LAYERS: prepare(layer, scans, work)
