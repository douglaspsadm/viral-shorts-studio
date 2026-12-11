#!/usr/bin/env node
// Deterministic secret scanner for governance files, staged diffs, or explicit file lists.
// Rule R11 / B.9: NEVER print secret values — only type, file path, and line number.
// Zero external dependencies (Node 22+ ESM).
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SECRET_RULES = [
  { type: 'private-key-header', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
  { type: 'github-pat', regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { type: 'github-fine-grained-pat', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { type: 'openai-api-key', regex: /\bsk-(?:proj-)?[A-Za-z0-9]{20,}\b/ },
  { type: 'anthropic-api-key', regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { type: 'google-api-key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { type: 'google-oauth-secret', regex: /\bGOCSPX-[A-Za-z0-9_-]{16,}\b/ },
  { type: 'aws-access-key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { type: 'url-with-credentials', regex: /https?:\/\/[^/\s:@]+:[^/\s@]{6,}@[A-Za-z0-9.-]+/ }
];

const ALLOWLIST_LINE_PATTERNS = [
  /\[REDACTED\]/i,
  /EXAMPLE/i,
  /PLACEHOLDER/i,
  /YOUR_KEY/i,
  /DUMMY/i,
  /FAKE_TEST_TOKEN/i
];

export function scanTextForSecrets(text, filePath = '<memory>') {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (ALLOWLIST_LINE_PATTERNS.some((re) => re.test(line))) continue;
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        findings.push({
          type: rule.type,
          file: filePath,
          line: i + 1
        });
      }
    }
  }
  return findings;
}

function getStagedFiles() {
  const out = execSync('git --no-optional-locks diff --cached --name-only --diff-filter=ACM', {
    encoding: 'utf8'
  }).trim();
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

function getGovernanceFiles() {
  const out = execSync(
    'git --no-optional-locks ls-files AGENTS.md HANDOFF.md governance/ .agents/agents/ .agents/rules/ .agents/skills-catalog.json scripts/governance/ scripts/hooks/',
    { encoding: 'utf8' }
  ).trim();
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

function getStagedContent(filePath) {
  return execSync(`git --no-optional-locks show ":${filePath}"`, {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const staged = args.includes('--staged');
  const filesIdx = args.indexOf('--files');
  const explicitFiles =
    filesIdx !== -1 && args[filesIdx + 1]
      ? args[filesIdx + 1].split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const targetFiles = staged
    ? getStagedFiles()
    : explicitFiles.length > 0
      ? explicitFiles
      : getGovernanceFiles();

  const allFindings = [];
  for (const file of targetFiles) {
    // Skip the scanner source itself (contains regex definitions) and its unit test fixtures
    if (file === 'scripts/governance/check-secrets.mjs') continue;
    try {
      const content = staged ? getStagedContent(file) : existsSync(file) ? readFileSync(file, 'utf8') : '';
      if (!content) continue;
      allFindings.push(...scanTextForSecrets(content, file));
    } catch {
      // Skip binary or unreadable entries safely
    }
  }

  if (allFindings.length > 0) {
    console.error(`[check-secrets] FAIL: ${allFindings.length} potential secret pattern(s) detected (values redacted):`);
    for (const f of allFindings) {
      console.error(`  - [${f.type}] ${f.file}:${f.line}`);
    }
    process.exit(1);
  }
  console.log(`[check-secrets] PASS: scanned ${targetFiles.length} file(s), 0 secrets detected.`);
}
