export function generateEvidenceMarkdown(evaluation, manifestPath = "ai-system.yaml") {
  const dateStr = new Date().toISOString().slice(0, 10);
  const lines = [
    `# AI Governance & Compliance Evidence Pack`,
    ``,
    `- **System:** ${evaluation.systemName}`,
    `- **Accountable Owner:** ${evaluation.owner}`,
    `- **Risk Tier:** ${evaluation.riskTier}`,
    `- **Source Manifest:** \`${manifestPath}\``,
    `- **Overall Readiness Score:** **${evaluation.score}%** (${evaluation.passedControls}/${evaluation.totalControls} controls passing)`,
    `- **Generated:** ${dateStr} by [@cybrxprt/ai-compliance-as-code](https://github.com/cybrxprt/ai-compliance-as-code)`,
    ``,
    `## Summary by Severity (Open Gaps)`,
    ``,
    `- Critical gaps: **${evaluation.failedBySeverity.critical}**`,
    `- High gaps: **${evaluation.failedBySeverity.high}**`,
    `- Medium gaps: **${evaluation.failedBySeverity.medium}**`,
    ``,
    `## Framework Control Matrix`,
    ``,
    `| ID | Status | Severity | Control | ISO/IEC 42001 | NIST AI RMF | EU AI Act | Observed Evidence |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
  ];

  for (const c of evaluation.controls) {
    lines.push(
      `| ${c.id} | ${c.passed ? "PASS" : "FAIL"} | ${c.severity.toUpperCase()} | ${c.title} | ${c.iso42001} | ${c.nistAiRmf} | ${c.euAiAct} | ${c.evidence} |`
    );
  }

  if (evaluation.failures.length > 0) {
    lines.push(``, `## Prioritized Remediation Plan`, ``);
    for (const f of evaluation.failures) {
      lines.push(`1. **[${f.severity.toUpperCase()}] ${f.id}: ${f.title}**`);
      lines.push(`   - Frameworks: ${f.iso42001} / ${f.nistAiRmf} / ${f.euAiAct}`);
      lines.push(`   - Action: ${f.remediation}`);
    }
  } else {
    lines.push(``, `## Attestation Status`, ``, `All 18 baseline controls passed against ISO/IEC 42001 Annex A, NIST AI RMF 1.0, and EU AI Act readiness checks.`);
  }

  lines.push(``, `---`, `Generated with [cybrxprt](https://www.cybrxprt.com/frameworks/iso-42001).`);
  return lines.join("\n");
}
