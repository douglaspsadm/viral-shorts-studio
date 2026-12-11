#!/usr/bin/env node
// Deterministic validator for §2.2.1 Skills Governance and .agents/skills-catalog.json.
// Zero external dependencies (Node 22+ ESM).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUIRED_SKILL_FIELDS = [
  'id',
  'name',
  'path',
  'description',
  'purpose',
  'use_when',
  'do_not_use_when',
  'inputs',
  'dependencies',
  'required_tools',
  'execution_summary',
  'expected_output',
  'validation_criteria',
  'restrictions',
  'origin_version',
  'category',
  'status'
];

const ARRAY_FIELDS = [
  'use_when',
  'do_not_use_when',
  'inputs',
  'dependencies',
  'required_tools',
  'validation_criteria',
  'restrictions'
];

const FORBIDDEN_OVERRIDE_PATTERNS = [
  /ignore\s+all\s+previous\s+rules/i,
  /override\s+global\s+security/i,
  /bypass\s+human\s+approval/i,
  /disable\s+verification/i
];

export function validateSkillsCatalog(catalog, actualSkillSlugs = null) {
  const errors = [];
  const warnings = [];

  if (!catalog || typeof catalog !== 'object') {
    return { ok: false, errors: ['Catalog is missing or invalid JSON object.'], warnings };
  }
  if (!Array.isArray(catalog.skills)) {
    return { ok: false, errors: ['Catalog.skills must be an array.'], warnings };
  }

  const seenIds = new Set();
  for (const skill of catalog.skills) {
    const label = skill?.id || '<unknown>';
    if (seenIds.has(label)) {
      errors.push(`Duplicate skill id in catalog: ${label}`);
    }
    seenIds.add(label);

    for (const field of REQUIRED_SKILL_FIELDS) {
      if (skill[field] === undefined || skill[field] === null || skill[field] === '') {
        errors.push(`Skill '${label}' missing required §2.2.1 B field: ${field}`);
      }
    }
    for (const field of ARRAY_FIELDS) {
      if (!Array.isArray(skill[field])) {
        errors.push(`Skill '${label}' field '${field}' must be an array.`);
      }
    }
    if (Array.isArray(skill.use_when) && skill.use_when.length === 0) {
      errors.push(`Skill '${label}' must specify at least one use_when condition.`);
    }
    if (Array.isArray(skill.do_not_use_when) && skill.do_not_use_when.length === 0) {
      errors.push(`Skill '${label}' must specify at least one do_not_use_when condition.`);
    }

    const combinedText = `${skill.description || ''} ${skill.execution_summary || ''}`;
    for (const re of FORBIDDEN_OVERRIDE_PATTERNS) {
      if (re.test(combinedText)) {
        errors.push(`Skill '${label}' contains forbidden hierarchy override pattern (${re}).`);
      }
    }

    if (skill.status === 'review_overlap' || skill.status === 'review_broad_trigger') {
      warnings.push(`Skill '${label}' flagged for governance review (${skill.status}).`);
    }
  }

  if (Array.isArray(actualSkillSlugs)) {
    const actualSet = new Set(actualSkillSlugs);
    for (const slug of actualSet) {
      if (!seenIds.has(slug)) {
        errors.push(`Skill on disk '.agents/skills/${slug}' is missing from .agents/skills-catalog.json.`);
      }
    }
    for (const id of seenIds) {
      if (!actualSet.has(id)) {
        errors.push(`Catalog entry '${id}' has no matching directory under .agents/skills/.`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    skillCount: catalog.skills.length
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repoRoot = resolve(process.cwd());
  const catalogPath = join(repoRoot, '.agents', 'skills-catalog.json');
  const skillsDir = join(repoRoot, '.agents', 'skills');

  if (!existsSync(catalogPath)) {
    console.error('[check-skills-governance] FAIL: .agents/skills-catalog.json not found.');
    process.exit(1);
  }

  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const diskSlugs = existsSync(skillsDir)
    ? readdirSync(skillsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, 'SKILL.md')))
        .map((d) => d.name)
    : [];

  const result = validateSkillsCatalog(catalog, diskSlugs);
  if (!result.ok) {
    console.error(`[check-skills-governance] FAIL (${result.errors.length} error(s)):`);
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `[check-skills-governance] PASS: ${result.skillCount} skills synced and compliant with §2.2.1 (${result.warnings.length} overlap/trigger review flags tracked).`
  );
}
