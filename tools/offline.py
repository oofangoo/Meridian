"""Bundle the viewer and its resources in a single offline HTML document."""
from pathlib import Path
from base64 import b64encode
import json,re,html
p=Path(__file__).resolve().parents[1]/'docs'
d=(p/'index.html').read_text()
c=(p/'style.css').read_text()
js=(p/'bundle.js').read_text()
d=d.replace('<link rel="stylesheet" href="style.css">','<style>'+c+'</style>')
d=d.replace('<a href="https://github.com/oofangoo/Meridian/releases/download/v1.0.0/Meridian.zip" download>Download project</a>','<a href="Meridian.glb" download>Save 3D model</a>')
d=re.sub(r'<meta property="og:[^>]*>','',d)
data={}
for obj in sorted((p/'assets').iterdir()):
    mime={'.webp':'image/webp','.woff2':'font/woff2','.rgb':'application/octet-stream','.json':'application/json'}[obj.suffix]
    uri='data:'+mime+';base64,'+b64encode(obj.read_bytes()).decode('ascii')
    if 'assets/'+obj.name in d:d=d.replace('assets/'+obj.name,uri)
    else:data[obj.name]=uri
inline='<script>window.meridianFiles='+json.dumps(data,separators=(',',':'))+'</script>\n<script type="module">'+js.replace('</script','<\\/script')+'</script>'
d=d.replace('<script type="module" src="bundle.js"></script>',inline)
d=d.replace('</body>','<template id="licences">'+html.escape((p/'Credits.txt').read_text())+'</template></body>')
Path('Meridian.html').write_text(d)
print('Packed',len(d),'characters')
