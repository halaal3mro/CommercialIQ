# CommercialIQ

**Marketing, Sales & Pricing Intelligence** · Hala Alamro

CommercialIQ is an interactive portfolio project that explores how SQL, forecasting and pricing analytics can support commercial decisions in an industrial market.

[**Open the live dashboard**](https://halaal3mro.github.io/CommercialIQ/)

![Executive dashboard](media/overview.jpg)

## Features

- **Executive overview:** sales, gross profit, margin, win rate and open pipeline by sector and period.
- **Predictive analytics:** three-month revenue forecasts with rolling validation and holdout error metrics.
- **Pricing lab and optimization:** compare discounts, margins and modeled profit under explicit commercial constraints.
- **Commercial insights:** identify margin risks and explore a local machine-learning win-propensity model.
- **SQL Studio:** execute SQL against a real SQLite database directly in the browser.
- **Reporting:** export executive reports, filtered records, scenarios and query results.

## Dataset and sample results

The demonstration uses 600 synthetic opportunities, 15 fictional customers, 8 generic electrical product types and 5 market sectors across 2026.

| Metric | Simulated result |
| --- | ---: |
| Net revenue | SAR 33,450,570.40 |
| Gross profit | SAR 8,733,890.40 |
| Gross margin | 26.1% |
| Open quoted pipeline | SAR 17,240,395.90 |
| Open opportunities below 20% margin | 41 |
| Win rate (closed opportunities) | 79.8% |

All figures are illustrative, not actual financial or company results.

## Forecasting

![Revenue forecast and holdout evaluation](media/forecast.jpg)

The last-month, three-month moving average and linear trend models are compared using rolling validation. October–December are reserved for one-step holdout evaluation. The selected last-month predictor achieves a holdout WAPE of 19.9% on this dataset and is refitted for a three-month projection. A larger historical dataset would be needed before using the method for commercial planning.

## Pricing optimization

![Pricing scenarios and optimization](media/optimization.jpg)

The optimizer evaluates discount intervals of 0.5 percentage points, choosing the highest modeled gross profit subject to a minimum margin and maximum discount. Demand responds to an editable elasticity assumption rather than an estimated causal relationship. Alternative scenarios can be compared and exported.

## SQL Studio

![Live SQLite query results](media/sql-studio.jpg)

SQL runs in a Web Worker using SQLite compiled to WebAssembly. The workspace starts each query with a fresh read-only copy, limits output to 500 rows and enforces a 10-second timeout.

Example: rank product lines by gross profit.

```sql
SELECT
    product,
    ROUND(SUM(net), 2) AS revenue_sar,
    ROUND(SUM(net - cost), 2) AS gross_profit_sar
FROM commercial_lines
WHERE stage = 'Won'
GROUP BY product
ORDER BY gross_profit_sar DESC;
```

## Model evaluation

A distance-weighted KNN classifier uses discounts, quantities, sectors, product families and regions. Closed opportunities from January–September form the training set; October–December form the holdout set.

| Metric | KNN | Reference baseline |
| --- | ---: | ---: |
| Holdout accuracy | 81.4% | 82.3% |
| Brier score (lower is better) | 0.165 | 0.147 |

The classifier did not outperform the baseline. This is a useful limitation: the synthetic outcome labels do not contain a strong predictive signal, so the model is not suitable for automated deal decisions.

## Run locally

Clone or download the repository and start an HTTP server from its root:

```bash
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. Python 3 and a browser with WebAssembly and Web Worker support are sufficient. To regenerate the dataset and run the checks (Node.js 18+):

```bash
python generate.py
node checks.cjs
```

## Project structure

| Path | Purpose |
| --- | --- |
| `docs/` | Dashboard, SQL schema, database and browser runtime |
| `media/` | Dashboard screenshots |
| `project-notes/` | Architecture, data dictionary, validation and deployment |
| `generate.py` | Deterministic synthetic dataset generator |
| `checks.cjs` | Forecasting, optimization, ML and database checks |

**Stack:** HTML, CSS, JavaScript, SQLite, sql.js/WebAssembly and Python.

## Documentation

- [Architecture and methodology](project-notes/ARCHITECTURE.md)
- [Data dictionary](project-notes/DATA_DICTIONARY.md)
- [Validation and limitations](project-notes/VALIDATION.md)
- [Deployment](project-notes/GITHUB_SETUP.md)

## Project notes

Independent commercial analytics portfolio project using synthetic data. The project is not affiliated with an employer or academic institution. No license is granted for the original source by default; the bundled sql.js library retains its own [license](docs/vendor/sql.js-LICENSE.txt).
