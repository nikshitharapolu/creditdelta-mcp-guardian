# CreditDelta MCP Guardian

CreditDelta compares public-company financial metrics using SEC filings. It calculates changes in Python and returns the reporting dates, values, percentage change, and source filing IDs. It supports revenue, cash, the current portion of long-term debt, net income, and operating cash flow.

## Try the live app

Open the [Streamlit demo](https://creditdelta-mcp-guardian.streamlit.app/), select **Ask CreditDelta**, and enter **Compare Apple’s annual revenue**. Review the proposed task, select **Apple Inc. (AAPL)**, and generate the report.

Open **Guardian security check** to see the policy decision. Download the report or sign in to save it to **My Reports**. If AI report generation is unavailable, CreditDelta uses a template with the same SEC-backed figures.

## Run locally

From the repository root, using Python 3.11 or 3.13:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[dev,dashboard]'
export SEC_USER_AGENT="Your Name your.email@example.com"
python -m streamlit run src/creditdelta_mcp/dashboard.py
```

To explore the MCP tools, run `mcp dev src/creditdelta_mcp/server.py`. For Docker setup, see [compose.yaml](compose.yaml) and [.env.example](.env.example).

### Mastra terminal demo

The [standalone CLI](examples/mastra-chat/) uses Mastra to connect Gemini to CreditDelta’s read-only MCP tools for company lookup and financial comparisons. Guardian checks each tool call. The CLI runs separately from the deployed Streamlit app.

After completing the Python setup above, use Node.js 22.13 or newer:

```bash
export CREDITDELTA_PYTHON="$VIRTUAL_ENV/bin/python3"
cd examples/mastra-chat
npm ci
npm start -- --no-ai
```

Guided mode asks you to choose a company, metric, and annual or quarterly filings. For plain-English chat, set `GEMINI_API_KEY` and `GEMINI_MODEL`, then run `npm start -- --lookup`. If the agent cannot start a comparison, the CLI offers guided prompts in the same session.

## Guardian policy

Guardian allows permitted reads, denies unknown tools and policy violations, and requires human approval for sensitive actions such as writing or deleting local reports. It validates file paths, checks for selected sensitive-data patterns, and records decisions in a redacted SQLite audit trail. Optional [AI-assisted review](docs/ai-guardian.md) cannot override fixed rules or replace human approval. See [SECURITY.md](SECURITY.md) for the threat model and limitations.

## Tests and evaluation

```bash
python -m pytest
creditdelta-benchmark
creditdelta-evaluate --output evaluation/results/latest.json
```

A reference offline run matched **150/150 expected outcomes**: **1.00 macro-F1** across 90 Guardian policy cases, **30/30** correct financial comparisons, and **30/30** grounded template reports. These are maintainer-authored regression cases. The report score measures the deterministic fallback, and the policy score applies only to the included cases.

CreditDelta is a research and learning project. It does not provide credit ratings or investment advice.
