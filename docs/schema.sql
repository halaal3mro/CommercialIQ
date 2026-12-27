PRAGMA foreign_keys = ON;

CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    family TEXT NOT NULL,
    list_price REAL NOT NULL CHECK (list_price > 0),
    unit_cost REAL NOT NULL CHECK (unit_cost >= 0)
);

CREATE TABLE customers (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    sector TEXT NOT NULL,
    region TEXT NOT NULL
);

CREATE TABLE opportunities (
    id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    year INTEGER NOT NULL CHECK (year BETWEEN 2024 AND 2026),
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    competition INTEGER NOT NULL CHECK (competition BETWEEN 1 AND 5),
    lead_days INTEGER NOT NULL CHECK (lead_days BETWEEN 7 AND 90),
    relationship INTEGER NOT NULL CHECK (relationship BETWEEN 1 AND 5),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    discount REAL NOT NULL CHECK (discount BETWEEN 0 AND 1),
    stage TEXT NOT NULL CHECK (stage IN ('Won', 'Open', 'Lost'))
);

CREATE INDEX idx_opportunities_month ON opportunities(year, month);
CREATE INDEX idx_opportunities_customer ON opportunities(customer_id);
CREATE INDEX idx_opportunities_product ON opportunities(product_id);

CREATE VIEW commercial_lines AS
SELECT
    o.id,
    o.year,
    o.month,
    (o.year - 2024) * 12 + o.month AS period_index,
    o.competition,
    o.lead_days,
    o.relationship,
    o.stage,
    p.name AS product,
    p.family,
    c.name AS customer,
    c.sector,
    c.region,
    o.quantity,
    o.discount,
    p.list_price * o.quantity AS gross,
    p.list_price * o.quantity * (1 - o.discount) AS net,
    p.unit_cost * o.quantity AS cost
FROM opportunities AS o
JOIN products AS p ON p.id = o.product_id
JOIN customers AS c ON c.id = o.customer_id;

CREATE VIEW realized_performance AS
SELECT
    year,
    month,
    SUM(net) AS revenue,
    SUM(net - cost) AS profit,
    100.0 * SUM(net - cost) / NULLIF(SUM(net), 0) AS margin_pct
FROM commercial_lines
WHERE stage = 'Won'
GROUP BY year, month;
