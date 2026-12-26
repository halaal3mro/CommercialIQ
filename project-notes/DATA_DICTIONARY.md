# Data dictionary

All records are synthetic, generated with fixed seed 829. SAR is the illustrative currency. Year 2026 is a fictional reporting period.

| Table | Field | Description |
|---|---|---|
| customers | id | Unique customer identifier |
| customers | name | Fictional customer name |
| customers | sector | Industrial market category |
| customers | region | Fictional sales region |
| products | id | Unique product identifier |
| products | name | Generic electrical product type |
| products | family | Product grouping |
| products | list_price | Illustrative unit list price, SAR |
| products | unit_cost | Illustrative unit direct cost, SAR |
| opportunities | id | Unique opportunity identifier |
| opportunities | customer_id | Foreign key to customers |
| opportunities | product_id | Foreign key to products |
| opportunities | month | Reporting month (1–12) |
| opportunities | quantity | Positive integer quantity |
| opportunities | discount | Decimal fraction, 0–1 |
| opportunities | stage | Won, Open or Lost |

Joined view: commercial_lines contains derived gross, net and cost totals plus joined fields. realized_performance summarizes won revenue, profit and margin by month. See the SQL schema for exact types and constraints.

## Dataset scope

- 600 opportunities
- 343 won, 170 open, 87 lost
- 15 fictional customers
- 8 generic product types
- 5 sectors
- 12 months (2026)

**No actual customer names, product codes, company quotations, sales records or confidential data are included.** Coincidental name resemblance is unintentional.
