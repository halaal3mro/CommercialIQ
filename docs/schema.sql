PRAGMA foreign_keys=ON;
CREATE TABLE products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, family TEXT NOT NULL, list_price REAL CHECK(list_price>0), unit_cost REAL CHECK(unit_cost>=0));
CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, sector TEXT NOT NULL, region TEXT NOT NULL);
CREATE TABLE opportunities(id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), product_id INTEGER REFERENCES products(id), month INTEGER CHECK(month BETWEEN 1 AND 12), quantity INTEGER CHECK(quantity>0), discount REAL CHECK(discount BETWEEN 0 AND 1), stage TEXT CHECK(stage IN ('Won','Open','Lost')));
CREATE INDEX idx_opportunities_month ON opportunities(month);
CREATE INDEX idx_opportunities_customer ON opportunities(customer_id);
CREATE VIEW commercial_lines AS SELECT o.id, o.month, o.stage, p.name product, p.family, c.name customer,c.sector,c.region,o.quantity,o.discount,p.list_price*o.quantity gross,p.list_price*o.quantity*(1-o.discount) net,p.unit_cost*o.quantity cost FROM opportunities o JOIN products p ON p.id=o.product_id JOIN customers c ON c.id=o.customer_id;
CREATE VIEW realized_performance AS SELECT month, SUM(net) revenue, SUM(net-cost) profit, 100.0*SUM(net-cost)/SUM(net) margin_pct FROM commercial_lines WHERE stage='Won' GROUP BY month;
