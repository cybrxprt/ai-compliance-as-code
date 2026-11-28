import path from "node:path";
import { CONTROLS } from "./controls.mjs";

const SARIF_LEVEL = {
  critical: "error",
  high: "error",
  medium: "warning",
  low: "note",
};

export function toSarif(evaluation, manifestPath, version = "1.0.0") {
  const rel = path.isAbsolute(manifestPath)
    ? path.relative(process.cwd(), manifestPath).replace(/\\/g, "/")
    : manifestPath;

  const rules = CONTROLS.map((c) => ({
    id: c.id,
    name: c.title,
    shortDescription: { text: c.title },
    fullDescription: { text: `${c.iso42001} | ${c.nistAiRmf} | ${c.euAiAct}` },
    helpUri: "https://www.cybrxprt.com/frameworks/iso-42001",
    help: { text: c.remediation },
    defaultConfiguration: { level: SARIF_LEVEL[c.severity] || "warning" },
  }));

  const results = evaluation.failures.map((f) => ({
    ruleId: f.id,
    level: SARIF_LEVEL[f.severity] || "warning",
    message: {
      text: `${f.title} (${f.iso42001}, ${f.nistAiRmf}): ${f.evidence}. Fix: ${f.remediation}`,
    },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: rel || manifestPath },
          region: { startLine: 1 },
        },
      },
    ],
  }));

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "cybrxprt ai-compliance-as-code",
            version,
            informationUri: "https://www.cybrxprt.com/frameworks/iso-42001",
            rules,
          },
        },
        results,
      },
    ],
  };
}
