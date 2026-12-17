import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, FileText, Film, Layers, Plus, X } from 'lucide-react';
import type { GenerateAnglesResponse, GeneratedAnglePlan, ProjectDetail, ReferencesPayload, ReferenceVideo } from '../types.ts';

interface ReferencesViewProps {
  onCreatedProject?: (created: ProjectDetail) => void;
}

function formatViewsCompact(views: number, fallbackLabel: string): string {
  if (!Number.isFinite(views) || views <= 0) return fallbackLabel;
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(2).replace('.', ',')} mi views`;
  }
  if (views >= 1_000) {
    return `${Math.round(views / 1_000)} mil views`;
  }
  return `${views} views`;
}

export function ReferencesView({ onCreatedProject }: ReferencesViewProps) {
  const [payload, setPayload] = useState<ReferencesPayload | null>(null);
  const [activeTab, setActiveTab] = useState<string>('roblox-shorts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 1 Reference -> 3 Angles state
  const [anglesResult, setAnglesResult] = useState<GenerateAnglesResponse | null>(null);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [customTopic, setCustomTopic] = useState('');
  const [generatingAngles, setGeneratingAngles] = useState(false);
  const [anglesError, setAnglesError] = useState<string | null>(null);
  const [copiedAngle, setCopiedAngle] = useState(false);
  const [creatingAngleSlug, setCreatingAngleSlug] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/references')
      .then((res) => {
        if (!res.ok) throw new Error('Não foi possível carregar o catálogo de referências.');
        return res.json();
      })
      .then((data: ReferencesPayload) => {
        setPayload(data);
        if (data.tracks.length > 0) {
          setActiveTab(data.tracks[0].id);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar referências.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleGenerateAngles = async (trackId: string, video: ReferenceVideo, topicOverride = '') => {
    setGeneratingAngles(true);
    setAnglesError(null);
    setActiveAngleIdx(0);
    try {
      const res = await fetch('/api/references/generate-angles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackId,
          videoId: video.id,
          customTopic: topicOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao gerar 3 ângulos.');
      setAnglesResult(data as GenerateAnglesResponse);
    } catch (err) {
      setAnglesError(err instanceof Error ? err.message : 'Erro ao gerar ângulos.');
    } finally {
      setGeneratingAngles(false);
    }
  };

  const handleCopyAngleJson = (angle: GeneratedAnglePlan) => {
    navigator.clipboard?.writeText(JSON.stringify(angle, null, 2));
    setCopiedAngle(true);
    window.setTimeout(() => setCopiedAngle(false), 1800);
  };

  const handleCreateDraftFromAngle = async (angle: GeneratedAnglePlan) => {
    setCreatingAngleSlug(angle.slug);
    setAnglesError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: angle.slug,
          title: angle.title,
          channel: angle.channel,
          category: angle.category,
          aspect: angle.aspect,
          hook: angle.scenes[0]?.narration || '',
          bgm: angle.bgm,
          transition: angle.transition,
          transition_duration: angle.transitionDuration,
          transition_sfx: angle.transitionSfx,
          caption_style: angle.captionStyle,
          caption_preset: angle.captionPreset,
          scenes: angle.scenes,
          decisionsMarkdown: angle.decisionsMarkdown,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível criar rascunho.');
      if (data.project && onCreatedProject) {
        onCreatedProject(data.project as ProjectDetail);
      }
    } catch (err) {
      setAnglesError(err instanceof Error ? err.message : 'Erro ao criar projeto a partir do ângulo.');
    } finally {
      setCreatingAngleSlug(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">
        {error || 'Catálogo de referências não encontrado.'}
      </div>
    );
  }

  const totalVideos = payload.tracks.reduce((acc, track) => acc + track.videos.length, 0);
  const activeTrack = payload.tracks.find((t) => t.id === activeTab) || null;
  const selectedAngle = anglesResult?.angles[activeAngleIdx] || null;

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-900">Processo e Biblioteca de Referências</h1>
          <p className="text-xs text-slate-600 mt-1">
            <span className="font-mono tabular-nums font-semibold text-slate-900">{payload.tracks.length}</span> trilhas
            de formato ·{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-900">{totalVideos}</span> vídeos reais
            catalogados · Atualizado em{' '}
            <span className="font-mono tabular-nums">{payload.updatedAt || '—'}</span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {payload.tracks.map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => {
                setActiveTab(track.id);
                setAnglesResult(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === track.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {track.name} ({track.aspect})
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setActiveTab('process');
              setAnglesResult(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'process'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Processo (6 etapas)
          </button>
        </div>
      </section>

      {activeTab === 'process' ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-200 mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Fluxo Oficial de Referência</h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{payload.processDocPath}</p>
            </div>
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto">
            {payload.processMarkdown || 'Documentação de processo não encontrada.'}
          </pre>
        </section>
      ) : activeTrack ? (
        <>
          {/* Track Technical Parameters Strip */}
          <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-4">
              <p className="text-xs text-slate-500">Estética visual obrigatória</p>
              <p className="text-xs font-semibold text-slate-900 mt-1 leading-snug">{activeTrack.visual_style}</p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Preset de legenda e transição</p>
              <p className="text-xs font-mono font-semibold text-slate-900 mt-1">
                {activeTrack.caption_preset} · {activeTrack.caption_style} · {activeTrack.transition}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Duração e proporção alvo</p>
              <p className="text-xs font-mono font-semibold text-slate-900 mt-1">
                {activeTrack.aspect} · {activeTrack.target_duration}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Especificação operacional</p>
              <p className="text-xs font-mono text-slate-700 mt-1 truncate">{activeTrack.spec_path}</p>
            </div>
          </section>

          {/* 3 Benchmark Video Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {activeTrack.videos.map((video, idx) => (
              <article
                key={video.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <Film className="w-6 h-6 mb-1" />
                      <span className="text-xs font-mono">Sem thumbnail local</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-2.5 inset-x-3.5 flex items-center justify-between text-[11px] text-white/95 font-mono tabular-nums">
                    <span>Ref 0{idx + 1} · {video.duration}</span>
                    <span>{formatViewsCompact(video.views, video.views_label)}</span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 truncate">
                    <span className="font-semibold text-slate-700">{video.channel}</span>
                    {' · '}
                    <span>{video.published_at}</span>
                  </p>

                  <h2 className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {video.title}
                  </h2>

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">Padrão de gancho: </span>
                    {video.hook_pattern}
                  </p>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      disabled={generatingAngles}
                      onClick={() => {
                        setCustomTopic('');
                        handleGenerateAngles(activeTrack.id, video, '');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-rose-600 whitespace-nowrap cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Gerar 3 Ângulos
                    </button>
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                    >
                      YouTube
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {/* 1 Reference -> 3 Angles Interactive Workspace */}
          {anglesResult && selectedAngle && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">
                    Multiplicação 1 Referência → 3 Ângulos · Base:{' '}
                    <span className="font-semibold text-slate-700">{anglesResult.sourceVideo.title}</span>
                  </p>
                  <h2 className="text-base font-bold text-slate-900 mt-1">
                    Grade de Produção ({anglesResult.trackName})
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="Tema próprio opcional (ex.: ilha invisível)..."
                    className="w-56 px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
                  />
                  <button
                    type="button"
                    disabled={generatingAngles}
                    onClick={() => handleGenerateAngles(anglesResult.trackId, anglesResult.sourceVideo, customTopic)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {generatingAngles ? 'Gerando...' : 'Atualizar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnglesResult(null)}
                    aria-label="Fechar painel de ângulos"
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {anglesError && (
                <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                  {anglesError}
                </div>
              )}

              {/* Segmented Angle Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {anglesResult.angles.map((angle, idx) => (
                  <button
                    key={angle.slug}
                    type="button"
                    onClick={() => setActiveAngleIdx(idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeAngleIdx === idx ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {angle.angleName}
                  </button>
                ))}
              </div>

              {/* Selected Angle Overview */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">{selectedAngle.title}</h3>
                  <p className="text-xs text-slate-600">{selectedAngle.angleStrategy}</p>
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {selectedAngle.slug} · {selectedAngle.aspect} · ~{selectedAngle.estimatedDurationSec.toFixed(1)}s ·{' '}
                    {selectedAngle.transition} + {selectedAngle.transitionSfx.split('/').pop()} ·{' '}
                    {selectedAngle.bgm.split('/').pop()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyAngleJson(selectedAngle)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {copiedAngle ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedAngle ? 'Copiado' : 'Copiar roteiro JSON'}
                  </button>
                  <button
                    type="button"
                    disabled={creatingAngleSlug === selectedAngle.slug}
                    onClick={() => handleCreateDraftFromAngle(selectedAngle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {creatingAngleSlug === selectedAngle.slug ? 'Criando...' : 'Criar rascunho no estúdio'}
                  </button>
                </div>
              </div>

              {/* Scene-by-Scene Production Table (Time, Narration, Caption, Motion) */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold whitespace-nowrap">Cena</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">Tempo</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">Legenda</th>
                      <th className="py-2 px-3 font-semibold">Narração (PT-BR)</th>
                      <th className="py-2 pl-3 font-semibold whitespace-nowrap">Motion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedAngle.scenes.map((scene, sIdx) => (
                      <tr key={sIdx} className="hover:bg-slate-50/70 align-top">
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {String(sIdx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          ~{scene.estimatedSeconds.toFixed(1)}s
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                          {scene.caption}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 leading-relaxed">{scene.narration}</td>
                        <td className="py-2.5 pl-3 font-mono text-slate-600 whitespace-nowrap">
                          {scene.motion}
                          {scene.animate ? ' · animar' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Operational Spec Viewer */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="pb-4 border-b border-slate-200 mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Spec Operacional — {activeTrack.name}
                </h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">{activeTrack.spec_path}</p>
              </div>
              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto">
              {activeTrack.specMarkdown || 'Arquivo spec.md não encontrado para esta trilha.'}
            </pre>
          </section>
        </>
      ) : null}
    </div>
  );
}
