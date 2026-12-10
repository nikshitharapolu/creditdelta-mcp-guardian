# CreditDelta Research UI

`index.html` is the standalone design preview with sample data. The live-data
prototype uses the same layout and calls CreditDelta's existing read-only MCP
server. The app checks Guardian decisions before displaying any results.

From the repository root, with the project's Python environment active:

```sh
export SEC_USER_AGENT="Your Name your.email@example.com"
PYTHONPATH=src python examples/research-ui/serve.py
```

Open http://127.0.0.1:8765, enter AAPL, select Apple Inc., and compare revenue for
two annual (10-K) or quarterly (10-Q) reporting periods. This flow uses an
explicit company, metric, and period; it does not interpret natural-language
questions. The comparison summary is generated from the returned values.

This server is for local development. It binds to loopback and does not
implement accounts or saved reports.
