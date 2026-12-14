import { FormEvent, useState } from 'react';
import { AlertTriangle, CheckCircle2, Film, PlusCircle, XCircle } from 'lucide-react';
import type { ResolvedScene, ValidationIssue } from '../types.ts';

interface VisualQaPanelProps {
  slug: string;
  scenes: ResolvedScene[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  visualRuleLabel: string;
  onJumpToScene: (index: number) => void;
}

const RULE_SECTIONS = [
  { value: 'qa', label: 'QA Visual e Revisão' },
  { value: 'visual', label: 'Separação Visual e Prompts' },
  { value: 'narration', label: 'Narração e Legendas' },
  { value: 'assets', label: 'Assets e Reaproveitamento' },
];

export function VisualQaPanel({
  slug,
  scenes,
  errors,
  warnings,
  visualRuleLabel,
  onJumpToScene,
}: VisualQaPanelProps) {
  const [section, setSection] = useState('qa');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleText, setRuleText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmitRule = async (e: FormEvent) => {
    e.preventDefault();
    if (!ruleTitle.trim() || !ruleText.trim()) {
      setFeedback({ type: 'err', text: 'Preencha título e descrição da regra antes de salvar.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/learned-fixes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section,
          title: ruleTitle.trim(),
          rule: `${ruleText.trim()} (ref: ${slug})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao salvar regra.');
      setRuleTitle('');
      setRuleText('');
      setFeedback({ type: 'ok', text: 'Regra gravada em .agents/rules/learned-fixes.md com sucesso.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Erro ao gravar regra.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Contact Sheet Interativo ({scenes.length} cenas)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estética esperada: <span className="font-semibold text-slate-700">{visualRuleLabel}</span> · Clique em qualquer cena para corrigir no editor.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {scenes.filter((s) => s.mediaExists).length}/{scenes.length} mídias ok
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {scenes.map((scene) => {
            const sceneErrors = errors.filter((e) => e.sceneIndex === scene.index);
            const sceneWarnings = warnings.filter((w) => w.sceneIndex === scene.index);
            const hasError = sceneErrors.length > 0 || !scene.mediaExists;
            const hasWarn = !hasError && sceneWarnings.length > 0;

            return (
              <button
                key={scene.index}
                type="button"
                onClick={() => onJumpToScene(scene.index)}
                className={`text-left rounded-lg border overflow-hidden transition-colors cursor-pointer ${
                  hasError
                    ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
                    : hasWarn
                      ? 'border-amber-300 bg-amber-50/40 hover:border-amber-400'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  {scene.imageUrl ? (
                    <img
                      src={scene.imageUrl}
                      alt={scene.caption || `Cena ${scene.index + 1}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <Film className="w-5 h-5 mb-1" />
                      <span className="text-[11px] font-mono">Sem mídia</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-1.5 inset-x-2 flex items-center justify-between text-[10px] font-mono tabular-nums text-white/95">
                    <span>C{String(scene.index + 1).padStart(2, '0')} · {scene.motion || 'zoom_in'}</span>
                    <span>{scene.estimatedSeconds.toFixed(1)}s</span>
                  </div>
                </div>

                <div className="p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-slate-800 truncate">
                      {scene.caption || `Cena ${scene.index + 1}`}
                    </span>
                    {hasError ? (
                      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : hasWarn ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                    {sceneErrors[0]?.message || sceneWarnings[0]?.message || scene.narration}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Learned-Fix Logger */}
      <form onSubmit={handleSubmitRule} className="pt-5 border-t border-slate-200 space-y-3.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Registrar correção em learned-fixes.md</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Encontrou um erro visual, de ritmo ou de enquadramento? Salve como regra permanente para os agentes não repetirem nos próximos vídeos.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria da regra</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900 bg-white outline-none focus:border-rose-500"
            >
              {RULE_SECTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Título curto do aprendizado</label>
            <input
              type="text"
              value={ruleTitle}
              onChange={(e) => setRuleTitle(e.target.value)}
              placeholder="Ex.: Evitar texto desenhado em placas na Cena 1"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Diretriz concreta para futuros vídeos</label>
          <textarea
            rows={2}
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            placeholder="Descreva exatamente o que evitar e qual padrão aplicar em vez disso..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-rose-500"
          />
        </div>

        {feedback && (
          <div
            className={`text-xs rounded-lg px-3 py-2 border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {submitting ? 'Salvando regra...' : 'Adicionar a learned-fixes.md'}
          </button>
        </div>
      </form>
    </div>
  );
}
