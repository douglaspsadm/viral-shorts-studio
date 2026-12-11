#!/usr/bin/env node
// Deterministic ownership checker: verifies changed paths stay inside allowed ownership globs.
// Zero external dependencies (Node 22+ ESM).
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

function globToRegex(pattern) {
  const normalized = pattern.replace(/\\/g, '/').replace(/^\.\//, '');
  let regexStr = '^';
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (ch === '*') {
      if (normalized[i + 1] === '*') {
        if (normalized[i + 2] === '/') {
          regexStr += '(?:.*/)?';
          i += 3;
        } else {
          regexStr += '.*';
          i += 2;
        }
      } else {
        regexStr += '[^/]*';
        i += 1;
      }
    } else if (ch === '?') {
      regexStr += '[^/]';
      i += 1;
    } else if ('.+^${}()|[]\\'.includes(ch)) {
      regexStr += '\\' + ch;
      i += 1;
    } else {
      regexStr += ch;
      i += 1;
    }
  }
  regexStr += '$';
  return new RegExp(regexStr);
}

export function checkOwnership(changedFiles, allowedPatterns) {
  if (!Array.isArray(allowedPatterns) || allowedPatterns.length === 0) {
    return {
      ok: false,
      violations: changedFiles,
      allowed: [],
      error: 'No allowed ownership patterns provided.'
    };
  }
  const regexes = allowedPatterns.map((p) => globToRegex(p));
  const violations = [];
  const allowed = [];
  for (const rawFile of changedFiles) {
    const file = rawFile.replace(/\\/g, '/').replace(/^\.\//, '').trim();
    if (!file) continue;
    if (regexes.some((re) => re.test(file))) {
      allowed.push(file);
    } else {
      violations.push(file);
    }
  }
  return {
    ok: violations.length === 0,
    violations,
    allowed,
    error: violations.length > 0 ? `Ownership violation on ${violations.length} file(s).` : null
  };
}

function parseCliArgs(argv) {
  const allow = [];
  const files = [];
  let baseRef = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--allow' && argv[i + 1]) {
      allow.push(...argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg === '--files' && argv[i + 1]) {
      files.push(...argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg === '--base' && argv[i + 1]) {
      baseRef = argv[++i];
    }
  }
  return { allow, files, baseRef };
}

function getGitChangedFiles(baseRef) {
  const cmd = baseRef
    ? `git --no-optional-locks diff --name-only ${baseRef}...HEAD`
    : 'git --no-optional-locks diff --name-only HEAD';
  const out = execSync(cmd, { encoding: 'utf8' }).trim();
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { allow, files, baseRef } = parseCliArgs(process.argv.slice(2));
  const changed = files.length > 0 ? files : getGitChangedFiles(baseRef);
  const result = checkOwnership(changed, allow);
  if (!result.ok) {
    console.error(`[check-ownership] FAIL: ${result.error}`);
    for (const v of result.violations) {
      console.error(`  - OUT OF OWNERSHIP: ${v}`);
    }
    process.exit(1);
  }
  console.log(`[check-ownership] PASS: ${result.allowed.length} file(s) within allowed ownership.`);
}
