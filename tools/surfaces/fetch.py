"""Download the CC0 scans behind the ground surfaces from Poly Haven.

python3 tools/surfaces/fetch.py SCANS_FOLDER      (about 661 MB)
"""
import concurrent.futures, json, pathlib, sys, urllib.request

SCANS = {'asphalt_04': '8k', 'gravel_floor_03': '4k', 'forrest_ground_01': '4k', 'mossy_stone_wall': '4k',
         'rock_face_03': '4k', 'leafy_grass': '4k', 'concrete_wall_008': '4k'}
MAPS = (('Diffuse', 'jpg'), ('nor_gl', 'jpg'), ('arm', 'jpg'), ('Displacement', 'png'))


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=120)


def download(job):
    path, source = job
    if not path.exists() or path.stat().st_size != source['size']:
        path.write_bytes(get(source['url']).read())
    assert path.stat().st_size == source['size'], f'{path.name} is incomplete'
    return path.name, path.stat().st_size >> 20


def main():
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    jobs = []
    for name, size in SCANS.items():
        files = json.load(get('https://api.polyhaven.com/files/' + name))
        jobs += [(out / f'{name}-{kind}.{ext}', files[kind][size][ext]) for kind, ext in MAPS]
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        for name, mib in pool.map(download, jobs):
            print(f'{name} · {mib} MiB')


if __name__ == '__main__':
    main()
