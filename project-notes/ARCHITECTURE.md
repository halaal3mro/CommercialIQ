# Architecture and methodology

## Data flow

```mermaid
flowchart LR
 A[Deterministic Python generator] --> B[(SQLite database)]
 B --> C[Joined analytical JSON view]
 C --> D[Browser dashboard and filters]
 C --> E[Forecast and KNN analytics]
 F[Editable commercial assumptions] --> G[Pricing optimization and scenarios]
 B --> H[SQLite WASM Web Worker]
 H --> I[SQL Studio results]
 D --> J[Executive report / KPI CSV]
 G --> K[Scenario CSV]
 I --> L[Query CSV]
```

The operational source is a normalized SQLite file. Dashboard calculations use the exported joined view; SQL Studio uses the actual database. The site is static and local-browser based. It has no backend authentication, API keys, external model inference or persistent user-input database.

## Entity relationships

```mermaid
erDiagram
 CUSTOMERS ||--o{ OPPORTUNITIES : places
 PRODUCTS ||--o{ OPPORTUNITIES : quoted_in
 CUSTOMERS {
  int id PK
  text name
  text sector
  text region
 }
 PRODUCTS {
  int id PK
  text name
  text family
  real list_price
  real unit_cost
 }
 OPPORTUNITIES {
  int id PK
  int customer_id FK
  int product_id FK
  int month
  int quantity
  real discount
  text stage
 }
```

Views: commercial_lines joins each opportunity with customer and product attributes. realized_performance aggregates won sales by month. Indexes support filtering by month and customer.

## Metrics

- Gross quote = list price × quantity.
- Net quote = gross quote × (1 − discount).
- Realized revenue = sum of net quotes for won opportunities.
- Gross profit = realized revenue − corresponding product costs.
- Gross margin = gross profit / realized revenue × 100.
- Open pipeline = sum of open quotes; it is unweighted.
- Win rate = won opportunities / (won + lost opportunities).

## Predictive analytics

The 12 monthly realized revenue observations are used to compare a last-observation predictor, three-month moving average and least-squares linear trend. Rolling validation forecasts months 5–9 from earlier observations. The lowest validation MAE selects the method. Holdout forecasts for months 10–12 include only preceding observations. The model is refitted on all history for the three future months. MAE, RMSE and WAPE measure one-step holdout errors; future outcomes are unknown.

## Pricing optimization

For list price L, discount d, cost C, baseline price P0, baseline demand Q0 and assumed elasticity e:

- P = L × (1 − d)
- Q(P) = Q0 × (P / P0)^(−e)
- Modeled profit = (P − C) × Q(P)
- Margin = (P − C) / P × 100

Evaluate discounts from zero to the cap in 0.5 percentage-point steps, plus the cap endpoint. Keep only prices meeting the specified minimum gross margin and discount limits. Select the highest modeled profit. No causal demand relationship or capacity constraint is estimated. Fractional quantities are expected demand, not executable order quantities.

## Local machine learning

Distance-weighted KNN uses five inputs: discount, quantity, sector, family and region. Numeric features are scaled; categorical features contribute mismatch penalties. The 15 nearest historical closed opportunities vote with inverse-distance weights. The reference baseline is the training majority class for accuracy and the training win fraction for Brier score. See [validation](VALIDATION.md) for the results. Rules also flag any open deal below a 20% gross margin threshold.
