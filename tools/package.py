"""Build the standalone skill from an explicit, reviewed list. Requires Python 3."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo
from hashlib import sha256

root = Path(__file__).resolve().parents[1]
skill = root / 'skills' / 'suilink'
files = {
    'SKILL.md', 'LICENSE', 'agents/openai.yaml',
    'references/MIT-mifi-app.txt', 'references/commands.md', 'references/community.md',
    'scripts/adapters.cjs', 'scripts/core.cjs', 'scripts/f265.cjs', 'scripts/local.cjs',
    'scripts/metrics.cjs', 'scripts/routes.json', 'scripts/suilink.mjs', 'scripts/support.cjs',
}
actual = set()
for p in skill.rglob('*'):
    if p.is_symlink() or (not p.is_dir() and not p.is_file()):
        raise SystemExit('Refusing special files.')
    if p.is_file():
        actual.add(p.relative_to(skill).as_posix())
if actual != files:
    raise SystemExit('Review the changed skill manifest before packaging.')
out = root / 'docs' / 'suilink-skill.zip'
with ZipFile(out, 'w') as package:
    for name in sorted(files):
        item = ZipInfo('suilink/' + name)
        item.create_system = 3
        item.external_attr = 0o100644 << 16
        package.writestr(item, (skill / name).read_bytes())
print(sha256(out.read_bytes()).hexdigest(), ' docs/suilink-skill.zip')
