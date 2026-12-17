import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AspectRatio, ProjectDetail } from '../types.ts';

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project: ProjectDetail) => void;
}

export function NewProjectModal({ open, onClose, onCreated }: NewProjectModalProps) {
  const [category, setCategory] = useState<'roblox' | 'curiosidade' | 'longo'>('roblox');
  const [slugTail, setSlugTail] = useState('');
  const [title, setTitle] = useState('');
  const [hook, setHook] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const prefix = category === 'roblox' ? 'roblox-' : category === 'curiosidade' ? 'curiosidade-' : 'especial-';
  const aspect: AspectRatio = category === 'longo' ? '16:9' : '9:16';

  const normalizedTail = slugTail
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const fullSlug = normalizedTail ? `${prefix}${normalizedTail}` : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullSlug) {
      setError('Informe um nome curto para gerar o slug da pasta.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: fullSlug,
          title: title.trim() || fullSlug,
          channel: category === 'curiosidade' ? 'curiosidades' : 'roblox',
          category,
          aspect,
          hook: hook.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível criar o projeto.');
        return;
      }
      setSlugTail('');
      setTitle('');
      setHook('');
      onCreated(data.project);
    } catch {
      setError('Falha de conexão com o servidor local.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="new-project-title" className="text-base font-semibold text-slate-900">
            Novo projeto no estúdio
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Canal e estética visual</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'roblox', label: 'Canal 1 · Roblox' },
                  { id: 'curiosidade', label: 'Canal 2 · Curiosidade' },
                  { id: 'longo', label: 'Canal 1 · Longo 16:9' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    category === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {category === 'curiosidade'
                ? 'Canal 2 (Curiosidades): aplica estética cinematográfica sombria (sem #roblox e sem papercraft).'
                : 'Canal 1 (Roblox): aplica prompts 3D blocky para Shorts 9:16 ou Especiais 16:9 (nunca papercraft).'}
            </p>
          </div>

          <div>
            <label htmlFor="slug-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Identificador da pasta (slug)
            </label>
            <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-rose-500/20 focus-within:border-rose-500">
              <span className="px-3 py-2 text-xs font-mono text-slate-500 bg-slate-50 border-r border-slate-200 select-none">
                {prefix}
              </span>
              <input
                id="slug-input"
                type="text"
                value={slugTail}
                onChange={(e) => setSlugTail(e.target.value)}
                placeholder="ex: porta-que-muda-de-lugar"
                className="flex-1 px-3 py-2 text-sm text-slate-900 outline-none"
                required
              />
            </div>
            {fullSlug && (
              <p className="text-xs text-slate-500 mt-1 font-mono">projects/{fullSlug}/project.json</p>
            )}
          </div>

          <div>
            <label htmlFor="title-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Título do vídeo
            </label>
            <input
              id="title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título principal em PT-BR"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              required
            />
          </div>

          <div>
            <label htmlFor="hook-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gancho inicial (Cena 1 · até 12 palavras)
            </label>
            <textarea
              id="hook-input"
              rows={2}
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Frase forte de abertura que gera lacuna nos primeiros 3 segundos..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
            />
          </div>

          {error && <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Criando...' : 'Criar projeto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
