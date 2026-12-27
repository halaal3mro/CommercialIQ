# Validation and limitations

- 3,600 opportunities, 36 monthly periods, 15 customers, eight products.
- SQLite integrity and foreign-key checks pass; the WebAssembly runtime executes actual queries.
- Forecasting compares nine candidates on 12 rolling validation months (July 2025–June 2026). Retrospective July–December 2026 one-month WAPE: selected ensemble 18.37%, naive reference 18.79%, earlier moving average 19.35%. Two-month WAPE: 16.67% vs 20.28%; three-month WAPE: 9.86% vs 15.06%. The six-month period was previously reviewed and is not a new independent test.
- Independent simulator replication (fixed seeds 830–839): mean selected-method one-month WAPE 20.05% vs 27.07% naive, winning in 9 of 10 scenarios. All scenarios are included; one underperforms. No real-world predictive claim is made.
- Logistic regression uses 2,325 closed training records (2024–2025), 534 validation records (January–June 2026), and 470 closed test records (July–December 2026).
- Final accuracy: 79.15% vs 55.32% majority baseline. Brier: 0.1433 vs 0.2473. AUC: 0.8723 vs 0.50. F1: 0.8144 vs 0.7123.
- The fictional data generator intentionally defines a stochastic outcome signal using pre-quote features. No real market effects, production accuracy, or causal estimates are claimed.
- Pricing elasticity is assumed; overhead, taxes, financing and capacity constraints are excluded.
- All data are fictional. The dashboard is a local, static, browser-based prototype with no customer-data integration or production workflow.

Run `node checks.cjs` in the root to reproduce model and database checks.

Run `node worker-checks.cjs` to exercise the actual worker handler and SQLite WASM in Node: row limits, CTE queries, write rejection and syntax errors.

Run `node ui-checks.cjs` for a lightweight DOM-contract smoke test of the ten views, filters, valid and invalid pricing inputs, infeasible optimization, SQL response wiring and exports. A real-browser visual review is required before deployment.

Run `node forecast-replication.cjs` to reproduce all ten independent synthetic scenarios.

## Release checks
- Source JavaScript passes Node syntax validation; first-party JavaScript, CSS and HTML lines are no longer than 130 characters.
- The dashboard smoke test checks all 90 year/quarter/sector combinations.
- The exported JSON is identical to the SQL analytical view. Database constraints reject invalid months, missing foreign keys and unknown product IDs.
- No unexpected empty files are included. The empty `.nojekyll` marker is intentional for GitHub Pages.
- The bundled third-party SQLite distribution remains unmodified.
- Final live-browser and responsive-layout checks are still required on the deployed revision.
