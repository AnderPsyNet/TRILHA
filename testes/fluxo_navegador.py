# Uso (dentro da pasta testes/): python3 fluxo_navegador.py  (requer playwright)
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900},accept_downloads=True)
    errs=[];pg.on('console',lambda m:errs.append(m.text) if m.type in('error',) else None);pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(pathlib.Path('../index.html').resolve().as_uri())
    pg.screenshot(path='s0.png')
    pg.click('[data-act=example]');pg.screenshot(path='s1.png',full_page=True)
    pg.click('[data-act=toR]');pg.screenshot(path='s2.png',full_page=True)
    pg.click('[data-act=toI]');pg.wait_for_timeout(2000);print('I',pg.evaluate('state.results.I.length'))
    pg.click('[data-act=toL]');pg.wait_for_timeout(500);pg.check('#all');pg.click('[data-act=runPairs]');pg.wait_for_timeout(8000)
    print('L',pg.evaluate('state.results.L.length'),pg.evaluate('document.querySelector("#msg").textContent'))
    pg.screenshot(path='s3.png')
    pg.evaluate("state.results.L.forEach((r,i)=>r.include=i<6)")
    pg.click('[data-act=toH]');pg.screenshot(path='s4.png',full_page=True)
    r=pg.evaluate("""()=>{const q=byType('quant'),sc=q.filter(v=>v.items),nom=byType('nominal'),bin=nom.filter(v=>labels(v).length===2),out=[];
    const P={linear:{dv:sc[0].key,ivs:[sc[1].key,nom[0].key,q[0].key]},logit:{dv:bin.at(-1).key,ivs:[sc[0].key,bin[1].key]},efa:{items:byType('likert').map(v=>v.key),nf:'0',rot:'promax'},cluster:{vars:sc.map(v=>v.key),k:'0'},manova:{g:nom[1].key,dvs:sc.map(v=>v.key)},ca:{vars:nom.map(v=>v.key)},proto:{cols:byType('evoc').map(v=>v.key),minf:'0'}};
    for(const k in P){try{addResult(MULTI[k].run(P[k]));out.push(k+' ok')}catch(e){out.push(k+' '+e.stack)}}
    try{addResult(MULTI.ca.run({vars:[nom[1].key,nom[2].key]}));addResult(runPaired([sc[0],sc[1]]));addResult(runPaired(byType('likert').slice(0,3)));out.push('extra ok')}catch(e){out.push(e.stack)}
    render();return out}""");print(r)
    pg.click('[data-act=toA]');pg.fill('[data-meta=title]','Exemplo de relatório gerado pelo TRILHA')
    with pg.expect_download(timeout=90000) as d: pg.click('[data-act=report]')
    d.value.save_as('rel.docx')
    pg.set_viewport_size({'width':390,'height':800});pg.click('[data-go="1"]');print('overflow',pg.evaluate('document.documentElement.scrollWidth'))
    print('errors',errs[:5]);b.close()
