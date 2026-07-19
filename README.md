# InsightPilot AI Enterprise

An enterprise-grade AI business intelligence assistant that turns governed operational data into decision-ready insights, forecasts, alerts, reports, and auditable actions.

**Live demo:** https://insightpilot-enterprise.sssong02.chatgpt.site

## Why this project

Business teams often have dashboards but still struggle to explain what changed, identify material risk, assign ownership, and preserve decision evidence. InsightPilot connects those steps into one workflow:

`Data import → Analysis → Alert → Assignment → Resolution → Audit trail`

This portfolio project demonstrates AI product thinking, enterprise UX, full-stack engineering, data governance, and financial/business analysis.

## Core capabilities

- Executive overview with KPI, revenue, margin, pipeline, and forecast signals
- CSV ingestion with persistent datasets and transaction-level records
- Governed AI Copilot with Gemini-ready server integration and safe fallback mode
- Revenue intelligence and professional driver analysis
- Persistent forecast scenarios and management reports
- Alert lifecycle with owner, due date, SLA state, evidence, outcome, and resolution controls
- Dynamic unresolved-alert counts across navigation and notifications
- Database-backed audit center with actor, action, module, date filters, and evidence detail
- Workspace-wide search across alerts, reports, datasets, and audit events
- ChatGPT sign-in support and demo workspace access
- Print-optimized management report output

## Architecture

```mermaid
flowchart LR
  UI[React enterprise UI] --> API[Server API routes]
  API --> DB[(Cloudflare D1)]
  API --> AI[Gemini API]
  AI -. unavailable .-> Fallback[Governed fallback]
  API --> Audit[(Audit events)]
```

## Technology

- React + TypeScript
- Vinext / Vite
- Cloudflare Workers and D1
- Drizzle ORM
- Gemini `generateContent` integration framework
- Sign in with ChatGPT identity headers
- Responsive CSS with print-specific report layouts

## AI safety and governance

- API keys are read only on the server through `GEMINI_API_KEY`
- Model requests have a bounded timeout and structured JSON output
- Prompts restrict analysis to supplied business facts
- Missing credentials or provider failures use a deterministic governed fallback
- Every generated analysis records its provider and fallback reason in Audit Log
- Generated recommendations are decision support, not an audit opinion

## Run locally

Requirements: Node.js 22+

```bash
npm ci
npm run dev
```

Optional environment variable:

```bash
GEMINI_API_KEY=your_key_here
```

Never commit real API keys. Without the variable, AI Copilot remains fully usable in governed fallback mode.

## Data model

- `datasets` — imported source metadata
- `transactions` — normalized business records
- `analyses` — saved questions, answers, metrics, and evidence
- `workspace_items` — forecasts, reports, alerts, and governed metrics
- `audit_events` — immutable-style activity history for accountability

## Suggested demo flow

1. Enter the demo workspace.
2. Import a CSV dataset in **Data Sources**.
3. Ask a business question in **AI Copilot**.
4. Create an alert and assign an accountable owner.
5. Add resolution evidence, then resolve or close the alert.
6. Verify the complete history in **Audit Log**.

## Product roadmap

- Role-based access control and organization-level permissions
- Fully uploaded-data-driven overview and forecast modeling
- Server-side pagination and performance indexes
- Automated end-to-end tests and production monitoring
- Secure provider configuration through deployment environment variables

## Author

Qinxuan Song — MS Information Systems student at Northeastern University, building at the intersection of AI products, business intelligence, finance, and enterprise solutions.

## License

This project is shared as a portfolio project. See [LICENSE](LICENSE).
