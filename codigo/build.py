"""Gera ../index.html (aplicativo em arquivo único). Uso: npm install && python3 build.py"""
import re, pathlib
os_ = pathlib.Path(__file__).resolve().parent
t = (os_ / 'template.html').read_text(encoding='utf-8')
libs = ['node_modules/exceljs/dist/exceljs.min.js', 'node_modules/docx/dist/index.iife.js',
        'stats.js', 'charts.js', 'app.js', 'report.js', 'ui.js']
def bloco(f):
    js = (os_ / f).read_text(encoding='utf-8')
    js = re.sub(r'</script', r'<\\/script', js, flags=re.I).replace('<!--', r'<\!--')
    return '<script>\n' + js + '\n</script>\n'
(os_.parent / 'index.html').write_text(t.replace('/*SCRIPTS*/', ''.join(map(bloco, libs))), encoding='utf-8')
