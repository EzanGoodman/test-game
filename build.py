import pathlib
r = pathlib.Path(__file__).parent
s = r/'src'
html = (s/'page.html').read_text()
js = "'use strict';\n" + "\n".join((s/f).read_text() for f in ['data.js','logic.js','art.js','world.js','ui.js'])
html = html.replace('/*CSS*/', (s/'style.css').read_text()).replace('/*JS*/', js)
(r/'index.html').write_text(html)
print(len(html))
