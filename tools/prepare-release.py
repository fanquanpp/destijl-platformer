"""Stage the checked archive with stable download names for mirrors."""
import hashlib
import re
import sys
import zipfile

from release import ROOT, VERSION, files, normalized


def prepare(tag):
    if not re.fullmatch(r'v[0-9]+\.[0-9]+\.[0-9]+', tag) or tag != 'v' + VERSION:
        raise ValueError(f'Expected stable tag v{VERSION}, got {tag}')
    changelog = (ROOT / 'CHANGELOG.md').read_text('utf8')
    section = changelog.partition(f'\n## {VERSION}\n')[2].partition('\n## ')[0].strip()
    if not section:
        raise ValueError(f'Missing changelog entry for {VERSION}')
    archive = ROOT / 'dist' / f'destijl-platformer-{VERSION}.zip'
    with zipfile.ZipFile(archive) as bundle:
        if bundle.namelist() != list(files()):
            raise ValueError('Archive inventory differs from the runtime')
        for path in bundle.namelist():
            if bundle.read(path) != normalized(path, (ROOT / path).read_bytes()):
                raise ValueError(f'Archive mismatch in {path}')

    dest = ROOT / 'dist' / 'release'
    dest.mkdir(exist_ok=True)
    data = archive.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    (dest / 'destijl-platformer.zip').write_bytes(data)
    (dest / 'SHA256SUMS').write_bytes(f'{digest}  destijl-platformer.zip\n'.encode())
    notes = f"""[Play COMPOSITION](https://fanquanpp.github.io/destijl-platformer/) · [Hosting guide](https://github.com/fanquanpp/destijl-platformer/blob/{tag}/docs/hosting.md)

{section}

### Static hosting / 静态部署

Download `destijl-platformer.zip`, verify it with `SHA256SUMS` and extract the entire bundle into the existing game directory. The archive contains `index.html` at its root. Keep the same origin to preserve local saves.

下载 `destijl-platformer.zip` 并用 `SHA256SUMS` 校验。解压完整内容到原游戏目录，入口为根目录的 `index.html`。保留原站点来源以延续本地存档。
"""
    (dest / 'notes.md').write_bytes(notes.encode())
    print(f'{tag} verified, SHA-256 {digest}')


if __name__ == '__main__':
    prepare(sys.argv[1])
