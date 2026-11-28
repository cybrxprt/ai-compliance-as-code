#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseManifestText } from "../src/yaml.mjs";
import { evaluateManifest, hasSeverityFailure } from "../src/evaluator.mjs";
import { generateEvidenceMarkdown } from "../src/evidence.mjs";
import { toSarif } from "../src/sarif.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));

const STARTER_MANIFEST = `# AI System Governance Manifest (ISO/IEC 42001 + NIST AI RMF + EU AI Act)
system:
  name: enterprise-assistant
  owner: security-engineering@example.com
  purpose: Internal knowledge retrieval assistant scoped to engineering runbooks
  risk_tier: limited

governance:
  impact_assessment_completed: true
  acceptable_use_policy: true
  user_ai_disclosure: true
  review_cadence_days: 90

models:
  - provider: anthropic
    model_id: claude-sonnet-4
    zero_data_retention_or_no_training: true

data:
  uses_rag: true
  provenance_documented: true
  pii_classification: internal-non-pii
  rag_tenant_acl_enforced: true

controls:
  prompt_injection_guardrails: true
  pii_output_dlp: true
  least_privilege_tool_scopes: true
  human_in_the_loop: true

assurance:
  red_team_tested: true
  immutable_audit_logging: true
  continuous_eval_monitoring: true
  ir_kill_switch_tested: true
`;

function printHelp() {
  console.log(`ai-compliance v${pkg.version} (cybrxprt)
ISO/IEC 42001, NIST AI RMF, and EU AI Act readiness evaluator.

Usage:
  ai-compliance init [--out ai-system.yaml]
  ai-compliance check <manifest.yaml|json> [--format table|json|sarif] [--fail-below 80] [--fail-on critical|high|medium|none] [--out file]
  ai-compliance evidence <manifest.yaml|json> [--out EVIDENCE.md]
`);
}

function parseFlags(args) {
  const flags = { format: "table", failBelow: 0, failOn: "critical", out: null, positional: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--format" && args[i + 1]) flags.format = args[++i];
    else if (a === "--fail-below" && args[i + 1]) flags.failBelow = Number(args[++i]);
    else if (a === "--fail-on" && args[i + 1]) flags.failOn = args[++i];
    else if (a === "--out" && args[i + 1]) flags.out = args[++i];
    else if (a === "-h" || a === "--help") flags.help = true;
    else if (a === "-v" || a === "--version") flags.version = true;
    else flags.positional.push(a);
  }
  return flags;
}

function formatTable(ev) {
  const lines = [
    `cybrxprt ai-compliance v${pkg.version}`,
    `System: ${ev.systemName} | Owner: ${ev.owner} | Risk Tier: ${ev.riskTier}`,
    `Readiness Score: ${ev.score}% (${ev.passedControls}/${ev.totalControls} passing)`,
    ``,
  ];
  if (ev.failures.length === 0) {
    lines.push("PASS: All 18 governance controls satisfied.");
  } else {
    lines.push(`Failed Controls (${ev.failures.length}):`);
    for (const f of ev.failures) {
      lines.push(`  [${f.severity.toUpperCase()}] ${f.id} ${f.title}`);
      lines.push(`    Frameworks: ${f.iso42001} | ${f.nistAiRmf} | ${f.euAiAct}`);
      lines.push(`    Action:     ${f.remediation}`);
    }
  }
  return lines.join("\n");
}

const args = process.argv.slice(2);
const sub = args[0];

if (!sub || sub === "-h" || sub === "--help") {
  printHelp();
  process.exit(0);
}
if (sub === "-v" || sub === "--version") {
  console.log(pkg.version);
  process.exit(0);
}

const flags = parseFlags(args.slice(1));

if (sub === "init") {
  const target = flags.out || "ai-system.yaml";
  fs.writeFileSync(target, STARTER_MANIFEST, "utf8");
  console.log(`Created starter manifest at ${target}`);
  process.exit(0);
}

const manifestPath = flags.positional[0] || "ai-system.yaml";
if (!fs.existsSync(manifestPath)) {
  console.error(`Manifest file not found: ${manifestPath}`);
  process.exit(2);
}

const manifest = parseManifestText(fs.readFileSync(manifestPath, "utf8"));
const evaluation = evaluateManifest(manifest);

if (sub === "evidence") {
  const md = generateEvidenceMarkdown(evaluation, manifestPath);
  if (flags.out) {
    fs.writeFileSync(flags.out, md + "\n", "utf8");
    console.log(`Evidence pack written to ${flags.out}`);
  } else {
    console.log(md);
  }
  process.exit(0);
}

if (sub !== "check") {
  console.error(`Unknown subcommand: ${sub}`);
  printHelp();
  process.exit(2);
}

let output;
if (flags.format === "json") output = JSON.stringify(evaluation, null, 2);
else if (flags.format === "sarif") output = JSON.stringify(toSarif(evaluation, manifestPath, pkg.version), null, 2);
else if (flags.format === "table") output = formatTable(evaluation);
else {
  console.error(`Unsupported format: ${flags.format}`);
  process.exit(2);
}

if (flags.out) fs.writeFileSync(flags.out, output + "\n", "utf8");
else console.log(output);

const belowMin = evaluation.score < flags.failBelow;
const sevFail = hasSeverityFailure(evaluation, flags.failOn);
process.exit(belowMin || sevFail ? 1 : 0);
