import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AspectRatio,
  ChannelId,
  ProjectCategory,
  ProjectDetail,
  ProjectManifest,
  ProjectSummary,
  PublishState,
  ReferencesPayload,
  ReferenceTrack,
  ReferenceVideo,
  ResolvedScene,
  ScheduleSlot,
  SkillDoc,
  UploadRecord,
  ValidationIssue,
  ValidationReport,
} from './src/types.ts';
import {
  appendLearnedFixRule,
  buildAssetCatalog,
  downloadArchiveAsset,
  generateThreeAnglesFromReference,
  loadAssetCatalog,
  searchArchiveOrg,
} from './server-lib.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const PROJECTS_DIR = path.join(ROOT, 'projects');
const BRANDING_DIR = path.join(ROOT, 'branding');
const ASSETS_DIR = path.join(ROOT, 'assets');
const AGENTS_DIR = path.join(ROOT, '.agents');
const REFERENCES_DIR = path.join(ROOT, 'references');

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;
const ALLOWED_MEDIA_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mp3', '.wav']);

function safeReadJson<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeReadText(filePath: string): string {
  try {
    if (!fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n');
  } catch {
    return '';
  }
}

function classifyCategory(slug: string, aspect: AspectRatio): ProjectCategory {
  if (slug.startsWith('roblox-')) return 'roblox';
  if (slug.startsWith('curiosidade-')) return 'curiosidade';
  if (slug.startsWith('longo-') || slug.startsWith('especial-') || aspect === '16:9') return 'longo';
  if (slug.startsWith('papercraft-')) return 'papercraft';
  return 'outro';
}

function normalizeAspect(raw?: string): AspectRatio {
  return raw === '16:9' ? '16:9' : '9:16';
}

function estimateSceneSeconds(narration: string, explicitDuration?: number): number {
  if (typeof explicitDuration === 'number' && explicitDuration > 0) {
    return Math.round(explicitDuration * 10) / 10;
  }
  const words = narration.trim().split(/\s+/).filter(Boolean).length;
  // PT-BR edge-tts AntonioNeural average ~2.55 words/sec + 0.6s pacing breath
  return Math.max(2.2, Math.round((words / 2.55 + 0.6) * 10) / 10);
}

function resolveMediaAsset(slug: string, rawPath?: string): { absPath: string | null; publicUrl: string | null } {
  if (!rawPath || typeof rawPath !== 'string') {
    return { absPath: null, publicUrl: null };
  }
  const cleaned = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const projectDir = path.join(PROJECTS_DIR, slug);

  // 1. Project-relative resolution (e.g. "assets/cena_01.jpg")
  const candidateProject = path.resolve(projectDir, cleaned);
  if (candidateProject.startsWith(PROJECTS_DIR + path.sep) && fs.existsSync(candidateProject)) {
    const relFromProjects = path.relative(PROJECTS_DIR, candidateProject).split(path.sep).join('/');
    return { absPath: candidateProject, publicUrl: `/media/projects/${relFromProjects}` };
  }

  // 2. Repo-root fallback (e.g. "projects/curiosidade-ilha-proibida-cobras/assets/cena_01.jpg" or "assets/library/...")
  const candidateRoot = path.resolve(ROOT, cleaned);
  if (candidateRoot.startsWith(PROJECTS_DIR + path.sep) && fs.existsSync(candidateRoot)) {
    const relFromProjects = path.relative(PROJECTS_DIR, candidateRoot).split(path.sep).join('/');
    return { absPath: candidateRoot, publicUrl: `/media/projects/${relFromProjects}` };
  }
  if (candidateRoot.startsWith(ASSETS_DIR + path.sep) && fs.existsSync(candidateRoot)) {
    const relFromAssets = path.relative(ASSETS_DIR, candidateRoot).split(path.sep).join('/');
    return { absPath: candidateRoot, publicUrl: `/media/assets/${relFromAssets}` };
  }

  return { absPath: null, publicUrl: null };
}

function findAnimatedClip(slug: string, sceneImage?: string): string | null {
  if (!sceneImage) return null;
  const baseName = path.basename(sceneImage, path.extname(sceneImage));
  const candidate = path.join(PROJECTS_DIR, slug, 'assets', 'animated', `${baseName}.mp4`);
  if (fs.existsSync(candidate)) {
    return `/media/projects/${slug}/assets/animated/${baseName}.mp4`;
  }
  return null;
}

function computePublishState(
  status: string,
  yt: UploadRecord | null,
  fb: UploadRecord | null,
): { publishState: PublishState; publishAt: string | null; uploadedAt: string | null } {
  const publishAt = yt?.publish_at || fb?.publish_at || null;
  const uploadedAt = yt?.uploaded_at || fb?.uploaded_at || null;
  const now = Date.now();

  if (publishAt) {
    const targetMs = Date.parse(publishAt);
    if (!Number.isNaN(targetMs) && targetMs > now) {
      return { publishState: 'scheduled', publishAt, uploadedAt };
    }
  }

  if (yt?.video_id || fb?.video_id) {
    return { publishState: 'published', publishAt, uploadedAt };
  }

  if (status === 'ready') {
    return { publishState: 'ready_queue', publishAt: null, uploadedAt: null };
  }

  return { publishState: 'draft', publishAt: null, uploadedAt: null };
}

function validateProject(slug: string, manifest: ProjectManifest, resolvedScenes: ResolvedScene[]): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const aspect = normalizeAspect(manifest.aspect);
  const category = classifyCategory(slug, aspect);
  const isLegacyPublished = fs.existsSync(path.join(PROJECTS_DIR, slug, 'upload.json'));
  const explicitChannel = (manifest.channel || '').trim().toLowerCase();
  const channel: ChannelId =
    explicitChannel === 'curiosidades' || explicitChannel === 'roblox'
      ? explicitChannel
      : slug.startsWith('roblox-') || slug.startsWith('especial-') || slug.startsWith('longo-roblox')
        ? 'roblox'
        : slug.startsWith('curiosidade-') || slug.startsWith('longo-') || slug.includes('-curiosidade')
          ? 'curiosidades'
          : 'roblox';

  if (!manifest.title || !manifest.title.trim()) {
    errors.push({ level: 'error', code: 'MISSING_TITLE', message: 'Campo "title" obrigatório está vazio.' });
  }

  if (!Array.isArray(manifest.scenes) || manifest.scenes.length === 0) {
    errors.push({ level: 'error', code: 'NO_SCENES', message: 'O projeto precisa de pelo menos 1 cena.' });
  }

  let mediaPresentCount = 0;
  let animatedClipsCount = 0;
  let estimatedDurationSec = 0;
  let visualViolation = false;

  resolvedScenes.forEach((scene, idx) => {
    estimatedDurationSec += scene.estimatedSeconds;
    if (scene.animatedUrl) animatedClipsCount += 1;

    if (!scene.narration || !scene.narration.trim()) {
      errors.push({
        level: 'error',
        code: 'EMPTY_NARRATION',
        message: `Cena ${idx + 1} está sem narração.`,
        sceneIndex: idx,
      });
    }

    if (!scene.image && !scene.video) {
      errors.push({
        level: 'error',
        code: 'MISSING_MEDIA_REF',
        message: `Cena ${idx + 1} sem 'image' nem 'video' (falha em --strict).`,
        sceneIndex: idx,
      });
    } else if (!scene.mediaExists) {
      errors.push({
        level: 'error',
        code: 'MEDIA_NOT_FOUND',
        message: `Cena ${idx + 1}: arquivo "${scene.image || scene.video}" não encontrado em disco.`,
        sceneIndex: idx,
      });
    } else {
      mediaPresentCount += 1;
    }

    // Channel fixed rule: never say "Roblox" in spoken narration
    if (/\broblox\b/i.test(scene.narration || '')) {
      errors.push({
        level: 'error',
        code: 'ROBLOX_IN_NARRATION',
        message: `Cena ${idx + 1}: proibição de falar a palavra "Roblox" na narração.`,
        sceneIndex: idx,
      });
    }

    // 2-channel visual separation rules
    const promptLower = `${scene.visual_prompt || ''} ${scene.motion_prompt || ''}`.toLowerCase();
    if (category === 'roblox' && (promptLower.includes('papercraft') || promptLower.includes('paper craft'))) {
      visualViolation = true;
      errors.push({
        level: 'error',
        code: 'VISUAL_SEPARATION_ROBLOX',
        message: `Cena ${idx + 1}: projeto Roblox não pode usar estética papercraft (deve ser 3D blocky).`,
        sceneIndex: idx,
      });
    }
    if (channel === 'curiosidades' && !slug.startsWith('papercraft-')) {
      if (promptLower.includes('papercraft') || promptLower.includes('paper craft')) {
        visualViolation = true;
        const issue: ValidationIssue = {
          level: isLegacyPublished ? 'warning' : 'error',
          code: 'VISUAL_SEPARATION_CURIOSIDADE',
          message: `Cena ${idx + 1}: canal de Curiosidades usa estética cinematográfica sombria (não papercraft).`,
          sceneIndex: idx,
        };
        if (isLegacyPublished) warnings.push(issue);
        else errors.push(issue);
      }
      if (/\broblox\b/i.test(promptLower)) {
        visualViolation = true;
        const issue: ValidationIssue = {
          level: isLegacyPublished ? 'warning' : 'error',
          code: 'VISUAL_SEPARATION_CURIOSIDADE',
          message: `Cena ${idx + 1}: canal de Curiosidades não pode mencionar "roblox" no prompt visual.`,
          sceneIndex: idx,
        };
        if (isLegacyPublished) warnings.push(issue);
        else errors.push(issue);
      }
    }
    if (!scene.caption || !scene.caption.trim()) {
      warnings.push({
        level: 'warning',
        code: 'MISSING_CAPTION',
        message: `Cena ${idx + 1} não possui legenda curta ("caption").`,
        sceneIndex: idx,
      });
    }
  });

  const yt = manifest.youtube || {};
  if (typeof yt.made_for_kids !== 'boolean') {
    errors.push({
      level: 'error',
      code: 'MADE_FOR_KIDS_REQUIRED',
      message: 'Campo youtube.made_for_kids (boolean) é obrigatório para publicação.',
    });
  } else if (yt.made_for_kids === true) {
    warnings.push({
      level: 'warning',
      code: 'MADE_FOR_KIDS_TRUE',
      message: 'Regra do canal define made_for_kids: false (público 9-18+).',
    });
  }

  if (channel === 'curiosidades') {
    if (String(yt.category_id || '').trim() === '20') {
      const issue: ValidationIssue = {
        level: isLegacyPublished ? 'warning' : 'error',
        code: 'CHANNEL_CATEGORY_MISMATCH',
        message: 'Canal de Curiosidades não deve usar category_id "20" (Jogos); use "27" (Educação) ou "24" (Entretenimento).',
      };
      if (isLegacyPublished) warnings.push(issue);
      else errors.push(issue);
    }
    const ytMetaText = `${yt.title || ''} ${yt.description || ''} ${(yt.tags || []).join(' ')}`;
    if (/(?:\broblox\b|#roblox)/i.test(ytMetaText)) {
      const issue: ValidationIssue = {
        level: isLegacyPublished ? 'warning' : 'error',
        code: 'CHANNEL_TAG_MISMATCH',
        message: 'Canal de Curiosidades não pode incluir #roblox ou tags de Roblox no YouTube.',
      };
      if (isLegacyPublished) warnings.push(issue);
      else errors.push(issue);
    }
  }

  const ytTitleDesc = `${yt.title || ''} ${yt.description || ''}`;
  if (aspect === '9:16' && !/#shorts/i.test(ytTitleDesc)) {
    warnings.push({
      level: 'warning',
      code: 'MISSING_SHORTS_TAG',
      message: 'Short 9:16 sem hashtag #Shorts no título ou descrição do YouTube.',
    });
  }

  if (aspect === '9:16' && estimatedDurationSec > 59) {
    warnings.push({
      level: 'warning',
      code: 'SHORT_TOO_LONG',
      message: `Duração estimada (${Math.round(estimatedDurationSec)}s) pode ultrapassar o limite ideal de 58s para Shorts.`,
    });
  }

  let visualRuleStatus: 'ok' | 'violation' | 'na' = 'na';
  let visualRuleLabel = 'Misto / Livre';
  if (category === 'roblox') {
    visualRuleStatus = visualViolation ? 'violation' : 'ok';
    visualRuleLabel = '3D Blocky Roblox (Canal Roblox)';
  } else if (category === 'curiosidade') {
    visualRuleStatus = visualViolation ? 'violation' : 'ok';
    visualRuleLabel = 'Cinematográfico Sombrio (Canal Curiosidades)';
  } else if (category === 'papercraft') {
    visualRuleStatus = visualViolation ? 'violation' : 'ok';
    visualRuleLabel = 'Papercraft (Legado)';
  } else if (category === 'longo') {
    visualRuleStatus = 'ok';
    visualRuleLabel = 'Compilado / Especial 16:9';
  }

  return {
    validStrict: errors.length === 0,
    errors,
    warnings,
    estimatedDurationSec: Math.round(estimatedDurationSec * 10) / 10,
    mediaPresentCount,
    mediaTotalCount: resolvedScenes.length,
    animatedClipsCount,
    visualRuleStatus,
    visualRuleLabel,
  };
}

function buildDryRunPayloads(manifest: ProjectManifest, aspect: AspectRatio, publishAt: string | null) {
  const yt = manifest.youtube || {};
  const ytTitle = (yt.title || manifest.title || '').slice(0, 100);
  const ytDesc = yt.description || `${manifest.title}\n\n${aspect === '9:16' ? '#Shorts' : ''}`;
  const ensuredDesc = aspect === '9:16' && !/#shorts/i.test(`${ytTitle} ${ytDesc}`) ? `${ytDesc}\n#Shorts` : ytDesc;

  const dryRunYoutube = {
    ok: true,
    dry_run: true,
    body: {
      snippet: {
        title: ytTitle,
        description: ensuredDesc,
        tags: yt.tags || [],
        categoryId: yt.category_id || (manifest.channel === 'curiosidades' ? '27' : '20'),
        defaultLanguage: yt.language || 'pt-BR',
      },
      status: {
        privacyStatus: publishAt ? 'private' : 'public',
        publishAt: publishAt || undefined,
        selfDeclaredMadeForKids: yt.made_for_kids ?? false,
        containsSyntheticMedia: yt.contains_synthetic_media ?? false,
      },
    },
  };

  const isReel = aspect === '9:16';
  const fbDesc = isReel && !/#reels/i.test(ensuredDesc) ? `${ensuredDesc}\n#Reels` : ensuredDesc;
  const scheduledUnix = publishAt ? Math.floor(Date.parse(publishAt) / 1000) : undefined;

  const dryRunFacebook = {
    ok: true,
    dry_run: true,
    kind: isReel ? 'reel' : 'video',
    aspect,
    video_state: isReel ? (publishAt ? 'SCHEDULED' : 'PUBLISHED') : undefined,
    published: !isReel ? !publishAt : undefined,
    publish_at: publishAt,
    scheduled_publish_time: scheduledUnix,
    meta: {
      title: ytTitle,
      description: fbDesc,
    },
  };

  return { dryRunYoutube, dryRunFacebook };
}

function loadProjectDetail(slug: string): ProjectDetail | null {
  if (!SLUG_RE.test(slug)) return null;
  const projDir = path.join(PROJECTS_DIR, slug);
  const manifestPath = path.join(projDir, 'project.json');
  const manifest = safeReadJson<ProjectManifest>(manifestPath);
  if (!manifest) return null;

  const aspect = normalizeAspect(manifest.aspect);
  const category = classifyCategory(slug, aspect);
  const scenes = Array.isArray(manifest.scenes) ? manifest.scenes : [];

  const resolvedScenes: ResolvedScene[] = scenes.map((scene, index) => {
    const mediaTarget = scene.image || scene.video;
    const resolved = resolveMediaAsset(slug, mediaTarget);
    const animatedUrl = findAnimatedClip(slug, scene.image);
    return {
      ...scene,
      index,
      imageUrl: resolved.publicUrl,
      animatedUrl,
      mediaExists: Boolean(resolved.absPath),
      estimatedSeconds: estimateSceneSeconds(scene.narration || '', scene.duration),
    };
  });

  const decisionsPath = path.join(projDir, 'decisions.md');
  const decisionsMarkdown = safeReadText(decisionsPath);
  const youtubeUpload = safeReadJson<UploadRecord>(path.join(projDir, 'upload.json'));
  const facebookUpload = safeReadJson<UploadRecord>(path.join(projDir, 'facebook_upload.json'));
  const status = manifest.status || 'draft';
  const { publishState, publishAt, uploadedAt } = computePublishState(status, youtubeUpload, facebookUpload);
  const validation = validateProject(slug, manifest, resolvedScenes);
  const coverUrl = resolvedScenes.find((s) => s.imageUrl)?.imageUrl ?? null;
  const { dryRunYoutube, dryRunFacebook } = buildDryRunPayloads(manifest, aspect, publishAt);

  return {
    slug,
    title: manifest.title || slug,
    status,
    aspect,
    category,
    publishState,
    sceneCount: resolvedScenes.length,
    animatedCount: validation.animatedClipsCount,
    estimatedDurationSec: validation.estimatedDurationSec,
    coverUrl,
    hasDecisions: decisionsMarkdown.trim().length > 0,
    youtubeUpload,
    facebookUpload,
    publishAt,
    uploadedAt,
    validation,
    formatLabel: manifest.reference_notes?.format || validation.visualRuleLabel,
    manifest,
    resolvedScenes,
    decisionsMarkdown,
    dryRunYoutube,
    dryRunFacebook,
  };
}

function listProjectSummaries(): ProjectSummary[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
  const list: ProjectSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const detail = loadProjectDetail(entry.name);
    if (!detail) continue;
    const { manifest: _m, resolvedScenes: _s, decisionsMarkdown: _d, dryRunYoutube: _y, dryRunFacebook: _f, ...summary } = detail;
    list.push(summary);
  }

  // Sort: ready_queue first, then scheduled, then published newest-first, then draft
  const stateRank: Record<PublishState, number> = {
    ready_queue: 0,
    scheduled: 1,
    published: 2,
    draft: 3,
  };

  return list.sort((a, b) => {
    if (stateRank[a.publishState] !== stateRank[b.publishState]) {
      return stateRank[a.publishState] - stateRank[b.publishState];
    }
    const timeA = Date.parse(a.publishAt || a.uploadedAt || '1970-01-01T00:00:00Z') || 0;
    const timeB = Date.parse(b.publishAt || b.uploadedAt || '1970-01-01T00:00:00Z') || 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.slug.localeCompare(b.slug);
  });
}

function computeUpcomingSlots(projects: ProjectSummary[]): ScheduleSlot[] {
  const occupied = new Map<string, ProjectSummary>();
  for (const p of projects) {
    if (p.publishAt) {
      occupied.set(p.publishAt.slice(0, 16), p);
    }
  }

  const slots: ScheduleSlot[] = [];
  const now = new Date();
  // Start from today in BRT (UTC-3)
  const startUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

  for (let offset = 0; offset < 7 && slots.length < 12; offset += 1) {
    const dayDate = new Date(startUtc.getTime() + offset * 86400_000);
    const dow = dayDate.getUTCDay(); // 0 = Sun
    const yyyy = dayDate.getUTCFullYear();
    const mm = String(dayDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dayDate.getUTCDate()).padStart(2, '0');

    const daySpecs =
      dow === 0
        ? [{ utcHour: 13, brt: '10:17 BRT', kind: 'long' as const, aspect: '16:9' as const }]
        : [
            { utcHour: 15, brt: '12:17 BRT', kind: 'short' as const, aspect: '9:16' as const },
            { utcHour: 21, brt: '18:17 BRT', kind: 'short' as const, aspect: '9:16' as const },
          ];

    for (const spec of daySpecs) {
      const isoUtc = `${yyyy}-${mm}-${dd}T${String(spec.utcHour).padStart(2, '0')}:17:00Z`;
      const hit = occupied.get(isoUtc.slice(0, 16)) || null;
      slots.push({
        isoUtc,
        brtLabel: `${dd}/${mm} · ${spec.brt}`,
        dayLabel: dayNames[dow],
        kind: spec.kind,
        aspect: spec.aspect,
        occupiedBySlug: hit?.slug ?? null,
        occupiedByTitle: hit?.title ?? null,
      });
    }
  }

  return slots;
}

function parseFrontmatter(raw: string): { name: string; description: string; body: string } {
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) return { name: '', description: '', body: raw };
  const fm = match[1];
  const body = match[2];
  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  const descMatch = fm.match(/^description:\s*(.+)$/m);
  return {
    name: nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, '') : '',
    description: descMatch ? descMatch[1].trim().replace(/^["']|["']$/g, '') : '',
    body: body.trim(),
  };
}

function loadSkillsAndAgents(): { docs: SkillDoc[]; stateMarkdown: string; learnedFixesMarkdown: string } {
  const docs: SkillDoc[] = [];

  const skillsDir = path.join(AGENTS_DIR, 'skills');
  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const file = path.join(skillsDir, entry.name, 'SKILL.md');
      if (!fs.existsSync(file)) continue;
      const raw = safeReadText(file);
      const parsed = parseFrontmatter(raw);
      docs.push({
        id: `skill-${entry.name}`,
        kind: 'skill',
        name: parsed.name || entry.name,
        description: parsed.description || 'Skill ativa do estúdio.',
        filePath: `.agents/skills/${entry.name}/SKILL.md`,
        content: parsed.body || raw,
      });
    }
  }

  const agentFilesDir = path.join(AGENTS_DIR, 'agents');
  if (fs.existsSync(agentFilesDir)) {
    for (const entry of fs.readdirSync(agentFilesDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const file = path.join(agentFilesDir, entry.name);
      const raw = safeReadText(file);
      const parsed = parseFrontmatter(raw);
      const slug = entry.name.replace(/\.md$/, '');
      docs.push({
        id: `agent-${slug}`,
        kind: 'agent',
        name: parsed.name || slug,
        description: parsed.description || 'Agente de produção do repositório.',
        filePath: `.agents/agents/${entry.name}`,
        content: parsed.body || raw,
      });
    }
  }

  docs.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'agent' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const stateMarkdown = safeReadText(path.join(ROOT, 'STATE.md'));
  const learnedFixesMarkdown = safeReadText(path.join(AGENTS_DIR, 'rules', 'learned-fixes.md'));
  return { docs, stateMarkdown, learnedFixesMarkdown };
}

function loadReferencesPayload(): ReferencesPayload {
  interface RawCatalog {
    updated_at?: string;
    process_doc?: string;
    tracks?: Array<Omit<ReferenceTrack, 'specMarkdown' | 'videos'> & { videos?: Array<Omit<ReferenceVideo, 'thumbnailUrl'>> }>;
  }

  const catalogPath = path.join(REFERENCES_DIR, 'catalog.json');
  const raw = safeReadJson<RawCatalog>(catalogPath);
  const processDocPath = raw?.process_doc || 'references/README.md';
  const processMarkdown = safeReadText(path.resolve(ROOT, processDocPath));

  const tracks: ReferenceTrack[] = (raw?.tracks || []).map((track) => {
    const specAbs = path.resolve(ROOT, track.spec_path || '');
    const specMarkdown = specAbs.startsWith(REFERENCES_DIR + path.sep) ? safeReadText(specAbs) : '';

    const videos: ReferenceVideo[] = (track.videos || []).map((video) => {
      const cleaned = (video.thumbnail || '').replace(/\\/g, '/').replace(/^\/+/, '');
      const thumbAbs = path.resolve(ROOT, cleaned);
      let thumbnailUrl: string | null = null;
      if (thumbAbs.startsWith(REFERENCES_DIR + path.sep) && fs.existsSync(thumbAbs)) {
        const rel = path.relative(REFERENCES_DIR, thumbAbs).split(path.sep).join('/');
        thumbnailUrl = `/media/references/${rel}`;
      }
      return {
        ...video,
        thumbnailUrl,
      };
    });

    return {
      ...track,
      specMarkdown,
      videos,
    };
  });

  return {
    updatedAt: raw?.updated_at || '',
    processDocPath,
    processMarkdown,
    tracks,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Safe static media routes (images/videos/audio only)
  app.get('/media/branding/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    const ext = path.extname(filename).toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      return res.status(403).end();
    }
    const target = path.join(BRANDING_DIR, filename);
    if (!fs.existsSync(target)) return res.status(404).end();
    return res.sendFile(target);
  });

  app.use('/media/projects', (req, res, next) => {
    const ext = path.extname(req.path).toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      return res.status(403).json({ error: 'Tipo de mídia não permitido.' });
    }
    next();
  }, express.static(PROJECTS_DIR));

  app.use('/media/references', (req, res, next) => {
    const ext = path.extname(req.path).toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      return res.status(403).json({ error: 'Tipo de mídia não permitido.' });
    }
    next();
  }, express.static(REFERENCES_DIR));

  app.use('/media/assets', (req, res, next) => {
    const ext = path.extname(req.path).toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      return res.status(403).json({ error: 'Tipo de mídia não permitido.' });
    }
    next();
  }, express.static(ASSETS_DIR));

  // API Routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'viral-shorts-studio' });
  });

  app.get('/api/projects', (_req, res) => {
    const projects = listProjectSummaries();
    res.json({ projects });
  });

  app.get('/api/projects/:slug', (req, res) => {
    const detail = loadProjectDetail(req.params.slug);
    if (!detail) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }
    return res.json({ project: detail });
  });

  app.put('/api/projects/:slug', (req, res) => {
    const { slug } = req.params;
    if (!SLUG_RE.test(slug)) {
      return res.status(400).json({ error: 'Slug inválido.' });
    }
    const projDir = path.join(PROJECTS_DIR, slug);
    const manifestPath = path.join(projDir, 'project.json');
    if (!fs.existsSync(manifestPath)) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }

    const { manifest, decisionsMarkdown } = req.body as {
      manifest?: ProjectManifest;
      decisionsMarkdown?: string;
    };

    if (manifest && typeof manifest === 'object') {
      if (!Array.isArray(manifest.scenes)) {
        return res.status(400).json({ error: 'Campo "scenes" precisa ser uma lista.' });
      }
      fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
    }

    if (typeof decisionsMarkdown === 'string') {
      fs.writeFileSync(path.join(projDir, 'decisions.md'), decisionsMarkdown, 'utf-8');
    }

    const updated = loadProjectDetail(slug);
    return res.json({ ok: true, project: updated });
  });

  app.post('/api/projects', (req, res) => {
    const body = req.body as {
      slug?: string;
      title?: string;
      channel?: ChannelId;
      category?: 'roblox' | 'curiosidade' | 'longo';
      aspect?: AspectRatio;
      hook?: string;
      bgm?: string;
      transition?: string;
      transition_duration?: number;
      transition_sfx?: string;
      caption_style?: string;
      caption_preset?: string;
      scenes?: ProjectManifest['scenes'];
      decisionsMarkdown?: string;
    };

    const rawSlug = (body.slug || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!SLUG_RE.test(rawSlug)) {
      return res.status(400).json({ error: 'Informe um slug válido (apenas letras minúsculas, números e hífens).' });
    }

    const projDir = path.join(PROJECTS_DIR, rawSlug);
    if (fs.existsSync(projDir)) {
      return res.status(409).json({ error: `Já existe um projeto com o slug "${rawSlug}".` });
    }

    const aspect: AspectRatio = body.aspect === '16:9' ? '16:9' : '9:16';
    const channel: ChannelId =
      body.channel === 'curiosidades' || body.channel === 'roblox'
        ? body.channel
        : rawSlug.startsWith('roblox-') || rawSlug.startsWith('especial-') || rawSlug.startsWith('longo-roblox')
          ? 'roblox'
          : body.category === 'curiosidade' || rawSlug.startsWith('curiosidade-') || rawSlug.startsWith('longo-')
            ? 'curiosidades'
            : 'roblox';
    const isCuriosidade = channel === 'curiosidades';
    const isRoblox = !isCuriosidade;
    const title = (body.title || rawSlug).trim();
    const hookText = (body.hook || 'Gancho inicial de impacto nos primeiros 3 segundos.').trim();
    const stylePrefix = isRoblox
      ? `${aspect === '9:16' ? 'Vertical 9:16' : 'Horizontal 16:9'}, 3D blocky Roblox game aesthetic, vibrant cinematic game lighting`
      : `${aspect === '9:16' ? 'Vertical 9:16' : 'Horizontal 16:9'}, dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, shallow depth of field, rich film grain`;

    const defaultBgm =
      body.bgm ||
      (isCuriosidade
        ? aspect === '16:9'
          ? 'assets/bgm/curiosidade_longo_doc_loop.mp3'
          : 'assets/bgm/curiosidade_cinematic_loop.mp3'
        : aspect === '16:9'
          ? 'assets/bgm/especial_longo_ambiente.mp3'
          : 'assets/bgm/roblox_tensao_loop.mp3');
    const defaultSfx =
      body.transition_sfx || (isCuriosidade ? 'assets/sfx/swoosh_cinematico.mp3' : 'assets/sfx/whoosh_suave.mp3');

    const defaultCuriosidadeShortScenes: ProjectManifest['scenes'] = [
      {
        image: 'assets/cena_01.jpg',
        narration: hookText,
        caption: 'CHOQUE INICIAL',
        visual_prompt: `${stylePrefix}, dramatic chiaroscuro opening frame, centered main subject, no text, no watermark`,
        motion: 'zoom_in',
        animate: true,
        motion_prompt: 'Slow atmospheric documentary push-in toward the focal subject',
      },
      {
        image: 'assets/cena_02.jpg',
        narration: 'No mapa comum, quase ninguém repara onde esse lugar fica.',
        caption: 'ONDE FICA',
        visual_prompt: `${stylePrefix}, moody wide establishing shot under overcast mist, centered main subject, no text, no watermark`,
        motion: 'zoom_out',
        animate: false,
      },
      {
        image: 'assets/cena_03.jpg',
        narration: 'Nos primeiros instantes, tudo parece calmo e inofensivo.',
        caption: 'CALMA APARENTE',
        visual_prompt: `${stylePrefix}, eerie tranquil wide composition bathed in warm amber rim light, centered main subject, no text, no watermark`,
        motion: 'pan_right',
        animate: false,
      },
      {
        image: 'assets/cena_04.jpg',
        narration: 'Mas o mecanismo real ali dentro muda o ambiente por completo.',
        caption: 'O MECANISMO REAL',
        visual_prompt: `${stylePrefix}, detailed macro documentary close-up revealing physical texture, centered main subject, no text, no watermark`,
        motion: 'zoom_in',
        animate: false,
      },
      {
        image: 'assets/cena_05.jpg',
        narration: 'E aqui vem a quebra de padrão que quase ninguém espera.',
        caption: 'QUEBRA DE PADRÃO',
        visual_prompt: `${stylePrefix}, sudden high-contrast dramatic angle with cold slate shadows and amber rim light, centered main subject, no text, no watermark`,
        motion: 'pan_left',
        animate: true,
        motion_prompt: 'Tense slow lateral drift highlighting the unexpected twist',
      },
      {
        image: 'assets/cena_06.jpg',
        narration: 'Sem referência comum, o corpo e os sentidos reagem na hora.',
        caption: 'REAÇÃO IMEDIATA',
        visual_prompt: `${stylePrefix}, intense atmospheric perspective fading into obsidian shadow, centered main subject, no text, no watermark`,
        motion: 'zoom_in',
        animate: false,
      },
      {
        image: 'assets/cena_07.jpg',
        narration: 'Medições reais confirmaram esse efeito em registros documentados.',
        caption: 'A PROVA REAL',
        visual_prompt: `${stylePrefix}, moody documentary laboratory or archival proof scene lit by warm spotlight, centered main subject, no text, no watermark`,
        motion: 'pan_right',
        animate: false,
      },
      {
        image: 'assets/cena_08.jpg',
        narration: 'É por isso que o risco escala rápido se alguém fica tempo demais.',
        caption: 'O RISCO OCULTO',
        visual_prompt: `${stylePrefix}, dramatic low-angle silhouette in misty shadows with subtle amber warning light, centered main subject, no text, no watermark`,
        motion: 'zoom_out',
        animate: true,
        motion_prompt: 'Eerie slow pull-back revealing the imposing scale of the environment',
      },
      {
        image: 'assets/cena_09.jpg',
        narration: 'Até hoje, o acesso segue restrito e pouca gente encarou o teste.',
        caption: 'ACESSO RESTRITO',
        visual_prompt: `${stylePrefix}, locked atmospheric threshold overlooking forbidden misty horizon at twilight, centered main subject, no text, no watermark`,
        motion: 'pan_left',
        animate: false,
      },
      {
        image: 'assets/cena_10.jpg',
        narration: 'Se recebesse o convite hoje: entrava lá dentro ou ficava de fora?',
        caption: 'ENTRAVA OU FICAVA FORA?',
        visual_prompt: `${stylePrefix}, symmetrical closing documentary frame under brooding twilight clouds, centered main subject, no text, no watermark`,
        motion: 'static',
        animate: false,
      },
    ];

    const scenes: ProjectManifest['scenes'] =
      Array.isArray(body.scenes) && body.scenes.length > 0
        ? body.scenes.map((sc, i) => ({
            image: sc.image || `assets/cena_${String(i + 1).padStart(2, '0')}.jpg`,
            narration: String(sc.narration || '').trim(),
            caption: sc.caption || `CENA ${String(i + 1).padStart(2, '0')}`,
            visual_prompt: sc.visual_prompt || `${stylePrefix}, centered main subject, no text, no watermark`,
            motion: sc.motion || 'zoom_in',
            animate: Boolean(sc.animate),
            ...(sc.motion_prompt ? { motion_prompt: sc.motion_prompt } : {}),
          }))
        : isCuriosidade && aspect === '9:16'
          ? defaultCuriosidadeShortScenes
          : [
              {
                image: 'assets/cena_01.jpg',
                narration: hookText,
                caption: 'GANCHO INICIAL',
                visual_prompt: `${stylePrefix}, dramatic opening frame, centered main subject, no text, no watermark`,
                motion: 'zoom_in',
                animate: true,
                motion_prompt: 'Smooth cinematic push-in toward the main subject',
              },
              {
                image: 'assets/cena_02.jpg',
                narration: 'Contexto rápido da regra ou descoberta que muda tudo.',
                caption: 'A REGRA ESCONDIDA',
                visual_prompt: `${stylePrefix}, clear establishing composition, centered main subject, no text, no watermark`,
                motion: 'pan_right',
                animate: false,
              },
              {
                image: 'assets/cena_03.jpg',
                narration: 'Desenvolvimento com escalada visual e tensão crescente.',
                caption: 'TUDO MUDOU ALI',
                visual_prompt: `${stylePrefix}, rising tension mid-shot, centered main subject, no text, no watermark`,
                motion: 'zoom_out',
                animate: true,
                motion_prompt: 'Controlled pull-back revealing the wider scene',
              },
              {
                image: 'assets/cena_04.jpg',
                narration: 'Virada principal com detalhe concreto e surpreendente.',
                caption: 'A GRANDE VIRADA',
                visual_prompt: `${stylePrefix}, high-contrast climax moment, centered main subject, no text, no watermark`,
                motion: 'pan_left',
                animate: false,
              },
              {
                image: 'assets/cena_05.jpg',
                narration: 'Consequência visual imediata que recompensa quem ficou até aqui.',
                caption: 'RESULTADO FINAL',
                visual_prompt: `${stylePrefix}, payoff shot with strong lighting contrast, centered main subject, no text, no watermark`,
                motion: 'zoom_in',
                animate: true,
                motion_prompt: 'Smooth focus push-in highlighting the final reveal',
              },
              {
                image: 'assets/cena_06.jpg',
                narration: 'Se estivesse lá agora, encarava o desafio ou saía fora?',
                caption: 'ENCARAVA OU SAÍA?',
                visual_prompt: `${stylePrefix}, clean closing composition, centered main subject, no text, no watermark`,
                motion: 'static',
                animate: false,
              },
            ];

    const manifest: ProjectManifest = {
      title,
      channel,
      status: 'draft',
      aspect,
      voice: 'pt-BR-AntonioNeural',
      voice_rate: '+0%',
      voice_pitch: isCuriosidade ? '-2Hz' : '+6Hz',
      bgm: defaultBgm,
      caption_style: body.caption_style || 'word_highlight',
      caption_preset: body.caption_preset || (isCuriosidade ? 'cinematic' : 'roblox'),
      transition: body.transition || (isCuriosidade ? 'fadeblack' : aspect === '16:9' ? 'fade' : 'smoothleft'),
      transition_duration:
        typeof body.transition_duration === 'number' && body.transition_duration > 0 ? body.transition_duration : 0.22,
      transition_sfx: defaultSfx,
      reference_notes: {
        format: isRoblox
          ? aspect === '16:9'
            ? 'Vídeo Longo 16:9 — Especial Roblox 3D Blocky'
            : 'Roblox Storytime / Micro-Ficção 3D Blocky'
          : aspect === '16:9'
            ? 'Documentário Longo 16:9 — Curiosidades Cinematográfico Sombrio'
            : 'Micro-Documentário Cinematográfico Fotorrealista Sombrio (10 cenas)',
        skills_used: ['youtube-trend-hunter', 'ganchos-shorts', 'ctas-shorts', 'one-take', 'shot-plan'],
        hook_type: 'Consequência primeiro / Contradição',
      },
      scenes,
      youtube: {
        title: aspect === '9:16' ? `${title} #shorts` : title,
        description: `${title}\n\nEncarava ou saía fora nessa situação?\n\n${aspect === '9:16' ? '#Shorts ' : ''}${isRoblox ? '#Roblox #RobloxBrasil' : '#Curiosidades #FatosReais'}`,
        tags: isRoblox ? ['roblox', 'shorts', 'roblox brasil', 'storytime'] : ['curiosidades', 'fatos reais', 'misterios', 'documentario'],
        category_id: isRoblox ? '20' : '27',
        language: 'pt-BR',
        made_for_kids: false,
        contains_synthetic_media: isCuriosidade,
      },
    };

    const decisionsMd =
      typeof body.decisionsMarkdown === 'string' && body.decisionsMarkdown.trim()
        ? body.decisionsMarkdown
        : `# Decisões — \`${rawSlug}\`\n\n## Pesquisa de tendências\n- Registre aqui os 3 vídeos de referência pesquisados via \`scripts/research_shorts.py\` e o padrão viral escolhido.\n\n## Canal e estética visual\n- **Canal:** \`${channel}\` (${isRoblox ? '3D Blocky Roblox' : 'Cinematográfico Fotorrealista / Sombrio'}).\n\n## Gancho escolhido\n- "${hookText}"\n`;

    fs.mkdirSync(path.join(projDir, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(projDir, 'project.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
    fs.writeFileSync(path.join(projDir, 'decisions.md'), decisionsMd, 'utf-8');

    const created = loadProjectDetail(rawSlug);
    return res.status(201).json({ ok: true, project: created });
  });

  app.get('/api/validate-all', (_req, res) => {
    const projects = listProjectSummaries();
    const totalErrors = projects.reduce((acc, p) => acc + p.validation.errors.length, 0);
    const totalWarnings = projects.reduce((acc, p) => acc + p.validation.warnings.length, 0);
    const passedCount = projects.filter((p) => p.validation.validStrict).length;
    res.json({
      totalProjects: projects.length,
      passedCount,
      failedCount: projects.length - passedCount,
      totalErrors,
      totalWarnings,
      results: projects,
    });
  });

  app.get('/api/schedule', (_req, res) => {
    const projects = listProjectSummaries();
    const slots = computeUpcomingSlots(projects);
    res.json({
      cadence: {
        shorts: 'Seg–Sáb · 12:17 e 18:17 BRT (15:17Z / 21:17Z)',
        longForm: 'Domingo · 10:17 BRT (13:17Z)',
        dailyApiCap: '4–5 uploads/dia na YouTube Data API v3',
      },
      slots,
      projects,
    });
  });

  app.get('/api/skills', (_req, res) => {
    const payload = loadSkillsAndAgents();
    res.json(payload);
  });

  app.get('/api/references', (_req, res) => {
    const payload = loadReferencesPayload();
    res.json(payload);
  });

  app.post('/api/references/generate-angles', (req, res) => {
    const body = req.body as { trackId?: string; videoId?: string; customTopic?: string };
    const refs = loadReferencesPayload();
    const track = refs.tracks.find((t) => t.id === body.trackId);
    if (!track) {
      return res.status(404).json({ error: 'Trilha de referência não encontrada.' });
    }
    const video = track.videos.find((v) => v.id === body.videoId) || track.videos[0];
    if (!video) {
      return res.status(404).json({ error: 'Vídeo de referência não encontrado.' });
    }
    const result = generateThreeAnglesFromReference(track, video, typeof body.customTopic === 'string' ? body.customTopic : '');
    return res.json(result);
  });

  app.get('/api/assets/library', (_req, res) => {
    const catalog = loadAssetCatalog(ROOT);
    res.json(catalog);
  });

  app.post('/api/assets/reindex', (_req, res) => {
    const catalog = buildAssetCatalog(ROOT);
    res.json({ ok: true, ...catalog });
  });

  app.get('/api/assets/archive-search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const mediaRaw = typeof req.query.media === 'string' ? req.query.media : 'image';
    const media = (['image', 'audio', 'movies', 'all'].includes(mediaRaw) ? mediaRaw : 'image') as
      | 'image'
      | 'audio'
      | 'movies'
      | 'all';
    const limit = Number(req.query.limit || 12);
    if (!q.trim()) {
      return res.status(400).json({ error: 'Informe um termo de busca para o Archive.org.' });
    }
    try {
      const items = await searchArchiveOrg(q, media, Number.isFinite(limit) ? limit : 12);
      return res.json({ ok: true, count: items.length, items });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Não foi possível consultar o Archive.org agora.',
      });
    }
  });

  app.post('/api/assets/archive-download', async (req, res) => {
    const body = req.body as { identifier?: string; mediatype?: string };
    if (!body.identifier || typeof body.identifier !== 'string') {
      return res.status(400).json({ error: 'Informe o identificador do item no Archive.org.' });
    }
    try {
      const result = await downloadArchiveAsset(ROOT, body.identifier, body.mediatype || 'image');
      return res.status(201).json({ ok: true, ...result });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Falha ao baixar mídia do Archive.org.',
      });
    }
  });

  app.post('/api/learned-fixes', (req, res) => {
    const body = req.body as { section?: string; title?: string; rule?: string };
    try {
      const learnedFixesMarkdown = appendLearnedFixRule(
        ROOT,
        typeof body.section === 'string' ? body.section : 'qa',
        typeof body.title === 'string' ? body.title : '',
        typeof body.rule === 'string' ? body.rule : '',
      );
      return res.status(201).json({ ok: true, learnedFixesMarkdown });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Falha ao gravar regra em learned-fixes.md.',
      });
    }
  });

  // Frontend mounting: Vite middleware in dev, dist static files in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Viral Shorts Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Viral Shorts Studio server:', err);
  process.exit(1);
});
