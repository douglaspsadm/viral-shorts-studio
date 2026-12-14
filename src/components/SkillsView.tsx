import { useEffect, useState } from 'react';
import { BookOpen, Bot } from 'lucide-react';
import type { SkillDoc } from '../types.ts';

interface SkillsPayload {
  docs: SkillDoc[];
  stateMarkdown: string;
  learnedFixesMarkdown?: string;
}

export function SkillsView() {
  const [payload, setPayload] = useState<SkillsPayload | null>(null);
  const [selectedId, setSelectedId] = useState<string>('state');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then((data: SkillsPayload) => {
        setPayload(data);
        if (data.docs.length > 0) {
          setSelectedId(data.docs[0].id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !payload) {
    return <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  const activeDoc = payload.docs.find((d) => d.id === selectedId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h1 className="text-sm font-semibold text-slate-900">Agentes e Skills do Repositório</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {payload.docs.filter((d) => d.kind === 'agent').length} agentes ·{' '}
            {payload.docs.filter((d) => d.kind === 'skill').length} skills ativas
          </p>
        </div>

        <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
          <button
            type="button"
            onClick={() => setSelectedId('state')}
            className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
              selectedId === 'state' ? 'bg-rose-50/70 text-rose-900' : 'hover:bg-slate-50 text-slate-800'
            }`}
          >
            <p className="text-xs font-semibold">STATE.md</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Estado operacional e fila atual</p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedId('learned-fixes')}
            className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
              selectedId === 'learned-fixes' ? 'bg-rose-50/70 text-rose-900' : 'hover:bg-slate-50 text-slate-800'
            }`}
          >
            <p className="text-xs font-semibold">learned-fixes.md</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Regras vivas de QA visual e correções</p>
          </button>

          {payload.docs.map((doc) => {
            const selected = doc.id === selectedId;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedId(doc.id)}
                className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                  selected ? 'bg-rose-50/70 text-rose-900' : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {doc.kind === 'agent' ? (
                    <Bot className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs font-semibold truncate">{doc.name}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{doc.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
        {selectedId === 'state' ? (
          <div>
            <div className="pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-base font-bold text-slate-900">STATE.md</h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">STATE.md</p>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto">
              {payload.stateMarkdown}
            </pre>
          </div>
        ) : selectedId === 'learned-fixes' ? (
          <div>
            <div className="pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-base font-bold text-slate-900">Learned Fixes & Visual QA Rules</h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">.agents/rules/learned-fixes.md</p>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto">
              {payload.learnedFixesMarkdown || 'Nenhuma regra registrada ainda.'}
            </pre>
          </div>
        ) : activeDoc ? (
          <div>
            <div className="pb-4 border-b border-slate-200 mb-4">
              <p className="text-xs text-slate-500">
                {activeDoc.kind === 'agent' ? 'Agente' : 'Skill'} ·{' '}
                <span className="font-mono">{activeDoc.filePath}</span>
              </p>
              <h2 className="text-base font-bold text-slate-900 mt-1">{activeDoc.name}</h2>
              <p className="text-sm text-slate-600 mt-1">{activeDoc.description}</p>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto max-h-[600px]">
              {activeDoc.content}
            </pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
