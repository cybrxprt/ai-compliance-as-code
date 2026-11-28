# ai-compliance-as-code by cybrxprt

**Declarative compliance-as-code engine and GitHub Action** mapping AI system manifests (`ai-system.yaml`) to **ISO/IEC 42001 Annex A**, **NIST AI RMF 1.0**, and **EU AI Act** controls, complete with CI gates, SARIF code-scanning alerts, and auditor-ready Markdown evidence packs.

Built by [cybrxprt](https://www.cybrxprt.com/frameworks/iso-42001) · Browse all open-source tools at [cybrxprt.com/open-source](https://www.cybrxprt.com/open-source).

---

## Quickstart

Generate a starter manifest, validate readiness, and export an auditor-ready evidence pack:

```bash
npx -y github:cybrxprt/ai-compliance-as-code init
npx -y github:cybrxprt/ai-compliance-as-code check ai-system.yaml --fail-below 80 --fail-on critical
npx -y github:cybrxprt/ai-compliance-as-code evidence ai-system.yaml --out EVIDENCE.md
```

Or run locally:

```bash
git clone https://github.com/cybrxprt/ai-compliance-as-code.git
cd ai-compliance-as-code
node bin/ai-compliance.mjs check examples/compliant-enterprise-rag.yaml
```

---

## Control Coverage (18 Baseline Controls)

- **Governance & Risk Classification (`AIG-001`..`AIG-004`, `AIG-013`, `AIG-018`):** Accountable owner, intended use + EU AI Act risk tier, fundamental rights impact assessment, AI Acceptable Use Policy, transparency disclosure, review cadence.
- **Models & Data Governance (`AIG-005`..`AIG-008`):** Foundation model inventory, contractual zero-data-retention / no-training confirmation, provenance, and RAG tenant ACL isolation.
- **Technical Security Controls (`AIG-009`..`AIG-012`):** Prompt injection guardrails, egress PII/secret DLP filtering, least-privilege MCP/function tool scopes, human-in-the-loop approvals.
- **Assurance & Monitoring (`AIG-014`..`AIG-017`):** Adversarial AI red teaming, immutable prompt/tool logging, continuous drift evaluation, and tested AI kill-switch runbooks.

---

## GitHub Action

```yaml
name: AI Governance Gate
on: [pull_request]

jobs:
  iso42001-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: cybrxprt/ai-compliance-as-code@v1.0.0
        with:
          manifest: "ai-system.yaml"
          fail-below: "80"
          fail-on: "critical"
```

---

## License

MIT License. See [LICENSE](./LICENSE).
