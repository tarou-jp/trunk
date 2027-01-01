#!/usr/bin/env python3
"""公開の直前に走らせる：index.html の読み込み先に、中身から作った印（?v=…）を付ける。
公開直後に、古いファイルと新しいファイルが混ざって読まれるのを防ぐ。"""
import glob, hashlib, json, re

mark = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
mods = sorted(glob.glob('*.js'))
s = open('index.html', encoding='utf-8').read()

m = re.search(r'(<script type="importmap">)(.*?)(</script>)', s, re.S)
table = json.loads(m.group(2))
table['imports'] = {k: v for k, v in table['imports'].items() if not k.startswith('./')}
table['imports'].update({f'./{f}': f'./{f}?v={mark(f)}' for f in mods if f != 'main.js'})
s = s[:m.start(2)] + '\n' + json.dumps(table, indent=2, ensure_ascii=False) + '\n  ' + s[m.end(2):]
for f in mods + ['style.css']:
    s = re.sub(r'((?:href|src)=")(?:\./)?' + re.escape(f) + r'(?:\?v=\w+)?"', lambda g: f'{g.group(1)}{f}?v={mark(f)}"', s)
open('index.html', 'w', encoding='utf-8').write(s)
print('stamped', len(mods) + 1)
