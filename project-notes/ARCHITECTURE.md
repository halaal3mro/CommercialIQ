# Architecture and methodology

The application is a static browser-based analytical portfolio. Python generates a deterministic fictional dataset, writes normalized SQLite tables, creates two views, and exports a JSON representation of the analytical view. The browser loads that JSON for dashboard filtering and independent JavaScript functions for model calculations. SQL Studio uses sql.js/WebAssembly in a dedicated worker, opens a fresh in-memory read-only database for each query, applies a row cap, and terminates long queries.

## Forecast
Monthly won revenue is summed across 36 calendar months. Nine candidates include the last observation, three- and twelve-month moving averages, linear trend, seasonal naive, seasonal trend, exponential smoothing, regularized annual harmonic regression, and a fixed 50/50 blend of seasonal naive and the recent three-month mean. Rolling one-step validation uses July 2025–June 2026. A separate retrospective backtest uses July–December 2026, a period previously reviewed during development. Multi-horizon scores use only observations prior to their respective origins. The selected model is used for a three-month forecast after incorporating all history. Year and quarter selectors do not apply to forecasting, but the sector selector does.

The independent seeded simulation check evaluates the same selection process across ten fixed scenarios without modifying the public dataset. These simulations share the fictional data-generating assumptions and are not external market validation.

## Opportunity scoring
A regularized binary logistic regression uses standardized pre-quote features, with an intercept and L2 penalty. Fit 350 gradient-descent epochs. Compare penalties 0.001, 0.01 and 0.1 on chronological validation using Brier loss. Refit on training plus validation; evaluate once on the final holdout. Compare to the historical class prevalence. Report accuracy, ROC AUC, precision, recall, F1, Brier loss and confusion matrix.

The data generator simulates stochastic label probabilities from competition, lead time, relationship, and discount. This is a deliberate demo signal, not a representation of a market. Scores are exploratory and not externally calibrated.

## Pricing and reporting
The quote calculator uses realized gross-margin arithmetic. The optimizer uses an explicit constant-elasticity hypothetical demand response and a bounded 0.5-point grid search. Reports export the active year, quarter and sector and label the simulation.
