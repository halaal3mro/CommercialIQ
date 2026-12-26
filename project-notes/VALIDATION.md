# Validation and known limitations

## Automated checks

Run in the repository root: `node checks.cjs`.

- Forecast model selection and perfect linear synthetic series: passed
- Feasible price optimization and infeasible constraint case: passed
- Machine learning temporal train/test split and metric bounds: passed
- SQLite WebAssembly executes COUNT against the actual database: passed
- Monthly realized view contains 12 months: passed
- Database PRAGMA integrity_check returns ok: passed

## Browser checks

- Filtering the executive dashboard by sector updated the revenue and opportunity metrics.
- Pricing slider changed the margin and risk status.
- Forecast chart and holdout metrics rendered.
- Optimizer recommendation changed when elasticity changed.
- SQL Studio returned 12 monthly revenue rows and a custom count query returned 600 opportunities.
- ML Insights and Reporting views rendered.
- The public GitHub Pages deployment was verified: the overview loaded and SQL Studio returned 12 monthly revenue rows.

## Model performance on synthetic records

Forecast model: last-month predictor, selected by rolling MAE. Held-out WAPE: 19.9% (three rolling one-month predictions); illustrative only.

KNN held-out accuracy: 81.4%; majority classifier reference: 82.3%.
KNN Brier score: 0.165; historical win-fraction reference: 0.147.

The model does not outperform the reference, so the interface advises against automating deal decisions. It is not calibrated; no business outcomes are guaranteed.

## Known limitations

- 12 months of synthetic history are inadequate for robust seasonality or real commercial forecasting.
- The dataset is fabricated and stages are generated without a strong causal signal.
- Constant price elasticity is an assumption, not an estimate; optimization excludes overhead, tax, financing, capacity, competitor response and strategic commitments.
- No role-based business workflow, production API, ERP integration or persistent write access is provided.
- Reports are downloadable HTML and CSV; PDF is available through browser print.
