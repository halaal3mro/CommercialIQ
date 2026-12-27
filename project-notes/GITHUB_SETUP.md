# Deployment

GitHub Pages serves the `docs/` directory of the main branch. Keep `.nojekyll` to serve static resources directly.

For a local preview, run `python -m http.server 8000 --directory docs` from the project root and open http://localhost:8000.

After updating the repository, wait for the Pages deployment to finish and verify the overview, forecasting, machine-learning insights, SQL Studio and reporting pages.

Before announcing the project, verify the deployed revision at the public URL:
- Open the overview at desktop and mobile widths.
- Switch among all ten navigation views.
- Change year, quarter, and sector; check chart labels and report scope.
- In SQL Studio, execute the monthly revenue example and confirm 36 rows.
- Try a custom discount and download both the scenario CSV and HTML report.
