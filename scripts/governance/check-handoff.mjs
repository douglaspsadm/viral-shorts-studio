#!/usr/bin/env node
// Deterministic HANDOFF.md structural validator (§13.7 + §2.2.1 I traceability).
// Zero external dependencies (Node 22+ ESM).
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUIRED_SECTIONS = [
  { key: 'current_state', label: 'Current state / stage', pattern: /Current state\s*\/\s*stage:/i },
  { key: 'completed', label: 'Completed (with evidence)', pattern: /Completed\s*\(with evidence\):/i },
  { key: 'in_progress', label: 'In progress', pattern: /In progress:/i },
  { key: 'blockers', label: 'Blockers & awaiting approval', pattern: /Blockers\s*(?:&|and)\s*awaiting approval:/i },
  { key: 'decisions', label: 'Decisions taken', pattern: /Decisions taken/i },
  { key: 'skills', label: 'Skills used (§2.2.1 I)', pattern: /Skills used/i },
  { key: 'files_touched', label: 'Files touched', pattern: /Files touched:/i },
  { key: 'resume_commands', label: 'Resume commands', pattern: /Resume commands:/i },
  { key: 'open_risks', label: 'Open risks', pattern: /Open risks:/i },
  { key: 'next_step', label: 'Next step', pattern: /Next step:/i }
];

const MAX_RECOMMENDED_LINES = 120;

export function validateHandoff(content) {
  const errors = [];
  const warnings = [];
  if (typeof content !== 'string' || content.trim().length === 0) {
    return { ok: false, errors: ['HANDOFF.md is empty.'], warnings };
  }

  for (const section of REQUIRED_SECTIONS) {
    if (!section.pattern.test(content)) {
      errors.push(`Missing required HANDOFF section: ${section.label}`);
    }
  }

  const lineCount = content.split(/\r?\n/).length;
  if (lineCount > MAX_RECOMMENDED_LINES) {
    warnings.push(`HANDOFF.md has ${lineCount} lines (recommended <= ${MAX_RECOMMENDED_LINES} to keep session handoff concise).`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    lineCount
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = process.argv[2] || join(resolve(process.cwd()), 'HANDOFF.md');
  if (!existsSync(target)) {
    console.error(`[check-handoff] FAIL: ${target} not found.`);
    process.exit(1);
  }
  const result = validateHandoff(readFileSync(target, 'utf8'));
  if (!result.ok) {
    console.error(`[check-handoff] FAIL (${result.errors.length} missing section(s)):`);
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(`[check-handoff] PASS: HANDOFF.md valid (${result.lineCount} lines).`);
}
