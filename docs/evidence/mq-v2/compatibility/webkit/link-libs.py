from pathlib import Path
import json

root = Path(__file__).resolve().parent
packages = root / 'lib-root' / 'usr/lib/x86_64-linux-gnu'
links_added = {}
for variant in ('minibrowser-gtk', 'minibrowser-wpe'):
    destination = root / 'browsers' / 'webkit-2215' / variant / 'sys/lib'
    links_added[variant] = []
    for entry in sorted(packages.glob('*.so*')):
        if entry.is_file():
            link = destination / entry.name
            if not link.exists() and not link.is_symlink():
                link.symlink_to(entry)
                links_added[variant].append(entry.name)
print(json.dumps(links_added))
