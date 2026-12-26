import sqlite3, random, json
from pathlib import Path
d=Path('docs'); db=d/'commercialiq.sqlite'
if db.exists(): db.unlink()
c=sqlite3.connect(db)
s="""PRAGMA foreign_keys=ON;
CREATE TABLE products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, family TEXT NOT NULL, list_price REAL CHECK(list_price>0), unit_cost REAL CHECK(unit_cost>=0));
CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, sector TEXT NOT NULL, region TEXT NOT NULL);
CREATE TABLE opportunities(id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), product_id INTEGER REFERENCES products(id), month INTEGER CHECK(month BETWEEN 1 AND 12), quantity INTEGER CHECK(quantity>0), discount REAL CHECK(discount BETWEEN 0 AND 1), stage TEXT CHECK(stage IN ('Won','Open','Lost')));
CREATE INDEX idx_opportunities_month ON opportunities(month);
CREATE INDEX idx_opportunities_customer ON opportunities(customer_id);
CREATE VIEW commercial_lines AS SELECT o.id, o.month, o.stage, p.name product, p.family, c.name customer,c.sector,c.region,o.quantity,o.discount,p.list_price*o.quantity gross,p.list_price*o.quantity*(1-o.discount) net,p.unit_cost*o.quantity cost FROM opportunities o JOIN products p ON p.id=o.product_id JOIN customers c ON c.id=o.customer_id;
CREATE VIEW realized_performance AS SELECT month, SUM(net) revenue, SUM(net-cost) profit, 100.0*SUM(net-cost)/SUM(net) margin_pct FROM commercial_lines WHERE stage='Won' GROUP BY month;
"""
(d/'schema.sql').write_text(s)
c.executescript(s)
products=[(1,'Air circuit breaker','Power distribution',12000,6800),(2,'Molded case breaker','Power distribution',3200,1770),(3,'Energy meter','Digital monitoring',1200,650),(4,'Automatic transfer switch','Power continuity',8500,5300),(5,'UPS module','Power continuity',18000,11500),(6,'Building controller','Smart buildings',2200,1210),(7,'Protection relay','Power distribution',4600,2550),(8,'Gateway module','Digital monitoring',1600,840)]
c.executemany('INSERT INTO products VALUES(?,?,?,?,?)',products)
sectors=['Data centers','Infrastructure','Commercial buildings','Utilities','Industrial']
regions=['Western','Central','Eastern']
names=['Vertex','Nexa','Aster','Atlas','Meridian','Nova','Orion','Summit','Arbor','Helix','Cobalt','Pulse','Delta','Crescent','Horizon']
customers=[(i+1,n+' Systems',sectors[i%5],regions[i%3]) for i,n in enumerate(names)]
c.executemany('INSERT INTO customers VALUES(?,?,?,?)',customers)
r=random.Random(829)
rows=[]
for i in range(1,601):
 m=r.randint(1,12); p=r.randint(1,8); cust=r.randint(1,15); qty=r.randint(2,27)+(m//4)*3; disc=round(r.uniform(.04,.35),3); stage=r.choices(['Won','Open','Lost'],[.58,.27,.15])[0]
 rows.append((i,cust,p,m,qty,disc,stage))
c.executemany('INSERT INTO opportunities VALUES(?,?,?,?,?,?,?)',rows)
c.commit()
c.row_factory=sqlite3.Row
(d/'data.json').write_text(json.dumps([dict(x) for x in c.execute('SELECT * FROM commercial_lines')]))
(d/'analytics.sql').write_text("""-- CommercialIQ Portfolio prototype - synthetic data only
SELECT * FROM realized_performance ORDER BY month;
SELECT sector, SUM(net) revenue, SUM(net-cost) profit FROM commercial_lines WHERE stage='Won' GROUP BY sector ORDER BY revenue DESC;
SELECT product, SUM(net) revenue, SUM(net-cost) profit, 100.0*SUM(net-cost)/SUM(net) margin_pct FROM commercial_lines WHERE stage='Won' GROUP BY product ORDER BY profit DESC;
SELECT id, customer, product, net, cost, 100.0*(net-cost)/net margin_pct FROM commercial_lines WHERE stage='Open' AND (net-cost)/net < .20 ORDER BY net DESC;
SELECT customer, SUM(net) pipeline FROM commercial_lines WHERE stage='Open' GROUP BY customer ORDER BY pipeline DESC;
""")
assert c.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
print('SQLite validated',c.execute('SELECT COUNT(*) FROM commercial_lines').fetchone()[0])
