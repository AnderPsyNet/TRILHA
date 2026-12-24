# Uso (dentro da pasta testes/): python3 validacao_fidedignidade_correspondencia.py
import json,subprocess,numpy as np
from scipy import stats
r=np.random.default_rng(3);f=r.normal(size=(200,2));M=np.round(np.c_[[f[:,i//3]*.8+r.normal(size=200)*.7 for i in range(6)]].T,3)
tab=np.array([[20,10,5],[8,25,12],[6,9,30],[15,5,5]])
js="const S=require('../codigo/stats.js'),M=%s,t=%s;const k=S.kmoBartlett(M),c=S.caCore(t);console.log(JSON.stringify({a:S.alpha(M),k:k.kmo,c:k.chi,i:c.inertia,e:c.eig,ev:S.eigenSym(k.R).values}))"%(json.dumps(M.tolist()),json.dumps(tab.tolist()))
o=json.loads(subprocess.check_output(['node','-e',js]))
R=np.corrcoef(M.T);n,p=M.shape;Ri=np.linalg.inv(R);Q=-Ri/np.sqrt(np.outer(np.diag(Ri),np.diag(Ri)));np.fill_diagonal(Q,0);R0=R-np.eye(p)
P=tab/tab.sum();a=P.sum(1);b=P.sum(0);s=np.linalg.svd((P-np.outer(a,b))/np.sqrt(np.outer(a,b)),compute_uv=False)
for name,u,v in [('alpha',o['a'],p/(p-1)*(1-M.var(0,ddof=1).sum()/M.sum(1).var(ddof=1))),('kmo',o['k'],(R0**2).sum()/((R0**2).sum()+(Q**2).sum())),('bartlett',o['c'],-(n-1-(2*p+5)/6)*np.log(np.linalg.det(R))),('ca',o['i'],stats.chi2_contingency(tab)[0]/tab.sum()),('ca eig',o['e'],s[:len(o['e'])]**2),('eigen',o['ev'],np.sort(np.linalg.eigvalsh(R))[::-1])]:
    print(name,np.allclose(u,v,rtol=1e-6))
