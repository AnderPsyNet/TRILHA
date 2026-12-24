# TRILHA: documentação

[Abrir o aplicativo](../index.html) · [Planilha-modelo](../exemplos/modelo-TRILHA.xlsx) · [Relatório de exemplo](../exemplos/relatorio-exemplo.docx)

## 1. Manual de uso

### Preparar a planilha
- Uma linha por participante, uma coluna por variável, nomes das variáveis na primeira linha.
- Itens da mesma escala com o mesmo prefixo e número: `atitude_1`, `atitude_2`.
- Evocações livres em `evocacao_1`, `evocacao_2`, na ordem em que foram ditas.
- Célula vazia significa sem resposta. Outros códigos (99, NA) são declarados na etapa T.
- Retire nomes, CPF, e-mail e outros dados que identifiquem participantes.
- Formatos aceitos: `.xlsx`, `.xlsm`, `.csv` e `.txt` delimitado. O formato antigo `.xls` não é aceito.

### Etapas
1. **Triagem:** carregar o arquivo, conferir ausentes e linhas repetidas, declarar se as observações são independentes.
2. **Reconhecimento:** confirmar o tipo de cada variável (nominal, ordinal, item Likert, quantitativa, evocação, texto, identificador), ordenar categorias, inverter itens e nomear escalas. O escore é a média dos itens, com ao menos 80% respondidos. O mapa mostra os caminhos abertos, com ressalva ou fechados.
3. **Inspeção:** frequências, medidas de tendência central e dispersão, gráficos, consistência interna.
4. **Ligações:** matriz de elegibilidade dos pares, execução dos testes escolhidos, medidas repetidas e síntese com correção de Holm.
5. **Horizontes:** técnicas multivariadas e análises próprias da Teoria das Representações Sociais.
6. **APA:** escolher o que entra no relatório e gerar o arquivo Word.

## 2. Métodos estatísticos

Nível de significância de 0,05, bilateral. Ausentes excluídos análise a análise.

**Regra de normalidade:** Shapiro-Wilk com p > 0,05, ou n ≥ 30 com assimetria absoluta < 2 e curtose absoluta < 7. O pesquisador pode forçar a escolha paramétrica ou não paramétrica.

### Bivariadas

| Situação | Teste | Pressupostos verificados ou indicados |
|---|---|---|
| Duas categóricas | Qui-quadrado; Fisher (2×2) ou Monte Carlo se houver frequências esperadas baixas; V de Cramer; resíduos ajustados | Independência; no máximo 20% das esperadas abaixo de 5 e nenhuma abaixo de 1 |
| Dois grupos e variável numérica | t de Student, t de Welch ou Mann-Whitney | Normalidade por grupo; homogeneidade (Levene com mediana) |
| Três ou mais grupos | ANOVA, ANOVA de Welch ou Kruskal-Wallis; comparações com correção de Holm | Os mesmos |
| Ordinais ou numéricas | Pearson, Spearman, tau-b de Kendall | Normalidade, linearidade ou monotonicidade |
| Medidas repetidas | t pareado, Wilcoxon, McNemar, Friedman | Mesmas pessoas; distribuição das diferenças |

### Multivariadas

| Técnica | Critérios e pressupostos |
|---|---|
| Regressão linear múltipla | n ≥ 50 + 8m; VIF < 5; resíduos normais; Breusch-Pagan; Durbin-Watson; distância de Cook; linearidade (gráfico) |
| Regressão logística binária | 10 eventos por termo; VIF; convergência; Hosmer-Lemeshow |
| Análise fatorial exploratória | n ≥ 100; KMO ≥ 0,60; Bartlett; eixo principal; análise paralela; rotação promax ou varimax |
| Agrupamentos (k-médias) | n ≥ 50; variáveis padronizadas; silhueta |
| MANOVA de um fator | Traço de Pillai; M de Box; correlação entre dependentes; tamanho dos grupos |
| Correspondência simples e múltipla | Categorias com ao menos 5%; correção de Benzécri na múltipla |

### Teoria das Representações Sociais
- **Análise prototípica:** quadrantes de Vergès pela frequência média e pela ordem média de evocação. Frequência mínima automática de 5% dos participantes.
- **Similitude:** árvore máxima a partir das coocorrências por participante.
- O aplicativo só iguala maiúsculas e pontuação final. Sinônimos e plurais precisam ser padronizados antes, na planilha.

### Fidedignidade
Alfa de Cronbach, ômega de McDonald (solução de um fator), correlação item-total corrigida e alfa se o item for excluído.

## 3. Validação

**Conferidos** contra SciPy, statsmodels ou NumPy, com valores concordantes: Shapiro-Wilk, Levene, ANOVA, t de Student e de Welch, Mann-Whitney, Kruskal-Wallis, qui-quadrado, Fisher, Pearson, Spearman, Kendall, Friedman, Wilcoxon, regressão linear (p, R², VIF, Breusch-Pagan), regressão logística, MANOVA, alfa de Cronbach, KMO, Bartlett, autovalores e inércia da correspondência simples.

**Ainda não conferidos** com outro programa: cargas fatoriais e rotações, análise paralela, ômega, agrupamentos, correspondência múltipla, ANOVA de Welch, comparações múltiplas, McNemar, análise prototípica e similitude. Confira no JASP, no jamovi ou no IRaMuTeQ antes de publicar.

## 4. Limites da versão 1.0
- Análise fatorial com correlações de Pearson, não policóricas.
- Sem ANOVA fatorial, modelos mistos, equações estruturais ou ponderação amostral.
- O texto automático descreve resultados; a interpretação teórica é do pesquisador.

## 5. Para quem for modificar
Na pasta `codigo/`: `stats.js` (cálculos), `app.js` (dados e análises), `ui.js` (telas), `charts.js` (figuras), `report.js` (Word), `template.html` (aparência). Para montar o aplicativo: `npm install && python3 build.py`.

As bibliotecas ExcelJS e docx estão incorporadas ao aplicativo; as licenças estão em `LICENCAS-DE-TERCEIROS.txt`.
