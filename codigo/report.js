/* TRILHA – relatório Word em APA 7 */
const REFS = {
  apa: 'American Psychological Association. (2020). Publication manual of the American Psychological Association (7th ed.). https://doi.org/10.1037/0000165-000',
  abric: 'Abric, J.-C. (1994). Pratiques sociales et représentations. Presses Universitaires de France.',
  bartlett: 'Bartlett, M. S. (1954). A note on the multiplying factors for various chi square approximations. Journal of the Royal Statistical Society: Series B, 16(2), 296–298.',
  box: 'Box, G. E. P. (1949). A general distribution theory for a class of likelihood criteria. Biometrika, 36(3–4), 317–346.',
  bp: 'Breusch, T. S., & Pagan, A. R. (1979). A simple test for heteroscedasticity and random coefficient variation. Econometrica, 47(5), 1287–1294.',
  cochran: 'Cochran, W. G. (1954). Some methods for strengthening the common χ² tests. Biometrics, 10(4), 417–451.',
  cohen: 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum.',
  cook: 'Cook, R. D. (1977). Detection of influential observation in linear regression. Technometrics, 19(1), 15–18.',
  cramer: 'Cramér, H. (1946). Mathematical methods of statistics. Princeton University Press.',
  cronbach: 'Cronbach, L. J. (1951). Coefficient alpha and the internal structure of tests. Psychometrika, 16(3), 297–334.',
  doise: 'Doise, W., Clémence, A., & Lorenzi-Cioldi, F. (1992). Représentations sociales et analyses de données. Presses Universitaires de Grenoble.',
  dunn: 'Dunn, O. J. (1964). Multiple comparisons using rank sums. Technometrics, 6(3), 241–252.',
  dw: 'Durbin, J., & Watson, G. S. (1951). Testing for serial correlation in least squares regression. II. Biometrika, 38(1–2), 159–178.',
  field: 'Field, A. (2018). Discovering statistics using IBM SPSS statistics (5th ed.). Sage.',
  fisher: 'Fisher, R. A. (1922). On the interpretation of χ² from contingency tables, and the calculation of P. Journal of the Royal Statistical Society, 85(1), 87–94.',
  flament: 'Flament, C. (1981). L’analyse de similitude: Une technique pour les recherches sur les représentations sociales. Cahiers de Psychologie Cognitive, 1(4), 375–395.',
  friedman: 'Friedman, M. (1937). The use of ranks to avoid the assumption of normality implicit in the analysis of variance. Journal of the American Statistical Association, 32(200), 675–701.',
  green: 'Green, S. B. (1991). How many subjects does it take to do a regression analysis? Multivariate Behavioral Research, 26(3), 499–510.',
  greenacre: 'Greenacre, M. (2017). Correspondence analysis in practice (3rd ed.). Chapman & Hall/CRC.',
  holm: 'Holm, S. (1979). A simple sequentially rejective multiple test procedure. Scandinavian Journal of Statistics, 6(2), 65–70.',
  horn: 'Horn, J. L. (1965). A rationale and test for the number of factors in factor analysis. Psychometrika, 30(2), 179–185.',
  hosmer: 'Hosmer, D. W., Lemeshow, S., & Sturdivant, R. X. (2013). Applied logistic regression (3rd ed.). Wiley.',
  kaiser: 'Kaiser, H. F. (1974). An index of factorial simplicity. Psychometrika, 39(1), 31–36.',
  kendall: 'Kendall, M. G. (1938). A new measure of rank correlation. Biometrika, 30(1–2), 81–93.',
  kerby: 'Kerby, D. S. (2014). The simple difference formula: An approach to teaching nonparametric correlation. Comprehensive Psychology, 3, Article 11.IT.3.1.',
  kim: 'Kim, H.-Y. (2013). Statistical notes for clinical researchers: Assessing normal distribution (2) using skewness and kurtosis. Restorative Dentistry & Endodontics, 38(1), 52–54.',
  kmeans: 'MacQueen, J. (1967). Some methods for classification and analysis of multivariate observations. In Proceedings of the Fifth Berkeley Symposium on Mathematical Statistics and Probability (Vol. 1, pp. 281–297). University of California Press.',
  kw: 'Kruskal, W. H., & Wallis, W. A. (1952). Use of ranks in one-criterion variance analysis. Journal of the American Statistical Association, 47(260), 583–621.',
  levene: 'Brown, M. B., & Forsythe, A. B. (1974). Robust tests for the equality of variances. Journal of the American Statistical Association, 69(346), 364–367.',
  likert: 'Likert, R. (1932). A technique for the measurement of attitudes. Archives of Psychology, 22(140), 1–55.',
  mcdonald: 'McDonald, R. P. (1999). Test theory: A unified treatment. Lawrence Erlbaum.',
  mcnemar: 'McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. Psychometrika, 12(2), 153–157.',
  mw: 'Mann, H. B., & Whitney, D. R. (1947). On a test of whether one of two random variables is stochastically larger than the other. The Annals of Mathematical Statistics, 18(1), 50–60.',
  nagelkerke: 'Nagelkerke, N. J. D. (1991). A note on a general definition of the coefficient of determination. Biometrika, 78(3), 691–692.',
  pearson: 'Pearson, K. (1896). Mathematical contributions to the theory of evolution. III. Regression, heredity, and panmixia. Philosophical Transactions of the Royal Society of London. Series A, 187, 253–318.',
  peduzzi: 'Peduzzi, P., Concato, J., Kemper, E., Holford, T. R., & Feinstein, A. R. (1996). A simulation study of the number of events per variable in logistic regression analysis. Journal of Clinical Epidemiology, 49(12), 1373–1379.',
  pillai: 'Pillai, K. C. S. (1955). Some new test criteria in multivariate analysis. The Annals of Mathematical Statistics, 26(1), 117–121.',
  rousseeuw: 'Rousseeuw, P. J. (1987). Silhouettes: A graphical aid to the interpretation and validation of cluster analysis. Journal of Computational and Applied Mathematics, 20, 53–65.',
  shapiro: 'Shapiro, S. S., & Wilk, M. B. (1965). An analysis of variance test for normality (complete samples). Biometrika, 52(3–4), 591–611.',
  spearman: 'Spearman, C. (1904). The proof and measurement of association between two things. The American Journal of Psychology, 15(1), 72–101.',
  student: 'Student. (1908). The probable error of a mean. Biometrika, 6(1), 1–25.',
  verges: 'Vergès, P. (1992). L’évocation de l’argent: Une méthode pour la définition du noyau central d’une représentation. Bulletin de Psychologie, 45(405), 203–209.',
  welch: 'Welch, B. L. (1947). The generalization of “Student’s” problem when several different population variances are involved. Biometrika, 34(1–2), 28–35.',
  welchA: 'Welch, B. L. (1951). On the comparison of several mean values: An alternative approach. Biometrika, 38(3–4), 330–336.',
  wilcoxon: 'Wilcoxon, F. (1945). Individual comparisons by ranking methods. Biometrics Bulletin, 1(6), 80–83.'
};
const b64 = url => Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));

async function makeReport() {
  const D = docx, FONT = 'Times New Roman', TW = 9360;
  const run = (text, o = {}) => new D.TextRun({ text: String(text), ...o });
  const P = (content, o = {}) => new D.Paragraph({ children: typeof content === 'string' ? [run(content)] : content, ...o });
  const body = t => P(t, { indent: { firstLine: 720 } });
  const H = (t, level) => new D.Paragraph({ text: t, heading: level });
  let nt = 0, nfig = 0;
  const none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, rule = { style: D.BorderStyle.SINGLE, size: 6, color: '000000' };

  function table(b) {
    const cols = b.columns.length, size = cols > 9 ? 16 : cols > 6 ? 18 : 22;
    const need = b.columns.map((c, j) => Math.max(...[c, ...b.rows.map(r => r[j])].flatMap(v => String(v).replace(/([<=>]) /g, '$1_').split(/\s+/)).map(w => Math.min(w.length, 18))) * size * 5.6 + 160);
    const want = b.columns.map((c, j) => Math.max(need[j], Math.min(40, Math.max(String(c).length * .7, ...b.rows.map(r => String(r[j]).length))) * size * 5.6));
    const tn = need.reduce((a, x) => a + x, 0), extra = want.map((x, j) => x - need[j]), te = extra.reduce((a, x) => a + x, 0) || 1;
    const tw = want.reduce((a, x) => a + x, 0), widths = tw <= TW ? want.map(x => Math.floor(TW * x / tw)) : need.map((x, j) => Math.floor(tn >= TW ? TW * x / tn : x + (TW - tn) * extra[j] / te));
    const cell = (v, j, head, last) => new D.TableCell({
      width: { size: widths[j], type: D.WidthType.DXA }, margins: { top: 40, bottom: 40, left: 70, right: 70 },
      borders: { left: none, right: none, top: head ? rule : none, bottom: head || last ? rule : none },
      children: [P([run(v, { size })], { alignment: j ? D.AlignmentType.CENTER : D.AlignmentType.LEFT, spacing: { line: 240, lineRule: D.LineRuleType.AUTO, after: 0 }, keepNext: !last })]
    });
    nt++;
    const out = [
      P([run('Tabela ' + nt, { bold: true })], { keepNext: true }),
      P([run(b.title, { italics: true })], { keepNext: true }),
      new D.Table({
        width: { size: widths.reduce((a, x) => a + x, 0), type: D.WidthType.DXA }, columnWidths: widths,
        borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
        rows: [new D.TableRow({ tableHeader: true, cantSplit: true, children: b.columns.map((c, j) => cell(c, j, true)) }), ...b.rows.map((r, i) => new D.TableRow({ cantSplit: true, children: r.map((v, j) => cell(v, j, false, i === b.rows.length - 1)) }))]
      })
    ];
    out.push(b.note ? P([run('Nota. ', { italics: true, size: 20 }), run(b.note, { size: 20 })], { spacing: { after: 240 } }) : P('', {}));
    return out;
  }
  function figure(b) {
    nfig++;
    const w = 600, h = Math.round(w * b.h / b.w);
    return [
      P([run('Figura ' + nfig, { bold: true })], { keepNext: true }),
      P([run(b.title, { italics: true })], { keepNext: true }),
      P([new D.ImageRun({ type: 'png', data: b64(b.img), transformation: { width: w, height: h }, altText: { title: b.title, description: b.title, name: 'Figura ' + nfig } })], { spacing: { line: 240, lineRule: D.LineRuleType.AUTO }, keepNext: !!b.note }),
      ...(b.note ? [P([run('Nota. ', { italics: true, size: 20 }), run(b.note, { size: 20 })], { spacing: { after: 240 } })] : [])
    ];
  }

  const m = state.meta, title = m.title || 'Relatório de análise de dados';
  const stages = { I: 'Análises descritivas', L: 'Análises bivariadas', H: 'Análises multivariadas e estruturais' };
  const chosen = s => state.results[s].filter(r => r.include);
  const sum = summaryL();
  const all = ['I', 'L', 'H'].flatMap(chosen), refs = new Set(['apa']);
  all.forEach(r => r.refs.forEach(k => refs.add(k))); if (sum && chosen('L').length > 1) refs.add('holm');

  const c = [];
  for (let i = 0; i < 4; i++) c.push(P(''));
  const center = { alignment: D.AlignmentType.CENTER };
  c.push(P([run(title, { bold: true })], center), P(''));
  [m.author, m.inst, new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).forEach(t => c.push(P(t, center)));
  if (state.fake) c.push(P(''), P([run('DADOS FICTÍCIOS DE DEMONSTRAÇÃO: os resultados não têm valor científico.', { bold: true })], center));
  c.push(new D.Paragraph({ children: [new D.PageBreak()] }));

  c.push(P([run(title, { bold: true })], center));
  if (m.question) c.push(body('Pergunta ou objetivo: ' + m.question));
  c.push(H('Método', D.HeadingLevel.HEADING_1), H('Base de dados e preparação', D.HeadingLevel.HEADING_2));
  const count = t => state.vars.filter(v => v.type === t).length;
  c.push(body(`A base analisada contém ${state.rows.length} casos e ${state.headers.length} colunas, das quais ${count('nominal')} foram tratadas como nominais, ${count('ordinal')} como ordinais, ${count('likert')} como itens Likert, ${count('quant')} como quantitativas e ${count('evoc')} como evocações livres. Os códigos tratados como ausentes, além de células vazias, foram: ${state.missing || 'nenhum'}. Os casos ausentes foram excluídos análise a análise, razão pela qual o n pode variar.`));
  const sc = scales();
  if (sc.length) c.push(body('Os escores de escala correspondem à média dos itens (mínimo de 80% de itens respondidos): ' + sc.map(s => `${s.name} (${s.items.map(i => i.name + (i.reverse ? ', invertido' : '')).join('; ')})`).join('; ') + '.'));
  c.push(H('Procedimentos de análise', D.HeadingLevel.HEADING_2));
  c.push(body('As análises foram executadas no aplicativo TRILHA (versão 1.0). Adotou-se α = ' + (state.dec === ',' ? '0,05' : '.05') + ', bilateral. A normalidade foi avaliada pelo teste de Shapiro-Wilk, considerando-se aceitável, para n ≥ 30, assimetria absoluta menor que 2 e curtose absoluta menor que 7 (Kim, 2013; Shapiro & Wilk, 1965). Os pressupostos de cada análise são apresentados junto aos resultados.'));
  if (all.some(r => r.refs.includes('kim')) === false) refs.add('kim');
  refs.add('kim'); refs.add('shapiro');

  c.push(H('Resultados', D.HeadingLevel.HEADING_1));
  for (const s of ['I', 'L', 'H']) {
    const list = chosen(s); if (!list.length) continue;
    c.push(H(stages[s], D.HeadingLevel.HEADING_2));
    if (s === 'L' && sum && list.length > 1) sum.blocks.forEach(b => c.push(...table(b)));
    for (const r of list) {
      c.push(H(r.title, D.HeadingLevel.HEADING_3));
      for (const b of r.blocks) {
        if (b.type === 'text') c.push(body(b.text));
        else if (b.type === 'table') c.push(...table(b));
        else if (b.type === 'figure') c.push(...figure(b));
        else c.push(...table({ title: 'Verificação de pressupostos: ' + r.title, columns: ['Pressuposto', 'Situação', 'Evidência'], rows: b.items.map(a => [a.name, a.ok === true ? 'Atendido' : a.ok === false ? 'Atenção' : 'A verificar', a.detail]) }));
      }
    }
  }
  c.push(new D.Paragraph({ children: [new D.PageBreak()] }), P([run('Referências', { bold: true })], center));
  const italic = t => { /* itálico no título do livro ou no periódico e volume */
    const j = t.match(/^(.*?\)\. .*?[.?!] )([^.]*?, \d+)(\(.*|, .*)$/);
    if (j && !/^In /.test(j[2])) return [run(j[1]), run(j[2], { italics: true }), run(j[3])];
    const bk = t.match(/^(.*?\)\. )(.+?)((?: \([\dstndrh]+ ed\.\))?\. .*)$/);
    return bk ? [run(bk[1]), run(bk[2], { italics: true }), run(bk[3])] : [run(t)];
  };
  [...refs].map(k => REFS[k]).filter(Boolean).sort((a, b) => a.localeCompare(b)).forEach(t => c.push(P(italic(t), { indent: { left: 720, hanging: 720 } })));
  c.push(new D.Paragraph({ children: [new D.PageBreak()] }), P([run('Apêndice', { bold: true })], center), P([run('Registro das decisões analíticas', { bold: true })], center));
  state.log.forEach(t => c.push(P(t, { numbering: { reference: 'dec', level: 0 } })));

  const head = (level, extra) => ({ id: 'Heading' + level, name: 'heading ' + level, basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000', italics: level === 3 }, paragraph: { keepNext: true, outlineLevel: level - 1, ...extra } });
  const doc = new D.Document({
    creator: m.author || 'TRILHA', title,
    styles: { default: { document: { run: { font: FONT, size: 24, language: { value: 'pt-BR' } }, paragraph: { spacing: { line: 480, lineRule: D.LineRuleType.AUTO } } } }, paragraphStyles: [head(1, { alignment: D.AlignmentType.CENTER }), head(2), head(3)] },
    numbering: { config: [{ reference: 'dec', levels: [{ level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } }, headers: { default: new D.Header({ children: [P([new D.TextRun({ children: [D.PageNumber.CURRENT] })], { alignment: D.AlignmentType.RIGHT })] }) }, children: c }]
  });
  return D.Packer.toBlob(doc);
}
