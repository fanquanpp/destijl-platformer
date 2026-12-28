"""Build a versioned static archive or verify the deployed runtime byte for byte."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import time
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = json.loads((ROOT / 'package.json').read_text('utf8'))
VERSION = PACKAGE['version']
SITE = 'https://fanquanpp.github.io/destijl-platformer/'
TEXT = {'.js', '.css', '.html', '.svg', '.md', '.json', '.txt'}


def files():
    yield from ('index.html', 'styles.css', 'LICENSE', '.nojekyll')
    for folder in ('src', 'assets', 'vendor/three'):
        for path in sorted((ROOT / folder).rglob('*')):
            if path.is_file() and not path.is_symlink() and not path.name.startswith('.'):
                yield path.relative_to(ROOT).as_posix()


def normalized(path, data):
    return data.replace(b'\r\n', b'\n') if Path(path).suffix in TEXT or path.endswith('LICENSE') else data


def compare(path):
    expected = normalized(path, (ROOT / path).read_bytes())
    for attempt in range(3):
        try:
            with urllib.request.urlopen(SITE + path + '?v=' + VERSION, timeout=20) as response:
                if expected == normalized(path, response.read()):
                    return None
                problem = 'content mismatch'
        except OSError as error:
            problem = str(error)
        time.sleep(attempt + 1)
    return f'{path} - {problem}'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    paths = list(files())
    if args.verify:
        paths.remove('.nojekyll')
        with concurrent.futures.ThreadPoolExecutor(6) as pool:
            failures = list(filter(None, pool.map(compare, paths)))
        if failures:
            raise SystemExit('\n'.join(failures))
        print(f'{len(paths)} deployed files match v{VERSION}')
        return
    dest = ROOT / 'dist' / f'destijl-platformer-{VERSION}.zip'
    dest.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in paths:
            archive.writestr(path, normalized(path, (ROOT / path).read_bytes()))
    with zipfile.ZipFile(dest) as archive:
        assert archive.testzip() is None
        assert 'src/game/levels/level-3.js' in archive.namelist()
        assert f'content="{VERSION}"' in archive.read('index.html').decode()
    print(f'{dest.name} - {len(paths)} files')


if __name__ == '__main__':
    main()
