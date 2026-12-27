-- CommercialIQ: analytical queries for the synthetic dataset.

SELECT *
FROM realized_performance
ORDER BY year, month;

SELECT year, sector, SUM(net) AS revenue, SUM(net - cost) AS profit
FROM commercial_lines
WHERE stage = 'Won'
GROUP BY year, sector
ORDER BY year, revenue DESC;

SELECT
    product,
    SUM(net) AS revenue,
    SUM(net - cost) AS profit,
    100.0 * SUM(net - cost) / NULLIF(SUM(net), 0) AS margin_pct
FROM commercial_lines
WHERE stage = 'Won'
GROUP BY product
ORDER BY profit DESC;

SELECT
    id,
    customer,
    product,
    net,
    cost,
    100.0 * (net - cost) / NULLIF(net, 0) AS margin_pct
FROM commercial_lines
WHERE stage = 'Open' AND (net - cost) / NULLIF(net, 0) < 0.20
ORDER BY net DESC;

SELECT customer, SUM(net) AS pipeline
FROM commercial_lines
WHERE stage = 'Open'
GROUP BY customer
ORDER BY pipeline DESC;
