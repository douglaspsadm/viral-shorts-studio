import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKILLS_DIR = path.join(ROOT, '.agents', 'skills');

function walkMd(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMd(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

test('todas as 15 skills existem e possuem SKILL.md com frontmatter válido', () => {
  const expectedSkills = [
    'ad-remake',
    'ad-variation',
    'analyze-viral-video',
    'hook-variants',
    'local-shorts-render',
    'perf-stack',
    'performance-ads',
    'pgc',
    'product-listing-video',
    'shorts-from-screenshot',
    'shot-plan',
    'talking-head',
    'tvc',
    'ugc',
    'video-resize',
    'youtube-shorts-uploader',
    'youtube-trend-hunter',
  ];

  const found = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  assert.deepEqual(found, expectedSkills);

  for (const name of expectedSkills) {
    const skillFile = path.join(SKILLS_DIR, name, 'SKILL.md');
    assert.ok(fs.existsSync(skillFile), `Falta SKILL.md em ${name}`);
    const content = fs.readFileSync(skillFile, 'utf8');
    assert.match(content, /^---\s*\n[\s\S]*?name:\s*.+\n[\s\S]*?description:\s*.+\n[\s\S]*?---/m);
  }

  assert.ok(
    fs.existsSync(path.join(ROOT, '.agents', 'agents', 'pesquisador-tendencias-shorts.md')),
    'Falta agente pesquisador-tendencias-shorts.md'
  );
  assert.ok(
    fs.existsSync(path.join(ROOT, '.agents', 'agents', 'analisador-videos-virais.md')),
    'Falta agente analisador-videos-virais.md'
  );
  assert.ok(
    fs.existsSync(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml')),
    'Falta workflow render-and-upload.yml'
  );
  const analyzeHelp = execFileSync(
    'python3',
    [path.join(ROOT, 'scripts', 'analyze_video.py'), '--help'],
    { encoding: 'utf8' }
  );
  assert.match(analyzeHelp, /--url/);
  assert.match(analyzeHelp, /--video/);
});

test('nenhuma skill referencia servidor pago da OpenArt (.mcp.json ausente e openart-execution.md removido)', () => {
  assert.equal(fs.existsSync(path.join(ROOT, '.mcp.json')), false, '.mcp.json não deve existir');

  const mdFiles = walkMd(SKILLS_DIR);
  for (const file of mdFiles) {
    assert.notEqual(path.basename(file), 'openart-execution.md', `Arquivo pago encontrado: ${file}`);
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(text.includes('https://mcp.openart.ai/mcp'), false, `URL MCP encontrada em ${file}`);
    assert.equal(/\bopenart_(generate|model|upload|tool|creation|project)_[a-z_]+\b/.test(text), false, `Chamada openart_* encontrada em ${file}`);
  }
});

test('render_short.py valida o projeto de exemplo sem erros', () => {
  const out = execFileSync(
    'python3',
    [
      path.join(ROOT, 'scripts', 'render_short.py'),
      '--project',
      path.join(ROOT, 'examples', 'exemplo-short-curiosidade', 'project.json'),
      '--validate-only',
    ],
    { encoding: 'utf8' }
  );
  assert.match(out, /\[ok\] Manifesto válido/);
});

test('upload_youtube.py executa --dry-run e suporta --auth-only', () => {
  const helpOut = execFileSync(
    'python3',
    [path.join(ROOT, 'scripts', 'upload_youtube.py'), '--help'],
    { encoding: 'utf8' }
  );
  assert.match(helpOut, /--auth-only/);

  const out = execFileSync(
    'python3',
    [
      path.join(ROOT, 'scripts', 'upload_youtube.py'),
      '--video',
      'output/fake.mp4',
      '--project',
      path.join(ROOT, 'examples', 'exemplo-short-curiosidade', 'project.json'),
      '--dry-run',
    ],
    { encoding: 'utf8' }
  );
  assert.match(out, /\[dry-run\] Payload pronto/);
  assert.match(out, /#Shorts/);
});
