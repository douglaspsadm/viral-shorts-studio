import { useEffect, useState } from 'react';
import { Calendar, ExternalLink } from 'lucide-react';
import type { ProjectSummary, ScheduleSlot } from '../types.ts';
import { formatDateBrt, formatDuration, publishStateInfo } from '../lib/format.ts';

interface ScheduleViewProps {
  onOpenProject: (slug: string) => void;
}

interface ScheduleResponse {
  cadence: {
    shorts: string;
    longForm: string;
    dailyApiCap: string;
  };
  slots: ScheduleSlot[];
  projects: ProjectSummary[];
}

export function ScheduleView({ onOpenProject }: ScheduleViewProps) {
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/schedule')
      .then((r) => r.json())
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  const publishedOrScheduled = data.projects.filter(
    (p) => p.publishState === 'scheduled' || p.publishState === 'published',
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-lg font-bold text-slate-900">Grade de Publicação</h1>
        <p className="text-sm text-slate-600 mt-1">
          Horários oficiais de publicação híbrida (YouTube Data API v3 + Meta Graph API v21.0) via GitHub Actions.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100 text-xs">
          <div>
            <p className="text-slate-500 font-medium">Shorts (9:16)</p>
            <p className="text-slate-900 font-mono mt-1">{data.cadence.shorts}</p>
          </div>
          <div>
            <p className="text-slate-500 font-medium">Vídeo Longo (16:9)</p>
            <p className="text-slate-900 font-mono mt-1">{data.cadence.longForm}</p>
          </div>
          <div>
            <p className="text-slate-500 font-medium">Teto de cota diária</p>
            <p className="text-slate-900 font-mono mt-1">{data.cadence.dailyApiCap}</p>
          </div>
        </div>
      </div>

      {/* Upcoming Slots */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Próximos horários da grade</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{data.slots.length} janelas</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-4 font-medium">Dia</th>
                <th className="py-2.5 px-4 font-medium">Horário BRT</th>
                <th className="py-2.5 px-4 font-medium">Timestamp UTC (`publish_at`)</th>
                <th className="py-2.5 px-4 font-medium">Formato</th>
                <th className="py-2.5 px-4 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.slots.map((slot) => (
                <tr key={slot.isoUtc} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">{slot.dayLabel}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">{slot.brtLabel}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">{slot.isoUtc}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                    {slot.kind === 'long' ? 'Vídeo Longo 16:9' : 'Short 9:16'}
                  </td>
                  <td className="py-2.5 px-4">
                    {slot.occupiedBySlug ? (
                      <button
                        type="button"
                        onClick={() => onOpenProject(slot.occupiedBySlug!)}
                        className="text-amber-700 hover:underline font-medium text-left cursor-pointer"
                      >
                        Ocupado · {slot.occupiedBySlug}
                      </button>
                    ) : (
                      <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Livre para agendamento
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical & Scheduled Uploads */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Histórico de publicações e agendamentos</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{publishedOrScheduled.length} registros</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-4 font-medium">Projeto</th>
                <th className="py-2.5 px-4 font-medium">Estado</th>
                <th className="py-2.5 px-4 font-medium">Data (BRT)</th>
                <th className="py-2.5 px-4 font-medium text-right">Duração</th>
                <th className="py-2.5 px-4 font-medium text-right">Canais</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {publishedOrScheduled.map((proj) => {
                const state = publishStateInfo(proj.publishState);
                return (
                  <tr key={proj.slug} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj.slug)}
                        className="text-left group cursor-pointer"
                      >
                        <p className="font-semibold text-slate-900 group-hover:text-rose-600 transition-colors">
                          {proj.title}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {proj.slug} · {proj.aspect}
                        </p>
                      </button>
                    </td>
                    <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${state.colorClass}`}>
                      {state.label}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateBrt(proj.publishAt || proj.uploadedAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                      {formatDuration(proj.estimatedDurationSec)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        {proj.youtubeUpload?.url && (
                          <a
                            href={proj.youtubeUpload.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-700 hover:text-rose-600 font-medium inline-flex items-center gap-1"
                          >
                            YT <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {proj.facebookUpload?.url && (
                          <a
                            href={proj.facebookUpload.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-700 hover:text-rose-600 font-medium inline-flex items-center gap-1"
                          >
                            FB <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
