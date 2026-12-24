# Uso (dentro da pasta testes/): python3 validacao_estatistica.py
import json,subprocess,numpy as np,pandas as pd
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor
from statsmodels.multivariate.manova import MANOVA
from statsmodels.stats.diagnostic import het_breuschpagan
rng=np.random.default_rng(1)
a=list(np.round(rng.normal(10,2,40),2));b=list(np.round(rng.gamma(3,3,33),2));c=list(np.round(rng.normal(12,4,28),2))
X=rng.normal(size=(120,3));y=X@[1,.5,0]+rng.normal(size=120);yb=(rng.random(120)<1/(1+np.exp(-X[:,0]))).astype(int)
tab=[[12,30,8],[25,10,15]]
x=list(rng.integers(1,6,60));z=list(rng.integers(1,6,60))
json.dump(dict(a=a,b=b,c=c,X=X.tolist(),y=y.tolist(),yb=yb.tolist(),tab=tab,x=[int(v) for v in x],z=[int(v) for v in z],sw=[list(rng.exponential(size=n)) for n in (3,5,8,11,12,50,500)]),open('t.json','w'))
js="""const S=require('../codigo/stats.js'),d=require('./t.json');const{a,b,c,X,y,yb,tab,x,z}=d;const g=y.map((_,i)=>i%3);
const o=S.ols(y,X),l=S.logistic(yb,X),m=S.manova(X,g,[0,1,2]);
console.log(JSON.stringify({sw:d.sw.map(v=>S.shapiroWilk(v).p),lev:S.levene([a,b,c]).p,an:S.anova([a,b,c]).p,tt:S.tTest(a,b,false).p,we:S.tTest(a,b,true).p,mw:S.mannWhitney(a,b).p,kw:S.kruskal([a,b,c]).p,chi:S.chiSquare(tab).p,fi:S.fisher2x2([[3,9],[10,4]]).p,pe:S.pearson(x,z).p,sp:S.spearman(x,z).r,kt:[S.kendallTauB(x,z).tau,S.kendallTauB(x,z).p],fr:S.friedman(a.slice(0,28).map((v,i)=>[v,b[i],c[i]])).p,wx:S.wilcoxonSR(a.slice(0,33),b).p,ols:o.coef.map(k=>k.p),R2:o.R2,vif:o.vif,bp:o.bp.p,log:l.coef.map(k=>[k.b,k.se]),man:[m.V,m.p]}))"""
r=json.loads(subprocess.check_output(['node','-e',js]))
def chk(n,u,v,tol=1e-4):
    u,v=np.ravel(u),np.ravel(v);ok=np.allclose(u,v,rtol=tol,atol=tol)
    print(('OK ' if ok else 'FALHA ')+n,'' if ok else (u,v))
sw=json.load(open('t.json'))['sw']
chk('shapiro',r['sw'],[stats.shapiro(v).pvalue for v in sw],2e-3)
chk('levene',r['lev'],stats.levene(a,b,c).pvalue);chk('anova',r['an'],stats.f_oneway(a,b,c).pvalue)
chk('t',r['tt'],stats.ttest_ind(a,b).pvalue);chk('welch',r['we'],stats.ttest_ind(a,b,equal_var=False).pvalue)
chk('mw',r['mw'],stats.mannwhitneyu(a,b,method='asymptotic').pvalue);chk('kw',r['kw'],stats.kruskal(a,b,c).pvalue)
chk('chi',r['chi'],stats.chi2_contingency(tab,correction=False).pvalue);chk('fisher',r['fi'],stats.fisher_exact([[3,9],[10,4]]).pvalue)
chk('pearson',r['pe'],stats.pearsonr(x,z).pvalue);chk('spearman',r['sp'],stats.spearmanr(x,z).statistic)
kt=stats.kendalltau(x,z);chk('kendall',r['kt'],[kt.statistic,kt.pvalue],1e-3)
chk('friedman',r['fr'],stats.friedmanchisquare(a[:28],b[:28],c).pvalue);chk('wilcoxon',r['wx'],stats.wilcoxon(a[:33],b,correction=False,method='asymptotic').pvalue)
m=sm.OLS(y,sm.add_constant(X)).fit();chk('ols',r['ols'],m.pvalues);chk('R2',r['R2'],m.rsquared)
chk('vif',r['vif'],[variance_inflation_factor(sm.add_constant(X),i) for i in (1,2,3)]);chk('bp',r['bp'],het_breuschpagan(m.resid,sm.add_constant(X))[1])
lg=sm.Logit(yb,sm.add_constant(X)).fit(disp=0);chk('logit',r['log'],np.c_[lg.params,lg.bse])
df=pd.DataFrame(X,columns=list('abc'));df['g']=np.arange(120)%3
t=MANOVA.from_formula('a+b+c~C(g)',df).mv_test().results['C(g)']['stat']
chk('manova',r['man'],[t.loc["Pillai's trace",'Value'],t.loc["Pillai's trace",'Pr > F']])
