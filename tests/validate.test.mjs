import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKILLS_DIR = path.join(ROOT, '.agents', 'skills');
// Windows usa "python"; Linux/GitHub Actions usa "python3"
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const EXAMPLE = path.join(ROOT, 'examples', 'exemplo-short-curiosidade', 'project.json');
// Força UTF-8 no stdout do Python (no Windows o padrão é cp1252 e os acentos chegam corrompidos)
const PY_ENV = { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
const run = (args, opts = {}) => execFileSync(PY, args, { encoding: 'utf8', env: PY_ENV, ...opts });
// Lê texto normalizando CRLF (Windows) para LF
const readText = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

function walkMd(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMd(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

const EXPECTED_SKILLS = [
  'ai-clipping',
  'analyze-viral-video',
  'ctas-shorts',
  'ganchos-shorts',
  'local-shorts-render',
  'one-take',
  'papercraft',
  'perf-stack',
  'shorts-from-screenshot',
  'shot-plan',
  'video-resize',
  'viral-hooks-engine',
  'vox-explainer',
  'youtube-shorts-uploader',
  'youtube-trend-hunter',
];

test(`as ${EXPECTED_SKILLS.length} skills ativas existem e têm SKILL.md com frontmatter válido`, () => {
  const found = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.deepEqual(found, EXPECTED_SKILLS);

  for (const name of EXPECTED_SKILLS) {
    const skillFile = path.join(SKILLS_DIR, name, 'SKILL.md');
    assert.ok(fs.existsSync(skillFile), `Falta SKILL.md em ${name}`);
    const content = readText(skillFile);
    assert.match(content, /^---\s*\n[\s\S]*?name:\s*.+\n[\s\S]*?description:\s*.+\n[\s\S]*?---/m);
  }
});

test('agentes e workflow existem', () => {
  for (const a of ['pesquisador-tendencias-shorts.md', 'analisador-videos-virais.md', 'produtor-shorts-autonomo.md']) {
    assert.ok(fs.existsSync(path.join(ROOT, '.agents', 'agents', a)), `Falta agente ${a}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml')), 'Falta workflow');

  const analyzeHelp = run([path.join(ROOT, 'scripts', 'analyze_video.py'), '--help']);
  assert.match(analyzeHelp, /--url/);
  assert.match(analyzeHelp, /--video/);
});

test('links relativos entre os .md das skills apontam para arquivos existentes', () => {
  for (const file of walkMd(SKILLS_DIR)) {
    const text = readText(file);
    for (const m of text.matchAll(/\]\(([^)#\s]+\.md)\)/g)) {
      const target = path.resolve(path.dirname(file), m[1]);
      assert.ok(fs.existsSync(target), `Link quebrado em ${path.relative(ROOT, file)} -> ${m[1]}`);
    }
  }
});

test('caminhos .agents/... citados em skills, agentes e AGENTS.md existem', () => {
  const files = [...walkMd(SKILLS_DIR), ...walkMd(path.join(ROOT, '.agents', 'agents')), path.join(ROOT, 'AGENTS.md')];
  for (const file of files) {
    const text = readText(file);
    for (const m of text.matchAll(/`(\.agents\/[^`\s]+?\.md)`/g)) {
      assert.ok(fs.existsSync(path.join(ROOT, m[1])), `Caminho inexistente em ${path.relative(ROOT, file)} -> ${m[1]}`);
    }
  }
});

test('nenhuma skill referencia OpenArt pago nem fluxo Seedance/créditos/aprovação de geração', () => {
  assert.equal(fs.existsSync(path.join(ROOT, '.mcp.json')), false, '.mcp.json não deve existir');
  const forbidden = [
    /https:\/\/mcp\.openart\.ai\/mcp/,
    /\bopenart_(generate|model|upload|tool|creation|project)_[a-z_]+\b/,
    /Seedance/i,
    /Draft preview/i,
    /quote (the|each) (cost|ratio)/i,
    /\bcredits\b/i,
  ];
  for (const file of walkMd(SKILLS_DIR)) {
    assert.notEqual(path.basename(file), 'openart-execution.md', `Arquivo pago encontrado: ${file}`);
    const text = readText(file);
    for (const re of forbidden) {
      assert.equal(re.test(text), false, `Sobra do fluxo OpenArt (${re}) em ${path.relative(ROOT, file)}`);
    }
  }
});

test('render_short.py valida o projeto de exemplo sem erros', () => {
  const out = run([path.join(ROOT, 'scripts', 'render_short.py'), '--project', EXAMPLE, '--validate-only']);
  assert.match(out, /\[ok\] Manifesto válido/);
});

test('render_short.py --strict recusa projeto com cena sem imagem/vídeo', () => {
  let failed = false;
  try {
    run([path.join(ROOT, 'scripts', 'render_short.py'), '--project', EXAMPLE, '--validate-only', '--strict'], { stdio: 'pipe' });
  } catch (err) {
    failed = true;
    assert.match(String(err.stderr), /sem 'image' nem 'video'/);
  }
  assert.ok(failed, '--strict deveria falhar no exemplo (cenas sem imagem)');
});

test('upload_youtube.py executa --dry-run e suporta --auth-only', () => {
  const helpOut = run([path.join(ROOT, 'scripts', 'upload_youtube.py'), '--help']);
  assert.match(helpOut, /--auth-only/);

  const out = run([path.join(ROOT, 'scripts', 'upload_youtube.py'), '--project', EXAMPLE, '--dry-run']);
  const payload = JSON.parse(out);
  assert.equal(payload.dry_run, true);
  assert.match(payload.body.snippet.title + payload.body.snippet.description, /#Shorts/);
  assert.equal(typeof payload.body.status.selfDeclaredMadeForKids, 'boolean');
});

test('projetos reais com status "ready" passam em --strict e upload --dry-run', () => {
  const projectsDir = path.join(ROOT, 'projects');
  if (!fs.existsSync(projectsDir)) return;

  for (const entry of fs.readdirSync(projectsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const projFile = path.join(projectsDir, entry.name, 'project.json');
    if (!fs.existsSync(projFile)) continue;

    const data = JSON.parse(readText(projFile));
    if (data.status !== 'ready') continue;

    const valOut = run([path.join(ROOT, 'scripts', 'render_short.py'), '--project', projFile, '--validate-only', '--strict']);
    assert.match(valOut, /\[ok\] Manifesto válido/);

    const dryOut = run([path.join(ROOT, 'scripts', 'upload_youtube.py'), '--project', projFile, '--dry-run', '--force']);
    const payload = JSON.parse(dryOut);
    assert.equal(payload.ok, true);
    assert.equal(payload.dry_run, true);
    assert.equal(typeof payload.body.status.selfDeclaredMadeForKids, 'boolean');
  }
});

test('upload_facebook.py executa --dry-run para Reel (9:16) e Vídeo Longo (16:9), imediato e agendado', () => {
  const reelOut = JSON.parse(
    run([path.join(ROOT, 'scripts', 'upload_facebook.py'), '--project', EXAMPLE, '--aspect', '9:16', '--dry-run', '--force']),
  );
  assert.equal(reelOut.ok, true);
  assert.equal(reelOut.dry_run, true);
  assert.equal(reelOut.kind, 'reel');
  assert.equal(reelOut.video_state, 'PUBLISHED');
  assert.match(reelOut.meta.description, /#Reels/);

  const futureIso = new Date(Date.now() + 2 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const reelSched = JSON.parse(
    run([
      path.join(ROOT, 'scripts', 'upload_facebook.py'),
      '--project',
      EXAMPLE,
      '--aspect',
      '9:16',
      '--publish-at',
      futureIso,
      '--dry-run',
      '--force',
    ]),
  );
  assert.equal(reelSched.ok, true);
  assert.equal(reelSched.video_state, 'SCHEDULED');
  assert.equal(reelSched.publish_at, futureIso);
  assert.equal(typeof reelSched.scheduled_publish_time, 'number');

  const longOut = JSON.parse(
    run([path.join(ROOT, 'scripts', 'upload_facebook.py'), '--project', EXAMPLE, '--aspect', '16:9', '--dry-run', '--force']),
  );
  assert.equal(longOut.ok, true);
  assert.equal(longOut.kind, 'video');
  assert.equal(longOut.published, true);

  const longSched = JSON.parse(
    run([
      path.join(ROOT, 'scripts', 'upload_facebook.py'),
      '--project',
      EXAMPLE,
      '--aspect',
      '16:9',
      '--publish-at',
      futureIso,
      '--dry-run',
      '--force',
    ]),
  );
  assert.equal(longSched.ok, true);
  assert.equal(longSched.published, false);
  assert.equal(longSched.publish_at, futureIso);
});

test('generate_images.py executa --dry-run sem erros e resolve provedores', () => {
  const out = JSON.parse(
    run([path.join(ROOT, 'scripts', 'generate_images.py'), '--project', EXAMPLE, '--dry-run']),
  );
  assert.equal(out.ok, true);
  assert.equal(out.dry_run, true);
  assert.equal(out.aspect, '9:16');
  assert.ok(Array.isArray(out.providers) && out.providers.includes('aihorde'));

  const explicit = JSON.parse(
    run([
      path.join(ROOT, 'scripts', 'generate_images.py'),
      '--project',
      EXAMPLE,
      '--provider',
      'cloudflare,nvidia,aihorde',
      '--dry-run',
    ]),
  );
  assert.deepEqual(explicit.providers, ['cloudflare', 'nvidia', 'aihorde']);
  assert.match(explicit.cloudflare_model, /flux-2-klein-4b/);
});

test('research_shorts.py faz parse de shortsLockupViewModel, reelItemRenderer, videoRenderer e views PT/EN', () => {
  const helpOut = run([path.join(ROOT, 'scripts', 'research_shorts.py'), '--help']);
  assert.match(helpOut, /--query/);
  assert.match(helpOut, /--days/);

  const pyCheck = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import research_shorts as rs

assert rs.parse_compact_views("424\\xa0mil visualizações") == 424000
assert rs.parse_compact_views("1,5 mi visualizações") == 1500000
assert rs.parse_compact_views("1.5M views") == 1500000
assert rs.parse_compact_views("6.8K views") == 6800
assert rs.parse_compact_views("12.345 visualizações") == 12345

sample = {
    "contents": [
        {
            "shortsLockupViewModel": {
                "entityId": "shorts-shelf-item-AbCdEfGhIjK",
                "onTap": {"innertubeCommand": {"reelWatchEndpoint": {"videoId": "AbCdEfGhIjK"}}},
                "overlayMetadata": {
                    "primaryText": {"content": "Short Novo Viral"},
                    "secondaryText": {"content": "424\\xa0mil visualizações · há 15 h"},
                },
            }
        },
        {
            "reelItemRenderer": {
                "videoId": "LmNoPqRsTuV",
                "headline": {"simpleText": "Reel Antigo"},
                "viewCountText": {"simpleText": "1.2M views"},
            }
        },
        {
            "videoRenderer": {
                "videoId": "WxYz0123456",
                "title": {"runs": [{"text": "Video Classico"}]},
                "ownerText": {"runs": [{"text": "Canal Teste"}]},
                "viewCountText": {"simpleText": "59 mil visualizações"},
                "publishedTimeText": {"simpleText": "há 2 dias"},
            }
        },
    ]
}
items = rs.extract_items_from_yt_data(sample)
print(json.dumps(items, ensure_ascii=False))
`;
  const parsed = JSON.parse(run(['-c', pyCheck]));
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].id, 'AbCdEfGhIjK');
  assert.equal(parsed[0].views, 424000);
  assert.equal(parsed[0].published_at, 'há 15 h');
  assert.equal(parsed[0].renderer, 'shortsLockupViewModel');
  assert.equal(parsed[1].id, 'LmNoPqRsTuV');
  assert.equal(parsed[1].views, 1200000);
  assert.equal(parsed[2].id, 'WxYz0123456');
  assert.equal(parsed[2].channel, 'Canal Teste');
  assert.equal(parsed[2].views, 59000);
});

test('generate_images.py preserva separação visual dos 2 canais (Roblox 3D, Curiosidades Cinematográfico e Papercraft legado) no fallback 3030', () => {
  const pyCheck = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import generate_images as gi

rb = gi.build_safe_retry_prompt("3D blocky Roblox knight swinging golden sword", project_slug="roblox-teste")
cu = gi.build_safe_retry_prompt("Volcano crater burning in the desert", project_slug="curiosidade-teste")
pc = gi.build_safe_retry_prompt("Folded diorama island", project_slug="papercraft-legado")
print(json.dumps({"roblox": rb, "curiosidade": cu, "papercraft": pc}, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.match(res.roblox.toLowerCase(), /3d blocky/);
  assert.equal(/paper\s*craft/i.test(res.roblox), false, 'Roblox retry não pode injetar papercraft');
  assert.match(res.curiosidade.toLowerCase(), /cinematic/);
  assert.equal(/paper\s*craft/i.test(res.curiosidade), false, 'Curiosidade retry não pode injetar papercraft');
  assert.match(res.papercraft.toLowerCase(), /paper craft/);
});

test('animate_scenes.py resolve assets compartilhados via fallback REPO_ROOT', () => {
  const pyCheck = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import animate_scenes as anim

proj_dir = Path(${JSON.stringify(path.join(ROOT, 'projects', 'longo-9-lugares-reais-impossiveis'))})
resolved = anim.resolve_asset(proj_dir, "projects/curiosidade-ilha-proibida-cobras/assets/cena_01.jpg")
print(json.dumps({"exists": bool(resolved and resolved.exists()), "name": resolved.name if resolved else None}))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.exists, true);
  assert.equal(res.name, 'cena_01.jpg');
});

test('render_short.py gera legenda word_highlight e bloqueia violações editoriais em projetos novos', () => {
  const pyCheck = `
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import render_short as rs

with tempfile.TemporaryDirectory() as tmp:
    ass_file = Path(tmp) / "sub.ass"
    timings = [[(0.0, 0.4, "Ele"), (0.4, 0.8, "bateu"), (0.8, 1.3, "forte")]]
    rs.build_ass_subtitles(timings, ass_file, words_per_block=3, caption_style="word_highlight", preset_name="roblox")
    ass_txt = ass_file.read_text(encoding="utf-8")

    bad_issues = rs.validate_editorial_rules(
        {
            "scenes": [
                {"narration": "Nesse jogo do Roblox tudo sumiu.", "visual_prompt": "handcrafted papercraft diorama"}
            ],
            "youtube": {}
        },
        Path(tmp) / "roblox-novo-teste"
    )
    print(json.dumps({
        "dialogue_count": ass_txt.count("Dialogue:"),
        "has_scale_pop": "\\\\fscx108" in ass_txt,
        "issues_count": len(bad_issues),
        "issues": bad_issues,
    }, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.dialogue_count, 3);
  assert.equal(res.has_scale_pop, true);
  assert.equal(res.issues_count, 3);
});

test('analyze_video.py --write-spec e asset_library.py funcionam sem erros', () => {
  const pyCheck = `
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import analyze_video as av
import asset_library as al

with tempfile.TemporaryDirectory() as tmp:
    report = {
        "source_type": "transcript",
        "title": "Teste Viral",
        "duration_sec": 42,
        "pacing": av.analyze_transcript_pacing("Frase um curta. Frase dois com virada inesperada no final.", 42),
        "extracted_frames": [],
        "palette": ["#0F172A", "#E11D48"],
    }
    md_p, js_p = av.write_reference_spec(report, Path(tmp) / "spec_out")
    md_txt = md_p.read_text(encoding="utf-8")

    arc_items = al.parse_archive_response({
        "response": {
            "docs": [
                {"identifier": "vintage-map-1900", "title": "Vintage World Map", "mediatype": "image", "year": 1900}
            ]
        }
    })
    print(json.dumps({
        "spec_ok": md_p.exists() and js_p.exists() and "1 Referência → 3 Ângulos" in md_txt,
        "archive_id": arc_items[0]["identifier"],
        "archive_url": arc_items[0]["details_url"],
    }, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.spec_ok, true);
  assert.equal(res.archive_id, 'vintage-map-1900');
  assert.equal(res.archive_url, 'https://archive.org/details/vintage-map-1900');
});

test('processo de referência (references/) possui 4 trilhas x 3 vídeos com specs e thumbnails locais', () => {
  const readmePath = path.join(ROOT, 'references', 'README.md');
  const catalogPath = path.join(ROOT, 'references', 'catalog.json');
  assert.ok(fs.existsSync(readmePath), 'Falta references/README.md');
  assert.ok(fs.existsSync(catalogPath), 'Falta references/catalog.json');

  const catalog = JSON.parse(readText(catalogPath));
  assert.ok(Array.isArray(catalog.tracks), 'catalog.tracks deve ser um array');
  assert.deepEqual(
    catalog.tracks.map((t) => t.id),
    ['roblox-shorts', 'roblox-longos', 'curiosidades-shorts', 'curiosidades-longos'],
  );

  const seenChannels = new Set();
  for (const track of catalog.tracks) {
    assert.ok(fs.existsSync(path.join(ROOT, track.spec_path)), `Falta spec em ${track.spec_path}`);
    assert.equal(track.videos.length, 3, `Trilha ${track.id} deve ter exatamente 3 vídeos`);
    for (const video of track.videos) {
      assert.ok(video.id && video.url && video.title && video.channel, `Metadados incompletos em ${track.id}`);
      assert.ok(fs.existsSync(path.join(ROOT, video.thumbnail)), `Falta thumbnail ${video.thumbnail}`);
      assert.equal(seenChannels.has(video.channel), false, `Canal duplicado nas referências: ${video.channel}`);
      seenChannels.add(video.channel);
    }
  }
});

test('pacote gratuito de áudio compartilhado (6 SFX e 5 BGM) e catálogo da biblioteca estão íntegros', () => {
  const expectedSfx = [
    'assets/sfx/whoosh_suave.mp3',
    'assets/sfx/impacto_seco.mp3',
    'assets/sfx/pop_virada.mp3',
    'assets/sfx/riser_tensao.mp3',
    'assets/sfx/swoosh_cinematico.mp3',
    'assets/sfx/sub_drop_revelacao.mp3',
  ];
  const expectedBgm = [
    'assets/bgm/roblox_tensao_loop.mp3',
    'assets/bgm/curiosidade_papercraft_loop.mp3',
    'assets/bgm/especial_longo_ambiente.mp3',
    'assets/bgm/curiosidade_cinematic_loop.mp3',
    'assets/bgm/curiosidade_longo_doc_loop.mp3',
  ];

  for (const rel of expectedSfx) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Falta SFX compartilhado: ${rel}`);
    assert.ok(fs.statSync(full).size > 2000, `Arquivo SFX muito pequeno: ${rel}`);
  }
  for (const rel of expectedBgm) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Falta BGM compartilhada: ${rel}`);
    assert.ok(fs.statSync(full).size > 50000, `Arquivo BGM muito pequeno: ${rel}`);
  }

  const catalogPath = path.join(ROOT, 'assets', 'library', 'catalog.json');
  assert.ok(fs.existsSync(catalogPath), 'Falta assets/library/catalog.json');
  const catalog = JSON.parse(readText(catalogPath));
  const bgmIndexed = catalog.items.filter((i) => i.style === 'bgm');
  const sfxIndexed = catalog.items.filter((i) => i.style === 'sfx');
  assert.ok(bgmIndexed.length >= 5, 'Catalogo deve indexar ao menos 5 trilhas BGM como style=bgm');
  assert.ok(sfxIndexed.length >= 6, 'Catalogo deve indexar ao menos 6 efeitos SFX como style=sfx');
});

test('configuração de economia de tokens (Antigravity) e exceções de áudio no .gitignore estão presentes', () => {
  const geminiIgnorePath = path.join(ROOT, '.geminiignore');
  assert.ok(fs.existsSync(geminiIgnorePath), 'Falta .geminiignore na raiz');
  const gi = readText(geminiIgnorePath);
  for (const entry of ['_arquivo/', 'node_modules/', 'renders/', 'projects/*/assets/']) {
    assert.ok(gi.includes(entry), `.geminiignore deve ignorar ${entry}`);
  }

  assert.ok(
    fs.existsSync(path.join(ROOT, '.agents', 'rules', 'token-efficiency.md')),
    'Falta .agents/rules/token-efficiency.md',
  );

  const gitIgnore = readText(path.join(ROOT, '.gitignore'));
  assert.ok(gitIgnore.includes('!assets/bgm/**/*.mp3'), '.gitignore deve permitir assets/bgm/**/*.mp3');
  assert.ok(gitIgnore.includes('!assets/sfx/**/*.mp3'), '.gitignore deve permitir assets/sfx/**/*.mp3');
});

test('render_short.py valida transition_sfx, resolve_bgm compartilhado e workflows normalizam diretório', () => {
  const pyCheck = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import render_short as rs

proj_dir = Path(${JSON.stringify(path.join(ROOT, 'projects', 'roblox-silencio-vale-ouro'))})
missing_bgm = rs.resolve_bgm(proj_dir, "assets/bgm/nao_existe.mp3")
expected_bgm = (rs.REPO_ROOT / "assets/bgm/nao_existe.mp3").resolve()
missing_issues = rs.check_assets({"scenes": [], "transition_sfx": "assets/sfx/nao_existe.mp3"}, proj_dir)
print(json.dumps({
    "bgm_is_repo_root": missing_bgm == expected_bgm,
    "missing_issues": missing_issues,
}, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.bgm_is_repo_root, true, 'resolve_bgm deve resolver assets/bgm/* na raiz REPO_ROOT');
  assert.ok(
    res.missing_issues.some((msg) => msg.includes('transition_sfx não encontrado')),
    'check_assets deve reportar transition_sfx ausente',
  );

  const renderWf = readText(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml'));
  const imagesWf = readText(path.join(ROOT, '.github', 'workflows', 'generate-images.yml'));
  const dirNormRe = /\[ -d "[^"]+" \] && [^\n]*\/project\.json/;
  assert.match(renderWf, dirNormRe, 'render-and-upload.yml deve normalizar diretório para project.json');
  assert.match(imagesWf, dirNormRe, 'generate-images.yml deve normalizar diretório para project.json');
  assert.match(renderWf, /scripts\/generate_audio_assets\.py/, 'render-and-upload.yml deve garantir pacote de áudio');
});

test('upload_youtube.py e upload_facebook.py isolam canais (roblox vs curiosidades) e expõem channel/token_env no --dry-run', () => {
  const pyCheck = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import upload_youtube as uy
import upload_facebook as uf

res = {
    "yt_roblox": uy.resolve_channel(None, Path("projects/roblox-teste")),
    "yt_longo_roblox": uy.resolve_channel(None, Path("projects/longo-roblox-especial")),
    "yt_curiosidade": uy.resolve_channel(None, Path("projects/curiosidade-teste")),
    "yt_explicit": uy.resolve_channel({"channel": "curiosidades"}, Path("projects/qualquer"), None),
    "yt_tok_rb": uy.channel_token_config("roblox")[0],
    "yt_tok_cu": uy.channel_token_config("curiosidades")[0],
    "fb_roblox": uf.resolve_channel(None, Path("projects/roblox-teste")),
    "fb_longo_roblox": uf.resolve_channel(None, Path("projects/longo-roblox-especial")),
    "fb_curiosidade": uf.resolve_channel(None, Path("projects/curiosidade-teste")),
    "fb_env_rb": uf.channel_fb_env("roblox")[0],
    "fb_env_cu": uf.channel_fb_env("curiosidades")[0],
}
print(json.dumps(res, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.yt_roblox, 'roblox');
  assert.equal(res.yt_longo_roblox, 'roblox');
  assert.equal(res.yt_curiosidade, 'curiosidades');
  assert.equal(res.yt_explicit, 'curiosidades');
  assert.equal(res.yt_tok_rb, 'YOUTUBE_TOKEN');
  assert.equal(res.yt_tok_cu, 'YOUTUBE_TOKEN_CURIOSIDADES');
  assert.equal(res.fb_roblox, 'roblox');
  assert.equal(res.fb_longo_roblox, 'roblox');
  assert.equal(res.fb_curiosidade, 'curiosidades');
  assert.equal(res.fb_env_rb, 'FB_PAGE_ID');
  assert.equal(res.fb_env_cu, 'FB_PAGE_ID_CURIOSIDADES');

  const ytDry = JSON.parse(run([path.join(ROOT, 'scripts', 'upload_youtube.py'), '--project', EXAMPLE, '--dry-run']));
  assert.equal(ytDry.channel, 'curiosidades');
  assert.equal(ytDry.token_env, 'YOUTUBE_TOKEN_CURIOSIDADES');

  const fbDry = JSON.parse(
    run([path.join(ROOT, 'scripts', 'upload_facebook.py'), '--project', EXAMPLE, '--dry-run']),
  );
  assert.equal(fbDry.channel, 'curiosidades');
  assert.equal(fbDry.page_id_env, 'FB_PAGE_ID_CURIOSIDADES');
});

test('render_short.py detecta preset cinematic em curiosidade-*, roblox em longo-roblox-* e bloqueia papercraft/#roblox/cat 20 em curiosidades', () => {
  const pyCheck = `
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import render_short as rs

with tempfile.TemporaryDirectory() as tmp:
    p_cur = Path(tmp) / "curiosidade-teste"
    p_long_rb = Path(tmp) / "longo-roblox-compilado"
    preset_cur = rs.detect_caption_preset({}, p_cur)
    preset_long_rb = rs.detect_caption_preset({}, p_long_rb)
    bad_cur = rs.validate_editorial_rules(
        {
            "channel": "curiosidades",
            "scenes": [{"narration": "Fato real.", "visual_prompt": "handcrafted papercraft diorama"}],
            "youtube": {
                "title": "Segredo #roblox #shorts",
                "description": "Veja mais #Roblox",
                "tags": ["roblox", "curiosidades"],
                "category_id": "20",
                "made_for_kids": False,
            },
        },
        p_cur,
    )
    ok_cur = rs.validate_editorial_rules(
        {
            "channel": "curiosidades",
            "scenes": [{"narration": "Fato real.", "visual_prompt": "dark cinematic documentary photography"}],
            "youtube": {
                "title": "Segredo real #shorts",
                "description": "Fato documentado #Curiosidades",
                "tags": ["curiosidades", "fatos reais"],
                "category_id": "27",
                "made_for_kids": False,
                "contains_synthetic_media": True,
            },
        },
        p_cur,
    )
    print(json.dumps({
        "preset_cur": preset_cur,
        "preset_long_rb": preset_long_rb,
        "bad_cur": bad_cur,
        "ok_cur": ok_cur,
    }, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.preset_cur, 'cinematic');
  assert.equal(res.preset_long_rb, 'roblox');
  assert.ok(res.bad_cur.some((m) => m.includes('papercraft')), 'Deve bloquear papercraft em curiosidades');
  assert.ok(res.bad_cur.some((m) => m.includes("category_id '20'")), 'Deve bloquear category_id 20 em curiosidades');
  assert.ok(res.bad_cur.some((m) => m.includes('#roblox')), 'Deve bloquear #roblox nos metadados de curiosidades');
  assert.equal(res.ok_cur.length, 0, `Curiosidade cinematográfica válida não deve gerar erros: ${res.ok_cur.join('; ')}`);
});

test('workflow render-and-upload.yml configura 2 canais isolados (secrets e crons 17 vs 37)', () => {
  const wf = readText(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml'));
  assert.match(wf, /YOUTUBE_TOKEN_CURIOSIDADES/);
  assert.match(wf, /FB_PAGE_ID_CURIOSIDADES/);
  assert.match(wf, /options:\s*\[roblox,\s*curiosidades\]/);
  assert.match(wf, /cron:\s*"17 15 \* \* 1-6"/);
  assert.match(wf, /cron:\s*"37 15 \* \* 1-6"/);
  assert.match(wf, /cron:\s*"37 21 \* \* 1-6"/);
});

test('next_slot.py resolve próximos slots livres (9:16/16:9 e canal roblox vs curiosidades), evita colisão ±2h e workflow agenda por padrão', () => {
  const pyCheck = `
import json, sys
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import next_slot as ns

now = datetime(2026, 12, 18, 18, 0, tzinfo=timezone.utc)  # Sex 15h00 BRT
uploads = [
    {"slug": "curiosidade-teste-1", "publish_at": "2026-12-18T21:17:00Z", "uploaded_at": "2026-12-17T15:00:00Z"},
    {"slug": "roblox-teste-2", "publish_at": None, "uploaded_at": "2026-12-19T14:30:00Z"},  # colide na janela ±2h com 19/12 15:17Z
]
slots_short = ns.find_next_slots("9:16", now, uploads, count=2)
slots_long = ns.find_next_slots("16:9", now, uploads, count=1)
slots_cur = ns.find_next_slots("9:16", now, uploads, count=2, channel="curiosidades")
resolved_busy, reason_busy = ns.resolve_slot("9:16", now, uploads, requested="2026-12-18T21:17:00Z")
resolved_past, reason_past = ns.resolve_slot("9:16", now, uploads, requested="2026-12-18T18:10:00Z")
niche_info = ns.recommend_next_niche([
    {"slug": "roblox-anterior", "publish_at": "2026-12-18T21:17:00Z"},
    {"slug": "curiosidade-mais-nova", "publish_at": "2026-12-19T15:17:00Z"},
    {"slug": "especial-domingo-ignorar", "publish_at": "2026-12-20T13:17:00Z"},
])
print(json.dumps({
    "slots_short": slots_short,
    "slots_long": slots_long,
    "slots_cur": slots_cur,
    "resolved_busy": resolved_busy,
    "has_reason_busy": bool(reason_busy),
    "resolved_past": resolved_past,
    "has_reason_past": bool(reason_past),
    "next_niche": niche_info["recommended_next_niche"],
}, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  // Pula 18/12 21:17Z (ocupado), pula 19/12 15:17Z (colide ±2h com 14:30Z), pega 19/12 21:17Z, pula domingo 20/12, pega 21/12 15:17Z
  assert.deepEqual(res.slots_short, ['2026-12-19T21:17:00Z', '2026-12-21T15:17:00Z']);
  assert.deepEqual(res.slots_long, ['2026-12-20T13:17:00Z']);
  // Canal curiosidades usa :37 e ignora upload do canal roblox em 19/12 14:30Z, enquanto pula 18/12 21:37Z (±2h do próprio 21:17Z)
  assert.deepEqual(res.slots_cur, ['2026-12-19T15:37:00Z', '2026-12-19T21:37:00Z']);
  assert.equal(res.resolved_busy, '2026-12-19T21:17:00Z');
  assert.equal(res.has_reason_busy, true);
  assert.equal(res.resolved_past, '2026-12-19T21:17:00Z');
  assert.equal(res.has_reason_past, true);
  assert.equal(res.next_niche, 'roblox');

  const renderWf = readText(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml'));
  assert.match(renderWf, /publish_now:/, 'render-and-upload.yml deve expor flag publish_now (default false)');
  assert.match(renderWf, /scripts\/next_slot\.py[^\n]*--channel "\$CHANNEL"/, 'render-and-upload.yml deve passar --channel "$CHANNEL" ao scripts/next_slot.py');
});

test('Canal 2 suporta fallback para Página principal do Facebook, migração de legados em 1/dia e cron de domingo 10h37', () => {
  const pyCheck = `
import json, os, sys
from datetime import datetime, timezone
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts'))})
import next_slot as ns
import upload_facebook as uf

# 1) Fallback do Facebook no Canal 2 para FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN
os.environ.pop("FB_PAGE_ID_CURIOSIDADES", None)
os.environ.pop("FB_PAGE_ACCESS_TOKEN_CURIOSIDADES", None)
os.environ["FB_PAGE_ID"] = "123456789"
os.environ["FB_PAGE_ACCESS_TOKEN"] = "tok_shared"
pid, tok, p_env, t_env, shared = uf.resolve_fb_credentials("curiosidades")

# 2) next_slot --max-per-day 1 espaça estritamente 1 slot por dia BRT (pula 2º slot do mesmo dia)
now = datetime(2026, 12, 18, 12, 0, tzinfo=timezone.utc)  # Sex 09h00 BRT
uploads = [
    {"slug": "curiosidade-hoje", "channel": "curiosidades", "publish_at": "2026-12-18T21:37:00Z"},
    {"slug": "curiosidade-antigo-roblox", "channel": "roblox", "publish_at": "2026-12-19T15:17:00Z"},
]
one_per_day = ns.find_next_slots("9:16", now, uploads, count=3, channel="curiosidades", max_per_day=1)
same_day_res, same_day_reason = ns.resolve_slot(
    "9:16", now, uploads, requested="2026-12-18T15:37:00Z", channel="curiosidades", max_per_day=1
)

print(json.dumps({
    "fb_pid": pid,
    "fb_p_env": p_env,
    "fb_t_env": t_env,
    "fb_shared": shared,
    "one_per_day": one_per_day,
    "same_day_res": same_day_res,
    "same_day_reason": bool(same_day_reason),
}, ensure_ascii=False))
`;
  const res = JSON.parse(run(['-c', pyCheck]));
  assert.equal(res.fb_pid, '123456789');
  assert.equal(res.fb_p_env, 'FB_PAGE_ID');
  assert.equal(res.fb_t_env, 'FB_PAGE_ACCESS_TOKEN');
  assert.equal(res.fb_shared, true);
  // 18/12 já tem curiosidade-hoje às 21:37Z -> pula 18/12 inteiro; 19/12 é livre (antigo era canal roblox); pula Dom 20/12; pega 21/12 e 22/12 (1/dia)
  assert.deepEqual(res.one_per_day, [
    '2026-12-19T15:37:00Z',
    '2026-12-21T15:37:00Z',
    '2026-12-22T15:37:00Z',
  ]);
  assert.equal(res.same_day_res, '2026-12-19T15:37:00Z');
  assert.equal(res.same_day_reason, true);

  const renderWf = readText(path.join(ROOT, '.github', 'workflows', 'render-and-upload.yml'));
  assert.match(renderWf, /cron:\s*"37 13 \* \* 0"/, 'render-and-upload.yml deve ter cron de domingo 10h37 BRT para Canal 2');
  assert.match(renderWf, /--max-per-day 1/, 'render-and-upload.yml deve aplicar --max-per-day 1 em migrações de legados');
  assert.match(renderWf, /usando Página principal do Facebook/i, 'render-and-upload.yml deve fazer fallback para a Página principal do Facebook no Canal 2');
});

test('fluxo generate-images.yml e guardrails contra AI Horde anônimo 320x576 e mark_ready prematuro', () => {
  const helpOut = run([path.join(ROOT, 'scripts', 'generate_images.py'), '--help']);
  assert.match(helpOut, /--force/);
  assert.match(helpOut, /--allow-anon-horde/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vss-guardrail-'));
  try {
    const assetsDir = path.join(tmpDir, 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    const projFile = path.join(tmpDir, 'project.json');
    fs.writeFileSync(
      projFile,
      JSON.stringify({
        title: 'Teste Guardrail',
        channel: 'roblox',
        status: 'draft',
        aspect: '9:16',
        voice: 'pt-BR-AntonioNeural',
        scenes: [
          {
            image: 'assets/cena_01.jpg',
            narration: 'Nessa cidade todo bloco guarda um segredo antigo.',
            visual_prompt: '3D blocky Roblox game aesthetic city square at dusk',
            motion: 'zoom_in',
          },
        ],
        youtube: {
          title: 'Teste Guardrail #roblox #shorts',
          description: 'Descricao teste #roblox #shorts',
          tags: ['roblox', 'shorts'],
          category_id: '20',
          made_for_kids: false,
        },
      }),
      'utf-8',
    );

    // 1) Sem chaves no ambiente, generate_images.py bloqueia fallback silencioso ao AI Horde anônimo
    let blocked = false;
    try {
      run(
        [
          path.join(ROOT, 'scripts', 'generate_images.py'),
          '--project',
          projFile,
          '--token-file',
          path.join(tmpDir, 'nonexistent_token.txt'),
        ],
        {
          stdio: 'pipe',
          env: {
            ...process.env,
            CLOUDFLARE_ACCOUNT_ID: '',
            CLOUDFLARE_API_TOKEN: '',
            NVIDIA_API_KEY: '',
            AI_HORDE_API_KEY: '',
            HF_TOKEN: '',
          },
        },
      );
    } catch (err) {
      blocked = true;
      assert.match(String(err.stderr), /generate-images\.yml/);
    }
    assert.ok(blocked, 'generate_images.py deve recusar fallback silencioso ao AI Horde anônimo sem chaves');

    // 2) Imagem 320x576 deve falhar em render_short.py --validate-only --strict para projeto não publicado
    const makeJpeg = (w, h, dst) => {
      const buf = Buffer.alloc(17);
      buf[0] = 0xff; buf[1] = 0xd8; // SOI
      buf[2] = 0xff; buf[3] = 0xc0; // SOF0
      buf.writeUInt16BE(11, 4);     // segment length
      buf[6] = 8;                   // precision
      buf.writeUInt16BE(h, 7);
      buf.writeUInt16BE(w, 9);
      buf[11] = 1;                  // components
      buf[15] = 0xff; buf[16] = 0xd9; // EOI
      fs.writeFileSync(dst, buf);
    };
    const imgPath = path.join(assetsDir, 'cena_01.jpg');
    makeJpeg(320, 576, imgPath);

    let lowResFailed = false;
    try {
      run([path.join(ROOT, 'scripts', 'render_short.py'), '--project', projFile, '--validate-only', '--strict'], {
        stdio: 'pipe',
      });
    } catch (err) {
      lowResFailed = true;
      assert.match(String(err.stderr), /baixa resolução/i);
    }
    assert.ok(lowResFailed, 'render_short.py --strict deve bloquear imagem 320x576 em projeto não publicado');

    // 3) Imagem 768x1344 deve passar
    makeJpeg(768, 1344, imgPath);
    const okOut = run([path.join(ROOT, 'scripts', 'render_short.py'), '--project', projFile, '--validate-only', '--strict']);
    assert.match(okOut, /\[ok\] Manifesto válido/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const imagesWf = readText(path.join(ROOT, '.github', 'workflows', 'generate-images.yml'));
  assert.match(imagesWf, /^\s*force:/m, 'generate-images.yml deve expor input force');
  assert.match(imagesWf, /mark_ready:[\s\S]*?default:\s*false/, 'generate-images.yml deve ter mark_ready default false');

  for (const docRel of [
    'AGENTS.md',
    path.join('.agents', 'agents', 'produtor-shorts-autonomo.md'),
    path.join('.agents', 'rules', 'learned-fixes.md'),
  ]) {
    assert.match(readText(path.join(ROOT, docRel)), /generate-images\.yml/, `${docRel} deve citar generate-images.yml`);
  }
});

test('Retenção v2: render_short.py suporta snap_zoom, auto_punch_in, trim_silence e hook_sfx automático por canal', () => {
  const pyCheck = [
    '-c',
    [
      'import sys; sys.path.insert(0, "scripts"); import render_short as rs',
      'assert "snap_zoom" in rs.VALID_MOTIONS',
      'zp_snap = rs._build_zoompan("snap_zoom", 90, 1080, 1920, 30)',
      'assert "if(lte(on," in zp_snap',
      'zp_punch = rs._build_zoompan("zoom_in", 150, 1080, 1920, 30, auto_punch_in=True)',
      'assert "gte(on," in zp_punch',
      'err = rs.validate_project({"title": "T", "voice": "pt-BR-AntonioNeural", "scenes": [{"narration": "A porta só abre pra família.", "motion": "snap_zoom"}]})',
      'assert err == [], err',
      'print("RETENTION_V2_OK")',
    ].join('; '),
  ];
  const out = run(pyCheck, { cwd: ROOT });
  assert.match(out, /RETENTION_V2_OK/);
});



