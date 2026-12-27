# Data dictionary

All names, prices, features and outcomes are fictional.

| Relation | Fields |
|---|---|
| products | id, name, family, list_price, unit_cost |
| customers | id, name, sector, region |
| opportunities | id, customer_id, product_id, year (2024–2026), month (1–12), competition (1–5), lead_days (7–90), relationship (1–5), quantity, discount (fraction), stage (Won/Open/Lost) |
| commercial_lines | joined records, period_index (1–36), gross list value, net quote value, cost |
| realized_performance | year, month, revenue, profit, margin_pct |

Competition and relationship are illustrative ordinal pre-quote features. Lead time is fictional expected delivery time in days. Discount is a fraction of list value. Monetary values are SAR. Gross profit = net revenue minus product cost; gross margin = gross profit divided by net revenue. Realized revenue uses won deals only; open pipeline uses open opportunities only.
