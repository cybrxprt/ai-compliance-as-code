import { CONTROLS } from "./controls.mjs";

const SEVERITY_ORDER = ["critical", "high", "medium", "low"];

export function evaluateManifest(manifest) {
  const results = CONTROLS.map((ctrl) => {
    const passed = Boolean(ctrl.check(manifest));
    return {
      id: ctrl.id,
      title: ctrl.title,
      severity: ctrl.severity,
      weight: ctrl.weight,
      passed,
      iso42001: ctrl.iso42001,
      nistAiRmf: ctrl.nistAiRmf,
      euAiAct: ctrl.euAiAct,
      evidence: ctrl.evidence(manifest),
      remediation: ctrl.remediation,
    };
  });

  const totalWeight = results.reduce((sum, r) => sum + r.weight, 0);
  const earnedWeight = results.filter((r) => r.passed).reduce((sum, r) => sum + r.weight, 0);
  const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  const failed = results.filter((r) => !r.passed);
  const passedCount = results.length - failed.length;

  return {
    systemName: manifest?.system?.name || "Unnamed AI System",
    owner: manifest?.system?.owner || "Unassigned",
    riskTier: manifest?.system?.risk_tier || "unset",
    score,
    totalControls: results.length,
    passedControls: passedCount,
    failedControls: failed.length,
    failedBySeverity: {
      critical: failed.filter((f) => f.severity === "critical").length,
      high: failed.filter((f) => f.severity === "high").length,
      medium: failed.filter((f) => f.severity === "medium").length,
    },
    controls: results,
    failures: failed.sort(
      (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
    ),
  };
}

export function hasSeverityFailure(evaluation, failOn) {
  if (!failOn || failOn === "none") return false;
  const maxIdx = SEVERITY_ORDER.indexOf(String(failOn).toLowerCase());
  if (maxIdx === -1) return false;
  return evaluation.failures.some((f) => SEVERITY_ORDER.indexOf(f.severity) <= maxIdx);
}
