/* TRILHA – interface */
const decide = (title, items) => `<aside class="decide"><h3>${title || 'Decisões que são suas nesta etapa'}</h3><ol>${items.map(i => `<li>${i}</li>`).join('')}</ol></aside>`;
const pill = (s, t) => `<span class="pill ${s}">${t}</span>`;
const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
const nav = (back, next, label) => `<div class="nav">${back !== null ? `<button class="ghost" data-go="${back}">← Voltar</button>` : '<span></span>'}${next !== null ? `<button data-act="${next}">${label}</button>` : ''}</div>`;

function resultHTML(r, toggle = true) {
  const block = b => b.type === 'text' ? `<p>${esc(b.text)}</p>`
    : b.type === 'table' ? `<figure class="apa"><figcaption>${esc(b.title)}</figcaption><div class="scroll"><table><thead><tr>${b.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${b.note ? `<small><i>Nota.</i> ${esc(b.note)}</small>` : ''}</figure>`
    : b.type === 'figure' ? `<figure class="apa"><figcaption>${esc(b.title)}</figcaption><img src="${b.img}" alt="${esc(b.title)}">${b.note ? `<small><i>Nota.</i> ${esc(b.note)}</small>` : ''}</figure>`
    : `<div class="assume"><h4>Pressupostos</h4><ul>${b.items.map(a => `<li>${a.ok === true ? pill('ok', 'atendido') : a.ok === false ? pill('warn', 'atenção') : pill('info', 'você confere')}<span><b>${esc(a.name)}</b> — ${esc(a.detail)}</span></li>`).join('')}</ul></div>`;
  const bad = r.blocks.filter(b => b.type === 'assume').flatMap(b => b.items).filter(a => a.ok === false).length;
  return `<details class="res" id="${r.id}"${r.open ? ' open' : ''}><summary><span>${esc(r.title)}</span>${bad ? pill('warn', bad + ' ponto(s) de atenção') : ''}</summary>${toggle ? `<label class="inc"><input type="checkbox" data-inc="${r.id}"${r.include ? ' checked' : ''}> incluir no relatório</label>` : ''}${r.blocks.map(block).join('')}</details>`;
}

/* Mapa do caminho com os dados carregados */
function branches() {
  if (!state.rows.length) return [];
  const c = t => state.vars.filter(v => v.type === t).length, n = state.rows.length, sc = scales().length;
  const nn = c('nominal'), no = c('ordinal'), nl = c('likert'), nq = c('quant') + sc, ne = c('evoc');
  const b = [['Descrever', 'ok', 'Frequências, medidas de tendência e dispersão, gráficos']];
  b.push(['Consistência da escala', sc ? (n >= 30 ? 'ok' : 'warn') : 'no', sc ? `${sc} escala(s) formada(s): α e ω` : 'sem itens Likert agrupados']);
  b.push(['Associar categorias', nn + no >= 2 ? 'ok' : 'no', nn + no >= 2 ? 'Qui-quadrado, Fisher, V de Cramer' : 'faltam 2 variáveis categóricas']);
  b.push(['Comparar grupos', nn + no >= 1 && nq + nl + no >= 1 ? (n >= 30 ? 'ok' : 'warn') : 'no', nn + no && nq + nl + no ? (nq ? 't, ANOVA ou equivalentes por postos' : 'Mann-Whitney ou Kruskal-Wallis') : 'falta variável de grupo ou de resposta']);
  b.push(['Correlacionar', nq + nl + no >= 2 ? (n >= 30 ? 'ok' : 'warn') : 'no', nq >= 2 ? 'Pearson ou Spearman' : nq + nl + no >= 2 ? 'Spearman e Kendall' : 'faltam 2 variáveis com ordem']);
  Object.values(MULTI).forEach(m => { const [s] = m.check(); b.push([m.title, s, m.need]); });
  return b;
}
function mapHTML() {
  const b = branches(); if (!b.length) return '';
  const col = (s, title) => `<div><h4>${pill(s, title)}</h4><ul>${b.filter(x => x[1] === s).map(x => `<li><b>${x[0]}</b><br><small>${esc(x[2])}</small></li>`).join('') || '<li><small>nenhum</small></li>'}</ul></div>`;
  return `<details class="map"${state.step === 1 ? ' open' : ''}><summary>Mapa do seu caminho: o que estes dados permitem (n = ${state.rows.length})</summary><div class="cols">${col('ok', 'Caminho aberto')}${col('warn', 'Com ressalvas')}${col('no', 'Fechado por agora')}</div><p><small>"Fechado" não é erro: os dados atuais não sustentam a técnica. Fique com as descritivas e com os caminhos abertos.</small></p></details>`;
}

const VIEWS = [
  /* T */ () => {
    let h = `<h2>T · Triagem dos dados</h2><p class="lead">Uma linha por participante, uma coluna por variável, nomes das variáveis na primeira linha. Seus dados são processados só neste computador e não são enviados a lugar nenhum.</p>
    <div class="drop" id="drop"><p><b>Arraste aqui sua planilha</b> (.xlsx ou .csv)</p><button data-act="pick">Escolher arquivo</button> <button class="ghost" data-act="example">Usar dados fictícios de exemplo</button> <button class="ghost" data-act="template">Baixar planilha-modelo</button><input type="file" id="file" accept=".xlsx,.xlsm,.csv,.txt" hidden></div>`;
    if (state.rows.length) {
      const miss = state.headers.map((_, c) => rawCol(c).filter(x => x === null).length), tot = miss.reduce((a, b) => a + b, 0), dup = state.rows.length - new Set(state.rows.map(r => JSON.stringify(r))).size;
      h += `<div class="stats"><div><b>${state.rows.length}</b>linhas</div><div><b>${state.headers.length}</b>colunas</div><div><b>${f(100 * tot / (state.rows.length * state.headers.length), 1)}%</b>de ausentes</div><div><b>${dup}</b>linhas idênticas</div></div><p><b>${esc(state.file)}</b></p>
      ${state.book.length > 1 ? `<p><label>Aba da planilha <select id="sheet">${state.book.map((s, i) => opt(i, s.name, i === state.sheet)).join('')}</select></label></p>` : ''}
      <p><label>Códigos que significam "sem resposta" (separe com ;) <input id="missing" value="${esc(state.missing)}"></label></p>
      <div class="scroll"><table class="preview"><thead><tr>${state.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${state.rows.slice(0, 6).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${decide(null, ['Cada linha é uma pessoa diferente? (responda abaixo)', 'Há algum número usado para "não respondeu" (ex.: 99)? Declare acima.', dup ? `Há ${dup} linha(s) idêntica(s): confira se alguém foi digitado duas vezes.` : 'Confira na amostra acima se as colunas foram lidas corretamente.', 'Dados identificáveis (nome, e-mail, CPF) devem ser retirados antes da análise, conforme o comitê de ética.'])}
      <p><label><b>Desenho:</b> <select id="indep">${opt('', 'Escolha…', !state.design.indep)}${opt('sim', 'Cada linha é um participante diferente (observações independentes)', state.design.indep === 'sim')}${opt('nao', 'Há pessoas repetidas em várias linhas (formato longo)', state.design.indep === 'nao')}</select></label></p>
      ${state.design.indep === 'nao' ? '<div class="alert">Os testes deste aplicativo supõem uma linha por pessoa. Reorganize a planilha para que cada medida repetida seja uma coluna (ex.: atitude_antes, atitude_depois). Depois use "Medidas repetidas" na etapa L.</div>' : ''}`;
    }
    return h + nav(null, state.rows.length ? 'toR' : null, 'Reconhecer variáveis →');
  },
  /* R */ () => {
    const rows = state.vars.map((v, i) => {
      let extra = '';
      if (v.type === 'likert') extra = `<label>de <input type="number" data-v="${i}" data-k="min" value="${v.min}"></label> <label>a <input type="number" data-v="${i}" data-k="max" value="${v.max}"></label><br><label>escala <input class="sc" data-v="${i}" data-k="scale" value="${esc(v.scale)}" placeholder="nome"></label> <label><input type="checkbox" data-v="${i}" data-k="reverse"${v.reverse ? ' checked' : ''}> invertido</label>`;
      else if (v.type === 'ordinal') extra = `<small>Ordem (menor → maior):</small><ol class="order">${levelsOf(v).map((l, j, a) => `<li>${esc(l)} <button class="mini" title="subir" data-ord="${i}:${j}:-1"${j ? '' : ' disabled'}>↑</button><button class="mini" title="descer" data-ord="${i}:${j}:1"${j < a.length - 1 ? '' : ' disabled'}>↓</button></li>`).join('')}</ol>`;
      else if (v.type === 'nominal') { const u = levelsOf(v); extra = `<small>${u.length} categorias: ${esc(u.slice(0, 6).join(', '))}${u.length > 6 ? '…' : ''}</small>`; }
      return `<tr><td><b>${esc(v.name)}</b><br><small>${esc(v.why)}</small></td><td><select data-v="${i}" data-k="type">${Object.entries(TYPES).map(([k, t]) => opt(k, t, k === v.type)).join('')}</select></td><td>${extra}</td></tr>`;
    }).join('');
    const sc = scales();
    return `<h2>R · Reconhecimento das variáveis</h2><p class="lead">Esta é a decisão mais importante: o tipo de cada variável define quais análises são válidas. O aplicativo sugeriu; você confirma.</p>
    <details class="help"><summary>Como saber o tipo?</summary><ul><li><b>Nominal:</b> nomes sem ordem (sexo, área, sim/não), mesmo quando codificados com números.</li><li><b>Ordinal:</b> categorias com ordem, mas sem distância igual (escolaridade).</li><li><b>Item Likert:</b> grau de concordância ou frequência. Itens que medem a mesma ideia recebem o mesmo nome de escala e formam um escore (média).</li><li><b>Quantitativa:</b> número medido ou contado (idade, anos de experiência).</li><li><b>Evocação:</b> palavra dita a partir de um termo indutor (TRS).</li></ul></details>
    ${decide(null, ['O tipo sugerido está correto para cada coluna?', 'Em itens Likert: o mínimo e o máximo são os da escala aplicada (e não apenas os observados)?', 'Algum item foi escrito no sentido contrário? Marque "invertido".', 'Quais itens formam a mesma escala? Só agrupe o que a teoria ou o instrumento original agrupa.', 'Em variáveis ordinais: a ordem está certa?'])}
    <div class="scroll"><table class="vars"><thead><tr><th>Variável</th><th>Tipo</th><th>Ajustes</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${sc.length ? '<b>Escores que serão criados:</b> ' + sc.map(s => `${esc(s.name)} (média de ${s.items.length} itens)`).join('; ') + '. Exige ao menos 80% dos itens respondidos.' : 'Nenhuma escala agrupada até agora.'}</p>
    ${mapHTML()}` + nav(0, 'toI', 'Confirmar e descrever →');
  },
  /* I */ () => `<h2>I · Inspeção descritiva</h2><p class="lead">Antes de testar qualquer coisa, conheça a amostra. Abra cada bloco.</p>
    ${decide(null, ['Há valores impossíveis (idade 230, resposta fora da escala)? Corrija a planilha e carregue de novo.', 'Há categorias com pouquíssimos casos? Decida se serão agrupadas.', 'As escalas têm consistência interna suficiente para usar o escore?', 'A distribuição das variáveis numéricas é muito assimétrica? Isso orienta a escolha dos testes.'])}
    ${state.results.I.map(r => resultHTML(r)).join('')}` + nav(1, 'toL', 'Procurar ligações →'),
  /* L */ () => {
    const inScale = new Set(scales().flatMap(s => s.items.map(i => i.c)));
    const vars = allVars().filter(v => v.type !== 'evoc' && (state.showItems || v.items || !inScale.has(v.c)));
    const pairs = [];
    for (let i = 0; i < vars.length; i++) for (let j = i + 1; j < vars.length; j++) { const p = plan(vars[i], vars[j]); if (p) pairs.push({ a: vars[i], b: vars[j], p }); }
    state.pairs = pairs;
    const focus = state.focus || '';
    const shown = pairs.filter(x => !focus || x.a.key === focus || x.b.key === focus);
    const paired = numeric().concat(byType('nominal').filter(v => labels(v).length === 2));
    return `<h2>L · Ligações entre pares de variáveis</h2><p class="lead">A tabela mostra quais pares são elegíveis e qual família de teste se aplica. A escolha final do teste depende dos pressupostos, verificados na hora da execução.</p>
    ${decide(null, ['Quais pares respondem à sua pergunta de pesquisa? Marque só esses. Testar tudo aumenta falsos positivos.', 'Alguma variável é medida repetida na mesma pessoa? Use o quadro "Medidas repetidas", não a tabela.', 'Deixe a escolha do teste automática, a menos que tenha uma razão teórica ou metodológica para mudar.'])}
    <div class="bar"><label>Foco em <select id="focus">${opt('', 'todas as variáveis', !focus)}${vars.map(v => opt(v.key, v.name, v.key === focus)).join('')}</select></label><label>Escolha do teste <select id="method">${opt('auto', 'Automática, pelos pressupostos', state.method === 'auto')}${opt('par', 'Forçar paramétrico', state.method === 'par')}${opt('npar', 'Forçar não paramétrico', state.method === 'npar')}</select></label><label><input type="checkbox" id="showItems"${state.showItems ? ' checked' : ''}> mostrar itens isolados das escalas</label></div>
    <div class="scroll tall"><table><thead><tr><th><input type="checkbox" id="all" title="marcar todos"></th><th>Par</th><th>Teste indicado</th><th>n</th><th>Elegibilidade</th></tr></thead><tbody>${shown.map(x => `<tr><td><input type="checkbox" class="pair" value="${pairs.indexOf(x)}"${x.p.fam === 'no' ? ' disabled' : ''}></td><td>${esc(x.a.name)} × ${esc(x.b.name)}</td><td>${x.p.label}</td><td>${x.p.n ?? '—'}</td><td>${x.p.fam === 'no' ? pill('no', 'não') : x.p.ok ? pill('ok', 'elegível') : pill('warn', 'ressalva')} <small>${esc(x.p.why)}</small></td></tr>`).join('') || '<tr><td colspan="5">Nenhum par elegível. Siga com as descritivas e veja a etapa H.</td></tr>'}</tbody></table></div>
    <p><button data-act="runPairs">Analisar os pares marcados</button></p>
    <details class="help"><summary>Medidas repetidas (antes/depois, várias condições na mesma pessoa)</summary><p>Marque 2 medidas (t pareado, Wilcoxon ou McNemar) ou 3 ou mais (Friedman). Elas precisam estar na mesma métrica.</p><div class="checks">${paired.map(v => `<label><input type="checkbox" class="paired" value="${esc(v.key)}"> ${esc(v.name)}</label>`).join('')}</div><button data-act="runPaired">Analisar medidas repetidas</button></details>
    ${summaryL() ? resultHTML(Object.assign(summaryL(), { open: true }), false) : ''}${state.results.L.map(r => resultHTML(r)).join('')}` + nav(2, 'toH', 'Ver horizontes multivariados →');
  },
  /* H */ () => {
    const card = ([k, m]) => {
      const [s, why] = m.check();
      const fields = s === 'no' ? '' : m.fields.map(fl => {
        if (fl.options) return `<label class="fld">${fl.label}<select data-f="${fl.id}">${fl.options.map(o => opt(o[0], o[1])).join('')}</select></label>`;
        const list = fl.list(), def = fl.def ? fl.def() : [];
        return fl.multi ? `<fieldset data-f="${fl.id}"><legend>${fl.label}</legend><div class="checks">${list.map(v => `<label><input type="checkbox" value="${esc(v.key)}"${def.includes(v.key) ? ' checked' : ''}> ${esc(v.name)}</label>`).join('')}</div></fieldset>` : `<label class="fld">${fl.label}<select data-f="${fl.id}">${list.map(v => opt(v.key, v.name)).join('')}</select></label>`;
      }).join('');
      return `<details class="card ${s}" data-m="${k}"${state.openCard === k ? ' open' : ''}><summary>${pill(s, s === 'ok' ? 'elegível' : s === 'warn' ? 'ressalva' : 'não elegível')}<span><b>${m.title}</b><br><small>${m.q}</small></span></summary><p><small><b>Precisa de:</b> ${m.need}</small></p><p>${esc(why)}</p>${fields}${s === 'no' ? '' : `<button data-run="${k}">Verificar pressupostos e analisar</button>`}</details>`;
    };
    return `<h2>H · Horizontes: multivariadas e análises próprias da TRS</h2><p class="lead">Cada técnica responde a uma pergunta diferente. Comece pela pergunta, não pela técnica.</p>
    ${decide(null, ['Qual é a sua pergunta: explicar, resumir itens, formar perfis, comparar grupos ou mapear categorias?', 'Na regressão: qual variável é a explicada e quais, pela teoria, podem explicá-la? Não escolha preditoras só porque deram p < 0,05 antes.', 'Se um pressuposto ficar em "atenção", você vai mudar o modelo, mudar de técnica ou relatar a limitação?'])}
    <div class="cards">${Object.entries(MULTI).map(card).join('')}</div>
    ${state.results.H.map(r => resultHTML(r)).join('')}` + nav(3, 'toA', 'Montar o relatório →');
  },
  /* A */ () => {
    const all = [...state.results.I, ...state.results.L, ...state.results.H], n = all.filter(r => r.include).length;
    return `<h2>A · Relatório em padrão APA 7</h2><p class="lead">${n} de ${all.length} análises serão incluídas, com tabelas, figuras, pressupostos e referências.</p>
    ${decide(null, ['Todas as análises incluídas respondem à pergunta de pesquisa?', 'Os pontos de atenção nos pressupostos estão explicados na discussão?', 'O texto automático descreve os resultados. A interpretação à luz da Teoria das Representações Sociais é sua.'])}
    <div class="form"><label class="fld">Título do trabalho<input data-meta="title" value="${esc(state.meta.title)}" placeholder="Análise de dados"></label><label class="fld">Autoria<input data-meta="author" value="${esc(state.meta.author)}"></label><label class="fld">Instituição<input data-meta="inst" value="${esc(state.meta.inst)}"></label><label class="fld">Pergunta ou objetivo da pesquisa<textarea data-meta="question" rows="2">${esc(state.meta.question)}</textarea></label></div>
    <ul class="incl">${all.map(r => `<li><label><input type="checkbox" data-inc="${r.id}"${r.include ? ' checked' : ''}> ${r.stage} · ${esc(r.title)}</label></li>`).join('')}</ul>
    <p><button data-act="report">Gerar relatório em Word (.docx)</button></p>` + nav(4, null);
  }
];

function render() {
  $('#steps').innerHTML = STEPS.map((s, i) => `<button class="${i === state.step ? 'on' : ''} ${i <= state.max ? 'done' : ''}" data-go="${i}"${i <= state.max ? '' : ' disabled'}><b>${s[0]}</b><span>${s[1]}<small>${s[2]}</small></span></button>`).join('');
  $('#view').innerHTML = VIEWS[state.step]();
}
function go(i) { state.step = i; state.max = Math.max(state.max, i); render(); window.scrollTo(0, 0); }
function busy(fn) { document.body.classList.add('busy'); setTimeout(() => { try { fn(); } catch (e) { console.error(e); msg(e.message || 'Não foi possível concluir a análise.'); } finally { document.body.classList.remove('busy'); } }, 30); }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/* dados fictícios */
function exampleRows() {
  const rand = S.rng(42), gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()), pick = a => a[Math.floor(rand() * a.length)], clamp = x => Math.max(1, Math.min(5, Math.round(x)));
  const head = ['id', 'sexo', 'idade', 'escolaridade', 'area', 'contato_previo', 'anos_experiencia', 'atitude_1', 'atitude_2', 'atitude_3', 'atitude_4', 'atitude_5', 'atitude_6', 'crenca_1', 'crenca_2', 'crenca_3', 'crenca_4', 'evocacao_1', 'evocacao_2', 'evocacao_3', 'evocacao_4', 'participa_formacao'];
  const rows = [head];
  for (let i = 1; i <= 220; i++) {
    const area = pick(['Educação', 'Educação', 'Saúde', 'Assistência social']), contact = rand() < (area === 'Saúde' ? .7 : .45) ? 'Sim' : 'Não';
    const age = Math.round(Math.max(20, 36 + 9 * gauss())), exp = Math.max(0, Math.round((age - 23) * rand()));
    const att = gauss() + (contact === 'Sim' ? .8 : 0), bel = .45 * att + .9 * gauss();
    const item = (z, m) => clamp(m + .85 * z + .75 * gauss());
    const pool = contact === 'Sim' ? ['inclusão', 'inclusão', 'aprendizagem', 'apoio', 'família', 'cuidado', 'rotina', 'respeito'] : ['dificuldade', 'dificuldade', 'isolamento', 'cuidado', 'inclusão', 'medo', 'rotina', 'família'];
    const ev = []; while (ev.length < 4) { const w = pool[Math.floor(rand() ** 1.4 * pool.length)]; if (!ev.includes(w)) ev.push(w); }
    rows.push([i, rand() < .68 ? 'Feminino' : 'Masculino', age, pick(['Médio', 'Superior', 'Superior', 'Especialização', 'Mestrado']), area, contact, exp,
      item(att, 3.3), item(att, 3.5), item(att, 3), item(att, 3.4), item(att, 3.1), 6 - item(att, 3.2),
      item(bel, 3), item(bel, 2.8), item(bel, 3.2), item(bel, 3), ...ev, 1 / (1 + Math.exp(-(1.1 * att - .2))) > rand() ? 'Sim' : 'Não']);
  }
  return rows;
}
async function template() {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Dados'), rows = exampleRows().slice(0, 6); ws.addRows(rows); ws.getRow(1).font = { bold: true }; ws.columns.forEach(c => c.width = 18);
  const h = wb.addWorksheet('Instruções'); h.getColumn(1).width = 100; h.addRows([['Uma linha por participante; uma coluna por variável; nomes na primeira linha.'], ['Apague as linhas de exemplo (são fictícias) e insira os seus dados.'], ['Itens de uma mesma escala: mesmo prefixo e número (atitude_1, atitude_2...).'], ['Evocações: evocacao_1, evocacao_2... na ordem em que foram ditas, uma palavra por célula.'], ['Deixe vazia a célula sem resposta.'], ['Não inclua nomes, CPF, e-mail ou outros dados que identifiquem participantes.']]);
  download(new Blob([await wb.xlsx.writeBuffer()]), 'modelo TRILHA.xlsx');
}

const ACT = {
  pick: () => $('#file').click(),
  example: () => { state.book = [{ name: 'Exemplo', rows: exampleRows() }]; state.file = 'Dados FICTÍCIOS de exemplo (simulados, sem valor científico)'; state.fake = true; state.design.indep = 'sim'; useSheet(0); },
  template,
  toR: () => { if (state.design.indep !== 'sim') return msg(state.design.indep ? 'Reorganize a planilha com uma linha por participante antes de seguir.' : 'Responda à pergunta sobre o desenho antes de seguir.'); logDec('Observações independentes declaradas (uma linha por participante).'); go(1); },
  toI: () => busy(() => { resetAnalyses(); state.vars.filter(v => v.type !== 'ignore').forEach(v => logDec(`${v.name}: tratada como ${TYPES[v.type].toLowerCase()}${v.reverse ? ', item invertido' : ''}${v.scale && v.type === 'likert' ? ', escala ' + v.scale : ''}.`)); runInspection(); go(2); }),
  toL: () => go(3), toH: () => go(4), toA: () => go(5),
  runPairs: () => {
    const sel = [...document.querySelectorAll('.pair:checked')].map(x => state.pairs[+x.value]); if (!sel.length) return msg('Marque ao menos um par.');
    if (sel.length > 60) return msg('Marque no máximo 60 pares por vez. Volte à pergunta de pesquisa e priorize.');
    busy(() => { let skipped = 0; sel.forEach(x => { const r = runPair(x.a, x.b); if (r) { r.open = sel.length === 1; addResult(r); } else skipped++; }); logDec('Critério de escolha de testes bivariados: ' + ({ auto: 'automático, pelos pressupostos', par: 'paramétrico por decisão do(a) pesquisador(a)', npar: 'não paramétrico por decisão do(a) pesquisador(a)' })[state.method] + '.'); render(); if (skipped) msg(skipped + ' par(es) sem variação suficiente foram ignorados.'); });
  },
  runPaired: () => { const sel = [...document.querySelectorAll('.paired:checked')].map(x => byKey(x.value)); if (sel.length < 2) return msg('Marque ao menos duas medidas.'); busy(() => { const r = runPaired(sel); r.open = true; addResult(r); render(); }); },
  report: () => { const b = $('[data-act="report"]'); b.disabled = true; makeReport().then(x => download(x, 'Relatorio TRILHA.docx')).catch(e => { console.error(e); msg('Falha ao gerar o relatório: ' + e.message); }).finally(() => b.disabled = false); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go !== undefined) return go(+t.dataset.go);
  if (t.dataset.act) return ACT[t.dataset.act]();
  if (t.dataset.ord) { const [i, j, d] = t.dataset.ord.split(':').map(Number), v = state.vars[i], o = levelsOf(v); [o[j], o[j + d]] = [o[j + d], o[j]]; v.order = o; invalidate(); render(); }
  if (t.dataset.run) {
    const k = t.dataset.run, card = t.closest('.card'), p = {};
    card.querySelectorAll('[data-f]').forEach(el => p[el.dataset.f] = el.tagName === 'FIELDSET' ? [...el.querySelectorAll('input:checked')].map(x => x.value) : el.value);
    if (p.ivs && !p.ivs.length) return msg('Marque ao menos uma preditora.');
    if (p.dv && p.ivs?.includes(p.dv)) return msg('A variável dependente não pode ser também preditora.');
    busy(() => { const r = MULTI[k].run(p); r.open = true; addResult(r); state.openCard = ''; render(); document.getElementById(r.id).scrollIntoView(); });
  }
});
function invalidate() { resetAnalyses(); state.max = Math.min(state.max, state.step); }
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'file' && t.files[0]) { state.fake = false; state.design.indep = ''; loadFile(t.files[0]); }
  else if (t.id === 'sheet') useSheet(+t.value);
  else if (t.id === 'missing') { state.missing = t.value; resetAnalyses(); detect(); state.max = 0; render(); }
  else if (t.id === 'indep') { state.design.indep = t.value; invalidate(); render(); }
  else if (t.id === 'focus') { state.focus = t.value; render(); }
  else if (t.id === 'method') { state.method = t.value; }
  else if (t.id === 'showItems') { state.showItems = t.checked; render(); }
  else if (t.id === 'all') document.querySelectorAll('.pair:not(:disabled)').forEach(x => x.checked = t.checked);
  else if (t.id === 'dec') { state.dec = t.value; if (state.max >= 2) { const had = state.results.L.length + state.results.H.length; resetAnalyses(); runInspection(); if (had) msg('Formato numérico alterado: execute novamente as análises das etapas L e H.'); } render(); }
  else if (t.dataset.v !== undefined) {
    const v = state.vars[+t.dataset.v], k = t.dataset.k;
    v[k] = k === 'reverse' ? t.checked : k === 'min' || k === 'max' ? +t.value : t.value.trim();
    if (k === 'type') { if (v.type === 'ordinal' && !v.order.length) v.order = levelsOf(v); if (v.type === 'likert') { const x = rawCol(v.c).map(toNum).filter(n => n !== null && !Number.isNaN(n)); if (x.length) { v.min = Math.min(1, ...x); v.max = Math.max(5, ...x); } } v.why = 'definido por você'; }
    invalidate(); const y = window.scrollY; render(); window.scrollTo(0, y);
  } else if (t.dataset.inc) { const r = [...state.results.I, ...state.results.L, ...state.results.H].find(x => x.id === t.dataset.inc); if (r) r.include = t.checked; if (state.step === 5 || state.step === 3) { const y = window.scrollY; render(); window.scrollTo(0, y); } }
});
document.addEventListener('input', e => { if (e.target.dataset.meta) state.meta[e.target.dataset.meta] = e.target.value; });
document.addEventListener('toggle', e => { const r = e.target.classList?.contains('res') && [...state.results.I, ...state.results.L, ...state.results.H].find(x => x.id === e.target.id); if (r) r.open = e.target.open; }, true);
['dragover', 'drop'].forEach(n => document.addEventListener(n, e => { e.preventDefault(); if (n === 'drop' && e.dataTransfer.files[0]) { state.step = 0; state.fake = false; state.design.indep = ''; loadFile(e.dataTransfer.files[0]); } }));
window.addEventListener('beforeunload', e => { if (state.rows.length && !state.fake) { e.preventDefault(); e.returnValue = ''; } });
render();
