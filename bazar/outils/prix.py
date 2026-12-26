"""Le bazar de minuit : relève les vrais prix des produits du catalogue et écrit ../prix.js.
   Source : Insee, « Prix moyens de vente de détail » (Banque de données macroéconomiques, séries mensuelles), https://www.insee.fr/fr/plan-du-site/famille-bdm/103157792
   Données publiques réutilisables (licence ouverte Etalab 2.0), à citer : « Source : Insee ». L'accès aux séries ne demande ni compte ni clé.
   python3 prix.py          relève le dernier mois publié et réécrit ../prix.js
   Chaque produit de ../catalogue.js porte le numéro de sa série (idbank). Un produit qui n'a pas de prix pour le dernier mois (produit de saison) est laissé
   de côté : le jeu ne le sort pas. À relancer quand on veut des prix plus récents : l'Insee publie chaque mois, vers le 15, les prix du mois d'avant."""
import re,os,sys,json,datetime,urllib.request,xml.etree.ElementTree as ET
ICI=os.path.dirname(os.path.abspath(__file__))
MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
def catalogue():
    t=open(os.path.join(ICI,'..','catalogue.js'),encoding='utf8').read();t=t[t.index('const CATALOGUE=['):t.index('];')]
    return re.findall(r"^\['([a-z0-9]+)','[^']*','[^']*','(\d{9})'\]",t,re.M)
def releve(ids):
    u='https://api.insee.fr/series/BDM/data/SERIES_BDM/'+'+'.join(ids)+'?lastNObservations=4'
    x=urllib.request.urlopen(urllib.request.Request(u,headers={'Accept':'application/xml','User-Agent':'releve-de-prix'}),timeout=60).read()
    R={}
    for s in ET.fromstring(x).iter():
        if s.tag.endswith('Series'):
            O=sorted(((o.get('TIME_PERIOD'),o.get('OBS_VALUE')) for o in s if o.tag.endswith('Obs')),reverse=True)
            R[s.get('IDBANK')]=[(m,float(v)) for m,v in O if v not in(None,'NaN')]
    return R
if __name__=='__main__':
    C=catalogue();R={}
    for i in range(0,len(C),25):R.update(releve([b for _,b in C[i:i+25]]))
    dernier=max(o[0][0] for o in R.values() if o);P={};absents=[]
    for nom,b in C:
        o=R.get(b) or []
        if o and o[0][0]==dernier:P[nom]=round(o[0][1]*100)
        else:absents.append(nom)
    a,m=dernier.split('-');mois=MOIS[int(m)-1]+' '+a
    js="/* Fichier fabriqué par outils/prix.py : ne pas le retoucher à la main, relancer l'outil.\n   Prix moyens de vente de détail en France, relevés par l'Insee (licence ouverte Etalab 2.0). Les prix sont en centimes. */\n"
    js+="const PRIX={source:'Insee',mois:%s,periode:%s,releve:%s,\np:%s};\n"%(json.dumps(mois,ensure_ascii=False),json.dumps(dernier),json.dumps(datetime.date.today().isoformat()),json.dumps(P,separators=(',',':')).replace('"',''))
    open(os.path.join(ICI,'..','prix.js'),'w',encoding='utf8').write(js)
    print(len(P),'prix de',mois,'écrits dans prix.js');
    if absents:print('sans prix ce mois-là (laissés de côté) :',', '.join(absents))
