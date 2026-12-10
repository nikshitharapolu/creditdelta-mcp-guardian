"""Local-only CreditDelta research UI and read-only API."""

import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from creditdelta_mcp.finance import METRICS
from creditdelta_mcp.research_client import call_research_tool

LIVE = Path(__file__).with_name("live")
ROUTES = {"/": ("index.html", "text/html"), "/research.js": ("research.js", "text/javascript")}


def research(path, params):
    if path == "/api/companies":
        query = params.get("q", [""])[0].strip()
        if not 1 <= len(query) <= 100:
            raise ValueError("Enter a company name or ticker (1–100 characters).")
        tool, arguments = "search_company", {"query": query, "limit": 10}
    else:
        cik = params.get("cik", [""])[0]
        metric = params.get("metric", [""])[0]
        form = params.get("form", [""])[0]
        if not re.fullmatch(r"[0-9]{1,10}", cik) or metric not in METRICS or form not in {"10-Q", "10-K"}:
            raise ValueError("Choose a company, supported metric, and reporting period.")
        tool, arguments = "compare_financials", {"cik": cik, "metric": metric, "form": form}

    payload = call_research_tool(tool, arguments)
    decision = payload["guardian"].get("final_decision")
    if decision != "ALLOW":
        return 403, {"error": "Guardian did not allow this request.", "decision": decision}
    result = payload["result"]
    if tool == "compare_financials":
        if not isinstance(result, dict):
            return 502, {"error": "No comparison was returned. Try another metric or reporting period."}
        for key in ("current", "previous"):
            period = result.get(key, {})
            filing = period.get("accession") or ""
            period["filing_url"] = (
                f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{filing.replace('-', '')}/{filing}-index.htm"
                if re.fullmatch(r"[0-9]{10}-[0-9]{2}-[0-9]{6}", filing) else None
            )
    return 200, {"result": result, "decision": decision}


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        # Keep company query text out of the local request log.
        self.log_message("%s %s", self.command, code)

    def send_body(self, status, content_type, body):
        self.send_response(status)
        self.send_header("Content-Type", f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path in ROUTES:
            name, mime = ROUTES[url.path]
            return self.send_body(200, mime, (LIVE / name).read_bytes())
        if url.path not in {"/api/companies", "/api/comparison"}:
            self.send_error(404)
            return
        try:
            params = parse_qs(url.query, max_num_fields=8)
            status, payload = research(url.path, params)
        except ValueError:
            status, payload = 400, {"error": "Invalid request or no comparable SEC data for those inputs."}
        except Exception:
            status, payload = 502, {"error": "CreditDelta could not retrieve the SEC data. Try again shortly."}
        self.send_body(status, "application/json", json.dumps(payload).encode())


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("CreditDelta Research: http://127.0.0.1:8765", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
