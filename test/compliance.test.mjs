import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { parseManifestText } from "../src/yaml.mjs";
import { evaluateManifest } from "../src/evaluator.mjs";
import { generateEvidenceMarkdown } from "../src/evidence.mjs";
import { toSarif } from "../src/sarif.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

test("compliant-enterprise-rag.yaml scores 100%", () => {
  const raw = fs.readFileSync(path.join(ROOT, "examples/compliant-enterprise-rag.yaml"), "utf8");
  const manifest = parseManifestText(raw);
  const ev = evaluateManifest(manifest);
  assert.equal(ev.score, 100);
  assert.equal(ev.failedControls, 0);
});

test("high-risk-gaps.yaml fails critical and high controls", () => {
  const raw = fs.readFileSync(path.join(ROOT, "examples/high-risk-gaps.yaml"), "utf8");
  const manifest = parseManifestText(raw);
  const ev = evaluateManifest(manifest);
  assert.ok(ev.score < 20);
  assert.ok(ev.failedBySeverity.critical >= 4);
  assert.ok(ev.failedBySeverity.high >= 5);
});

test("evidence generator emits auditor-ready ISO 42001 + NIST + EU AI Act markdown", () => {
  const manifest = parseManifestText(
    fs.readFileSync(path.join(ROOT, "examples/high-risk-gaps.yaml"), "utf8")
  );
  const ev = evaluateManifest(manifest);
  const md = generateEvidenceMarkdown(ev, "examples/high-risk-gaps.yaml");
  assert.ok(md.includes("ISO/IEC 42001"));
  assert.ok(md.includes("NIST AI RMF"));
  assert.ok(md.includes("EU AI Act"));
  assert.ok(md.includes("Prioritized Remediation Plan"));
});

test("SARIF export conforms to 2.1.0 schema", () => {
  const manifest = parseManifestText(
    fs.readFileSync(path.join(ROOT, "examples/high-risk-gaps.yaml"), "utf8")
  );
  const ev = evaluateManifest(manifest);
  const sarif = toSarif(ev, "examples/high-risk-gaps.yaml", "1.0.0");
  assert.equal(sarif.version, "2.1.0");
  assert.equal(sarif.runs[0].results.length, ev.failedControls);
});

test("CLI init, check, and evidence commands behave properly", () => {
  const bin = path.join(ROOT, "bin/ai-compliance.mjs");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-comp-"));
  const initFile = path.join(tmpDir, "ai-system.yaml");
  execFileSync("node", [bin, "init", "--out", initFile]);
  assert.ok(fs.existsSync(initFile));

  execFileSync("node", [bin, "check", initFile, "--fail-below", "100", "--fail-on", "medium"]);
  assert.throws(() => {
    execFileSync("node", [bin, "check", path.join(ROOT, "examples/high-risk-gaps.yaml"), "--fail-below", "80"]);
  });
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
