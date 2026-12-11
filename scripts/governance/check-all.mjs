#!/usr/bin/env node
// Runs deterministic governance checks for this repository (zero external dependencies).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';

const REPO_ROOT = resolve(process.cwd());
const REQUIRED_FILES = [
  "AGENTS.md",
  "HANDOFF.md",
  ".agents/skills-catalog.json",
  ".agents/rules/skills-governance.md",
  ".agents/rules/risk-and-gates.md",
  ".agents/rules/git-and-security.md"
];

let failed = false;
console.log('[check-all] Checking required governance files...');
for (const rel of REQUIRED_FILES) {
  if (!existsSync(join(REPO_ROOT, rel))) {
    console.error(`  - MISSING required file: ${rel}`);
    failed = true;
  }
}
if (!failed) {
  console.log(`  - OK (${REQUIRED_FILES.length} required governance files present)`);
}

const checks = [
  [
    "Skills Governance (§2.2.1)",
    "scripts/governance/check-skills-governance.mjs"
  ],
  [
    "HANDOFF.md Integrity (§13.7)",
    "scripts/governance/check-handoff.mjs"
  ],
  [
    "Secret Hygiene (R11/B.9)",
    "scripts/governance/check-secrets.mjs"
  ]
];

for (const [label, script] of checks) {
  console.log(`[check-all] ${label}...`);
  try {
    const out = execFileSync(process.execPath, [join(REPO_ROOT, script)], {
      cwd: REPO_ROOT,
      encoding: 'utf8'
    });
    process.stdout.write(out);
  } catch (err) {
    failed = true;
    if (err.stdout) process.stdout.write(err.stdout);
    if (err.stderr) process.stderr.write(err.stderr);
  }
}

if (failed) {
  console.error('[check-all] FAIL: one or more governance checks failed.');
  process.exit(1);
}
console.log('[check-all] PASS: all deterministic governance checks passed.');
