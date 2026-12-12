t=open('template.html').read(); d=open('data_real.json').read().replace('</','<\\/')
js=open('app.js').read().replace('__DATA__',d)
open('Mapa Comercial Avellaneda.html','w').write(t.replace('__SCRIPT__',js))
