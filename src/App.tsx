import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Film,
  FolderKanban,
  Images,
  Menu,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { ProjectCategory, ProjectDetail, ProjectSummary } from './types.ts';
import { ProjectWorkspace } from './components/ProjectWorkspace.tsx';
import { ScheduleView } from './components/ScheduleView.tsx';
import { ValidatorView } from './components/ValidatorView.tsx';
import { SkillsView } from './components/SkillsView.tsx';
import { ReferencesView } from './components/ReferencesView.tsx';
import { AssetsView } from './components/AssetsView.tsx';
import { NewProjectModal } from './components/NewProjectModal.tsx';
import { categoryLabel, formatDateBrt, formatDuration, publishStateInfo } from './lib/format.ts';

type NavSection = 'projects' | 'assets' | 'references' | 'schedule' | 'validator' | 'skills';
type QuickFilter = 'all' | 'roblox' | 'curiosidade' | 'longo' | 'ready_queue' | 'scheduled' | 'published';

export default function App() {
  const [section, setSection] = useState<NavSection>('projects');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<QuickFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error('Não foi possível listar os projetos do repositório.');
      const data = await res.json();
      setProjects(data.projects || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const stats = useMemo(() => {
    const total = projects.length;
    const published = projects.filter((p) => p.publishState === 'published').length;
    const scheduled = projects.filter((p) => p.publishState === 'scheduled').length;
    const readyQueue = projects.filter((p) => p.publishState === 'ready_queue').length;
    const strictPassed = projects.filter((p) => p.validation.validStrict).length;
    return { total, published, scheduled, readyQueue, strictPassed };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'roblox' && p.category !== 'roblox') return false;
      if (filter === 'curiosidade' && p.category !== 'curiosidade' && p.category !== 'papercraft') return false;
      if (filter === 'longo' && p.aspect !== '16:9' && p.category !== 'longo') return false;
      if (filter === 'ready_queue' && p.publishState !== 'ready_queue') return false;
      if (filter === 'scheduled' && p.publishState !== 'scheduled') return false;
      if (filter === 'published' && p.publishState !== 'published') return false;
      if (!q) return true;
      return (
        p.slug.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.formatLabel.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, filter]);

  const openProject = (slug: string) => {
    setSelectedSlug(slug);
    setSection('projects');
    setMobileMenuOpen(false);
  };

  const handleCreated = (created: ProjectDetail) => {
    setModalOpen(false);
    loadProjects();
    setSelectedSlug(created.slug);
    setSection('projects');
  };

  const navItems: { id: NavSection; label: string; icon: typeof FolderKanban }[] = [
    { id: 'projects', label: 'Projetos', icon: FolderKanban },
    { id: 'assets', label: 'Assets', icon: Images },
    { id: 'references', label: 'Referências', icon: BookmarkCheck },
    { id: 'schedule', label: 'Agenda', icon: CalendarClock },
    { id: 'validator', label: 'Validador', icon: CheckSquare },
    { id: 'skills', label: 'Skills e Agentes', icon: BookOpen },
  ];

  const categoryCounts: Record<ProjectCategory | 'all', number> = useMemo(
    () => ({
      all: projects.length,
      roblox: projects.filter((p) => p.category === 'roblox').length,
      curiosidade: projects.filter((p) => p.category === 'curiosidade' || p.category === 'papercraft').length,
      longo: projects.filter((p) => p.aspect === '16:9' || p.category === 'longo').length,
      papercraft: projects.filter((p) => p.category === 'papercraft').length,
      outro: projects.filter((p) => p.category === 'outro').length,
    }),
    [projects],
  );

  const breadcrumbCurrent =
    section === 'projects'
      ? selectedSlug || 'Projetos'
      : section === 'assets'
        ? 'Assets'
        : section === 'references'
          ? 'Referências'
          : section === 'schedule'
            ? 'Agenda'
            : section === 'validator'
              ? 'Validador'
              : 'Skills e Agentes';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          {!logoFailed ? (
            <img
              src="/media/branding/logo-canal.jpg"
              alt="Viral Shorts Studio"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </div>
          )}
          <span className="font-display font-bold text-sm tracking-tight text-slate-900 whitespace-nowrap truncate">
            Viral Shorts Studio
          </span>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  if (item.id !== 'projects') setSelectedSlug(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 px-4 pt-4 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 px-2 mb-2">Coleções</p>
          <div className="space-y-0.5 text-xs">
            {(
              [
                { id: 'all', label: 'Todos os vídeos', count: categoryCounts.all },
                { id: 'roblox', label: 'Roblox · Canal 1', count: categoryCounts.roblox },
                { id: 'curiosidade', label: 'Curiosidades · Canal 2', count: categoryCounts.curiosidade },
                { id: 'longo', label: 'Especiais 16:9', count: categoryCounts.longo },
              ] as const
            ).map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  setSection('projects');
                  setSelectedSlug(null);
                  setFilter(col.id);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
                  section === 'projects' && !selectedSlug && filter === col.id
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{col.label}</span>
                <span className="font-mono tabular-nums text-slate-400">{col.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto p-4 border-t border-slate-100 text-xs text-slate-500">
          <p className="font-medium text-slate-700">2 canais independentes</p>
          <p className="mt-0.5 leading-relaxed">
            Canal 1: Roblox 3D Blocky. Canal 2: Curiosidades (Cinematográfico Sombrio).
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div className="w-64 bg-white h-full border-r border-slate-200 flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <span className="font-display font-bold text-sm text-slate-900">Viral Shorts Studio</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="mt-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      if (item.id !== 'projects') setSelectedSlug(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
          <button
            type="button"
            aria-label="Fechar fundo"
            className="flex-1 bg-slate-950/35"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb left, 1 primary action right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => {
                  setSection('projects');
                  setSelectedSlug(null);
                }}
                className="font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Viral Shorts Studio
              </button>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumbCurrent}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo projeto
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {section === 'projects' && selectedSlug ? (
            <ProjectWorkspace
              slug={selectedSlug}
              onBack={() => setSelectedSlug(null)}
              onUpdated={loadProjects}
            />
          ) : section === 'projects' ? (
            <div className="space-y-6">
              {/* Studio Summary Strip */}
              <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">Projetos no estúdio</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{stats.total}</p>
                  <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    {stats.strictPassed} válidos em --strict
                  </p>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">Publicados (YT / FB)</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{stats.published}</p>
                  <p className="text-xs text-slate-500 mt-1">Com upload.json registrado</p>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">Agendados</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">{stats.scheduled}</p>
                  <p className="text-xs text-slate-500 mt-1">Aguardando horário publishAt</p>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">Fila pronta (ready)</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1">{stats.readyQueue}</p>
                  <p className="text-xs text-slate-500 mt-1">Sem upload.json ainda</p>
                </div>
              </section>

              {/* Toolbar: Search + Segmented Filters */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por título, slug ou formato..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: 'Todos' },
                      { id: 'roblox', label: 'Roblox' },
                      { id: 'curiosidade', label: 'Curiosidades' },
                      { id: 'longo', label: '16:9' },
                      { id: 'published', label: 'Publicados' },
                      { id: 'scheduled', label: 'Agendados' },
                      { id: 'ready_queue', label: 'Fila' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filter === item.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error State */}
              {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">{error}</div>
              )}

              {/* Loading State */}
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="bg-white border border-slate-200 rounded-xl h-72 animate-pulse" />
                  ))}
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="text-sm font-semibold text-slate-900">Nenhum projeto encontrado com este filtro.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Ajuste a busca ou crie um novo projeto pronto para roteiro e validação.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilter('all');
                    }}
                    className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredProjects.map((project) => {
                    const state = publishStateInfo(project.publishState);
                    return (
                      <article
                        key={project.slug}
                        onClick={() => openProject(project.slug)}
                        className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition-colors flex flex-col cursor-pointer"
                      >
                        <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                          {project.coverUrl ? (
                            <img
                              src={project.coverUrl}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400">
                              <Film className="w-6 h-6 mb-1.5" />
                              <span className="text-xs font-mono">Sem capa gerada</span>
                            </div>
                          )}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                          <div className="absolute bottom-2.5 inset-x-3.5 flex items-center justify-between text-[11px] text-white/95 font-mono tabular-nums">
                            <span>
                              {project.aspect} · {project.sceneCount} cenas
                            </span>
                            <span>{formatDuration(project.estimatedDurationSec)}</span>
                          </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className={`font-semibold ${state.colorClass}`}>{state.label}</span>
                            <span aria-hidden="true">·</span>
                            <span>{categoryLabel(project.category)}</span>
                            {!project.validation.validStrict && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-700 font-medium">Requer atenção</span>
                              </>
                            )}
                          </div>

                          <h2 className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-rose-600 transition-colors">
                            {project.title}
                          </h2>

                          <p className="mt-1 text-xs font-mono text-slate-400 truncate">{project.slug}</p>

                          <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span className="font-mono tabular-nums">
                              {project.publishAt
                                ? formatDateBrt(project.publishAt)
                                : project.uploadedAt
                                  ? formatDateBrt(project.uploadedAt)
                                  : project.hasDecisions
                                    ? 'Com pesquisa'
                                    : 'Sem decisions.md'}
                            </span>
                            <span className="font-medium text-slate-700 group-hover:text-rose-600 transition-colors">
                              Abrir estúdio
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : section === 'assets' ? (
            <AssetsView />
          ) : section === 'references' ? (
            <ReferencesView onCreatedProject={handleCreated} />
          ) : section === 'schedule' ? (
            <ScheduleView onOpenProject={openProject} />
          ) : section === 'validator' ? (
            <ValidatorView onOpenProject={openProject} />
          ) : (
            <SkillsView />
          )}
        </main>
      </div>

      <NewProjectModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={handleCreated} />
    </div>
  );
}
