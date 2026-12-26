-- CommercialIQ Portfolio prototype - synthetic data only
SELECT * FROM realized_performance ORDER BY month;
SELECT sector, SUM(net) revenue, SUM(net-cost) profit FROM commercial_lines WHERE stage='Won' GROUP BY sector ORDER BY revenue DESC;
SELECT product, SUM(net) revenue, SUM(net-cost) profit, 100.0*SUM(net-cost)/SUM(net) margin_pct FROM commercial_lines WHERE stage='Won' GROUP BY product ORDER BY profit DESC;
SELECT id, customer, product, net, cost, 100.0*(net-cost)/net margin_pct FROM commercial_lines WHERE stage='Open' AND (net-cost)/net < .20 ORDER BY net DESC;
SELECT customer, SUM(net) pipeline FROM commercial_lines WHERE stage='Open' GROUP BY customer ORDER BY pipeline DESC;
