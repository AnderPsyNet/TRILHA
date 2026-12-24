/* TRILHA – dados, fluxo de decisões e análises */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

const STEPS = [
  ['T', 'Triagem', 'Trazer e limpar os dados'],
  ['R', 'Reconhecimento', 'Dizer o que é cada variável'],
  ['I', 'Inspeção', 'Estatística descritiva'],
  ['L', 'Ligações', 'Análises entre pares'],
  ['H', 'Horizontes', 'Multivariadas e TRS'],
  ['A', 'APA', 'Relatório em Word']
];
const TYPES = { nominal: 'Nominal (categorias sem ordem)', ordinal: 'Ordinal (categorias com ordem)', likert: 'Item Likert', quant: 'Quantitativa (número medido)', evoc: 'Evocação livre (palavra)', text: 'Texto aberto', id: 'Identificador', ignore: 'Não usar' };

const state = { step: 0, max: 0, file: '', headers: [], rows: [], missing: '99; 999; NA; N/A; -', vars: [], design: { indep: '' }, results: { I: [], L: [], H: [] }, meta: { title: '', author: '', inst: '', question: '' }, dec: ',', method: 'auto', log: [], showItems: false, seq: 0, book: null };

/* ---------- formatação ---------- */
const loc = s => state.dec === ',' ? s.replace('.', ',') : s;
const f = (x, d = 2) => x === null || x === undefined || Number.isNaN(x) ? '—' : !isFinite(x) ? (x > 0 ? '∞' : '−∞') : loc((Math.abs(x) < 5 * 10 ** -(d + 1) ? 0 : x).toFixed(d));
const f01 = (x, d = 2) => { const s = f(x, d); return state.dec === '.' ? s.replace(/^(-?)0\./, '$1.') : s; };
const fp = p => Number.isNaN(p) || p === undefined ? '—' : p < .001 ? (state.dec === ',' ? '< 0,001' : '< .001') : f01(p, 3);
const pTxt = p => p < .001 ? 'p ' + fp(p) : 'p = ' + fp(p);
const fdf = d => Number.isInteger(d) ? String(d) : f(d, 2);
const sig = p => p < .05 ? 'há evidência de associação ou diferença (p < ' + (state.dec === ',' ? '0,05' : '.05') + ')' : 'não há evidência suficiente de associação ou diferença, o que não prova que ela não exista';
const pct = (a, b) => f(100 * a / b, 1);
function logDec(t) { if (!state.log.includes(t)) state.log.push(t); }

/* ---------- leitura de arquivos ---------- */
function cellVal(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') { if (v.richText) return v.richText.map(t => t.text).join(''); if ('result' in v) return cellVal(v.result); if ('text' in v) return v.text; return null; }
  return v;
}
function parseCSV(txt) {
  const first = txt.split(/\r?\n/)[0];
  const d = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && cur === '') q = true;
    else if (c === d) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
async function loadFile(file) {
  const buf = await file.arrayBuffer(), name = file.name.toLowerCase();
  try {
    if (name.endsWith('.xlsx') || name.endsWith('.xlsm')) {
      const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
      state.book = wb.worksheets.map(ws => { const out = []; ws.eachRow({ includeEmpty: false }, r => { const a = []; for (let c = 1; c <= ws.columnCount; c++) a.push(cellVal(r.getCell(c).value)); out.push(a); }); return { name: ws.name, rows: out }; }).filter(s => s.rows.length > 1);
    } else if (name.endsWith('.csv') || name.endsWith('.txt')) {
      let t = new TextDecoder('utf-8').decode(buf); if (t.includes('\uFFFD')) t = new TextDecoder('windows-1252').decode(buf);
      state.book = [{ name: 'CSV', rows: parseCSV(t.replace(/^\uFEFF/, '')) }];
    } else return msg('Use um arquivo .xlsx ou .csv. Se o seu é .xls (Excel antigo), abra no Excel e use "Salvar como" .xlsx.');
    if (!state.book.length) return msg('A planilha está vazia: é preciso uma linha de cabeçalho e pelo menos uma linha de dados.');
    state.file = file.name; useSheet(0);
  } catch (e) { console.error(e); msg('Não consegui ler o arquivo. Confira se ele abre no Excel e se não tem senha.'); }
}
function useSheet(i) {
  const rows = state.book[i].rows, head = rows[0], seen = {};
  state.sheet = i;
  const keep = head.map((_, c) => c).filter(c => rows.slice(1).some(r => r[c] !== null && r[c] !== undefined && String(r[c]).trim() !== ''));
  state.headers = keep.map(c => { let h = String(head[c] ?? '').trim() || 'Coluna ' + (c + 1); if (seen[h]) h += ' (' + (++seen[h]) + ')'; else seen[h] = 1; return h; });
  state.rows = rows.slice(1).map(r => keep.map(c => r[c] ?? null)).filter(r => r.some(v => v !== null && String(v).trim() !== ''));
  resetAnalyses(); detect(); state.max = 0; render();
}
function resetAnalyses() { state.results = { I: [], L: [], H: [] }; state.log = []; }
function msg(t) { $('#msg').textContent = t; $('#msg').hidden = !t; if (t) setTimeout(() => { $('#msg').hidden = true; }, 9000); }

/* ---------- reconhecimento automático ---------- */
const LIKERT = [
  { 'discordo totalmente': 1, 'discordo fortemente': 1, 'discordo': 2, 'discordo parcialmente': 2, 'nem concordo nem discordo': 3, 'neutro': 3, 'indiferente': 3, 'concordo parcialmente': 4, 'concordo': 4, 'concordo totalmente': 5, 'concordo fortemente': 5 },
  { 'nunca': 1, 'raramente': 2, 'as vezes': 3, 'frequentemente': 4, 'muitas vezes': 4, 'sempre': 5 },
  { 'muito insatisfeito': 1, 'insatisfeito': 2, 'nem satisfeito nem insatisfeito': 3, 'satisfeito': 4, 'muito satisfeito': 5 }
];
const SEVEN = { 'discordo totalmente': 1, 'discordo': 2, 'discordo parcialmente': 3, 'nem concordo nem discordo': 4, 'neutro': 4, 'concordo parcialmente': 5, 'concordo': 6, 'concordo totalmente': 7 };
const ORDERS = [
  ['fundamental incompleto', 'fundamental', 'fundamental completo', 'medio incompleto', 'medio', 'ensino medio', 'medio completo', 'superior incompleto', 'superior', 'superior completo', 'especializacao', 'pos-graduacao', 'mestrado', 'doutorado', 'pos-doutorado'],
  ['muito baixo', 'baixo', 'medio', 'alto', 'muito alto'], ['nenhum', 'pouco', 'moderado', 'muito'], ['pessimo', 'ruim', 'regular', 'bom', 'otimo']
];
const missingSet = () => new Set(state.missing.split(';').map(norm).filter(Boolean));
function rawCol(c) { const m = missingSet(); return state.rows.map(r => { const v = r[c]; if (v === null || v === undefined) return null; const s = String(v).trim(); return s === '' || m.has(norm(s)) ? null : s; }); }
const toNum = s => { if (s === null) return null; const t = String(s).replace(/\s/g, ''); return /^-?\d+([.,]\d+)?$/.test(t) ? parseFloat(t.replace(',', '.')) : NaN; };
function detect() {
  const info = state.headers.map((name, c) => {
    const vals = rawCol(c).filter(v => v !== null), uniq = [...new Set(vals)], nums = vals.map(toNum), isNum = vals.length && nums.every(x => !Number.isNaN(x));
    return { c, name, vals, uniq, nums, isNum, ints: isNum && nums.every(Number.isInteger) };
  });
  const prefix = n => { const m = n.match(/^(.*?)[\s_.-]*\d+$/); return m && m[1] ? m[1] : ''; };
  const count = {}; info.forEach(i => { const p = prefix(i.name); if (p) count[p] = (count[p] || 0) + 1; });
  state.vars = info.map(i => {
    const v = { c: i.c, name: i.name, type: 'nominal', why: '', order: [], map: null, min: 1, max: 5, reverse: false, scale: '' };
    const n = norm(i.name), u = i.uniq.map(norm), p = prefix(i.name);
    const set = (t, why) => { v.type = t; v.why = why; };
    const lik = i.uniq.length ? [...LIKERT, SEVEN].find(m => u.every(x => x in m)) : null;
    const ord = ORDERS.find(o => u.length > 1 && u.every(x => o.includes(x)));
    if (!i.vals.length) set('ignore', 'coluna sem respostas');
    else if (/^(id|codigo|participante|matricula|nome|email|e-mail|cpf|n)$/.test(n) || /carimbo|timestamp/.test(n)) set('id', 'o nome indica identificação');
    else if (/evoc|^palavra|associacao livre/.test(n) && !i.isNum) set('evoc', 'o nome indica evocação livre');
    else if (lik) { set('likert', 'respostas em rótulos de concordância ou frequência'); v.map = lik; v.max = Math.max(...Object.values(lik)); }
    else if (ord) { set('ordinal', 'categorias com ordem conhecida'); v.order = [...i.uniq].sort((a, b) => ord.indexOf(norm(a)) - ord.indexOf(norm(b))); }
    else if (i.isNum) {
      const lo = Math.min(...i.nums), hi = Math.max(...i.nums), k = i.uniq.length;
      if (k === 2) set('nominal', 'número com apenas 2 valores: parece código de categoria');
      else if (i.ints && lo >= 0 && hi <= 10 && p && count[p] >= 3) { set('likert', 'série de itens numerados com respostas inteiras curtas'); v.min = lo >= 1 ? 1 : 0; v.max = hi <= 4 && lo >= 1 ? (hi === 4 ? 4 : 5) : hi <= 5 ? 5 : hi <= 7 ? 7 : 10; }
      else if (i.ints && lo >= 1 && hi <= 7 && k <= 7) { set('ordinal', 'poucos números inteiros: confirme se é Likert, ordem ou código'); v.order = [...i.uniq].sort((a, b) => toNum(a) - toNum(b)); }
      else set('quant', 'valores numéricos variados');
    }
    else if (i.uniq.length === i.vals.length && i.vals.length > 10) set(i.vals.every(x => x.length < 15) ? 'id' : 'text', 'cada linha tem um valor diferente');
    else if (i.uniq.length > Math.max(15, i.vals.length * .4)) set('text', 'muitas respostas textuais distintas');
    else set('nominal', 'categorias em texto');
    if (v.type === 'likert' && p) v.scale = p.replace(/[\s_.-]+$/, '');
    return v;
  });
}

/* ---------- acesso aos valores ---------- */
function values(v) {
  if (v.items) { const cols = v.items.map(values); return state.rows.map((_, i) => { const x = cols.map(c => c[i]).filter(y => y !== null); return x.length >= Math.ceil(.8 * cols.length) ? S.mean(x) : null; }); }
  const raw = rawCol(v.c);
  if (v.type === 'quant') return raw.map(s => { const x = toNum(s); return Number.isNaN(x) ? null : x; });
  if (v.type === 'likert') return raw.map(s => { if (s === null) return null; let x = v.map && norm(s) in v.map ? v.map[norm(s)] : toNum(s); if (x === null || Number.isNaN(x) || x < v.min || x > v.max) return null; return v.reverse ? v.min + v.max - x : x; });
  if (v.type === 'ordinal') { const o = levelsOf(v); return raw.map(s => s === null ? null : o.indexOf(s) + 1 || null); }
  if (v.type === 'evoc') return raw.map(s => s === null ? null : s.toLowerCase().replace(/[.;,!?]+$/, '').trim());
  return raw;
}
function levelsOf(v) {
  const u = [...new Set(rawCol(v.c).filter(x => x !== null))];
  if (v.type === 'ordinal') { const kept = v.order.filter(x => u.includes(x)); return kept.concat(u.filter(x => !kept.includes(x))); }
  return u.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
}
function labels(v) { return v.type === 'likert' ? Array.from({ length: v.max - v.min + 1 }, (_, i) => String(v.min + i)) : levelsOf(v); }
function catValues(v) { return v.type === 'likert' ? values(v).map(x => x === null ? null : String(x)) : rawCol(v.c); }
function scales() {
  const m = {}; state.vars.forEach(v => { if (v.type === 'likert' && v.scale) (m[v.scale] ||= []).push(v); });
  return Object.entries(m).filter(([, it]) => it.length >= 2).map(([name, items]) => ({ key: 'S:' + name, name: 'Escore ' + name, type: 'quant', items }));
}
function allVars() { return state.vars.filter(v => !['ignore', 'id', 'text'].includes(v.type)).map(v => Object.assign(v, { key: 'C:' + v.c })).concat(scales()); }
const byKey = k => allVars().find(v => v.key === k);
const byType = (...t) => allVars().filter(v => t.includes(v.type));
const numeric = () => byType('quant', 'likert', 'ordinal');
const cats = () => byType('nominal', 'ordinal', 'likert').filter(v => { const k = labels(v).length; return k >= 2 && k <= 15; });
function complete(vars, getters) { const cols = vars.map((v, i) => (getters?.[i] || values)(v)); const rows = []; state.rows.forEach((_, i) => { const r = cols.map(c => c[i]); if (r.every(x => x !== null)) rows.push(r); }); return rows; }

/* ---------- objetos de resultado ---------- */
function result(stage, title, refs = []) { const r = { id: 'r' + (++state.seq), stage, title, refs, blocks: [], include: true }; r.text = t => { r.blocks.push({ type: 'text', text: t }); return r; }; r.table = (title, columns, rows, note) => { r.blocks.push({ type: 'table', title, columns, rows, note }); return r; }; r.fig = (title, img, note) => { r.blocks.push({ type: 'figure', title, ...img, note }); return r; }; r.assume = items => { r.blocks.push({ type: 'assume', items }); return r; }; return r; }
const A = (name, ok, detail) => ({ name, ok, detail });
function addResult(r) { const list = state.results[r.stage], i = list.findIndex(x => x.title === r.title); if (i >= 0) list[i] = r; else list.push(r); }

/* ---------- I: inspeção descritiva ---------- */
function freqResult(v) {
  const data = catValues(v).filter(x => x !== null), lv = labels(v), counts = lv.map(l => data.filter(x => x === l).length), n = data.length;
  let acc = 0; const rows = lv.map((l, i) => { acc += counts[i]; const row = [l, counts[i], pct(counts[i], n)]; if (v.type === 'ordinal') row.push(pct(acc, n)); return row; });
  const r = result('I', v.name, ['apa']);
  const mode = lv[counts.indexOf(Math.max(...counts))];
  r.text(`Variável ${v.type === 'ordinal' ? 'ordinal' : 'nominal'} com ${n} respostas válidas e ${state.rows.length - n} ausentes. Categoria mais frequente (moda): ${mode}.` + (v.type === 'ordinal' ? ` Mediana: ${lv[Math.round(S.median(values(v).filter(x => x !== null))) - 1]}.` : ''));
  r.table(`Distribuição de frequências de ${v.name}`, ['Categoria', 'n', '%'].concat(v.type === 'ordinal' ? ['% acumulado'] : []), rows);
  r.fig(`Frequência das categorias de ${v.name}`, Charts.bars(lv, counts));
  const small = lv.filter((_, i) => counts[i] < Math.max(5, .05 * n));
  if (small.length) r.text(`Atenção: categoria(s) com poucos casos (${small.join(', ')}). Avalie se faz sentido teórico agrupá-las antes de cruzar variáveis.`);
  return r;
}
function quantResult(v) {
  const x = values(v).filter(y => y !== null), n = x.length, sw = S.shapiroWilk(x), q1 = S.quantile(x, .25), q3 = S.quantile(x, .75), iqr = q3 - q1;
  const out = x.filter(y => y < q1 - 1.5 * iqr || y > q3 + 1.5 * iqr).length;
  const r = result('I', v.name, ['apa', 'shapiro', 'kim']);
  r.table(`Estatísticas descritivas de ${v.name}`, ['n', 'M', 'DP', 'Mdn', 'Q1', 'Q3', 'Mín.', 'Máx.', 'Assimetria', 'Curtose'], [[n, f(S.mean(x)), f(S.sd(x)), f(S.median(x)), f(q1), f(q3), f(Math.min(...x)), f(Math.max(...x)), f(S.skew(x)), f(S.kurt(x))]], 'M = média; DP = desvio-padrão; Mdn = mediana; Q = quartil.');
  r.fig(`Distribuição de ${v.name}`, Charts.hist(x, v.name), 'A linha representa a curva normal com a mesma média e desvio-padrão.');
  r.assume([A('Normalidade (Shapiro-Wilk)', sw.p > .05, `W = ${f01(sw.W, 3)}, ${pTxt(sw.p)}`), A('Forma da distribuição aceitável para n ≥ 30', n >= 30 && Math.abs(S.skew(x)) < 2 && Math.abs(S.kurt(x)) < 7, '|assimetria| < 2 e |curtose| < 7'), A('Valores extremos (regra 1,5 × IQR)', out === 0, out ? out + ' caso(s). Confira se são erros de digitação; não exclua sem justificativa.' : 'nenhum')]);
  return r;
}
function likertResult(name, items) {
  const lv = labels(items[0]), r = result('I', 'Itens da escala ' + name, ['likert', 'cronbach', 'mcdonald']);
  const rows = items.map(v => { const x = values(v).filter(y => y !== null); return [v.name + (v.reverse ? ' (invertido)' : ''), x.length, f(S.mean(x)), f(S.sd(x)), f(S.median(x), 1), ...lv.map(l => pct(x.filter(y => y === +l).length, x.length))]; });
  r.table(`Respostas aos itens da escala ${name}`, ['Item', 'n', 'M', 'DP', 'Mdn', ...lv.map(l => '% ' + l)], rows);
  r.fig(`Distribuição das respostas aos itens de ${name}`, Charts.likert(items.map(v => v.name), lv, items.map(v => { const x = values(v).filter(y => y !== null); return lv.map(l => x.filter(y => y === +l).length / x.length); })), 'Categorias mais escuras indicam valores mais altos.');
  const M = complete(items);
  if (items.length >= 2 && M.length > 10) {
    let rel; try { rel = S.reliability(M); } catch (e) { return r.text('Não foi possível calcular a consistência interna: há itens sem variação ou idênticos.'); }
    r.table(`Consistência interna da escala ${name}`, ['Itens', 'n', 'α de Cronbach', 'ω de McDonald'], [[rel.k, rel.n, f01(rel.alpha), f01(rel.omega)]], 'ω calculado a partir de solução de um fator (fatoração do eixo principal).');
    r.table(`Análise dos itens da escala ${name}`, ['Item', 'Correlação item-total corrigida', 'α se o item for excluído'], items.map((v, i) => [v.name, f01(rel.items[i].rit), f01(rel.items[i].alphaDel)]));
    r.assume([A('Consistência interna (α ≥ 0,70)', rel.alpha >= .7, 'α = ' + f01(rel.alpha) + (rel.alpha >= .7 ? '' : '. Interprete o escore com cautela ou analise os itens separadamente.')), A('Itens na mesma direção (correlação item-total ≥ 0,30)', rel.items.every(i => i.rit >= .3), rel.items.some(i => i.rit < 0) ? 'Há correlação negativa: verifique se o item precisa ser invertido (etapa R).' : 'valores baixos indicam item que mede outra coisa'), A('Unidimensionalidade', null, 'α e ω supõem um só fator. Verifique com a análise fatorial na etapa H.')]);
  }
  return r;
}
function runInspection() {
  state.results.I = [];
  const sc = scales(), inScale = new Set(sc.flatMap(s => s.items.map(i => i.c)));
  byType('nominal', 'ordinal').forEach(v => { if (labels(v).length <= 30 && values(v).some(x => x !== null)) addResult(freqResult(v)); });
  byType('likert').filter(v => !inScale.has(v.c)).forEach(v => addResult(freqResult(v)));
  sc.forEach(s => addResult(likertResult(s.items[0].scale, s.items)));
  byType('quant').forEach(v => { if (values(v).filter(x => x !== null).length >= 3) addResult(quantResult(v)); });
  logDec('Descritivas geradas para todas as variáveis marcadas para uso.');
}

/* ---------- L: ligações bivariadas ---------- */
const kind = v => v.type === 'quant' ? 'num' : v.type === 'nominal' ? 'nom' : 'ord';
function plan(a, b) {
  if (a.type === 'evoc' || b.type === 'evoc') return null;
  if ((a.items && a.items.some(i => i.c === b.c)) || (b.items && b.items.some(i => i.c === a.c))) return null;
  let ka = kind(a), kb = kind(b), fam, g, y;
  const groupable = v => kind(v) !== 'num' && labels(v).length >= 2 && labels(v).length <= 10;
  if (ka === 'nom' || kb === 'nom') {
    g = ka === 'nom' ? a : b; y = g === a ? b : a;
    if (!groupable(g)) return { fam: 'no', label: 'Não elegível', why: `${g.name} tem categorias demais (ou uma só). Agrupe categorias.` };
    if (kind(y) === 'nom') { if (!groupable(y)) return { fam: 'no', label: 'Não elegível', why: `${y.name} tem categorias demais (ou uma só).` }; fam = 'chi'; }
    else fam = 'group';
  } else if (ka === 'num' && kb === 'num') { fam = 'corr'; g = a; y = b; }
  else if (ka === 'num' || kb === 'num') { y = ka === 'num' ? a : b; g = y === a ? b : a; fam = groupable(g) && labels(g).length <= 4 ? 'group' : 'rank'; }
  else { fam = 'rank'; g = a; y = b; }
  const n = complete([g, y], [fam === 'chi' || fam === 'group' ? catValues : values, fam === 'chi' ? catValues : values]).length;
  const label = fam === 'chi' ? 'Qui-quadrado / Fisher + V de Cramer' : fam === 'group' ? (labels(g).length === 2 ? 't de Student, Welch ou Mann-Whitney' : 'ANOVA, Welch ou Kruskal-Wallis') : fam === 'corr' ? 'Correlação de Pearson ou Spearman' : 'Spearman e tau-b de Kendall';
  let why = '', ok = true;
  if (n < 10) return { fam: 'no', label: 'Não elegível', why: `apenas ${n} casos completos` };
  if (fam === 'group') { const rows = complete([g, y], [catValues, values]), min = Math.min(...[...new Set(rows.map(r => r[0]))].map(l => rows.filter(r => r[0] === l).length)); if (min < 5) { ok = false; why = `há grupo com só ${min} caso(s): resultado instável`; } }
  if (n < 30 && ok) { ok = false; why = 'amostra pequena (n < 30): baixo poder estatístico'; }
  return { fam, g, y, n, label, ok, why };
}
const normalEnough = x => { if (x.length < 3) return false; const sw = S.shapiroWilk(x); return sw.p > .05 || (x.length >= 30 && Math.abs(S.skew(x)) < 2 && Math.abs(S.kurt(x)) < 7); };
const swTxt = x => { const s = S.shapiroWilk(x); return Number.isNaN(s.p) ? 'não calculável' : `W = ${f01(s.W, 3)}, ${pTxt(s.p)}`; };
const mag = (v, cuts) => { const a = Math.abs(v); return a < cuts[0] ? 'muito pequeno' : a < cuts[1] ? 'pequeno' : a < cuts[2] ? 'médio' : 'grande'; };

function runPair(a, b) {
  const pl = plan(a, b); if (!pl || pl.fam === 'no') return null;
  const { g, y, fam } = pl, r = result('L', `${g.name} × ${y.name}`);
  const indepA = A('Independência das observações', state.design.indep === 'sim' ? true : null, state.design.indep === 'sim' ? 'declarada pelo(a) pesquisador(a): um caso por participante' : 'não confirmada');
  if (fam === 'chi') {
    const rows = complete([g, y], [catValues, catValues]), lg = [...new Set(rows.map(x => x[0]))], ly = [...new Set(rows.map(x => x[1]))];
    const ord = (v, l) => labels(v).filter(x => l.includes(x)), L1 = ord(g, lg), L2 = ord(y, ly);
    if (L1.length < 2 || L2.length < 2) return null;
    const tab = L1.map(i => L2.map(j => rows.filter(x => x[0] === i && x[1] === j).length)), c = S.chiSquare(tab);
    const okE = c.minE >= 1 && c.pctLow <= .2, two = L1.length === 2 && L2.length === 2;
    r.refs = ['cochran', 'cramer'];
    r.table(`Tabulação cruzada de ${g.name} por ${y.name}`, [g.name, ...L2.map(x => x), 'Total'], L1.map((l, i) => [l, ...tab[i].map((n, j) => `${n} (${pct(n, c.rt[i])}%)`), c.rt[i]]).concat([['Total', ...c.ct, c.N]]), 'Percentuais calculados na linha.');
    let p, stat;
    if (!okE && two) { const fi = S.fisher2x2(tab); p = fi.p; stat = `teste exato de Fisher, ${pTxt(p)}, OR = ${f(fi.or)}`; r.refs.push('fisher'); }
    else if (!okE) { const mc = S.monteCarloChi(tab); p = mc.p; stat = `χ²(${c.df}, N = ${c.N}) = ${f(c.chi)}, ${pTxt(p)} por simulação de Monte Carlo (${mc.B} permutações)`; }
    else { p = c.p; stat = `χ²(${c.df}, N = ${c.N}) = ${f(c.chi)}, ${pTxt(p)}`; }
    const k = Math.min(L1.length, L2.length) - 1;
    r.text(`${stat}. V de Cramer = ${f01(c.V)} (efeito ${mag(c.V, [.1 / Math.sqrt(k), .3 / Math.sqrt(k), .5 / Math.sqrt(k)])}). Em linguagem simples: ${sig(p)}.`);
    r.table(`Resíduos padronizados ajustados: ${g.name} × ${y.name}`, [g.name, ...L2], L1.map((l, i) => [l, ...c.res[i].map(v => f(v) + (Math.abs(v) > 1.96 ? '*' : ''))]), '* |resíduo| > 1,96: célula que se afasta do esperado (acima, se positivo; abaixo, se negativo).');
    r.fig(`Percentual de ${y.name} em cada categoria de ${g.name}`, Charts.grouped(L1, L2, tab.map((row, i) => row.map(n => 100 * n / c.rt[i]))));
    r.assume([indepA, A('Categorias mutuamente exclusivas', true, 'cada caso aparece em uma única célula'), A('Frequências esperadas (≤ 20% abaixo de 5 e nenhuma abaixo de 1)', okE, `${f(100 * c.pctLow, 0)}% abaixo de 5; mínima = ${f(c.minE)}` + (okE ? '' : '. Foi usado o teste exato ou a simulação.'))]);
    r.stat = { p, test: two && !okE ? 'Fisher' : 'χ²', es: 'V = ' + f01(c.V) };
  } else if (fam === 'group') {
    const rows = complete([g, y], [catValues, values]), lv = labels(g).filter(l => rows.some(x => x[0] === l));
    const groups = lv.map(l => rows.filter(x => x[0] === l).map(x => x[1])).filter(x => x.length >= 2), names = lv.filter(l => rows.filter(x => x[0] === l).length >= 2);
    if (groups.length < 2 || S.sd(groups.flat()) === 0) return null;
    const isNum = kind(y) === 'num', normal = isNum && groups.every(x => normalEnough(x) && S.sd(x) > 0), param = isNum && (state.method === 'par' ? groups.every(x => S.sd(x) > 0) : state.method === 'npar' ? false : normal);
    const lev = S.levene(groups), homo = lev.p > .05;
    r.table(`Descritivas de ${y.name} por ${g.name}`, [g.name, 'n', 'M', 'DP', 'Mdn', 'IQR'], groups.map((x, i) => [names[i], x.length, f(S.mean(x)), f(S.sd(x)), f(S.median(x)), f(S.quantile(x, .75) - S.quantile(x, .25))]));
    let p, txt, test, es, post = null;
    if (groups.length === 2) {
      if (param) { const t = S.tTest(groups[0], groups[1], !homo); p = t.p; test = homo ? 't de Student' : 't de Welch'; es = 'd = ' + f(t.d); txt = `${test}: t(${fdf(t.df)}) = ${f(t.t)}, ${pTxt(p)}; diferença das médias = ${f(t.diff)}, IC 95% [${f(t.ci[0])}; ${f(t.ci[1])}]; d de Cohen = ${f(t.d)} (efeito ${mag(t.d, [.2, .5, .8])}).`; r.refs = ['cohen', homo ? 'student' : 'welch', 'levene']; }
      else { const u = S.mannWhitney(groups[0], groups[1]); p = u.p; test = 'Mann-Whitney'; es = 'r bisserial = ' + f01(u.rrb); txt = `Teste U de Mann-Whitney: U = ${f(u.U, 1)}, z = ${f(u.z)}, ${pTxt(p)}; correlação bisserial de postos = ${f01(u.rrb)} (efeito ${mag(u.rrb, [.1, .3, .5])}).`; r.refs = ['mw', 'kerby']; }
    } else if (param) {
      if (homo) { const a1 = S.anova(groups); p = a1.p; test = 'ANOVA'; es = 'η² = ' + f01(a1.eta2); txt = `ANOVA de um fator: F(${a1.df1}, ${a1.df2}) = ${f(a1.F)}, ${pTxt(p)}; η² = ${f01(a1.eta2)}, ω² = ${f01(a1.omega2)} (efeito ${mag(a1.eta2, [.01, .06, .14])}).`; r.refs = ['cohen', 'levene']; }
      else { const w = S.welchAnova(groups); p = w.p; test = 'ANOVA de Welch'; es = 'η² = ' + f01(S.anova(groups).eta2); txt = `ANOVA de Welch: F(${w.df1}, ${f(w.df2)}) = ${f(w.F)}, ${pTxt(p)}; ${es}.`; r.refs = ['welchA', 'levene']; }
      post = { title: 'Comparações múltiplas (t de Welch com correção de Holm)', cols: ['Comparação', 'Diferença das médias', 't', 'gl', 'p ajustado', 'd'], rows: S.pairwiseWelch(groups).map(o => [`${names[o.i]} × ${names[o.j]}`, f(o.diff), f(o.t), f(o.df), fp(o.padj), f(o.d)]) }; r.refs.push('holm');
    } else {
      const k = S.kruskal(groups); p = k.p; test = 'Kruskal-Wallis'; es = 'ε² = ' + f01(k.eps2); txt = `Teste de Kruskal-Wallis: H(${k.df}) = ${f(k.H)}, ${pTxt(p)}; ε² = ${f01(k.eps2)}.`; r.refs = ['kw'];
      post = { title: 'Comparações múltiplas de Dunn com correção de Holm', cols: ['Comparação', 'z', 'p ajustado'], rows: S.dunn(groups).map(o => [`${names[o.i]} × ${names[o.j]}`, f(o.z), fp(o.padj)]) }; r.refs.push('dunn', 'holm');
    }
    r.text(txt + ` Em linguagem simples: ${sig(p)}.`);
    if (post && p < .05) r.table(`${post.title}: ${y.name} por ${g.name}`, post.cols, post.rows);
    r.fig(`Distribuição de ${y.name} por ${g.name}`, Charts.box(names, groups), 'Caixa: quartis; linha: mediana; losango: média.');
    const as = [indepA];
    if (isNum) { groups.forEach((x, i) => as.push(A(`Normalidade em "${names[i]}"`, normalEnough(x), swTxt(x) + (x.length >= 30 ? `; assimetria ${f(S.skew(x))}, curtose ${f(S.kurt(x))}` : '')))); as.push(A('Homogeneidade de variâncias (Levene, mediana)', homo, `F(${lev.df1}, ${lev.df2}) = ${f(lev.F)}, ${pTxt(lev.p)}` + (homo || !param ? '' : '. Foi usada a correção de Welch.'))); }
    else as.push(A('Variável dependente ordinal', true, 'por isso foi usado um teste baseado em postos'));
    as.push(A('Decisão do aplicativo', null, param ? 'teste paramétrico' : 'teste não paramétrico' + (state.method === 'npar' ? ' (escolha do(a) pesquisador(a))' : '')));
    r.assume(as); r.stat = { p, test, es };
  } else {
    const rows = complete([g, y]), x = rows.map(v => v[0]), z = rows.map(v => v[1]);
    if (S.sd(x) === 0 || S.sd(z) === 0) return null;
    const normal = fam === 'corr' && normalEnough(x) && normalEnough(z), param = fam === 'corr' && (state.method === 'par' || (state.method === 'auto' && normal));
    const sp = S.spearman(x, z), pe = S.pearson(x, z);
    let p, test, es, txt;
    if (param) { p = pe.p; test = 'Pearson'; es = 'r = ' + f01(pe.r); txt = `Correlação de Pearson: r(${pe.df}) = ${f01(pe.r)}, IC 95% [${f01(pe.ci[0])}; ${f01(pe.ci[1])}], ${pTxt(p)}; r² = ${f01(pe.r ** 2)}. Spearman, para conferência: ρ = ${f01(sp.r)}.`; r.refs = ['pearson', 'cohen']; }
    else { p = sp.p; test = 'Spearman'; es = 'ρ = ' + f01(sp.r); txt = `Correlação de Spearman: ρ(${sp.df}) = ${f01(sp.r)}, ${pTxt(p)}.`; r.refs = ['spearman', 'cohen']; if (fam === 'rank' && x.length <= 3000) { const k = S.kendallTauB(x, z); txt += ` Tau-b de Kendall = ${f01(k.tau)}, ${pTxt(k.p)}.`; r.refs.push('kendall'); } }
    const rv = param ? pe.r : sp.r;
    r.text(`${txt} Relação ${rv >= 0 ? 'positiva' : 'negativa'}, de magnitude ${mag(rv, [.1, .3, .5])}. Em linguagem simples: ${sig(p)}. Correlação não demonstra causa.`);
    r.fig(`Relação entre ${g.name} e ${y.name}`, Charts.scatter(x, z, g.name, y.name, param), fam === 'rank' ? 'Pontos com leve deslocamento para mostrar sobreposições.' : undefined);
    const as = [indepA];
    if (fam === 'corr') as.push(A('Normalidade de ' + g.name, normalEnough(x), swTxt(x)), A('Normalidade de ' + y.name, normalEnough(z), swTxt(z)), A('Linearidade e ausência de extremos influentes', null, 'confira no gráfico de dispersão: a nuvem deve acompanhar uma reta'));
    else as.push(A('Relação monotônica', null, 'confira no gráfico: uma variável tende a subir (ou descer) quando a outra sobe'), A('Nível de medida pelo menos ordinal', true, 'atendido'));
    r.assume(as); r.stat = { p, test, es };
  }
  return r;
}
function runPaired(vars) {
  const names = vars.map(v => v.name), r = result('L', 'Medidas repetidas: ' + names.join(', '));
  if (vars.every(v => kind(v) === 'nom' && labels(v).length === 2)) {
    if (vars.length !== 2) throw new Error('McNemar compara exatamente duas medidas binárias.');
    const rows = complete(vars, [catValues, catValues]), l = labels(vars[0]);
    if (!rows.every(x => l.includes(x[1]))) throw new Error('As duas medidas precisam usar as mesmas categorias.');
    const t = l.map(a => l.map(b => rows.filter(x => x[0] === a && x[1] === b).length)), m = S.mcnemar(t[0][1], t[1][0]);
    r.refs = ['mcnemar']; r.table(`Mudança entre ${names[0]} e ${names[1]}`, [`${names[0]} \\ ${names[1]}`, ...l], l.map((a, i) => [a, ...t[i]]));
    r.text(`Teste de McNemar${m.exact ? ' (exato, binomial)' : ': χ²(1) = ' + f(m.chi)}, ${pTxt(m.p)}. ${sig(m.p)}.`);
    r.assume([A('Mesmas pessoas nas duas medidas', true, 'declarado ao escolher a análise'), A('Variável binária', true, 'atendido')]); r.stat = { p: m.p, test: 'McNemar', es: '—' };
    return r;
  }
  if (vars.some(v => kind(v) === 'nom')) throw new Error('Escolha apenas medidas numéricas, ordinais ou Likert (ou duas binárias).');
  const rows = complete(vars); if (rows.length < 6) throw new Error('São necessários ao menos 6 casos completos.');
  const cols = S.columns(rows);
  r.table('Descritivas das medidas repetidas', ['Medida', 'n', 'M', 'DP', 'Mdn'], cols.map((c, i) => [names[i], c.length, f(S.mean(c)), f(S.sd(c)), f(S.median(c))]));
  if (vars.length === 2) {
    const d = cols[0].map((v, i) => v - cols[1][i]), num = vars.every(v => kind(v) === 'num'), param = num && (state.method === 'par' || (state.method === 'auto' && normalEnough(d)));
    if (S.sd(d) === 0) throw new Error('As diferenças entre as duas medidas são todas iguais.');
    if (param) { const t = S.pairedT(cols[0], cols[1]); r.refs = ['student', 'cohen']; r.text(`Teste t pareado: t(${t.df}) = ${f(t.t)}, ${pTxt(t.p)}; diferença média = ${f(t.diff)}, IC 95% [${f(t.ci[0])}; ${f(t.ci[1])}]; dz = ${f(t.dz)}. Em linguagem simples: ${sig(t.p)}.`); r.stat = { p: t.p, test: 't pareado', es: 'dz = ' + f(t.dz) }; }
    else { const w = S.wilcoxonSR(cols[0], cols[1]); r.refs = ['wilcoxon']; r.text(`Teste de Wilcoxon para postos sinalizados: W = ${f(w.W, 1)}, z = ${f(w.z)}, ${pTxt(w.p)}; r bisserial = ${f01(w.rrb)} (${w.n} pares com diferença). Em linguagem simples: ${sig(w.p)}.`); r.stat = { p: w.p, test: 'Wilcoxon', es: 'r = ' + f01(w.rrb) }; }
    r.assume([A('Medidas pareadas (mesmas pessoas ou pares)', true, 'declarado ao escolher a análise'), A('Normalidade das diferenças', normalEnough(d), swTxt(d)), A('Simetria das diferenças (para Wilcoxon)', Math.abs(S.skew(d)) < 1, 'assimetria = ' + f(S.skew(d)))]);
  } else {
    const q = S.friedman(rows); r.refs = ['friedman', 'holm'];
    r.text(`Teste de Friedman: χ²(${q.df}) = ${f(q.Q)}, ${pTxt(q.p)}; W de Kendall = ${f01(q.W)}. Em linguagem simples: ${sig(q.p)}.`);
    if (q.p < .05) { const pr = []; for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) pr.push([i, j, S.wilcoxonSR(cols[i], cols[j])]); const adj = S.holm(pr.map(x => x[2].p)); r.table('Comparações pareadas de Wilcoxon com correção de Holm', ['Comparação', 'z', 'p ajustado'], pr.map((x, k) => [`${names[x[0]]} × ${names[x[1]]}`, f(x[2].z), fp(adj[k])])); }
    r.assume([A('Mesmas pessoas em todas as medidas', true, 'declarado ao escolher a análise'), A('Pelo menos três medidas ordinais ou numéricas', true, 'atendido')]); r.stat = { p: q.p, test: 'Friedman', es: 'W = ' + f01(q.W) };
  }
  r.fig('Distribuição das medidas repetidas', Charts.box(names, cols));
  return r;
}
function summaryL() {
  const res = state.results.L.filter(r => r.stat && r.include); if (res.length < 2) return null;
  const adj = S.holm(res.map(r => r.stat.p));
  const s = { id: 'sumL', stage: 'L', title: 'Síntese das análises bivariadas', refs: ['holm'], include: true, blocks: [{ type: 'table', title: 'Síntese das análises bivariadas com correção para múltiplos testes', columns: ['Variáveis', 'Teste', 'Efeito', 'p', 'p ajustado (Holm)'], rows: res.map((r, i) => [r.title, r.stat.test, r.stat.es, fp(r.stat.p), fp(adj[i])]), note: 'Quanto mais testes, maior a chance de um resultado "significativo" surgir por acaso. Priorize as hipóteses definidas antes de olhar os dados.' }] };
  return s;
}

/* ---------- H: multivariadas e TRS ---------- */
const predictors = () => allVars().filter(v => kind(v) !== 'ord' || v.type === 'likert' || v.type === 'ordinal').filter(v => v.type !== 'evoc' && (v.type !== 'nominal' || labels(v).length <= 8));
function design(dvKey, ivKeys, dvGet) {
  const dv = byKey(dvKey), ivs = ivKeys.map(byKey), rows = complete([dv, ...ivs], [dvGet || values, ...ivs.map(v => v.type === 'nominal' ? catValues : values)]);
  const names = [], makers = [];
  ivs.forEach((v, i) => { if (v.type === 'nominal') { const l = labels(v).filter(x => rows.some(r => r[i + 1] === x)); l.slice(1).forEach(x => { names.push(`${v.name}: ${x} (ref.: ${l[0]})`); makers.push(r => +(r[i + 1] === x)); }); } else { names.push(v.name); makers.push(r => r[i + 1]); } });
  const X = rows.map(r => makers.map(m => m(r)));
  S.columns(X.length ? X : [[0]]).forEach((c, j) => { if (new Set(c).size < 2) throw new Error(`"${names[j]}" não varia entre os casos completos.`); });
  return { dv, ivs, y: rows.map(r => r[0]), X, names };
}
const vifA = (names, v) => A('Ausência de multicolinearidade (VIF < 5)', v.every(x => x < 5), names.map((n, i) => `${n}: ${f(v[i])}`).join('; '));
const indepAssume = () => A('Independência das observações', state.design.indep === 'sim' ? true : null, state.design.indep === 'sim' ? 'um caso por participante' : 'não confirmada');

const MULTI = {
  linear: {
    title: 'Regressão linear múltipla', q: 'O que ajuda a explicar um escore numérico?', need: 'Dependente numérica (escore de escala ou quantitativa); preditoras numéricas, ordinais ou nominais.',
    fields: [{ id: 'dv', label: 'Variável dependente (numérica)', list: () => byType('quant') }, { id: 'ivs', label: 'Preditoras', list: predictors, multi: true }],
    check() { const n = state.rows.length, d = byType('quant').length; if (!d) return ['no', 'Não há variável quantitativa nem escore de escala para ser a dependente.']; if (n < 58) return ['no', `n = ${n}. A regra mínima é 50 + 8 × número de preditoras (58 para uma).`]; return ['ok', `Com n = ${n}, use até cerca de ${Math.floor((n - 50) / 8)} preditora(s) (regra 50 + 8m).`]; },
    run(p) {
      const d = design(p.dv, p.ivs), m = S.ols(d.y, d.X), n = d.y.length, k = d.names.length;
      if (n <= k + 5) throw new Error('Casos completos insuficientes para este número de preditoras.');
      const r = result('H', `Regressão linear: ${d.dv.name}`, ['green', 'bp', 'dw', 'cook', 'field']);
      r.text(`O modelo com ${k} termo(s) explicou ${f(100 * m.R2, 1)}% da variância de ${d.dv.name} (R² = ${f01(m.R2, 3)}; R² ajustado = ${f01(m.R2adj, 3)}), F(${m.df1}, ${m.df2}) = ${f(m.F)}, ${pTxt(m.p)}, n = ${n}.`);
      r.table(`Coeficientes da regressão linear para ${d.dv.name}`, ['Termo', 'B', 'EP', 'β', 't', 'p', 'IC 95% de B'], m.coef.map((c, i) => [i ? d.names[i - 1] : 'Constante', f(c.b, 3), f(c.se, 3), i ? f(c.beta) : '—', f(c.t), fp(c.p), `[${f(c.ci[0])}; ${f(c.ci[1])}]`]), 'B = coeficiente não padronizado; EP = erro-padrão; β = coeficiente padronizado.');
      r.fig('Resíduos em função dos valores preditos', Charts.scatter(m.fit, m.resid, 'Valores preditos', 'Resíduos', false), 'O esperado é uma nuvem sem forma definida em torno de zero.');
      r.fig('Gráfico Q-Q dos resíduos', Charts.qq(m.resid));
      const sw = S.shapiroWilk(m.resid), ck = Math.max(...m.cook);
      r.assume([indepAssume(), A('Tamanho amostral (n ≥ 50 + 8m)', n >= 50 + 8 * k, `n = ${n}, m = ${k}`), vifA(d.names, m.vif), A('Normalidade dos resíduos', sw.p > .05 || (n >= 100 && Math.abs(S.skew(m.resid)) < 2), `W = ${f01(sw.W, 3)}, ${pTxt(sw.p)}`), A('Homocedasticidade (Breusch-Pagan)', m.bp.p > .05, `LM = ${f(m.bp.LM)}, ${pTxt(m.bp.p)}`), A('Independência dos resíduos (Durbin-Watson entre 1,5 e 2,5)', m.dw > 1.5 && m.dw < 2.5, `DW = ${f(m.dw)}. Relevante quando a ordem das linhas tem significado.`), A('Sem casos muito influentes (distância de Cook < 1)', ck < 1, 'máximo = ' + f(ck)), A('Linearidade', null, 'confira no gráfico de resíduos')]);
      return r;
    }
  },
  logit: {
    title: 'Regressão logística binária', q: 'O que aumenta a chance de um "sim" (ou de pertencer a um grupo)?', need: 'Dependente com 2 categorias; preditoras de qualquer nível.',
    fields: [{ id: 'dv', label: 'Variável dependente (2 categorias)', list: () => byType('nominal').filter(v => labels(v).length === 2) }, { id: 'ivs', label: 'Preditoras', list: predictors, multi: true }],
    check() { const c = byType('nominal').filter(v => labels(v).length === 2); if (!c.length) return ['no', 'Não há variável nominal com exatamente duas categorias.']; const m = Math.max(...c.map(v => { const x = catValues(v).filter(y => y !== null), a = x.filter(y => y === x[0]).length; return Math.min(a, x.length - a); })); return m < 20 ? ['no', `A categoria menos frequente tem só ${m} casos. São necessários cerca de 10 por preditora e pelo menos 20 no total.`] : ['ok', `Use até cerca de ${Math.floor(m / 10)} termo(s) preditor(es) (10 eventos por termo).`]; },
    run(p) {
      const dv = byKey(p.dv), l = labels(dv);
      if (p.ivs.includes(p.dv)) throw new Error('A dependente não pode ser preditora.');
      const d = design(p.dv, p.ivs, v => catValues(v).map(x => x === null ? null : l.indexOf(x))), m = S.logistic(d.y, d.X), n = d.y.length, ev = Math.min(S.sum(d.y), n - S.sum(d.y)), k = d.names.length;
      const r = result('H', `Regressão logística: ${dv.name}`, ['peduzzi', 'hosmer', 'nagelkerke']);
      r.text(`Evento modelado: ${dv.name} = "${l[1]}" (referência: "${l[0]}"). Modelo: χ²(${m.df}) = ${f(m.chi)}, ${pTxt(m.p)}; R² de Nagelkerke = ${f01(m.nagelkerke)}. Classificação correta: ${f(100 * m.accuracy, 1)}% (acertando sempre a categoria maior: ${f(100 * m.baseline, 1)}%), n = ${n}.`);
      r.table(`Regressão logística binária para ${dv.name}`, ['Termo', 'B', 'EP', 'Wald', 'p', 'OR', 'IC 95% da OR'], m.coef.map((c, i) => [i ? d.names[i - 1] : 'Constante', f(c.b, 3), f(c.se, 3), f(c.wald), fp(c.p), f(c.or), `[${f(c.ci[0])}; ${f(c.ci[1])}]`]), 'OR = razão de chances. OR > 1 aumenta a chance do evento; OR < 1 diminui.');
      r.table('Tabela de classificação (ponto de corte 0,50)', ['Observado', `Predito: ${l[0]}`, `Predito: ${l[1]}`], [[l[0], ...m.table[0]], [l[1], ...m.table[1]]]);
      r.assume([indepAssume(), A('Pelo menos 10 eventos por termo preditor', ev / k >= 10, `${ev} eventos para ${k} termo(s)`), vifA(d.names, m.vif), A('Convergência sem separação completa', m.conv && m.coef.every(c => c.se < 20), m.conv ? 'modelo convergiu' : 'não convergiu: não interprete'), A('Ajuste de Hosmer-Lemeshow (desejável p > 0,05)', m.hl.p > .05, `χ²(${m.hl.df}) = ${f(m.hl.chi)}, ${pTxt(m.hl.p)}`), A('Linearidade do logito para preditoras numéricas', null, 'verificação teórica; não é testada automaticamente')]);
      return r;
    }
  },
  efa: {
    title: 'Análise fatorial exploratória', q: 'Quais dimensões organizam os itens da minha escala?', need: 'Três ou mais itens Likert, ordinais ou quantitativos.',
    fields: [{ id: 'items', label: 'Itens', list: numeric, multi: true, def: () => byType('likert').map(v => v.key) }, { id: 'nf', label: 'Número de fatores', options: [['0', 'Decidir por análise paralela'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] }, { id: 'rot', label: 'Rotação', options: [['promax', 'Oblíqua (promax): fatores podem se correlacionar'], ['varimax', 'Ortogonal (varimax): fatores independentes']] }],
    check() { const k = byType('likert', 'quant').filter(v => !v.items).length, n = state.rows.length; if (k < 3) return ['no', 'São necessários ao menos 3 itens.']; if (n < 100) return ['no', `n = ${n}. Abaixo de 100 casos a solução fatorial é muito instável.`]; return [n < 5 * k ? 'warn' : 'ok', `n = ${n} para ${k} variáveis candidatas (${f(n / k, 1)} por variável; ideal ≥ 5 a 10).`]; },
    run(p) {
      const vars = p.items.map(byKey); if (vars.length < 3) throw new Error('Escolha pelo menos 3 itens.');
      const M = complete(vars), n = M.length, k = vars.length; if (n <= k + 10) throw new Error('Casos completos insuficientes.');
      const kb = S.kmoBartlett(M), eig = S.eigenSym(kb.R).values, pa = S.parallel(n, k);
      let auto = 0; while (auto < k && eig[auto] > pa[auto]) auto++; auto = Math.max(1, auto);
      const nf = Math.min(+p.nf || auto, k - 1), sol = S.paf(kb.R, nf); let L = sol.loadings, phi = null;
      if (nf > 1) { if (p.rot === 'varimax') L = S.varimax(L); else { const o = S.promax(L); L = o.loadings; phi = o.phi; } }
      const r = result('H', `Análise fatorial: ${vars.length} itens`, ['horn', 'kaiser', 'bartlett', 'field']);
      r.text(`Fatoração do eixo principal sobre correlações de Pearson (n = ${n}). KMO = ${f01(kb.kmo)}; esfericidade de Bartlett: χ²(${kb.df}) = ${f(kb.chi)}, ${pTxt(kb.p)}. A análise paralela sugeriu ${auto} fator(es); foram extraídos ${nf}${nf > 1 ? (p.rot === 'varimax' ? ', com rotação varimax' : ', com rotação promax') : ''}.`);
      const F = Array.from({ length: nf }, (_, i) => 'F' + (i + 1));
      r.table('Cargas fatoriais, comunalidades e adequação por item', ['Item', ...F, 'h²', 'MSA'], vars.map((v, i) => [v.name, ...L[i].map(x => f01(x) + (Math.abs(x) >= .3 ? '*' : '')), f01(sol.h2[i]), f01(kb.msa[i])]), '* carga ≥ |0,30|. h² = comunalidade; MSA = medida de adequação amostral.');
      r.table('Autovalores observados e da análise paralela', ['Fator', 'Autovalor', '% da variância total', 'Percentil 95 aleatório'], eig.slice(0, Math.min(k, 8)).map((e, i) => [i + 1, f(e), f(100 * e / k, 1), f(pa[i])]));
      if (phi) r.table('Correlações entre os fatores', ['', ...F], phi.map((row, i) => [F[i], ...row.map(x => f01(x))]));
      r.fig('Gráfico de sedimentação com análise paralela', Charts.scree(eig, pa), 'Retêm-se os fatores cuja linha observada (cheia) está acima da aleatória (tracejada).');
      const ordinal = vars.some(v => v.type !== 'quant');
      r.assume([indepAssume(), A('KMO ≥ 0,60', kb.kmo >= .6, f01(kb.kmo)), A('Bartlett significativo (p < 0,05)', kb.p < .05, pTxt(kb.p)), A('Razão casos por variável ≥ 5', n / k >= 5, f(n / k, 1)), A('Comunalidades ≥ 0,30', sol.h2.every(h => h >= .3), 'itens abaixo disso são mal explicados pelos fatores'), A('Nível de medida', ordinal ? null : true, ordinal ? 'itens ordinais tratados como intervalares; com poucas categorias ou forte assimetria, prefira correlações policóricas em programa especializado' : 'intervalar')]);
      r.text('Dar nome aos fatores é uma decisão teórica sua: leia juntos os itens com maiores cargas em cada um.');
      return r;
    }
  },
  cluster: {
    title: 'Análise de agrupamentos (k-médias)', q: 'Existem perfis diferentes de participantes?', need: 'Duas ou mais variáveis numéricas (de preferência escores de escala).',
    fields: [{ id: 'vars', label: 'Variáveis', list: () => byType('quant'), multi: true, def: () => byType('quant').filter(v => v.items).map(v => v.key) }, { id: 'k', label: 'Número de grupos', options: [['0', 'Escolher pela silhueta (2 a 6)'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] }],
    check() { const q = byType('quant').length; return q < 2 ? ['no', 'São necessárias ao menos 2 variáveis quantitativas ou escores.'] : state.rows.length < 50 ? ['no', 'Amostra menor que 50 casos.'] : ['ok', `${q} variáveis disponíveis.`]; },
    run(p) {
      const vars = p.vars.map(byKey); if (vars.length < 2) throw new Error('Escolha pelo menos 2 variáveis.');
      const M = complete(vars), Z = S.zscores(M); if (M.length > 3000) throw new Error('Limite de 3.000 casos para esta análise no navegador.');
      const tried = [2, 3, 4, 5, 6].map(k => { const km = S.kmeans(Z, k); return { k, km, sil: S.silhouette(Z, km.lab, k) }; });
      const best = +p.k ? tried.find(t => t.k === +p.k) : tried.reduce((a, b) => b.sil > a.sil ? b : a);
      const r = result('H', `Agrupamentos: ${vars.map(v => v.name).join(', ')}`, ['kmeans', 'rousseeuw']);
      r.text(`k-médias sobre ${vars.length} variáveis padronizadas (n = ${M.length}). Solução com ${best.k} grupos; silhueta média = ${f01(best.sil)}.`);
      r.table('Silhueta média por número de grupos', ['k', 'Silhueta'], tried.map(t => [t.k, f01(t.sil, 3)]), 'Valores mais próximos de 1 indicam grupos mais separados.');
      const gs = Array.from({ length: best.k }, (_, g) => M.filter((_, i) => best.km.lab[i] === g));
      r.table('Perfil dos agrupamentos (média na escala original)', ['Variável', ...gs.map((g, i) => `Grupo ${i + 1} (n = ${g.length})`)], vars.map((v, j) => [v.name, ...gs.map(g => f(S.mean(g.map(x => x[j]))))]));
      r.fig('Perfil dos agrupamentos em escores padronizados (z)', Charts.profile(vars.map(v => v.name), gs.map((_, g) => vars.map((_, j) => S.mean(Z.filter((_, i) => best.km.lab[i] === g).map(x => x[j]))))));
      r.assume([A('Variáveis na mesma métrica', true, 'padronizadas em escores z'), A('Estrutura de grupos discernível (silhueta ≥ 0,25)', best.sil >= .25, best.sil < .25 ? 'estrutura fraca: os grupos podem ser artificiais' : f01(best.sil)), A('Ausência de redundância forte (|r| < 0,90)', S.corrMatrix(M).every((row, i) => row.every((x, j) => i === j || Math.abs(x) < .9)), 'variáveis muito correlacionadas contam duas vezes'), A('Grupos com pelo menos 5% dos casos', gs.every(g => g.length >= .05 * M.length), gs.map(g => g.length).join(', '))]);
      r.text('Agrupamento é exploratório: sempre produz grupos, mesmo que não existam. Valide-os com a teoria e com variáveis que não entraram na análise.');
      return r;
    }
  },
  manova: {
    title: 'MANOVA (um fator)', q: 'Os grupos diferem em várias medidas ao mesmo tempo?', need: 'Um fator nominal ou ordinal e duas ou mais dependentes quantitativas correlacionadas.',
    fields: [{ id: 'g', label: 'Fator (grupos)', list: cats }, { id: 'dvs', label: 'Variáveis dependentes (numéricas)', list: () => byType('quant'), multi: true }],
    check() { return byType('quant').length < 2 ? ['no', 'São necessárias ao menos 2 dependentes quantitativas.'] : !cats().length ? ['no', 'Não há fator com 2 a 15 categorias.'] : ['ok', 'Cada grupo deve ter mais casos do que o número de dependentes (idealmente ≥ 20).']; },
    run(p) {
      const g = byKey(p.g), dvs = p.dvs.map(byKey); if (dvs.length < 2) throw new Error('Escolha pelo menos 2 dependentes.');
      const rows = complete([g, ...dvs], [catValues, ...dvs.map(() => values)]), lv = labels(g).filter(l => rows.some(r => r[0] === l));
      const ns = lv.map(l => rows.filter(r => r[0] === l).length); if (lv.length < 2 || Math.min(...ns) <= dvs.length) throw new Error('Há grupo com casos insuficientes.');
      const Y = rows.map(r => r.slice(1)), m = S.manova(Y, rows.map(r => r[0]), lv);
      const r = result('H', `MANOVA: ${dvs.map(v => v.name).join(', ')} por ${g.name}`, ['pillai', 'box', 'field']);
      r.text(`MANOVA com traço de Pillai: V = ${f01(m.V, 3)}, F(${fdf(m.df1)}, ${fdf(m.df2)}) = ${f(m.F)}, ${pTxt(m.p)}; η² parcial = ${f01(m.eta2)}.`);
      r.table(`Médias (e desvios-padrão) por ${g.name}`, ['Dependente', ...lv.map((l, i) => `${l} (n = ${ns[i]})`)], dvs.map((v, j) => [v.name, ...lv.map(l => { const x = rows.filter(r => r[0] === l).map(r => r[j + 1]); return `${f(S.mean(x))} (${f(S.sd(x))})`; })]));
      const uni = dvs.map((v, j) => S.anova(lv.map(l => rows.filter(r => r[0] === l).map(r => r[j + 1])))), adj = S.holm(uni.map(u => u.p));
      r.table('ANOVAs univariadas de seguimento', ['Dependente', 'F', 'gl', 'p ajustado (Holm)', 'η²'], dvs.map((v, j) => [v.name, f(uni[j].F), `${uni[j].df1}; ${uni[j].df2}`, fp(adj[j]), f01(uni[j].eta2)]));
      const R = S.corrMatrix(Y), off = R.flatMap((row, i) => row.filter((_, j) => j > i).map(Math.abs));
      r.assume([indepAssume(), A('Dependentes correlacionadas, sem redundância (|r| < 0,90)', off.every(x => x < .9) && S.mean(off) > .1, 'média |r| = ' + f01(S.mean(off))), A('Homogeneidade das matrizes de covariância (M de Box, p > 0,001)', m.box.p > .001, `M = ${f(m.box.M)}, ${pTxt(m.box.p)}`), A('Normalidade em cada grupo', lv.every(l => dvs.every((_, j) => normalEnough(rows.filter(r => r[0] === l).map(r => r[j + 1])))), 'verificação univariada; a normalidade multivariada não é testada'), A('Tamanho dos grupos (≥ 20)', Math.min(...ns) >= 20, ns.join(', '))]);
      return r;
    }
  },
  ca: {
    title: 'Análise de correspondência (simples ou múltipla)', q: 'Como categorias se aproximam num mapa? (muito usada em TRS para estudar a ancoragem)', need: 'Duas variáveis categóricas (simples) ou três ou mais (múltipla).',
    fields: [{ id: 'vars', label: 'Variáveis categóricas', list: cats, multi: true }],
    check() { const k = cats().length; return k < 2 ? ['no', 'São necessárias ao menos 2 variáveis categóricas.'] : state.rows.length < 30 ? ['no', 'Amostra menor que 30.'] : ['ok', `${k} variáveis categóricas disponíveis.`]; },
    run(p) {
      const vars = p.vars.map(byKey); if (vars.length < 2) throw new Error('Escolha pelo menos 2 variáveis.');
      const rows = complete(vars, vars.map(() => catValues)), n = rows.length;
      const freq = vars.flatMap((v, j) => [...new Set(rows.map(r => r[j]))].map(l => rows.filter(r => r[j] === l).length / n));
      const multi = vars.length > 2, r = result('H', `Correspondência ${multi ? 'múltipla' : 'simples'}: ${vars.map(v => v.name).join(', ')}`, ['greenacre', 'doise']);
      let pts, iner, nd, chiP = null;
      if (!multi) {
        const L1 = labels(vars[0]).filter(l => rows.some(x => x[0] === l)), L2 = labels(vars[1]).filter(l => rows.some(x => x[1] === l));
        const tab = L1.map(a => L2.map(b => rows.filter(x => x[0] === a && x[1] === b).length)), res = S.caCore(tab), chi = S.chiSquare(tab); chiP = chi.p; nd = res.eig.length;
        iner = res.eig.map(e => e / res.inertia);
        pts = L1.map((l, i) => ({ l, s: 0, c: res.rows[i] })).concat(L2.map((l, i) => ({ l, s: 1, c: res.cols[i] })));
        r.text(`Análise de correspondência simples (n = ${n}). Inércia total = ${f(res.inertia, 3)}; χ²(${chi.df}) = ${f(chi.chi)}, ${pTxt(chi.p)}.`);
      } else {
        const res = S.mca(rows); nd = res.eig.length; iner = res.benzecri;
        pts = res.cats.map((c, i) => ({ l: `${vars[c.q].name}: ${c.v}`, s: c.q, c: res.cols[i] }));
        r.text(`Análise de correspondência múltipla (n = ${n}, ${vars.length} variáveis, ${res.cats.length} categorias). Percentuais de inércia corrigidos pelo método de Benzécri.`);
      }
      r.table('Inércia explicada por dimensão', ['Dimensão', '% da inércia', '% acumulada'], iner.slice(0, 5).map((v, i) => [i + 1, f(100 * v, 1), f(100 * S.sum(iner.slice(0, i + 1)), 1)]).filter((x, i) => iner[i] > 1e-6));
      r.table('Coordenadas principais das categorias', ['Categoria', 'Dimensão 1', 'Dimensão 2'], pts.map(q => [q.l, f(q.c[0]), nd > 1 ? f(q.c[1]) : '—']));
      r.fig('Mapa fatorial das categorias', Charts.map(pts, iner, nd), 'Categorias próximas tendem a ocorrer juntas; distantes do centro são mais distintivas.');
      r.assume([indepAssume(), A('Categorias com frequência ≥ 5%', freq.every(x => x >= .05), 'categorias raras distorcem o mapa: agrupe-as'), ...(multi ? [] : [A('Associação entre as variáveis (qui-quadrado)', chiP < .05, pTxt(chiP) + (chiP < .05 ? '' : '. Sem associação, o mapa descreve sobretudo ruído.'))]), A('Interpretação descritiva', null, 'não testa hipóteses; no modo simples, a distância entre uma linha e uma coluna não é diretamente interpretável')]);
      return r;
    }
  },
  proto: {
    title: 'Análise prototípica e similitude (TRS)', q: 'Qual a estrutura da representação social a partir das evocações?', need: 'Colunas de evocação livre, na ordem em que as palavras foram ditas.', trs: true,
    fields: [{ id: 'cols', label: 'Colunas de evocação (na ordem)', list: () => byType('evoc'), multi: true, def: () => byType('evoc').map(v => v.key) }, { id: 'minf', label: 'Frequência mínima', options: [['0', 'Automática (5% dos participantes)'], ['2', '2'], ['3', '3'], ['5', '5'], ['10', '10']] }],
    check() { const k = byType('evoc').length; return !k ? ['no', 'Não há colunas marcadas como "Evocação livre". Se coletou evocações, ajuste o tipo na etapa R.'] : state.rows.length < 30 ? ['warn', 'Menos de 30 participantes: resultado apenas exploratório.'] : ['ok', `${k} coluna(s) de evocação. Padronize sinônimos e grafias na planilha antes.`]; },
    run(p) {
      const vars = p.cols.map(byKey); if (!vars.length) throw new Error('Escolha as colunas de evocação.');
      const cols = vars.map(values), lists = state.rows.map((_, i) => cols.map(c => c[i]).filter(Boolean)).filter(l => l.length), n = lists.length;
      const minf = +p.minf || Math.max(2, Math.ceil(.05 * n)), pr = S.prototypical(lists, minf); if (!pr.kept.length) throw new Error('Nenhuma palavra atinge a frequência mínima. Reduza-a ou categorize sinônimos.');
      const r = result('H', 'Análise prototípica e de similitude', ['verges', 'abric', 'flament']);
      r.text(`${n} participantes produziram ${pr.total} evocações (sem repetições por pessoa), com ${pr.types} palavras diferentes. Frequência mínima: ${minf}. Frequência média das palavras retidas: ${f(pr.fm)}; ordem média de evocação geral: ${f(pr.om)}.`);
      const names = ['Núcleo central (alta frequência, evocada cedo)', '1ª periferia (alta frequência, evocada tarde)', 'Zona de contraste (baixa frequência, evocada cedo)', '2ª periferia (baixa frequência, evocada tarde)'];
      r.table('Quadrantes de Vergès', ['Quadrante', 'Palavras (frequência; ordem média)'], names.map((q, i) => [q, pr.kept.filter(o => o.q === i).map(o => `${o.w} (${o.f}; ${f(o.ome)})`).join(', ') || '—']), 'Os quadrantes indicam hipóteses de centralidade, que devem ser testadas (p. ex., técnica do questionamento).');
      const top = pr.kept.slice(0, 25), words = top.map(o => o.w), edges = S.similitude(lists, words);
      if (edges.length) { r.fig('Árvore máxima de similitude', Charts.network(words, top.map(o => o.f), edges), 'Espessura e número da aresta: participantes que evocaram as duas palavras.'); r.table('Coocorrências que compõem a árvore de similitude', ['Palavra A', 'Palavra B', 'Coocorrências'], edges.map(e => [words[e.i], words[e.j], e.c])); }
      r.assume([A('Evocação livre com o mesmo termo indutor', null, 'confirme que todos responderam à mesma pergunta'), A('Corpus lematizado (sinônimos, plural e grafia padronizados)', null, `${pr.types} formas diferentes; o aplicativo só iguala maiúsculas e pontuação final`), A('Número de participantes (≥ 100 é o usual)', n >= 100, String(n))]);
      return r;
    }
  }
};
