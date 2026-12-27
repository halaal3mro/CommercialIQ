# CommercialIQ
**Marketing, Sales & Pricing Intelligence** · Hala Alamro

An independent interactive portfolio project exploring how relational databases, commercial analytics, forecasting, and machine learning can support industrial pricing decisions. Every record is synthetic.

## Application
[Open the published dashboard](https://halaal3mro.github.io/CommercialIQ/) (the live site reflects the currently deployed repository revision).

### Modules
Executive overview; predictive analytics; pricing lab; constrained price optimization; machine-learning insights; product and market analysis; opportunity register; live SQLite studio; automated reporting; data and methodology.

## Dataset and validation
The demonstration includes 3,600 opportunities spanning January 2024–December 2026, 15 fictional customers, eight generic product types, and five market sectors. Default dashboard scope is 2026; year, quarter and sector filters support retrospective analysis.

### Machine learning
A regularized logistic regression uses quote-time discount, quantity, competitive intensity, lead time, and relationship strength. Training uses 2024–2025, penalty selection uses January–June 2026, and July–December 2026 remains an untouched final holdout (470 closed opportunities).

| Test metric | Logistic regression | Reference |
|---|---:|---:|
| Accuracy | 79.1% | 55.3% |
| ROC AUC | 0.872 | 0.500 |
| Brier loss (lower is better) | 0.143 | 0.247 |
| F1 score | 0.814 | 0.712 |

The synthetic generator intentionally introduces plausible relationships between pre-quote predictors and simulated outcomes. Performance demonstrates recovery of that signal, not real-market predictive accuracy. No production decisions should rely on these results.

### Forecasting
Nine methods are compared using rolling validation (July 2025–June 2026), including regularized seasonal regression, exponential smoothing and a fixed seasonal/recent-level ensemble. The ensemble is selected on validation MAE. On the previously reviewed July–December 2026 retrospective backtest, its one-month WAPE is 18.37%, versus 18.79% for the last-month reference and 19.35% for the earlier three-month moving average.

| Forecast horizon | Model WAPE | Naive WAPE | Origins |
|---|---:|---:|---:|
| 1 month | 18.37% | 18.79% | 6 |
| 2 months | 16.67% | 20.28% | 5 |
| 3 months | 9.86% | 15.06% | 4 |

A separate replication uses ten fixed simulator seeds (830–839), selecting the method within each scenario on its earlier validation period. Mean one-month WAPE is 20.05% versus 27.07% for the reference; the selected method wins in 9 of 10 scenarios. These results demonstrate performance on the fictional data generator only, not real-market predictive accuracy. The live forecast projects January–March 2027 using all 36 observations.

### Pricing optimization
The model searches feasible discounts in 0.5-point steps to maximize modeled gross profit under a minimum margin and a maximum discount. Elasticity is hypothetical and editable; no causal pricing effect is estimated. Compare baseline, two custom scenarios, and the optimized case.

### SQL Studio
Actual SQLite WebAssembly runs inside a worker. Queries are read-only and limited to 500 rows and 10 seconds. The normalized database has three tables and two analytical views.

```sql
SELECT year, month, ROUND(SUM(net), 2) AS revenue_sar
FROM commercial_lines
WHERE stage = 'Won'
GROUP BY year, month
ORDER BY year, month;
```

### Reporting
Export filtered records, scenario results, query results, KPI CSV, and printable HTML executive reports. Save HTML reports as PDF through the browser's print dialog.

## Run locally
```bash
python -m http.server 8000 --directory docs
```
Open http://localhost:8000. Regenerate data and run automated checks:
```bash
python generate.py
node checks.cjs
node worker-checks.cjs
node ui-checks.cjs
node forecast-replication.cjs
```

## Structure
- `docs/`: application, models, data, SQLite runtime and schema
- `project-notes/`: methodology, data dictionary, validation, and deployment
- `generate.py`: deterministic data generation
- `checks.cjs`: automated model and database checks
- `forecast-replication.cjs`: independent seeded synthetic scenario checks
- `worker-checks.cjs`: actual SQL worker and read-only/error handling tests
- `ui-checks.cjs`: DOM-contract smoke tests for application views and controls (not a visual browser test)

The original application source has no license grant by default. The bundled sql.js library retains its own license in `docs/vendor/sql.js-LICENSE.txt`. The project is not affiliated with an employer or academic institution.
