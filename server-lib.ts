import fs from 'node:fs';
import path from 'node:path';
import type {
  ArchiveSearchItem,
  AssetKind,
  AssetLibraryItem,
  AssetLibraryPayload,
  AssetStyle,
  ChannelId,
  GenerateAnglesResponse,
  GeneratedAnglePlan,
  GeneratedAngleScene,
  ReferenceTrack,
  ReferenceVideo,
} from './src/types.ts';

const LIBRARY_MEDIA_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.mp3', '.wav']);
const ARCHIVE_DOWNLOAD_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.mp3', '.wav']);
const ARCHIVE_ID_RE = /^[a-zA-Z0-9._-]{2,120}$/;
const MAX_ARCHIVE_BYTES = 12 * 1024 * 1024; // 12 MB safety cap

export function classifyAssetStyle(relPath: string, promptText = ''): AssetStyle {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  if (norm.startsWith('assets/sfx/') || norm.includes('/sfx/')) return 'sfx';
  if (norm.startsWith('assets/bgm/') || norm.includes('/bgm/')) return 'bgm';
  if (norm.startsWith('assets/library/archive/') || norm.includes('/archive/')) return 'archive';
  const low = `${norm} ${promptText}`.toLowerCase();
  if (low.includes('roblox-') || (low.includes('blocky') && !low.includes('papercraft'))) return 'roblox';
  if (low.includes('papercraft') || low.includes('paper craft')) return 'papercraft';
  if (low.includes('cinematic') || low.includes('documentary') || low.includes('photorealistic') || low.includes('curiosidade-')) {
    return 'cinematic';
  }
  return 'shared';
}

export function assetPublicUrl(relPath: string): string | null {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (norm.startsWith('projects/')) {
    return `/media/projects/${norm.slice('projects/'.length)}`;
  }
  if (norm.startsWith('assets/')) {
    return `/media/assets/${norm.slice('assets/'.length)}`;
  }
  return null;
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function kindFromExt(ext: string): AssetKind {
  if (ext === '.mp3' || ext === '.wav') return 'audio';
  if (ext === '.mp4' || ext === '.webm') return 'video';
  return 'image';
}

export function buildAssetCatalog(rootDir: string): AssetLibraryPayload {
  const rawItems: Array<Omit<AssetLibraryItem, 'publicUrl'>> = [];

  // 1. Dedicated shared directories: assets/library, assets/bgm, assets/sfx
  for (const sub of ['library', 'bgm', 'sfx'] as const) {
    const base = path.join(rootDir, 'assets', sub);
    const files = walkFiles(base).sort();
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (!LIBRARY_MEDIA_EXTS.has(ext)) continue;
      const rel = path.relative(rootDir, file).split(path.sep).join('/');
      const stem = path.basename(file, ext);
      const tokens = stem
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 2);
      const stat = fs.statSync(file);
      rawItems.push({
        path: rel,
        source: `assets/${sub}`,
        style: classifyAssetStyle(rel),
        kind: kindFromExt(ext),
        bytes: stat.size,
        tags: Array.from(new Set([...tokens, sub])).sort(),
        description: stem.replace(/[-_]+/g, ' '),
      });
    }
  }

  // 2. Reusable assets from projects/*/assets/
  const projectsDir = path.join(rootDir, 'projects');
  if (fs.existsSync(projectsDir)) {
    const projEntries = fs
      .readdirSync(projectsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const proj of projEntries) {
      const projDir = path.join(projectsDir, proj.name);
      const manifestPath = path.join(projDir, 'project.json');
      const scenePrompts = new Map<string, string>();
      if (fs.existsSync(manifestPath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
            scenes?: Array<{ image?: string; caption?: string; visual_prompt?: string }>;
          };
          for (const s of parsed.scenes || []) {
            if (!s.image) continue;
            const imgName = path.basename(String(s.image).replace(/\\/g, '/'));
            scenePrompts.set(imgName, `${s.caption || ''} ${s.visual_prompt || ''}`.trim());
          }
        } catch {
          // Ignore malformed manifest when indexing
        }
      }

      const assetsDir = path.join(projDir, 'assets');
      const files = walkFiles(assetsDir).sort();
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (!LIBRARY_MEDIA_EXTS.has(ext)) continue;
        const rel = path.relative(rootDir, file).split(path.sep).join('/');
        const stem = path.basename(file, ext);
        const promptHint = scenePrompts.get(path.basename(file)) || '';
        const tags = Array.from(
          new Set(
            `${proj.name} ${stem}`
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .filter((t) => t.length >= 3 && !['cena', 'assets', 'animated'].includes(t)),
          ),
        ).sort();
        const stat = fs.statSync(file);
        rawItems.push({
          path: rel,
          source: `projects/${proj.name}`,
          style: classifyAssetStyle(rel, promptHint),
          kind: kindFromExt(ext),
          bytes: stat.size,
          tags,
          description: promptHint ? promptHint.slice(0, 220) : proj.name,
        });
      }
    }
  }

  const libDir = path.join(rootDir, 'assets', 'library');
  fs.mkdirSync(libDir, { recursive: true });
  fs.writeFileSync(
    path.join(libDir, 'catalog.json'),
    `${JSON.stringify({ total: rawItems.length, items: rawItems }, null, 2)}\n`,
    'utf-8',
  );

  return decorateAssetCatalog(rawItems);
}

export function loadAssetCatalog(rootDir: string): AssetLibraryPayload {
  const catalogPath = path.join(rootDir, 'assets', 'library', 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    return buildAssetCatalog(rootDir);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as {
      items?: Array<Omit<AssetLibraryItem, 'publicUrl'>>;
    };
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    // Re-classify paths cleanly on read so style counts stay accurate
    const normalized = items.map((item) => ({
      ...item,
      style: classifyAssetStyle(item.path, item.description),
    }));
    return decorateAssetCatalog(normalized);
  } catch {
    return buildAssetCatalog(rootDir);
  }
}

function decorateAssetCatalog(rawItems: Array<Omit<AssetLibraryItem, 'publicUrl'>>): AssetLibraryPayload {
  const items: AssetLibraryItem[] = rawItems.map((item) => ({
    ...item,
    publicUrl: assetPublicUrl(item.path),
  }));

  const countsByStyle: Record<string, number> = {
    all: items.length,
    roblox: 0,
    cinematic: 0,
    papercraft: 0,
    bgm: 0,
    sfx: 0,
    archive: 0,
    shared: 0,
  };
  for (const item of items) {
    countsByStyle[item.style] = (countsByStyle[item.style] || 0) + 1;
  }

  const bgmFiles = items.filter((i) => i.style === 'bgm' && i.kind === 'audio');
  const sfxFiles = items.filter((i) => i.style === 'sfx' && i.kind === 'audio');

  return {
    total: items.length,
    items,
    countsByStyle,
    bgmFiles,
    sfxFiles,
  };
}

function isAllowedArchiveHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // Reject IP literals and non-archive.org domains
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return false;
    return host === 'archive.org' || host.endsWith('.archive.org');
  } catch {
    return false;
  }
}

async function fetchArchiveChecked(rawUrl: string): Promise<Response> {
  if (!isAllowedArchiveHost(rawUrl)) {
    throw new Error('URL externa não autorizada (permitido apenas archive.org via HTTPS).');
  }
  const resp = await fetch(rawUrl, {
    headers: { 'User-Agent': 'viral-shorts-studio/1.0' },
    redirect: 'follow',
  });
  if (!isAllowedArchiveHost(resp.url)) {
    throw new Error('Redirecionamento fora do domínio archive.org bloqueado.');
  }
  return resp;
}

export async function searchArchiveOrg(
  query: string,
  media: 'image' | 'audio' | 'movies' | 'all' = 'image',
  limit = 12,
): Promise<ArchiveSearchItem[]> {
  const cleanQuery = query.trim().slice(0, 120);
  if (!cleanQuery) return [];
  const safeLimit = Math.max(1, Math.min(24, Math.floor(limit)));
  const q = media !== 'all' ? `(${cleanQuery}) AND mediatype:${media}` : cleanQuery;

  const params = new URLSearchParams();
  params.set('q', q);
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'mediatype');
  params.append('fl[]', 'year');
  params.append('fl[]', 'licenseurl');
  params.set('rows', String(safeLimit));
  params.set('page', '1');
  params.set('output', 'json');

  const url = `https://archive.org/advancedsearch.php?${params.toString()}`;
  const resp = await fetchArchiveChecked(url);
  if (!resp.ok) {
    throw new Error(`Archive.org retornou HTTP ${resp.status}.`);
  }
  const data = (await resp.json()) as {
    response?: {
      docs?: Array<{
        identifier?: string;
        title?: string | string[];
        mediatype?: string;
        year?: string | number;
        licenseurl?: string;
      }>;
    };
  };

  const docs = data.response?.docs || [];
  const out: ArchiveSearchItem[] = [];
  for (const doc of docs) {
    const id = String(doc.identifier || '').trim();
    if (!id || !ARCHIVE_ID_RE.test(id)) continue;
    const rawTitle = Array.isArray(doc.title) ? doc.title[0] : doc.title;
    out.push({
      identifier: id,
      title: String(rawTitle || id),
      mediatype: String(doc.mediatype || ''),
      year: doc.year ?? null,
      licenseurl: doc.licenseurl ?? null,
      details_url: `https://archive.org/details/${encodeURIComponent(id)}`,
      thumb_url: `https://archive.org/services/img/${encodeURIComponent(id)}`,
    });
  }
  return out;
}

export async function downloadArchiveAsset(
  rootDir: string,
  identifier: string,
  mediatype = 'image',
): Promise<{ item: AssetLibraryItem; catalog: AssetLibraryPayload }> {
  const cleanId = identifier.trim();
  if (!ARCHIVE_ID_RE.test(cleanId)) {
    throw new Error('Identificador Archive.org inválido.');
  }

  const archiveDir = path.join(rootDir, 'assets', 'library', 'archive');
  fs.mkdirSync(archiveDir, { recursive: true });

  // 1. Inspect Archive.org files metadata to pick a safe, appropriately sized media file
  let downloadUrl = `https://archive.org/services/img/${encodeURIComponent(cleanId)}`;
  let chosenExt = '.jpg';

  try {
    const metaResp = await fetchArchiveChecked(`https://archive.org/metadata/${encodeURIComponent(cleanId)}/files`);
    if (metaResp.ok) {
      const metaJson = (await metaResp.json()) as {
        result?: Array<{ name?: string; size?: string | number; source?: string }>;
      };
      const files = metaJson.result || [];
      const wantedExts =
        mediatype === 'audio' ? ['.mp3', '.wav'] : ['.jpg', '.jpeg', '.png', '.webp'];

      const candidate = files.find((f) => {
        if (!f.name) return false;
        const ext = path.extname(f.name).toLowerCase();
        if (!wantedExts.includes(ext) || !ARCHIVE_DOWNLOAD_EXTS.has(ext)) return false;
        const sizeNum = Number(f.size || 0);
        if (sizeNum > MAX_ARCHIVE_BYTES) return false;
        const lowerName = f.name.toLowerCase();
        if (lowerName.includes('__ia_thumb') && files.length > 1) return false;
        return true;
      });

      if (candidate && candidate.name) {
        chosenExt = path.extname(candidate.name).toLowerCase();
        const encodedPath = candidate.name
          .split('/')
          .map((seg) => encodeURIComponent(seg))
          .join('/');
        downloadUrl = `https://archive.org/download/${encodeURIComponent(cleanId)}/${encodedPath}`;
      }
    }
  } catch {
    // Fallback to Archive.org thumbnail service for images
    if (mediatype === 'audio') {
      throw new Error('Não foi possível localizar um arquivo de áudio (.mp3/.wav) abaixo de 12 MB neste item.');
    }
  }

  const mediaResp = await fetchArchiveChecked(downloadUrl);
  if (!mediaResp.ok) {
    throw new Error(`Falha ao baixar mídia do Archive.org (HTTP ${mediaResp.status}).`);
  }

  const contentLength = Number(mediaResp.headers.get('content-length') || 0);
  if (contentLength > MAX_ARCHIVE_BYTES) {
    throw new Error('Arquivo excede o limite seguro de 12 MB.');
  }

  const buffer = Buffer.from(await mediaResp.arrayBuffer());
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_ARCHIVE_BYTES) {
    throw new Error('Arquivo vazio ou acima do limite seguro de 12 MB.');
  }

  const safeSlug = cleanId
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  const fileName = `${safeSlug || 'archive_item'}${chosenExt}`;
  const targetPath = path.resolve(archiveDir, fileName);
  if (!targetPath.startsWith(archiveDir + path.sep)) {
    throw new Error('Caminho de destino fora da pasta autorizada.');
  }

  fs.writeFileSync(targetPath, buffer);
  const catalog = buildAssetCatalog(rootDir);
  const relPath = path.relative(rootDir, targetPath).split(path.sep).join('/');
  const savedItem = catalog.items.find((i) => i.path === relPath);
  if (!savedItem) {
    throw new Error('Arquivo salvo, mas não localizado após reindexação.');
  }
  return { item: savedItem, catalog };
}

const LEARNED_SECTIONS: Record<string, string> = {
  visual: '## 1. Visual Separation & Prompt Safety',
  narration: '## 2. Narration & Captions',
  assets: '## 3. Asset Reuse & Compiled Videos',
  qa: '## 4. Visual QA Loop (Mandatory Before `status: "ready"`)',
};

export function appendLearnedFixRule(
  rootDir: string,
  sectionKey: string,
  title: string,
  rule: string,
): string {
  const cleanTitle = title.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
  const cleanRule = rule.replace(/[\r\n]+/g, ' ').trim().slice(0, 500);
  if (!cleanTitle || !cleanRule) {
    throw new Error('Informe título e descrição da regra aprendida.');
  }

  const heading = LEARNED_SECTIONS[sectionKey] || LEARNED_SECTIONS.qa;
  const rulesDir = path.join(rootDir, '.agents', 'rules');
  const filePath = path.resolve(rulesDir, 'learned-fixes.md');
  if (!filePath.startsWith(rulesDir + path.sep)) {
    throw new Error('Destino de regra fora da pasta autorizada.');
  }

  const today = new Date().toISOString().slice(0, 10);
  const bullet = `- **[${today}] ${cleanTitle}:** ${cleanRule}`;
  let content = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n')
    : '# Learned Fixes & Visual QA Rules (`learned-fixes.md`)\n\n';

  const headingIdx = content.indexOf(heading);
  if (headingIdx === -1) {
    content = `${content.trimEnd()}\n\n${heading}\n${bullet}\n`;
  } else {
    const afterHeading = content.indexOf('\n', headingIdx);
    const nextSectionIdx = content.indexOf('\n## ', afterHeading + 1);
    if (nextSectionIdx === -1) {
      content = `${content.trimEnd()}\n${bullet}\n`;
    } else {
      const before = content.slice(0, nextSectionIdx).trimEnd();
      const after = content.slice(nextSectionIdx);
      content = `${before}\n${bullet}\n${after}`;
    }
  }

  fs.writeFileSync(filePath, content, 'utf-8');
  return content;
}

function slugifySafe(input: string, maxLen = 48): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

function sanitizeNarrationNoRoblox(text: string): string {
  return text.replace(/\broblox\b/gi, 'nesse mundo');
}

function estimateSec(narration: string): number {
  const words = narration.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.4, Math.round((words / 2.55 + 0.6) * 10) / 10);
}

export function generateThreeAnglesFromReference(
  track: ReferenceTrack,
  video: ReferenceVideo,
  customTopic = '',
): GenerateAnglesResponse {
  const seedRaw = customTopic.trim() || video.title.replace(/[😱👁️💀🐭🌎😳🌍|]/g, ' ').replace(/\s+/g, ' ').trim();
  const seedSafe = sanitizeNarrationNoRoblox(seedRaw).slice(0, 90);
  const shortSeedSlug = slugifySafe(seedSafe, 26) || 'novo-angulo';

  const isRobloxLong = track.id === 'roblox-longos';
  const isRobloxShort = track.id === 'roblox-shorts';
  const isCuriosidadeLong = track.id === 'curiosidades-longos';
  const isCuriosidadeShort = track.id === 'curiosidades-shorts';
  const isCuriosidade = isCuriosidadeShort || isCuriosidadeLong;

  const aspect = isRobloxLong || isCuriosidadeLong ? '16:9' : '9:16';
  const category: 'roblox' | 'curiosidade' | 'longo' =
    isRobloxLong || isCuriosidadeLong ? 'longo' : isRobloxShort ? 'roblox' : 'curiosidade';
  const channel: ChannelId = isCuriosidade ? 'curiosidades' : 'roblox';

  const stylePrefix = isCuriosidade
    ? `${aspect === '9:16' ? 'Vertical 9:16' : 'Horizontal 16:9'}, dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, shallow depth of field, rich film grain, moody shadows`
    : `${aspect === '9:16' ? 'Vertical 9:16' : 'Horizontal 16:9'}, 3D blocky Roblox game aesthetic, vibrant cinematic game lighting, expressive blocky character silhouette`;

  const defaultBgm = isCuriosidadeLong
    ? 'assets/bgm/curiosidade_longo_doc_loop.mp3'
    : isCuriosidadeShort
      ? 'assets/bgm/curiosidade_cinematic_loop.mp3'
      : isRobloxLong
        ? 'assets/bgm/especial_longo_ambiente.mp3'
        : 'assets/bgm/roblox_tensao_loop.mp3';

  const defaultSfx = isCuriosidade ? 'assets/sfx/swoosh_cinematico.mp3' : 'assets/sfx/whoosh_suave.mp3';
  const defaultTransition = isCuriosidade ? 'fadeblack' : isRobloxLong ? 'fade' : 'smoothleft';
  const defaultCaptionPreset = isCuriosidade ? 'cinematic' : 'roblox';

  const angleTemplates = isCuriosidadeLong
    ? [
        {
          angleName: 'Ângulo 1 · Ensaio Científico "E Se..." (10–14 min)',
          angleStrategy: 'Simula cronologicamente um cenário extremo em 2ª pessoa (hora 1 → dia 3 → limite final) no padrão Ciência Todo Dia.',
          slugPrefix: 'longo',
          slugSuffix: 'ensaio-e-se',
          title: `O Que Aconteceria Se Você Enfrentasse ${seedSafe}?`,
          hookType: 'Cenário hipotético visceral em 2ª pessoa com escalada cronológica',
          scenes: [
            {
              caption: 'MINUTO ZERO',
              narration: `Imagine cruzar o limite de ${seedSafe} agora mesmo — nos primeiros minutos tudo parece sob controle, até o seu corpo perceber o perigo real.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'wide widescreen cinematic opening of a solitary figure entering an ominous fog-shrouded landmark illuminated by warm amber rim light',
            },
            {
              caption: 'CAPÍTULO 1 · O IMPACTO',
              narration: 'Na primeira hora, a mudança é silenciosa e quase invisível, mas sensores físicos já registram o ponto sem volta.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'widescreen moody documentary laboratory instruments and shadowy atmospheric mist over dark stone',
            },
            {
              caption: 'CAPÍTULO 2 · A VIRADA',
              narration: 'É exatamente na metade do percurso que acontece o efeito que quase ninguém prevê e que derruba qualquer plano de fuga.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'dramatic chiaroscuro wide shot of storm clouds breaking over dark basalt cliffs with cold slate light',
            },
            {
              caption: 'CAPÍTULO 3 · PROVA REAL',
              narration: 'Registros históricos e medições recentes mostram como expedições reais lidaram com esse exato fenômeno.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'archival documentary desk with weathered expedition maps, compass and moody amber spotlight',
            },
            {
              caption: 'CAPÍTULO 4 · O LIMITE',
              narration: 'No estágio final, a natureza impõe uma barreira absoluta que explica por que o acesso segue restrito até hoje.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'grand symmetrical atmospheric shot of an imposing forbidden horizon in deep twilight fog',
            },
            {
              caption: 'DILEMA FINAL',
              narration: 'Diante de tudo isso: você aceitaria uma expedição guiada até lá ou prefere ver só de longe?',
              motion: 'static',
              animate: false,
              promptDetail: 'clean dark documentary closing wide frame under brooding twilight clouds with subtle golden rim light',
            },
          ],
        },
        {
          angleName: 'Ângulo 2 · Documentário de Lugares Proibidos (Compilado + Exclusivo)',
          angleStrategy: 'Reúne episódios reais do Canal 2 em ordem crescente de risco + capítulo exclusivo inédito em 16:9 (padrão Mundo Incógnito).',
          slugPrefix: 'longo',
          slugSuffix: 'lugares-proibidos',
          title: `Lugares Reais Proibidos Ligados a ${seedSafe} (e Por Que Ninguém Entra)`,
          hookType: 'Promessa de escalada documental com capítulo final exclusivo',
          scenes: [
            {
              caption: 'ACESSO NEGADO',
              narration: 'Existem pontos reais no mapa onde nenhum turista pode pisar — e o último lugar deste dossiê é o mais extremo de todos.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'widescreen iron perimeter gate fading into dense twilight forest mist with subtle warning beacon',
            },
            {
              caption: 'CAPÍTULO 1 · A BARREIRA',
              narration: 'No primeiro caso, não é nenhuma lenda que afasta curiosos: são leis rígidas e perigos físicos documentados há décadas.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'wide aerial atmospheric view of an isolated rocky island surrounded by dark churning ocean',
            },
            {
              caption: 'CAPÍTULO 2 · SUBSOLO',
              narration: 'Se a superfície já parece hostil, o próximo capítulo desce metros abaixo da terra onde a luz solar nunca chegou.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'widescreen deep subterranean cavern corridor illuminated by a narrow golden expedition flashlight beam',
            },
            {
              caption: 'CAPÍTULO 3 · ANOMALIA',
              narration: 'Aqui, condições químicas e geológicas criaram um ecossistema que desafia tudo o que aprendemos na escola.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'moody steaming dark volcanic lake and mineral formations under brooding overcast sky',
            },
            {
              caption: 'CAPÍTULO FINAL EXCLUSIVO',
              narration: 'E agora o caso mais impressionante do especial: uma anomalia real que obrigou cientistas a lacrar a entrada.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic heavy steel bunker vault door built into dark snow-covered mountain rock at blue hour',
            },
            {
              caption: 'QUAL IMPRESSIONOU MAIS?',
              narration: 'Entre todos esses lugares reais fechados ao público, qual você teria coragem de visitar com permissão oficial?',
              motion: 'static',
              animate: false,
              promptDetail: 'cinematic dark horizon over misty mountain peaks at dusk with moody documentary grading',
            },
          ],
        },
        {
          angleName: 'Ângulo 3 · Maratona Documental Noturna (Mistérios Sem Resposta)',
          angleStrategy: 'Ritmo grave e imersivo conectando anomalias reais para máximo watch time em TV e sessões noturnas (padrão Zona Curiosa).',
          slugPrefix: 'longo',
          slugSuffix: 'misterios-reais',
          title: `Mistérios Reais Que a Ciência Ainda Investiga: ${seedSafe}`,
          hookType: 'Imersão documental sombria com narrativa contínua sem pausas mortas',
          scenes: [
            {
              caption: 'SEM RESPOSTA FINAL',
              narration: `Mesmo com satélites e sensores modernos, fenômenos ligados a ${seedSafe} continuam desafiando explicações definitivas.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'widescreen moody night sky over ancient stone ruins bathed in faint silver moonlight and low fog',
            },
            {
              caption: 'OS PRIMEIROS RELATOS',
              narration: 'Tudo começa em registros antigos que por muito tempo foram tratados como exagero, até medições modernas confirmarem os sinais.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'cinematic close-up of aged leather expedition journals and monochrome archival photographs under dim warm lamp',
            },
            {
              caption: 'HIPÓTESE 1 vs 2',
              narration: 'Duas linhas científicas disputam a explicação principal — mas cada uma delas deixa uma peça crucial fora do lugar.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'dark minimalist research room with glowing amber waveform monitors and deep obsidian shadows',
            },
            {
              caption: 'NOVAS EXPEDIÇÕES',
              narration: 'Sensores autônomos enviados nos últimos anos trouxeram dados inéditos que tornaram o enigma ainda mais profundo.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'wide atmospheric shot of underwater submersible lights cutting through pitch-black abyssal ocean water',
            },
            {
              caption: 'O QUE SABEMOS HOJE',
              narration: 'O que já está provado é ainda mais fascinante do que qualquer mito — e abre portas para descobertas futuras.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic beam of twilight piercing heavy storm clouds over a vast untouched wilderness canyon',
            },
            {
              caption: 'QUAL SUA TEORIA?',
              narration: 'Você acredita que a ciência vai desvendar esse mistério ainda nesta década ou ele vai continuar aberto?',
              motion: 'static',
              animate: false,
              promptDetail: 'calm symmetrical nocturnal documentary horizon under deep indigo clouds and faint stars',
            },
          ],
        },
      ]
    : isCuriosidadeShort
    ? [
        {
          angleName: 'Ângulo 1 · Micro-História & Mistério Real',
          angleStrategy: 'Conta uma única curiosidade profunda como micro-história de suspense (10 cenas rápidas de ~4 s com quebra de padrão no meio).',
          slugPrefix: 'curiosidade',
          slugSuffix: 'segredo',
          title: `O segredo real por trás de ${seedSafe}`,
          hookType: 'Segredo oculto com tensão cinematográfica imediata',
          scenes: [
            {
              caption: 'ISSO É REAL',
              narration: `Parece cena de filme de ficção, mas esse lugar ligado a ${seedSafe} existe de verdade.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'ominous twilight wide shot of a hidden surreal natural landmark shrouded in mist, glowing focal point',
            },
            {
              caption: 'NINGUÉM ENTRA',
              narration: 'No mapa comum ele passa despercebido, escondido onde quase ninguém tem autorização para chegar.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'moody dark satellite-perspective coastline vanishing into stormy fog and jagged cliffs',
            },
            {
              caption: 'O PRIMEIRO SINAL',
              narration: 'Quem se aproxima nota primeiro o silêncio absoluto e uma mudança estranha no próprio ambiente.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'low-angle misty expedition path with weathered warning sign under dark overcast sky',
            },
            {
              caption: 'POR DENTRO',
              narration: 'O motivo não tem nada de magia: forças extremas da natureza moldaram cada camada ali embaixo.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'dramatic geological cavern cross-section lit by a narrow beam of cold light',
            },
            {
              caption: 'QUEBRA DE PADRÃO',
              narration: 'Mas o que ninguém imagina é que esse ambiente não está parado — ele muda de forma até hoje.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'intense macro close-up of mineral formations and dark rippling water reflecting cold rim light',
            },
            {
              caption: 'O RISCO OCULTO',
              narration: 'Basta um erro simples de cálculo e o local inteiro se torna uma armadilha sem saída rápida.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'steep shadowed stone corridor descending into deep fog lit by a single warm lantern',
            },
            {
              caption: 'COMO SOBREVIVEM',
              narration: 'Mesmo assim, formas de vida raras conseguiram se adaptar onde a ciência dizia ser impossível.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'eerie bioluminescent glow emerging from dark damp rock wall in cinematic shadow',
            },
            {
              caption: 'A PROVA FINAL',
              narration: 'Expedições recentes registraram imagens tão raras que obrigaram pesquisadores a revisar os livros.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic documentary spotlight on lone researcher silhouette inspecting mist-filled abyss',
            },
            {
              caption: 'POR ISSO É FECHADO',
              narration: 'É exatamente por esse equilíbrio frágil que só pouquíssimas equipes podem pisar lá por ano.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'cinematic locked iron gate overlooking forbidden misty valley at blue hour',
            },
            {
              caption: 'TERIA CORAGEM?',
              narration: 'Se recebesse o convite hoje: passaria uma noite lá ou ficaria fora?',
              motion: 'static',
              animate: false,
              promptDetail: 'symmetrical atmospheric closing shot of the forbidden horizon under moody twilight clouds',
            },
          ],
        },
        {
          angleName: 'Ângulo 2 · Contradição Verificável ("Parece Mentira")',
          angleStrategy: 'Quebra uma crença comum nos primeiros 2 segundos e sustenta tensão com prova real e virada no meio.',
          slugPrefix: 'curiosidade',
          slugSuffix: 'parece-mentira',
          title: `Parece mentira, mas acontece em ${seedSafe}`,
          hookType: 'Contradição imediata + prova verificável',
          scenes: [
            {
              caption: 'PARECE INVENTADO',
              narration: `Se alguém te contasse sobre ${seedSafe} sem prova, você jurava que era mentira.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'high-contrast split chiaroscuro scene showing an impossible-looking real natural anomaly',
            },
            {
              caption: 'O SENSO COMUM',
              narration: 'A maioria acha que já conhece cada regra básica de como a natureza funciona.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'dark archival explorer desk lit by warm lamp with antique brass compass and worn map',
            },
            {
              caption: 'A ANOMALIA',
              narration: 'Só que nesse ponto específico do planeta, a lógica comum simplesmente deixa de valer.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'surreal atmospheric natural horizon bathed in cold slate shadows and dramatic mist',
            },
            {
              caption: 'O MECANISMO',
              narration: 'Tudo começa quando pressão, temperatura e tempo colidem em uma combinação raríssima.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'cinematic storm clouds colliding with towering dark basalt cliffs and ocean spray',
            },
            {
              caption: 'A VIRADA REAL',
              narration: 'Só que medições recentes revelaram o oposto do que todo mundo repetia há décadas.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'intense documentary close-up of scientific field instruments catching cold blue reflections',
            },
            {
              caption: 'O EFEITO DOMINÓ',
              narration: 'Uma alteração mínima de um grau ou metro já mudaria a paisagem inteira para sempre.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'fragile dark ice and stone ridge illuminated by razor-thin golden sunset beam',
            },
            {
              caption: 'QUEM TESTOU',
              narration: 'Os primeiros exploradores que documentaram o fenômeno voltaram sem acreditar nos próprios registros.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'vintage 19th-century expedition silhouette facing monumental misty canyon',
            },
            {
              caption: 'ACESSO RESTRITO',
              narration: 'Hoje, sensores monitoram o local em tempo real enquanto o acesso segue controlado.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'moody cinematic telephoto view of protected wilderness perimeter in dense fog',
            },
            {
              caption: 'NO FIM DAS CONTAS',
              narration: 'É a prova de que o planeta ainda esconde segredos maiores que qualquer filme.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'vast dark landscape under dramatic starlit twilight sky with subtle mist',
            },
            {
              caption: 'MITO OU REAL?',
              narration: 'Antes desse vídeo, você chutaria que isso era real ou montagem?',
              motion: 'static',
              animate: false,
              promptDetail: 'balanced moody closing frame of the phenomenon receding into shadow',
            },
          ],
        },
        {
          angleName: 'Ângulo 3 · Cenário Hipotético ("E Se Você Fosse?")',
          angleStrategy: 'Simulação imersiva em 2ª pessoa ("E se você...") em 10 batidas curtas de sobrevivência e ciência real.',
          slugPrefix: 'curiosidade',
          slugSuffix: 'e-se',
          title: `O que aconteceria se você entrasse em ${seedSafe}?`,
          hookType: 'Cenário hipotético em 2ª pessoa ("E se...")',
          scenes: [
            {
              caption: 'E SE VOCÊ ENTRASSE?',
              narration: `O que aconteceria com você nos primeiros minutos dentro de ${seedSafe}?`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic first-person twilight perspective standing before a dark colossal natural threshold',
            },
            {
              caption: 'PRIMEIRO MINUTO',
              narration: 'Nos primeiros sessenta segundos, seu corpo já sentiria a queda brusca de pressão ao redor.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'claustrophobic dark rocky descent illuminated by a cool flashlight beam cutting through mist',
            },
            {
              caption: 'SEM SINAL',
              narration: 'Qualquer aparelho comum perderia o sinal ali dentro antes mesmo da segunda curva.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'deep shadowed chasm with jagged rock walls blocking all sky above',
            },
            {
              caption: 'O SILÊNCIO ENGANA',
              narration: 'O silêncio parece calmo, mas o ambiente inteiro está reagindo o tempo todo embaixo dos seus pés.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'dark subterranean water surface reflecting faint amber light with subtle ripples',
            },
            {
              caption: 'O ERRO FATAL',
              narration: 'Só que o maior perigo não é o que você enxerga — é o que muda de repente sem fazer barulho.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic backlit mist surging swiftly across dark volcanic stone floor',
            },
            {
              caption: 'HORA CINCO',
              narration: 'Depois de poucas horas sem preparo técnico, a desorientação toma conta até de guias experientes.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'eerie foggy labyrinth of natural stone formations under dim cold moonlight',
            },
            {
              caption: 'A ÚNICA SAÍDA',
              narration: 'Para sair dali inteiro, equipes reais dependem de mapas milimétricos e cronômetros rigorosos.',
              motion: 'zoom_out',
              animate: false,
              promptDetail: 'close-up of gloved hand holding weathered compass over dark terrain contour map',
            },
            {
              caption: 'POR QUÊ EXISTE',
              narration: 'Tudo isso existe porque esse local ficou isolado do resto do mundo por milhares de anos.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'towering ancient cliff face bathed in dramatic break of golden light through storm clouds',
            },
            {
              caption: 'DE VOLTA À LUZ',
              narration: 'Quem sai de lá entende rápido por que quase ninguém recebe autorização para voltar.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'cinematic silhouette emerging from dark cavern mouth toward moody overcast horizon',
            },
            {
              caption: 'ACEITARIA O RISCO?',
              narration: 'Com equipamento completo e guia: entraria agora ou recusava na hora?',
              motion: 'static',
              animate: false,
              promptDetail: 'atmospheric wide dark landscape frame with dramatic chiaroscuro depth',
            },
          ],
        },
      ]
    : isRobloxLong
      ? [
          {
            angleName: 'Ângulo 1 · Maratona de Regras da Cidade (Capítulos)',
            angleStrategy: 'Estrutura de compilação contínua inspirada no formato "Nesta cidade..." com 3 histórias encadeadas sem pausa morta.',
            slugPrefix: 'longo-roblox',
            slugSuffix: 'regras-cidade',
            title: `Nessa CIDADE cada erro custa caro! Especial de Histórias`,
            hookType: 'Maratona temática com 3 capítulos crescentes',
            scenes: [
              {
                caption: 'CAPÍTULO 1: A REGRA',
                narration: `Nesse especial inspirado em ${seedSafe}, você vai entrar em três cidades onde quebrar uma regra simples muda seu destino na hora.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'wide 16:9 blocky game city skyline at dusk with giant glowing rule billboard',
              },
              {
                caption: 'PRIMEIRA ARMADILHA',
                narration: 'Na primeira cidade, ninguém podia repetir o mesmo caminho duas vezes, mas um morador achou que era exagero.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'blocky character walking down a neon-lit street as shadows shift behind buildings',
              },
              {
                caption: 'CAPÍTULO 2: O SEGREDO',
                narration: 'Já na segunda história, todo mundo recebia um contador invisível e só um garoto conseguia enxergar o número real.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'crowded blocky town plaza with glowing holographic counters hovering above avatars',
              },
              {
                caption: 'A VIRADA DA CIDADE',
                narration: 'Quando o relógio central zerou, a cidade inteira congelou e revelou quem realmente controlava as regras.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'dramatic frozen blocky city square under an illuminated giant clock tower',
              },
              {
                caption: 'CAPÍTULO 3: SOBREVIVÊNCIA',
                narration: 'Na última história, a saída parecia aberta o tempo todo, mas só quem desobedecia no momento certo conseguia escapar.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'high-stakes escape across a blocky glowing bridge above a deep canyon at night',
              },
              {
                caption: 'QUAL VOCÊ SOBREVIVERIA?',
                narration: 'De todas essas cidades, em qual você duraria mais tempo? Comenta o número do capítulo aí embaixo!',
                motion: 'static',
                animate: false,
                promptDetail: 'wide cinematic blocky overlook showing three illuminated cities on the horizon',
              },
            ],
          },
          {
            angleName: 'Ângulo 2 · Desafio em 2ª Pessoa ("Você Não Duraria 1 Dia")',
            angleStrategy: 'Coloca o espectador dentro da cidade como protagonista enfrentando escolhas de alto risco.',
            slugPrefix: 'longo-roblox',
            slugSuffix: 'nao-duraria-1-dia',
            title: `Você NÃO duraria 1 dia nessas cidades! Especial Completo`,
            hookType: 'Desafio direto em 2ª pessoa + sobrevivência',
            scenes: [
              {
                caption: 'DESAFIO DE 24 HORAS',
                narration: `Será que você conseguiria sobreviver vinte e quatro horas nesse mundo inspirado em ${seedSafe}? A maioria perde antes do almoço.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'first-person style wide blocky entrance gate to a mysterious foggy city',
              },
              {
                caption: 'HORA 1: PRIMEIRO AVISO',
                narration: 'Logo na primeira hora, você percebe que todos os moradores olham para o mesmo ponto sempre que o sino toca.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'blocky townspeople turning simultaneously toward a glowing central bell tower',
              },
              {
                caption: 'HORA 8: A ESCOLHA',
                narration: 'No meio do dia surge o teste mais difícil: confiar no desconhecido que oferece ajuda ou seguir o manual da cidade.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'two diverging blocky corridors, one warm golden light, one mysterious deep blue',
              },
              {
                caption: 'HORA 16: TUDO VIRA',
                narration: 'Ao cair da noite, as luzes mudam de cor e qualquer passo fora da linha chama atenção imediata.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'nighttime blocky street illuminated by pulsing amber streetlights and dramatic shadows',
              },
              {
                caption: 'HORA 24: A SAÍDA',
                narration: 'Só quem percebe o padrão escondido nos detalhes da cidade consegue abrir o portão final antes do amanhecer.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'massive glowing blocky gate opening at sunrise with triumphant cinematic rays',
              },
              {
                caption: 'PASSOU NO TESTE?',
                narration: 'Se você chegou até aqui, diz nos comentários qual escolha você teria feito na hora oito!',
                motion: 'static',
                animate: false,
                promptDetail: 'clean wide blocky sunrise vista over the quiet city skyline',
              },
            ],
          },
          {
            angleName: 'Ângulo 3 · História Contínua de 20 Minutos (Mistério Progressivo)',
            angleStrategy: 'Arco único mais profundo com pistas espalhadas desde a cena 1 até a grande revelação final.',
            slugPrefix: 'longo-roblox',
            slugSuffix: 'historia-completa',
            title: `A História Completa do Mistério de ${seedSafe}`,
            hookType: 'Promessa narrativa contínua com pista inicial',
            scenes: [
              {
                caption: 'O COMEÇO DO MISTÉRIO',
                narration: `Tudo começou numa manhã comum nesse servidor, até um detalhe ligado a ${seedSafe} mudar a vida de todo mundo.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'peaceful morning blocky neighborhood suddenly disrupted by a glowing floating anomaly',
              },
              {
                caption: 'A PISTA ESCONDIDA',
                narration: 'Enquanto ninguém prestava atenção, o protagonista encontrou um bilhete que explicava a primeira metade da regra.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'blocky character discovering a luminous blue note inside an old school locker',
              },
              {
                caption: 'O PLANO ARRISCADO',
                narration: 'Para testar se o aviso era real, ele precisou entrar no setor proibido antes do toque de recolher.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'blocky protagonist sneaking past glowing laser barriers in a futuristic blocky hall',
              },
              {
                caption: 'TRAIÇÃO INESPERADA',
                narration: 'Bem quando parecia seguro, alguém que ele achava ser aliado revelou que fazia parte do sistema o tempo todo.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'dramatic confrontation between two blocky avatars on a rain-slicked rooftop',
              },
              {
                caption: 'A REVELAÇÃO FINAL',
                narration: 'No último segundo, ele usou a própria regra da cidade contra o sistema e libertou todos os moradores.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'spectacular golden energy wave sweeping across a blocky city restoring daylight',
              },
              {
                caption: 'QUERO PARTE 2?',
                narration: 'Você desconfiou do traidor antes da revelação ou caiu na armadilha? Comenta aí se quer a continuação!',
                motion: 'static',
                animate: false,
                promptDetail: 'wide cinematic blocky ending shot with protagonist looking at a new mysterious door',
              },
            ],
          },
        ]
      : [
          {
            angleName: 'Ângulo 1 · Regra de Causa-Efeito Invertida',
            angleStrategy: 'Pega a regra central da referência e inverte a punição para criar surpresa imediata nos primeiros 3 segundos.',
            slugPrefix: 'roblox',
            slugSuffix: 'regra-invertida',
            title: `Se quebrar essa regra em ${seedSafe}, tudo inverte`,
            hookType: 'Consequência imediata em 1 frase curta',
            scenes: [
              {
                caption: 'NUNCA QUEBRE ISSO',
                narration: `Nesse mundo inspirado em ${seedSafe}, cada vez que você tenta burlar a regra, ela volta em dobro contra você.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'dramatic vertical blocky avatar frozen in shock under a glowing red rule warning sign',
              },
              {
                caption: 'O AVISO INICIAL',
                narration: 'Todo morador novo recebe a mesma instrução no portão, mas quase ninguém leva o aviso a sério.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'blocky character entering a vibrant stylized city plaza lined with glowing monitors',
              },
              {
                caption: 'O ERRO BOBO',
                narration: 'Ele achou que ninguém estava olhando e resolveu testar o limite só uma vez para ganhar vantagem.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'blocky avatar reaching toward a glowing forbidden golden switch in a quiet alley',
              },
              {
                caption: 'A CONSEQUÊNCIA',
                narration: 'Na mesma hora, um contador apareceu acima da cabeça dele e toda a cidade começou a mudar de lugar.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'high-contrast blocky street twisting dynamically with a glowing holographic timer',
              },
              {
                caption: 'A SAÍDA GENIAL',
                narration: 'Sem saída, ele percebeu que a única forma de zerar a punição era usar a própria regra a seu favor.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'climactic bright golden breakthrough as blocky character solves the glowing puzzle gate',
              },
              {
                caption: 'O QUE FARIA?',
                narration: 'Você obedeceria a regra até o fim ou tentaria testar o sistema também? Comenta aí!',
                motion: 'static',
                animate: false,
                promptDetail: 'clean vertical blocky closing shot of the character standing at a glowing crossroads',
              },
            ],
          },
          {
            angleName: 'Ângulo 2 · Exceção Única ("Só Eu Percebi")',
            angleStrategy: 'Protagonista é o único que escapa do padrão coletivo da cidade e precisa disfarçar para sobreviver.',
            slugPrefix: 'roblox',
            slugSuffix: 'so-eu-percebi',
            title: `Só eu percebi o segredo de ${seedSafe}`,
            hookType: 'Exceção única do protagonista',
            scenes: [
              {
                caption: 'SÓ EU PERCEBI',
                narration: `Nesse servidor, todo mundo seguia o mesmo roteiro todo dia, até eu perceber que era o único diferente.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'one brightly lit blocky character standing still while identical grey blocky avatars march past',
              },
              {
                caption: 'TODO MUNDO IGUAL',
                narration: 'Às sete em ponto eles falavam a mesma frase e faziam exatamente o mesmo gesto sem nunca olhar para o lado.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'symmetrical rows of blocky avatars moving in lockstep down a bright stylized avenue',
              },
              {
                caption: 'O DISFARCE',
                narration: 'Se alguém desconfiasse que eu não seguia o padrão, o alarme central tocava na hora.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'blocky protagonist nervously mimicking the crowd under giant scanning spotlight beams',
              },
              {
                caption: 'A FALHA NO SISTEMA',
                narration: 'Mas na terceira noite eu notei uma porta aberta que só aparecia por cinco segundos quando ninguém piscava.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'mysterious glowing cyan doorway emerging from a brick blocky wall at twilight',
              },
              {
                caption: 'A VERDADE',
                narration: 'Do outro lado estava o painel principal mostrando que eu não era o único acordado naquela cidade.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'dramatic control room reveal with glowing blocky screens and another surprised avatar',
              },
              {
                caption: 'VOCÊ DISFARÇARIA?',
                narration: 'Você conseguiria fingir que é igual a todo mundo ou seria descoberto no primeiro minuto? Comenta!',
                motion: 'static',
                animate: false,
                promptDetail: 'balanced vertical blocky frame with protagonist holding a glowing keycard',
              },
            ],
          },
          {
            angleName: 'Ângulo 3 · Proibição Contraintuitiva de Sobrevivência',
            angleStrategy: 'Transforma um hábito comum em algo proibido para gerar curiosidade e tensão instantânea.',
            slugPrefix: 'roblox',
            slugSuffix: 'proibido-aqui',
            title: `Nessa cidade é proibido repetir o que você fez ontem`,
            hookType: 'Proibição contraintuitiva imediata',
            scenes: [
              {
                caption: 'REGRA IMPOSSÍVEL',
                narration: `Imagina morar numa cidade onde repetir qualquer hábito do dia anterior faz você desaparecer do mapa.`,
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'dramatic vertical blocky character staring at a glowing floating calendar with red X marks',
              },
              {
                caption: 'DIA 1: FÁCIL',
                narration: 'No primeiro dia parecia simples: bastava mudar o caminho da escola e escolher um lugar diferente para sentar.',
                motion: 'pan_right',
                animate: false,
                promptDetail: 'colorful blocky city street with bright shops and cheerful avatar changing routes',
              },
              {
                caption: 'DIA 5: COMPLICOU',
                narration: 'Mas depois de uma semana, até o jeito de abrir a porta de casa já tinha sido usado antes.',
                motion: 'zoom_out',
                animate: true,
                promptDetail: 'tense blocky character surrounded by glowing holographic warnings inside a bright room',
              },
              {
                caption: 'QUASE ERROU',
                narration: 'Por reflexo, ele quase cumprimentou o vizinho com a mesma frase de ontem e o chão começou a brilhar em vermelho.',
                motion: 'pan_left',
                animate: false,
                promptDetail: 'blocky sidewalk glowing crimson beneath the protagonist boots as people gasp',
              },
              {
                caption: 'A BRECHA FINAL',
                narration: 'No último segundo ele inventou uma ação completamente nova e descobriu que a regra premiava quem criava.',
                motion: 'zoom_in',
                animate: true,
                promptDetail: 'golden celebratory glow as blocky avatar leaps across stylized floating platforms',
              },
              {
                caption: 'QUANTOS DIAS?',
                narration: 'Quantos dias você aguentaria nessa cidade sem repetir nenhuma rotina? Responde aí nos comentários!',
                motion: 'static',
                animate: false,
                promptDetail: 'clean vertical blocky sunset skyline with protagonist looking ahead',
              },
            ],
          },
        ];

  const angles: GeneratedAnglePlan[] = angleTemplates.map((tpl, idx) => {
    const scenes: GeneratedAngleScene[] = tpl.scenes.map((sc, sIdx) => {
      const num = String(sIdx + 1).padStart(2, '0');
      const narration = sanitizeNarrationNoRoblox(sc.narration);
      return {
        image: `assets/cena_${num}.jpg`,
        narration,
        caption: sc.caption,
        visual_prompt: `${stylePrefix}, ${sc.promptDetail}, centered main subject, no text, no watermark`,
        motion: sc.motion,
        animate: sc.animate,
        motion_prompt: sc.animate ? `Smooth cinematic camera ${sc.motion.replace('_', ' ')} preserving subject clarity` : undefined,
        estimatedSeconds: estimateSec(narration),
      };
    });

    const estimatedDurationSec = Math.round(scenes.reduce((acc, s) => acc + s.estimatedSeconds, 0) * 10) / 10;
    const slug = `${tpl.slugPrefix}-${shortSeedSlug}-${tpl.slugSuffix}`.slice(0, 72);
    const decisionsMarkdown = [
      `# Decisões — \`${slug}\``,
      '',
      '## Pesquisa de tendências (Processo de Referência)',
      `- **Trilha:** ${track.name} (\`${track.id}\` · ${aspect})`,
      `- **Vídeo referência:** [${video.title}](${video.url}) — *${video.channel}* (${video.views_label})`,
      `- **Padrão viral observado:** ${video.hook_pattern}`,
      `- **Ângulo escolhido (1 → 3):** ${tpl.angleName} — ${tpl.angleStrategy}`,
      '',
      '## Direção visual e áudio',
      `- **Estética obrigatória:** ${track.visual_style}`,
      `- **BGM:** \`${defaultBgm}\``,
      `- **Transição + SFX:** \`${defaultTransition}\` (0.22s) + \`${defaultSfx}\``,
      `- **Legenda:** \`word_highlight\` (preset \`${defaultCaptionPreset}\`)`,
      '',
      '## Gancho escolhido (0–3 s)',
      `- "${scenes[0].narration}"`,
      '',
    ].join('\n');

    return {
      angleNumber: idx + 1,
      angleName: tpl.angleName,
      angleStrategy: tpl.angleStrategy,
      slug,
      title: tpl.title,
      channel,
      category,
      aspect,
      visualStyle: track.visual_style,
      hookType: tpl.hookType,
      bgm: defaultBgm,
      transition: defaultTransition,
      transitionDuration: 0.22,
      transitionSfx: defaultSfx,
      captionStyle: 'word_highlight',
      captionPreset: defaultCaptionPreset,
      estimatedDurationSec,
      scenes,
      decisionsMarkdown,
    };
  });

  return {
    trackId: track.id,
    trackName: track.name,
    sourceVideo: video,
    angles,
  };
}
