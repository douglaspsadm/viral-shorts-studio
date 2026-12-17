import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Images,
  Plus,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AssetLibraryPayload, MotionPreset, ProjectDetail, ProjectManifest, SceneItem } from '../types.ts';
import { VideoPreviewStage } from './VideoPreviewStage.tsx';
import { VisualQaPanel } from './VisualQaPanel.tsx';
import { categoryLabel, formatDateBrt, formatDuration, publishStateInfo } from '../lib/format.ts';

interface ProjectWorkspaceProps {
  slug: string;
  onBack: () => void;
  onUpdated: () => void;
}

type DetailTab = 'scenes' | 'qa' | 'metadata' | 'decisions' | 'validation';

const MOTION_OPTIONS: { value: MotionPreset; label: string }[] = [
  { value: 'zoom_in', label: 'Zoom In' },
  { value: 'zoom_out', label: 'Zoom Out' },
  { value: 'pan_right', label: 'Pan Direita' },
  { value: 'pan_left', label: 'Pan Esquerda' },
  { value: 'static', label: 'Estático' },
];

export function ProjectWorkspace({ slug, onBack, onUpdated }: ProjectWorkspaceProps) {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [draftManifest, setDraftManifest] = useState<ProjectManifest | null>(null);
  const [draftDecisions, setDraftDecisions] = useState('');
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<DetailTab>('scenes');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedPayload, setCopiedPayload] = useState<string | null>(null);
  const [assetLibrary, setAssetLibrary] = useState<AssetLibraryPayload | null>(null);
  const [assetPickerOpen, setAssetPickerOpen] = useState(false);
  const [assetPickerQuery, setAssetPickerQuery] = useState('');

  useEffect(() => {
    fetch('/api/assets/library')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AssetLibraryPayload | null) => {
        if (data) setAssetLibrary(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveSceneIndex(0);
    setDirty(false);
    setSaveNotice(null);

    fetch(`/api/projects/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Projeto não encontrado.');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const p = data.project as ProjectDetail;
        setProject(p);
        setDraftManifest(structuredClone(p.manifest));
        setDraftDecisions(p.decisionsMarkdown || '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar projeto.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const updateManifest = (updater: (prev: ProjectManifest) => ProjectManifest) => {
    setDraftManifest((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
    setSaveNotice(null);
  };

  const updateScene = (index: number, patch: Partial<SceneItem>) => {
    updateManifest((prev) => {
      const nextScenes = prev.scenes.map((scene, i) => (i === index ? { ...scene, ...patch } : scene));
      return { ...prev, scenes: nextScenes };
    });
  };

  const addScene = () => {
    if (!draftManifest) return;
    const nextNum = String(draftManifest.scenes.length + 1).padStart(2, '0');
    const newScene: SceneItem = {
      image: `assets/cena_${nextNum}.jpg`,
      narration: '',
      caption: `CENA ${nextNum}`,
      visual_prompt: '',
      motion: 'zoom_in',
      animate: false,
    };
    updateManifest((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setActiveSceneIndex(draftManifest.scenes.length);
  };

  const removeScene = (index: number) => {
    if (!draftManifest || draftManifest.scenes.length <= 1) return;
    updateManifest((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, i) => i !== index),
    }));
    setActiveSceneIndex((prev) => Math.max(0, Math.min(prev, draftManifest.scenes.length - 2)));
  };

  const handleSave = async () => {
    if (!draftManifest) return;
    setSaving(true);
    setError(null);
    setSaveNotice(null);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manifest: draftManifest,
          decisionsMarkdown: draftDecisions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao salvar alterações.');
        return;
      }
      const updated = data.project as ProjectDetail;
      setProject(updated);
      setDraftManifest(structuredClone(updated.manifest));
      setDraftDecisions(updated.decisionsMarkdown || '');
      setDirty(false);
      setSaveNotice('Alterações salvas em disco e revalidadas.');
      onUpdated();
    } catch {
      setError('Falha ao conectar com o servidor local.');
    } finally {
      setSaving(false);
    }
  };

  const copyJson = (key: string, payload: Record<string, unknown>) => {
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setCopiedPayload(key);
    window.setTimeout(() => setCopiedPayload(null), 1800);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-64 bg-slate-200/70 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-[560px] bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="lg:col-span-7 h-[560px] bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-slate-900">{error}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          Voltar para projetos
        </button>
      </div>
    );
  }

  if (!project || !draftManifest) return null;

  const stateMeta = publishStateInfo(project.publishState);
  const currentSceneDraft = draftManifest.scenes[activeSceneIndex];

  // Live preview scenes merged with unsaved text edits
  const previewScenes = draftManifest.scenes.map((scene, idx) => {
    const existing = project.resolvedScenes[idx];
    const words = (scene.narration || '').trim().split(/\s+/).filter(Boolean).length;
    const est = typeof scene.duration === 'number' && scene.duration > 0 ? scene.duration : Math.max(2.2, Math.round((words / 2.55 + 0.6) * 10) / 10);
    return {
      ...scene,
      index: idx,
      imageUrl: existing && existing.image === scene.image ? existing.imageUrl : null,
      animatedUrl: existing && existing.image === scene.image ? existing.animatedUrl : null,
      mediaExists: existing ? existing.mediaExists : false,
      estimatedSeconds: est,
    };
  });

  return (
    <div className="space-y-5">
      {/* Project Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Projetos
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-slate-500 truncate">{project.slug}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-snug text-balance">
            {draftManifest.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className={`font-semibold ${stateMeta.colorClass}`}>{stateMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel(project.category)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.aspect}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {draftManifest.scenes.length} cenas ({formatDuration(project.estimatedDurationSec)})
            </span>
            <span aria-hidden="true">·</span>
            <span className={project.validation.validStrict ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
              {project.validation.validStrict
                ? 'Válido (--strict)'
                : `${project.validation.errors.length} erro(s) --strict`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {project.youtubeUpload?.url && (
            <a
              href={project.youtubeUpload.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              YouTube
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {project.facebookUpload?.url && (
            <a
              href={project.facebookUpload.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Facebook
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{saveNotice}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
          <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Preview Stage */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <VideoPreviewStage
            title={draftManifest.title}
            aspect={draftManifest.aspect === '16:9' ? '16:9' : '9:16'}
            scenes={previewScenes}
            activeSceneIndex={activeSceneIndex}
            onSelectScene={setActiveSceneIndex}
          />
        </div>

        {/* Right: Structured Studio Tabs */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center gap-1 px-4 pt-3 border-b border-slate-200 overflow-x-auto">
            {(
              [
                { id: 'scenes', label: 'Roteiro e Cenas' },
                { id: 'qa', label: 'QA Visual' },
                { id: 'metadata', label: 'Motion, Áudio e YouTube' },
                { id: 'decisions', label: 'Pesquisa e Decisões' },
                {
                  id: 'validation',
                  label: `Validação (${project.validation.errors.length + project.validation.warnings.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-rose-600 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {activeTab === 'scenes' && currentSceneDraft && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Cena {activeSceneIndex + 1} de {draftManifest.scenes.length}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edite narração, legenda curta e direção visual da cena selecionada no storyboard.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={addScene}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nova cena
                    </button>
                    {draftManifest.scenes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeScene(activeSceneIndex)}
                        title="Remover cena atual"
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Legenda curta (caption)</label>
                    <input
                      type="text"
                      value={currentSceneDraft.caption || ''}
                      onChange={(e) => updateScene(activeSceneIndex, { caption: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">Arquivo de imagem / vídeo</label>
                      <button
                        type="button"
                        onClick={() => setAssetPickerOpen((v) => !v)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <Images className="w-3 h-3" />
                        {assetPickerOpen ? 'Fechar biblioteca' : 'Escolher da biblioteca'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={currentSceneDraft.image || currentSceneDraft.video || ''}
                      onChange={(e) => updateScene(activeSceneIndex, { image: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                    />
                  </div>
                </div>

                {assetPickerOpen && assetLibrary && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        Reaproveitar imagem compatível ({project.category === 'roblox' ? 'Roblox 3D' : 'Cinematográfico / Archive'})
                      </p>
                      <input
                        type="search"
                        value={assetPickerQuery}
                        onChange={(e) => setAssetPickerQuery(e.target.value)}
                        placeholder="Filtrar por tema..."
                        className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 outline-none focus:border-rose-500"
                      />
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                      {assetLibrary.items
                        .filter((item) => {
                          if (item.kind !== 'image' || !item.publicUrl) return false;
                          if (project.category === 'roblox' && item.style === 'papercraft') return false;
                          if (project.category === 'curiosidade' && (item.style === 'roblox' || item.style === 'papercraft')) {
                            return false;
                          }
                          const q = assetPickerQuery.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            item.path.toLowerCase().includes(q) ||
                            item.description.toLowerCase().includes(q) ||
                            item.tags.some((t) => t.toLowerCase().includes(q))
                          );
                        })
                        .slice(0, 24)
                        .map((item) => (
                          <button
                            key={item.path}
                            type="button"
                            onClick={() => {
                              updateScene(activeSceneIndex, { image: item.path });
                              setAssetPickerOpen(false);
                            }}
                            title={item.path}
                            className="group relative aspect-[16/10] rounded-md overflow-hidden border border-slate-200 hover:border-rose-500 cursor-pointer"
                          >
                            <img
                              src={item.publicUrl || ''}
                              alt={item.description}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[10px] font-mono text-white truncate">
                              {item.path.split('/').pop()}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">Narração falada (PT-BR)</label>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {(currentSceneDraft.narration || '').trim().split(/\s+/).filter(Boolean).length} palavras · ~
                      {previewScenes[activeSceneIndex]?.estimatedSeconds.toFixed(1)}s
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={currentSceneDraft.narration || ''}
                    onChange={(e) => updateScene(activeSceneIndex, { narration: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 leading-relaxed outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                  {/\broblox\b/i.test(currentSceneDraft.narration || '') && (
                    <p className="text-xs text-rose-700 mt-1">
                      Atenção: a regra fixa do canal proíbe pronunciar a palavra "Roblox" na narração.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Movimento de câmera (Ken Burns)</label>
                    <select
                      value={currentSceneDraft.motion || 'zoom_in'}
                      onChange={(e) => updateScene(activeSceneIndex, { motion: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      {MOTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end pb-1.5">
                    <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(currentSceneDraft.animate)}
                        onChange={(e) => updateScene(activeSceneIndex, { animate: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                      />
                      <span>Animar cena via HF ZeroGPU (`animate: true`)</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Prompt visual (geração de imagem)</label>
                  <textarea
                    rows={4}
                    value={currentSceneDraft.visual_prompt || ''}
                    onChange={(e) => updateScene(activeSceneIndex, { visual_prompt: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-800 leading-relaxed outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Prompt de movimento (`motion_prompt`)</label>
                  <textarea
                    rows={2}
                    value={currentSceneDraft.motion_prompt || ''}
                    onChange={(e) => updateScene(activeSceneIndex, { motion_prompt: e.target.value })}
                    placeholder="Opcional: usado por scripts/animate_scenes.py quando animate=true"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-800 leading-relaxed outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                </div>
              </div>
            )}

            {activeTab === 'qa' && (
              <VisualQaPanel
                slug={project.slug}
                scenes={previewScenes}
                errors={project.validation.errors}
                warnings={project.validation.warnings}
                visualRuleLabel={project.validation.visualRuleLabel}
                onJumpToScene={(idx) => {
                  setActiveSceneIndex(idx);
                  setActiveTab('scenes');
                }}
              />
            )}

            {activeTab === 'metadata' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Título interno do projeto</label>
                    <input
                      type="text"
                      value={draftManifest.title || ''}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status na fila</label>
                    <select
                      value={draftManifest.status || 'draft'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, status: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="ready">ready</option>
                      <option value="draft">draft</option>
                      <option value="archived">archived</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Proporção</label>
                    <select
                      value={draftManifest.aspect || '9:16'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, aspect: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="9:16">9:16</option>
                      <option value="16:9">16:9</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Voz TTS (edge-tts)</label>
                    <input
                      type="text"
                      value={draftManifest.voice || 'pt-BR-AntonioNeural'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, voice: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pitch</label>
                    <input
                      type="text"
                      value={draftManifest.voice_pitch || '+6Hz'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, voice_pitch: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Estilo de legenda (.ass)</label>
                    <select
                      value={draftManifest.caption_style || 'word_highlight'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, caption_style: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="word_highlight">Destaque palavra por palavra</option>
                      <option value="static">Bloco estático (clássico)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preset visual da legenda</label>
                    <select
                      value={draftManifest.caption_preset || ''}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, caption_preset: e.target.value || undefined }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="">Automático pelo nicho</option>
                      <option value="roblox">Roblox 3D</option>
                      <option value="cinematic">Cinematográfico (Sombrio)</option>
                      <option value="papercraft">Papercraft (Legado)</option>
                      <option value="vox">Vox Editorial</option>
                      <option value="default">Padrão</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Transição entre cenas</label>
                    <select
                      value={draftManifest.transition || 'none'}
                      onChange={(e) => updateManifest((prev) => ({ ...prev, transition: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="none">none (corte seco)</option>
                      <option value="smoothleft">smoothleft</option>
                      <option value="smoothright">smoothright</option>
                      <option value="fade">fade</option>
                      <option value="dissolve">dissolve</option>
                      <option value="wipeleft">wipeleft</option>
                      <option value="wiperight">wiperight</option>
                      <option value="circleopen">circleopen</option>
                    </select>
                  </div>
                </div>

                {/* Audio & Transition Timing Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Duração da transição (s)
                    </label>
                    <input
                      type="number"
                      step="0.02"
                      min="0.1"
                      max="0.8"
                      value={draftManifest.transition_duration ?? 0.22}
                      onChange={(e) =>
                        updateManifest((prev) => ({
                          ...prev,
                          transition_duration: Number(e.target.value) || 0.22,
                        }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trilha de fundo (BGM)</label>
                    <select
                      value={draftManifest.bgm || ''}
                      onChange={(e) =>
                        updateManifest((prev) => ({
                          ...prev,
                          bgm: e.target.value || undefined,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="">Sem BGM</option>
                      {(assetLibrary?.bgmFiles || []).map((bgm) => (
                        <option key={bgm.path} value={bgm.path}>
                          {bgm.path.replace(/^assets\/bgm\//, '')}
                        </option>
                      ))}
                      {draftManifest.bgm &&
                        !(assetLibrary?.bgmFiles || []).some((b) => b.path === draftManifest.bgm) && (
                          <option value={draftManifest.bgm}>{draftManifest.bgm}</option>
                        )}
                    </select>
                    {draftManifest.bgm && draftManifest.bgm.startsWith('assets/') && (
                      <audio
                        controls
                        preload="none"
                        src={`/media/assets/${draftManifest.bgm.slice('assets/'.length)}`}
                        className="w-full h-8 mt-2"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">SFX de transição</label>
                    <select
                      value={draftManifest.transition_sfx || ''}
                      onChange={(e) =>
                        updateManifest((prev) => ({
                          ...prev,
                          transition_sfx: e.target.value || undefined,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
                    >
                      <option value="">Sem SFX</option>
                      {(assetLibrary?.sfxFiles || []).map((sfx) => (
                        <option key={sfx.path} value={sfx.path}>
                          {sfx.path.replace(/^assets\/sfx\//, '')}
                        </option>
                      ))}
                      {draftManifest.transition_sfx &&
                        !(assetLibrary?.sfxFiles || []).some((s) => s.path === draftManifest.transition_sfx) && (
                          <option value={draftManifest.transition_sfx}>{draftManifest.transition_sfx}</option>
                        )}
                    </select>
                    {draftManifest.transition_sfx && draftManifest.transition_sfx.startsWith('assets/') && (
                      <audio
                        controls
                        preload="none"
                        src={`/media/assets/${draftManifest.transition_sfx.slice('assets/'.length)}`}
                        className="w-full h-8 mt-2"
                      />
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">Metadados YouTube e Facebook</h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Título YouTube (máx. 100 caracteres)</label>
                    <input
                      type="text"
                      maxLength={100}
                      value={draftManifest.youtube?.title || ''}
                      onChange={(e) =>
                        updateManifest((prev) => ({
                          ...prev,
                          youtube: { ...(prev.youtube || {}), title: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Descrição e CTA</label>
                    <textarea
                      rows={4}
                      value={draftManifest.youtube?.description || ''}
                      onChange={(e) =>
                        updateManifest((prev) => ({
                          ...prev,
                          youtube: { ...(prev.youtube || {}), description: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tags (separadas por vírgula)</label>
                      <input
                        type="text"
                        value={(draftManifest.youtube?.tags || []).join(', ')}
                        onChange={(e) =>
                          updateManifest((prev) => ({
                            ...prev,
                            youtube: {
                              ...(prev.youtube || {}),
                              tags: e.target.value
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Categoria YT (`category_id`)</label>
                      <input
                        type="text"
                        value={draftManifest.youtube?.category_id || '20'}
                        onChange={(e) =>
                          updateManifest((prev) => ({
                            ...prev,
                            youtube: { ...(prev.youtube || {}), category_id: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draftManifest.youtube?.made_for_kids)}
                        onChange={(e) =>
                          updateManifest((prev) => ({
                            ...prev,
                            youtube: { ...(prev.youtube || {}), made_for_kids: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 rounded border-slate-300 text-rose-600"
                      />
                      <span>Conteúdo para crianças (`made_for_kids`)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draftManifest.youtube?.contains_synthetic_media)}
                        onChange={(e) =>
                          updateManifest((prev) => ({
                            ...prev,
                            youtube: { ...(prev.youtube || {}), contains_synthetic_media: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 rounded border-slate-300 text-rose-600"
                      />
                      <span>Mídia sintética realista (`contains_synthetic_media`)</span>
                    </label>
                  </div>
                </div>

                {/* Real Upload History Records */}
                {(project.youtubeUpload || project.facebookUpload) && (
                  <div className="pt-4 border-t border-slate-200 space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">Registros de publicação</h3>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {project.youtubeUpload && (
                        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">YouTube</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="font-mono text-slate-600">{project.youtubeUpload.video_id}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="text-slate-500">
                              {project.youtubeUpload.publish_at
                                ? `Agendado: ${formatDateBrt(project.youtubeUpload.publish_at)}`
                                : `Enviado: ${formatDateBrt(project.youtubeUpload.uploaded_at)}`}
                            </span>
                          </div>
                          {project.youtubeUpload.url && (
                            <a
                              href={project.youtubeUpload.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-rose-600 hover:text-rose-700 font-medium inline-flex items-center gap-1"
                            >
                              Abrir vídeo <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                      {project.facebookUpload && (
                        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">Facebook ({project.facebookUpload.kind || 'reel'})</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="font-mono text-slate-600">{project.facebookUpload.video_id}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="text-slate-500">
                              {project.facebookUpload.publish_at
                                ? `Agendado: ${formatDateBrt(project.facebookUpload.publish_at)}`
                                : `Enviado: ${formatDateBrt(project.facebookUpload.uploaded_at)}`}
                            </span>
                          </div>
                          {project.facebookUpload.url && (
                            <a
                              href={project.facebookUpload.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-rose-600 hover:text-rose-700 font-medium inline-flex items-center gap-1"
                            >
                              Abrir Reel <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'decisions' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">decisions.md</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pesquisa de tendências, pontuação de ganchos (`ganchos-shorts`), CTA e direção visual.
                    </p>
                  </div>
                </div>
                <textarea
                  rows={18}
                  value={draftDecisions}
                  onChange={(e) => {
                    setDraftDecisions(e.target.value);
                    setDirty(true);
                    setSaveNotice(null);
                  }}
                  placeholder="Nenhuma anotação em decisions.md ainda."
                  className="w-full px-3.5 py-3 text-xs font-mono leading-relaxed border border-slate-300 rounded-lg text-slate-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>
            )}

            {activeTab === 'validation' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">Validação --strict</p>
                    <p className={`text-sm font-semibold mt-0.5 ${project.validation.validStrict ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {project.validation.validStrict ? 'Aprovado' : 'Bloqueado'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Mídia em disco</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                      {project.validation.mediaPresentCount}/{project.validation.mediaTotalCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Duração estimada</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                      {formatDuration(project.validation.estimatedDurationSec)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Regra visual</p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{project.validation.visualRuleLabel}</p>
                  </div>
                </div>

                {project.validation.errors.length === 0 && project.validation.warnings.length === 0 ? (
                  <div className="flex items-center gap-2.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Manifesto válido em modo --strict sem erros ou avisos.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {project.validation.errors.map((issue, i) => (
                      <div
                        key={`err-${i}`}
                        className="flex items-start gap-2.5 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5"
                      >
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-mono font-semibold mr-2">{issue.code}</span>
                          <span>{issue.message}</span>
                        </div>
                      </div>
                    ))}
                    {project.validation.warnings.map((issue, i) => (
                      <div
                        key={`warn-${i}`}
                        className="flex items-start gap-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-mono font-semibold mr-2">{issue.code}</span>
                          <span>{issue.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dry-Run Payloads */}
                <div className="grid grid-cols-1 gap-4 pt-2">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-xs font-semibold text-slate-700">Payload YouTube Data API v3 (`--dry-run`)</h3>
                      <button
                        type="button"
                        onClick={() => copyJson('yt', project.dryRunYoutube)}
                        className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedPayload === 'yt' ? 'Copiado' : 'Copiar JSON'}
                      </button>
                    </div>
                    <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-56">
                      {JSON.stringify(project.dryRunYoutube, null, 2)}
                    </pre>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-xs font-semibold text-slate-700">Payload Meta Graph API v21.0 (`--dry-run`)</h3>
                      <button
                        type="button"
                        onClick={() => copyJson('fb', project.dryRunFacebook)}
                        className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedPayload === 'fb' ? 'Copiado' : 'Copiar JSON'}
                      </button>
                    </div>
                    <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-48">
                      {JSON.stringify(project.dryRunFacebook, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
