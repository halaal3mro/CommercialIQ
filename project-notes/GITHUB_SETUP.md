# Deployment

CommercialIQ is hosted on GitHub Pages.

- Live demo: https://halaal3mro.github.io/CommercialIQ/
- Source branch: `main`
- Publishing directory: `docs/`
- HTTPS is enabled.

The site is a static application; data analysis and SQL execution take place in the browser. No server, API keys or external inference service are required.

## Local development

From the project root, run:

```bash
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. To update the hosted application, commit reviewed changes under `docs/` to the main branch. GitHub Pages rebuilds and deploys the site.

## Verification

After deployment, check that the overview loads, sector and period filters respond, forecasting renders, and SQL Studio returns monthly revenue results. Check the deployment status under the repository's Actions tab.
