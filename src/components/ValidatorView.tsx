import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import type { ProjectSummary } from '../types.ts';
import { formatDuration } from '../lib/format.ts';

interface ValidatorViewProps {
  onOpenProject: (slug: string) => void;
}

interface BatchValidationResponse {
  totalProjects: number;
  passedCount: number;
  failedCount: number;
  totalErrors: number;
  totalWarnings: number;
  results: ProjectSummary[];
}

export function ValidatorView({ onOpenProject }: ValidatorViewProps) {
  const [report, setReport] = useState<BatchValidationResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const runAudit = () => {
    setLoading(true);
    fetch('/api/validate-all')
      .then((r) => r.json())
      .then((data) => setReport(data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runAudit();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Auditoria em lote (--strict)</h1>
          <p className="text-sm text-slate-600 mt-1">
            Verifica integridade de mídia, isolamento dos 2 canais (Roblox 3D vs Curiosidades Cinematográfico), proibição de falar "Roblox" e metadados de upload.
          </p>
        </div>
        <button
          type="button"
          onClick={runAudit}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Reexecutar auditoria
        </button>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-xl p-5">
            <div>
              <p className="text-xs text-slate-500">Projetos auditados</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{report.totalProjects}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Aprovados (--strict)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{report.passedCount}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Com erros bloqueantes</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1">{report.failedCount}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Avisos não bloqueantes</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">{report.totalWarnings}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                    <th className="py-2.5 px-4 font-medium">Slug / Projeto</th>
                    <th className="py-2.5 px-4 font-medium">Proporção</th>
                    <th className="py-2.5 px-4 font-medium">Regra Visual</th>
                    <th className="py-2.5 px-4 font-medium text-right">Mídia</th>
                    <th className="py-2.5 px-4 font-medium text-right">Duração</th>
                    <th className="py-2.5 px-4 font-medium text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {report.results.map((item) => (
                    <tr
                      key={item.slug}
                      onClick={() => onOpenProject(item.slug)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4">
                        <p className="font-mono font-medium text-slate-900">{item.slug}</p>
                        <p className="text-slate-500 truncate max-w-md">{item.title}</p>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-700 whitespace-nowrap">{item.aspect}</td>
                      <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                        {item.validation.visualRuleLabel}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                        {item.validation.mediaPresentCount}/{item.validation.mediaTotalCount}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                        {formatDuration(item.validation.estimatedDurationSec)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {item.validation.validStrict ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Válido
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <XCircle className="w-3.5 h-3.5" />
                            {item.validation.errors.length} erro(s)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
