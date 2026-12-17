import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Music2,
  RefreshCw,
  Search,
  Volume2,
} from 'lucide-react';
import type { ArchiveSearchItem, AssetLibraryPayload } from '../types.ts';

type LibraryMode = 'local' | 'archive';
type StyleFilter = 'all' | 'bgm' | 'sfx' | 'roblox' | 'cinematic' | 'papercraft' | 'archive';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function styleLabel(style: string): string {
  if (style === 'roblox') return 'Roblox 3D';
  if (style === 'cinematic') return 'Cinematográfico';
  if (style === 'papercraft') return 'Papercraft (Legado)';
  if (style === 'bgm') return 'Trilha BGM';
  if (style === 'sfx') return 'SFX Transição';
  if (style === 'archive') return 'Archive.org';
  return 'Compartilhado';
}

const ARCHIVE_PRESETS = [
  { label: 'Mapas antigos', query: 'vintage world map', media: 'image' as const },
  { label: 'Vulcões e natureza', query: 'volcano crater aerial', media: 'image' as const },
  { label: 'Oceano profundo', query: 'ocean waves vintage illustration', media: 'image' as const },
  { label: 'Texturas papel', query: 'old paper texture parchment', media: 'image' as const },
  { label: 'Áudio ambiente', query: 'ambient dark drone', media: 'audio' as const },
];

export function AssetsView() {
  const [mode, setMode] = useState<LibraryMode>('local');
  const [catalog, setCatalog] = useState<AssetLibraryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<StyleFilter>('all');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  // Archive.org search state
  const [archiveQuery, setArchiveQuery] = useState('vintage world map');
  const [archiveMedia, setArchiveMedia] = useState<'image' | 'audio' | 'movies' | 'all'>('image');
  const [archiveResults, setArchiveResults] = useState<ArchiveSearchItem[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/assets/library');
      if (!res.ok) throw new Error('Não foi possível carregar o catálogo de assets.');
      const data = (await res.json()) as AssetLibraryPayload;
      setCatalog(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar biblioteca.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleReindex = async () => {
    setReindexing(true);
    setError(null);
    try {
      const res = await fetch('/api/assets/reindex', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao reindexar biblioteca.');
      setCatalog(data as AssetLibraryPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao reindexar.');
    } finally {
      setReindexing(false);
    }
  };

  const runArchiveSearch = async (queryText: string, mediaType: 'image' | 'audio' | 'movies' | 'all') => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setArchiveLoading(true);
    setArchiveError(null);
    setDownloadedNotice(null);
    try {
      const params = new URLSearchParams({ q: trimmed, media: mediaType, limit: '12' });
      const res = await fetch(`/api/assets/archive-search?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha na busca do Archive.org.');
      setArchiveResults(data.items || []);
    } catch (err) {
      setArchiveError(err instanceof Error ? err.message : 'Erro ao consultar o Archive.org.');
    } finally {
      setArchiveLoading(false);
    }
  };

  const handleArchiveSubmit = (e: FormEvent) => {
    e.preventDefault();
    runArchiveSearch(archiveQuery, archiveMedia);
  };

  const handleArchiveDownload = async (item: ArchiveSearchItem) => {
    setDownloadingId(item.identifier);
    setArchiveError(null);
    setDownloadedNotice(null);
    try {
      const res = await fetch('/api/assets/archive-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: item.identifier,
          mediatype: item.mediatype === 'audio' ? 'audio' : 'image',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao baixar asset.');
      if (data.catalog) {
        setCatalog(data.catalog as AssetLibraryPayload);
      }
      setDownloadedNotice(`Salvo em ${data.item?.path || 'assets/library/archive/'} e indexado na biblioteca local.`);
    } catch (err) {
      setArchiveError(err instanceof Error ? err.message : 'Erro ao baixar mídia do Archive.org.');
    } finally {
      setDownloadingId(null);
    }
  };

  const copyAssetPath = (relPath: string) => {
    navigator.clipboard?.writeText(relPath);
    setCopiedPath(relPath);
    window.setTimeout(() => setCopiedPath(null), 1800);
  };

  const filteredItems = useMemo(() => {
    if (!catalog) return [];
    const q = searchQuery.trim().toLowerCase();
    return catalog.items.filter((item) => {
      if (styleFilter !== 'all' && item.style !== styleFilter) return false;
      if (!q) return true;
      return (
        item.path.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [catalog, searchQuery, styleFilter]);

  if (loading && !catalog) {
    return (
      <div className="space-y-5">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const counts = catalog?.countsByStyle || {};

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-900">Biblioteca de Assets e Áudio Compartilhado</h1>
          <p className="text-xs text-slate-600 mt-1">
            Reaproveite imagens, trilhas BGM, efeitos SFX e mídias livres do Archive.org sem gastar novas gerações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('local')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'local' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Biblioteca Local
            </button>
            <button
              type="button"
              onClick={() => setMode('archive')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'archive' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buscar no Archive.org
            </button>
          </div>

          <button
            type="button"
            onClick={handleReindex}
            disabled={reindexing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reindexing ? 'animate-spin' : ''}`} />
            {reindexing ? 'Reindexando...' : 'Reindexar'}
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Total indexado</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{catalog?.total ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Em assets/ e projects/*/assets</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Áudio compartilhado</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1">
            {(counts.bgm || 0) + (counts.sfx || 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {counts.bgm || 0} BGM · {counts.sfx || 0} SFX
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Acervo Roblox 3D</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{counts.roblox || 0}</p>
          <p className="text-xs text-slate-500 mt-1">Estética 3D blocky</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">Acervo Curiosidades e Archive</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {(counts.cinematic || 0) + (counts.archive || 0) + (counts.papercraft || 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {counts.cinematic || 0} Cinematográfico · {counts.archive || 0} Archive · {counts.papercraft || 0} Legado
          </p>
        </div>
      </section>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800">{error}</div>
      )}

      {mode === 'local' ? (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por tag, cena, projeto ou áudio..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: `Todos (${counts.all || 0})` },
                  { id: 'bgm', label: `BGM (${counts.bgm || 0})` },
                  { id: 'sfx', label: `SFX (${counts.sfx || 0})` },
                  { id: 'roblox', label: `Roblox (${counts.roblox || 0})` },
                  { id: 'cinematic', label: `Cinematográfico (${counts.cinematic || 0})` },
                  { id: 'papercraft', label: `Legado (${counts.papercraft || 0})` },
                  { id: 'archive', label: `Archive (${counts.archive || 0})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStyleFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    styleFilter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">Nenhum asset encontrado com esse filtro.</p>
              <p className="text-xs text-slate-500 mt-1">
                Limpe a busca ou pesquise mídias livres de domínio público na aba Archive.org.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.slice(0, 60).map((item) => {
                const isCopied = copiedPath === item.path;
                return (
                  <article
                    key={item.path}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                  >
                    {item.kind === 'audio' ? (
                      <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-slate-800 min-w-0">
                            {item.style === 'sfx' ? (
                              <Volume2 className="w-4 h-4 text-rose-600 shrink-0" />
                            ) : (
                              <Music2 className="w-4 h-4 text-slate-700 shrink-0" />
                            )}
                            <span className="text-xs font-semibold truncate">{styleLabel(item.style)}</span>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                            {formatBytes(item.bytes)}
                          </span>
                        </div>
                        {item.publicUrl ? (
                          <audio controls preload="none" src={item.publicUrl} className="w-full h-9" />
                        ) : null}
                      </div>
                    ) : (
                      <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                        {item.publicUrl && item.kind === 'image' ? (
                          <img
                            src={item.publicUrl}
                            alt={item.description}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                            {item.kind === 'video' ? (
                              <Film className="w-6 h-6 mb-1" />
                            ) : (
                              <ImageIcon className="w-6 h-6 mb-1" />
                            )}
                            <span className="text-xs font-mono">{item.kind}</span>
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        <div className="absolute bottom-2 inset-x-3 flex items-center justify-between text-[11px] text-white/95 font-mono tabular-nums">
                          <span>{styleLabel(item.style)}</span>
                          <span>{formatBytes(item.bytes)}</span>
                        </div>
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col">
                      <p className="text-xs text-slate-500 truncate">
                        <span className="font-mono text-slate-700">{item.source}</span>
                      </p>
                      <p className="mt-1 text-xs text-slate-700 line-clamp-2 leading-relaxed">{item.description}</p>
                      <p className="mt-1.5 text-[11px] font-mono text-slate-400 truncate">{item.path}</p>

                      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 truncate">
                          {item.tags.slice(0, 3).join(' · ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyAssetPath(item.path)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-rose-600 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCopied ? 'Copiado' : 'Copiar caminho'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filteredItems.length > 60 && (
            <p className="text-xs text-slate-500 text-center font-mono tabular-nums">
              Exibindo 60 de {filteredItems.length} itens. Use a busca acima para filtrar resultados específicos.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Archive.org Search Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <form onSubmit={handleArchiveSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={archiveQuery}
                  onChange={(e) => setArchiveQuery(e.target.value)}
                  placeholder="Termo em inglês (ex.: vintage ocean map, volcano, ambient sound)..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>
              <select
                value={archiveMedia}
                onChange={(e) => setArchiveMedia(e.target.value as 'image' | 'audio' | 'movies' | 'all')}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
              >
                <option value="image">Imagens</option>
                <option value="audio">Áudios</option>
                <option value="movies">Vídeos</option>
                <option value="all">Todos</option>
              </select>
              <button
                type="submit"
                disabled={archiveLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {archiveLoading ? 'Buscando...' : 'Buscar no Archive.org'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Sugestões rápidas:</span>
              {ARCHIVE_PRESETS.map((preset) => (
                <button
                  key={preset.query}
                  type="button"
                  onClick={() => {
                    setArchiveQuery(preset.query);
                    setArchiveMedia(preset.media);
                    runArchiveSearch(preset.query, preset.media);
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {downloadedNotice && (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                {downloadedNotice}
              </div>
            )}
            {archiveError && (
              <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                {archiveError}
              </div>
            )}
          </section>

          {archiveLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : archiveResults.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">Busque acervos gratuitos no Internet Archive</p>
              <p className="text-xs text-slate-500 mt-1">
                Clique em uma sugestão rápida ou digite um termo acima para encontrar imagens e áudios de domínio público.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {archiveResults.map((item) => {
                const isDownloading = downloadingId === item.identifier;
                return (
                  <article
                    key={item.identifier}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                      <img
                        src={item.thumb_url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute bottom-2 inset-x-3 flex items-center justify-between text-[11px] text-white/95 font-mono tabular-nums">
                        <span>{item.mediatype || 'media'}</span>
                        <span>{item.year || 's/d'}</span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <h2 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">{item.title}</h2>
                      <p className="mt-1 text-[11px] font-mono text-slate-400 truncate">{item.identifier}</p>

                      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <a
                          href={item.details_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                        >
                          Archive.org
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleArchiveDownload(item)}
                          disabled={isDownloading}
                          className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isDownloading ? 'Baixando...' : 'Baixar para biblioteca'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
