import argparse
import sqlite3, random, json, math
from pathlib import Path
root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description='Generate a fictional commercial dataset.')
parser.add_argument('--seed', type=int, default=829)
parser.add_argument('--output', type=Path, default=root / 'docs')
args = parser.parse_args()
d = args.output
d.mkdir(parents=True, exist_ok=True)
db = d / 'commercialiq.sqlite'
if db.exists():
    db.unlink()
c = sqlite3.connect(db)
c.executescript((root / 'docs' / 'schema.sql').read_text(encoding='utf-8'))
products=[(1,'Air circuit breaker','Power distribution',12000,6800),(2,'Molded case breaker','Power distribution',3200,1770),(3,'Energy meter','Digital monitoring',1200,650),(4,'Automatic transfer switch','Power continuity',8500,5300),(5,'UPS module','Power continuity',18000,11500),(6,'Building controller','Smart buildings',2200,1210),(7,'Protection relay','Power distribution',4600,2550),(8,'Gateway module','Digital monitoring',1600,840)]
c.executemany('INSERT INTO products VALUES(?,?,?,?,?)',products)
sectors=['Data centers','Infrastructure','Commercial buildings','Utilities','Industrial']
regions=['Western','Central','Eastern']
names=['Vertex','Nexa','Aster','Atlas','Meridian','Nova','Orion','Summit','Arbor','Helix','Cobalt','Pulse','Delta','Crescent','Horizon']
customers=[(i+1,n+' Systems',sectors[i%5],regions[i%3]) for i,n in enumerate(names)]
c.executemany('INSERT INTO customers VALUES(?,?,?,?)',customers)
r = random.Random(args.seed)
rows=[]
# Fictional pre-quote predictors and stochastic outcomes; not estimated from real data.
seasonal = [.85,.88,.95,1.02,1.05,1.00,.88,.90,1.08,1.12,1.18,1.25]
for year in range(2024, 2027):
    for month in range(1, 13):
        for _ in range(100):
            product, customer = r.randint(1,8), r.randint(1,15)
            qty = max(1, round(r.randint(3,30)*seasonal[month-1]*(1+.10*(year-2024))))
            discount = round(r.uniform(.04,.35),3)
            competition, lead, relationship = r.randint(1,5), r.randint(7,90), r.randint(1,5)
            logit = (.35+1.05*(relationship-3)-.90*(competition-3)-.035*(lead-45)
                     +4*(discount-.18)+r.gauss(0,.4))
            probability = 1/(1+math.exp(-logit))
            open_rate = .03 if year<2026 else (.30 if month>=10 else .10)
            stage = 'Open' if r.random()<open_rate else ('Won' if r.random()<probability else 'Lost')
            rows.append((len(rows)+1,customer,product,year,month,competition,lead,relationship,qty,discount,stage))
c.executemany('INSERT INTO opportunities VALUES(?,?,?,?,?,?,?,?,?,?,?)',rows)
c.commit()
c.row_factory = sqlite3.Row
(d/'data.json').write_text(json.dumps([dict(x) for x in c.execute('SELECT * FROM commercial_lines ORDER BY id')]))
assert c.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
print('SQLite validated',c.execute('SELECT COUNT(*) FROM commercial_lines').fetchone()[0])
