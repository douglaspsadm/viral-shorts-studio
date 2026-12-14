import fs from 'node:fs';
import path from 'node:path';
import type {
  ArchiveSearchItem,
  AssetKind,
  AssetLibraryItem,
  AssetLibraryPayload,
  AssetStyle,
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
  if (low.includes('papercraft') || low.includes('curiosidade-')) return 'papercraft';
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
  const isCuriosidade = track.id === 'curiosidades-shorts';

  const aspect = isRobloxLong ? '16:9' : '9:16';
  const category: 'roblox' | 'curiosidade' | 'longo' = isRobloxLong
    ? 'longo'
    : isRobloxShort
      ? 'roblox'
      : 'curiosidade';

  const stylePrefix = isCuriosidade
    ? 'Vertical 9:16, handcrafted pop-up papercraft diorama photographed with macro tilt-shift lens from 45-degree angle, dead-matte cardstock paper pieces, soft studio shadows'
    : `${aspect === '9:16' ? 'Vertical 9:16' : 'Horizontal 16:9'}, 3D blocky Roblox game aesthetic, vibrant cinematic game lighting, expressive blocky character silhouette`;

  const defaultBgm = isRobloxLong
    ? 'assets/bgm/especial_longo_ambiente.mp3'
    : isCuriosidade
      ? 'assets/bgm/curiosidade_papercraft_loop.mp3'
      : 'assets/bgm/roblox_tensao_loop.mp3';

  const defaultSfx = isCuriosidade ? 'assets/sfx/pop_virada.mp3' : 'assets/sfx/whoosh_suave.mp3';
  const defaultTransition = isCuriosidade || isRobloxLong ? 'fade' : 'smoothleft';
  const defaultCaptionPreset = isCuriosidade ? 'papercraft' : 'roblox';

  const angleTemplates = isCuriosidade
    ? [
        {
          angleName: 'Ângulo 1 · Segredo Oculto & Prova Concreta',
          angleStrategy: 'Começa pela consequência mais improvável e revela a explicação geográfica/científica real passo a passo.',
          slugPrefix: 'curiosidade',
          slugSuffix: 'segredo',
          title: `O segredo real por trás de ${seedSafe}`,
          hookType: 'Segredo oculto com imagem mental imediata',
          scenes: [
            {
              caption: 'EXISTE DE VERDADE',
              narration: `Parece cena de filme, mas esse lugar ligado a ${seedSafe} existe de verdade e quase ninguém consegue visitar.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic wide diorama reveal of a hidden surreal natural landmark, glowing focal contrast',
            },
            {
              caption: 'ONDE FICA ISSO',
              narration: 'No mapa comum ele quase passa despercebido, mas quem chega perto encontra um cenário que desafia o senso comum.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'layered cardstock geographical map folding into miniature cliffs and water layers',
            },
            {
              caption: 'A REGRA NATURAL',
              narration: 'O motivo não tem nada de magia: uma combinação rara de relevo, clima e isolamento moldou tudo por séculos.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'cutaway paper diorama showing underground layers and natural geological mechanism',
            },
            {
              caption: 'O DETALHE BIZARRO',
              narration: 'O detalhe mais impressionante aparece só quando você olha de perto e percebe como a vida local se adaptou ali.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'macro close-up of miniature paper explorers observing a glowing natural phenomenon',
            },
            {
              caption: 'PROVA FINAL',
              narration: 'Mesmo com satélites modernos, pesquisadores ainda descobrem novos trechos intactos todos os anos.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'panoramic golden-hour paper diorama with crisp warm depth and clean sky backdrop',
            },
            {
              caption: 'VOCÊ IRIA LÁ?',
              narration: 'Se você pudesse passar um dia inteiro nesse lugar, teria coragem ou ficava de longe? Comenta aí!',
              motion: 'static',
              animate: false,
              promptDetail: 'balanced symmetrical cardstock miniature frame inviting reflection',
            },
          ],
        },
        {
          angleName: 'Ângulo 2 · Contradição Verificável ("Parece Mentira")',
          angleStrategy: 'Quebra uma crença comum nos primeiros 3 segundos e usa contraste visual forte entre mito e realidade.',
          slugPrefix: 'curiosidade',
          slugSuffix: 'parece-mentira',
          title: `Parece mentira, mas acontece em ${seedSafe}`,
          hookType: 'Contradição imediata + prova verificável',
          scenes: [
            {
              caption: 'PARECE MENTIRA',
              narration: `Se alguém te contasse sobre ${seedSafe} sem mostrar prova, você jurava que era história inventada.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'striking split-contrast papercraft diorama illustrating an impossible-looking real phenomenon',
            },
            {
              caption: 'O QUE TODO MUNDO PENSA',
              narration: 'A maioria das pessoas imagina que o planeta já foi totalmente explicado e não guarda mais surpresas assim.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'miniature paper globe opening like a pop-up book revealing hidden terrain inside',
            },
            {
              caption: 'A VIRADA REAL',
              narration: 'Só que medições reais mostram exatamente o oposto, mudando o jeito como cientistas classificam esse ambiente.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'cardstock scientific expedition scene with compass, tiny flags, and layered terrain',
            },
            {
              caption: 'POR QUE ACONTECE',
              narration: 'Tudo depende de um equilíbrio tão frágil que qualquer mudança mínima transformaria a paisagem inteira.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'delicate paper waves, clouds, and miniature rock formations illuminated from the side',
            },
            {
              caption: 'IMPACTO NO MAPA',
              narration: 'É por isso que o acesso costuma ser controlado e só equipes autorizadas registram esse fenômeno de perto.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'dramatic spotlight over a protected miniature paper sanctuary surrounded by mist',
            },
            {
              caption: 'JÁ CONHECIA?',
              narration: 'Você já tinha ouvido falar dessa curiosidade ou descobriu hoje? Conta nos comentários!',
              motion: 'static',
              animate: false,
              promptDetail: 'clean closing pop-up diorama frame with soft shadows and centered focal landmark',
            },
          ],
        },
        {
          angleName: 'Ângulo 3 · Lista Relâmpago de 3 Fatos Surreais',
          angleStrategy: 'Ritmo de lista rápida (1 → 2 → 3) com escalada de impacto para maximizar retenção até o último item.',
          slugPrefix: 'curiosidade',
          slugSuffix: '3-fatos',
          title: `3 fatos surreais ligados a ${seedSafe}`,
          hookType: 'Promessa numerada com escalada até o item 3',
          scenes: [
            {
              caption: '3 FATOS SURREAIS',
              narration: `Três fatos reais ligados a ${seedSafe}, e o último é tão bizarro que parece erro da natureza.`,
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'three stepped paper-craft pedestals rising from a miniature landscape, bold lighting',
            },
            {
              caption: 'FATO NÚMERO 1',
              narration: 'Primeiro: a formação original levou milhares de anos e continua mudando devagar até hoje.',
              motion: 'pan_right',
              animate: false,
              promptDetail: 'first miniature paper diorama showing ancient stratified earth and glowing minerals',
            },
            {
              caption: 'FATO NÚMERO 2',
              narration: 'Segundo: quem entra sem preparo sente a diferença no ar e na temperatura em poucos minutos.',
              motion: 'zoom_out',
              animate: true,
              promptDetail: 'second paper diorama with dramatic fog layers and tiny lanterns on a narrow path',
            },
            {
              caption: 'O MAIS BIZARRO',
              narration: 'E o terceiro: existe um fenômeno lá dentro que só acontece naquele ponto exato do planeta inteiro.',
              motion: 'zoom_in',
              animate: true,
              promptDetail: 'climactic glowing cardstock cavern or natural wonder with rich color contrast',
            },
            {
              caption: 'SEM IGUAL NO MUNDO',
              narration: 'Mesmo com décadas de estudo, esse continua sendo um dos cenários mais raros já documentados.',
              motion: 'pan_left',
              animate: false,
              promptDetail: 'wide aerial papercraft miniature landscape showing scale and rare geometry',
            },
            {
              caption: 'QUAL IMPRESSIONOU?',
              narration: 'Qual desses três fatos mais te surpreendeu: o um, o dois ou o três? Comenta aí!',
              motion: 'static',
              animate: false,
              promptDetail: 'clean symmetrical closing cardstock scene with soft studio rim lighting',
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
