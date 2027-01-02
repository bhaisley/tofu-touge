"""Random-access neural texture codec.

    python3 tools/surfaces/train.py WORK OUT layer [--steps 6000] [--threads 2]

Each material is a pair of 4-bit latent grids and a small decoder shared by its finest
mips. Any texel of any of those mips decodes on its own from five latent reads, which
is what lets the game transcode single 136-pixel pages on the GPU. Quantization is part
of training (straight-through rounding), so the shader sees exactly what was optimized.

OUT/<layer>.ntc: 'NTC1', a little-endian uint32 header length, JSON, float16 weights,
then gzip'd RGBA4 texels (little-endian uint16, channel 0 in the top nibble): channels
0-3 of the fine grid, channels 4-7, then the same for the coarse grid. Rows start at v = 0.
"""
import argparse, gzip, json, struct, time
from pathlib import Path
import numpy as np
import torch

TAIL = 4          # mips 4 and up (512 px) ship as ordinary images
HIDDEN = 32
WEIGHT = torch.tensor([1., 1., 1., 1., 1., .6, .5, .8])

def activation(x): return x * torch.clamp(x * .25 + .5, 0, 1)
def quantize(x):
    x = torch.clamp(x, 0, 1)
    return x + (torch.round(x * 15) / 15 - x).detach()

class Codec(torch.nn.Module):
    def __init__(self, mips, finest, fine_channels, coarse_channels, ratio=4):
        super().__init__()
        self.finest, self.levels = finest, TAIL - finest
        self.fine_size = (8192 >> finest) // ratio; self.coarse_size = self.fine_size // 2
        def start(mip, channels):
            # Principal components of the matching mip: already a good reconstruction.
            x = torch.from_numpy(mips[mip].reshape(-1, 8).astype(np.float32)) / 255
            x = (x - x.mean(0)) * WEIGHT.sqrt()
            _, _, v = torch.linalg.svd(x[::97], full_matrices=False)
            y = x @ v[:channels].T
            return torch.nn.Parameter((y / (6 * y.std(0) + 1e-6) + .5).clamp(.02, .98))
        self.fine = start(finest + int(np.log2(ratio)), fine_channels)
        self.coarse = start(finest + int(np.log2(ratio)) + 1, coarse_channels)
        self.inputs = 4 * fine_channels + coarse_channels + 4 + 4
        self.net = torch.nn.ModuleList([torch.nn.Linear(self.inputs, HIDDEN), torch.nn.Linear(HIDDEN, HIDDEN), torch.nn.Linear(HIDDEN, 8)])

    def address(self, mip, x, y):
        """Everything the fragment shader computes from an integer texel address."""
        scale = self.fine_size / (8192 >> mip)
        fx, fy = (x + .5) * scale - .5, (y + .5) * scale - .5
        ix, iy = torch.floor(fx), torch.floor(fy); a, b = fx - ix, fy - iy
        cx, cy = (fx + .5) / 2 - .5, (fy + .5) / 2 - .5
        jx, jy = torch.floor(cx), torch.floor(cy); c, d = (cx - jx)[:, None], (cy - jy)[:, None]
        level = torch.zeros(len(x), 4); level[:, mip - self.finest] = 1
        tau = 2 * np.pi
        place = torch.stack([a, b, torch.sin(tau * a) * .5, torch.sin(tau * b) * .5], 1)
        mix = ((1 - c) * (1 - d), c * (1 - d), (1 - c) * d, c * d)
        return (ix.long(), iy.long()), (jx.long(), jy.long()), mix, torch.cat([place, level], 1)

    def decode(self, fine, coarse, corner, lo, mix, extra):
        low = sum(quantize(coarse[i]) * k for i, k in zip(lo, mix))
        h = torch.cat([*(quantize(fine[i]) for i in corner), low, extra], 1)
        h = activation(self.net[0](h)); h = activation(self.net[1](h))
        return self.net[2](h)

    def forward(self, mip, x, y):
        f, c, mix, extra = self.address(mip, x, y)
        at = lambda p, n: [((p[1] + j) % n) * n + (p[0] + i) % n for j in (0, 1) for i in (0, 1)]
        return self.decode(self.fine, self.coarse, at(f, self.fine_size), at(c, self.coarse_size), mix, extra)

    def crops(self, mip, count, side):
        """Random square crops, with the few latents they touch gathered into dense windows."""
        size = 8192 >> mip
        ox, oy = torch.randint(size, (count, 1, 1)), torch.randint(size, (count, 1, 1))
        r = torch.arange(side)
        x = (ox + r[None, None]).expand(count, side, side).reshape(-1); y = (oy + r[None, :, None]).expand(count, side, side).reshape(-1)
        f, c, mix, extra = self.address(mip, x, y)
        batch = torch.arange(count).repeat_interleave(side * side)
        def window(p, n):
            px, py = p[0].view(count, -1), p[1].view(count, -1)
            x0, y0 = px.amin(1), py.amin(1); w = int(max((px.amax(1) - x0).max(), (py.amax(1) - y0).max())) + 2
            k = torch.arange(w)
            which = (((y0[:, None, None] + k[None, :, None]) % n) * n + (x0[:, None, None] + k[None, None]) % n).reshape(-1)
            lx, ly = p[0] - x0[batch], p[1] - y0[batch]
            return which, [batch * w * w + (ly + j) * w + lx + i for j in (0, 1) for i in (0, 1)]
        fi, fl = window(f, self.fine_size); ci, cl = window(c, self.coarse_size)
        return (x % size) + (y % size) * size, fi, fl, ci, cl, mix, extra

class LazyAdam:
    """Adam on the touched rows only. A step costs the crop, not the whole grid."""
    def __init__(self, table): self.p = table.data; self.m = torch.zeros_like(self.p); self.v = torch.zeros_like(self.p)
    def step(self, rows, grad, rate):
        m = self.m[rows].lerp_(grad, .1); v = self.v[rows].lerp_(grad * grad, .01)
        self.m[rows] = m; self.v[rows] = v
        self.p[rows] = (self.p[rows] - rate * m / (v.sqrt() + 1e-7)).clamp_(0, 1)

def psnr(mse): return -10 * np.log10(max(float(mse), 1e-9))

def main():
    p = argparse.ArgumentParser()
    p.add_argument('work', type=Path); p.add_argument('out', type=Path); p.add_argument('layer')
    p.add_argument('--steps', type=int, default=6000); p.add_argument('--batch', type=int, default=32768)
    p.add_argument('--threads', type=int, default=2); p.add_argument('--fine', type=int, default=8); p.add_argument('--coarse', type=int, default=8)
    p.add_argument('--ratio', type=int, default=4, help='texels per fine latent along each axis')
    o = p.parse_args(); torch.set_num_threads(o.threads); torch.manual_seed(7)
    files = sorted(o.work.glob(f'{o.layer}-?.npy')); finest = int(files[0].stem[-1])
    mips = {m: np.load(o.work / f'{o.layer}-{m}.npy') for m in range(finest, TAIL + 2)}
    flat = {m: torch.from_numpy(v.reshape(-1, 8)) for m, v in mips.items() if m < TAIL}
    net = Codec(mips, finest, o.fine, o.coarse, o.ratio)
    opt = torch.optim.Adam(net.net.parameters(), lr=.004, betas=(.9, .99))
    rate = lambda i: min(1, i / 200) * (.02 + .98 * .5 * (1 + np.cos(np.pi * min(1, i / o.steps))))
    plan = torch.optim.lr_scheduler.LambdaLR(opt, rate); tables = LazyAdam(net.fine), LazyAdam(net.coarse)
    share = np.array([.58, .24, .11, .07][:net.levels]); share /= share.sum(); t0 = time.time(); side = 32
    for step in range(o.steps):
        opt.zero_grad(set_to_none=True); total = 0; used = []
        for k, part in enumerate(share):
            mip = finest + k
            at, fi, fl, ci, cl, mix, extra = net.crops(mip, max(1, int(o.batch * part / side ** 2)), side)
            fine = net.fine.data[fi].requires_grad_(); coarse = net.coarse.data[ci].requires_grad_()
            got = net.decode(fine, coarse, fl, cl, mix, extra)
            total = total + (((got - flat[mip][at].float() / 255) ** 2) * WEIGHT).mean() * part
            used.append((fi, fine, ci, coarse))
        total.backward(); opt.step(); plan.step(); lr = .012 * rate(step)
        for fi, fine, ci, coarse in used: tables[0].step(fi, fine.grad, lr); tables[1].step(ci, coarse.grad, lr)
        if step % 500 == 0: print(o.layer, step, f'{psnr(total.item()):.2f} dB', f'{time.time() - t0:.0f}s', flush=True)
    # Measure the final, fully quantized decode on texels never chosen by hand.
    scores = {}
    with torch.no_grad():
        for mip in flat:
            size = 8192 >> mip; n = 400000
            x, y = torch.randint(size, (n,)), torch.randint(size, (n,))
            got = (net(mip, x, y).clamp(0, 1) * 255).round() / 255
            e = ((got - flat[mip][y * size + x].float() / 255) ** 2).mean(0)
            scores[str(mip)] = {k: round(psnr(v), 2) for k, v in dict(albedo=e[:3].mean(), normal=e[3:5].mean(), roughness=e[5], occlusion=e[6], height=e[7]).items()}
        grids = [torch.round(g.clamp(0, 1) * 15).to(torch.int32).numpy() for g in (net.fine, net.coarse)]
    weights = np.concatenate([np.concatenate([l.weight.detach().numpy().ravel(), l.bias.detach().numpy()]) for l in net.net]).astype('<f2')
    packed = b''.join((g[:, k] << 12 | g[:, k + 1] << 8 | g[:, k + 2] << 4 | g[:, k + 3]).astype('<u2').tobytes()
        for g in grids for k in range(0, g.shape[1], 4))
    body = gzip.compress(packed, 9, mtime=0)
    texels = sum((8192 >> m) ** 2 for m in flat)
    header = dict(layer=o.layer, finest=finest, tail=TAIL, hidden=HIDDEN, inputs=net.inputs,
        fine=[net.fine_size, o.fine], coarse=[net.coarse_size, o.coarse], psnr=scores,
        bitsPerTexel=round(8 * len(packed) / texels, 3), rawBytes=texels * 8, gpuBytes=len(packed), bytes=len(body))
    text = json.dumps(header, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    o.out.mkdir(parents=True, exist_ok=True)
    (o.out / f'{o.layer}.ntc').write_bytes(b'NTC1' + struct.pack('<I', len(text)) + text + weights.tobytes() + body)
    print(json.dumps(header), f'{time.time() - t0:.0f}s')

if __name__ == '__main__': main()
