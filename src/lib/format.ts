import type { ProjectCategory, PublishState } from '../types.ts';

export function formatDuration(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatDateBrt(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export function categoryLabel(category: ProjectCategory): string {
  switch (category) {
    case 'roblox':
      return 'Roblox 3D';
    case 'curiosidade':
      return 'Curiosidade';
    case 'longo':
      return 'Especial 16:9';
    case 'papercraft':
      return 'Papercraft';
    default:
      return 'Projeto';
  }
}

export function publishStateInfo(state: PublishState): { label: string; colorClass: string } {
  switch (state) {
    case 'published':
      return { label: 'Publicado', colorClass: 'text-emerald-700' };
    case 'scheduled':
      return { label: 'Agendado', colorClass: 'text-amber-700' };
    case 'ready_queue':
      return { label: 'Pronto na fila', colorClass: 'text-rose-700' };
    default:
      return { label: 'Rascunho', colorClass: 'text-slate-500' };
  }
}

export function motionLabel(motion?: string): string {
  switch (motion) {
    case 'zoom_in':
      return 'Zoom In';
    case 'zoom_out':
      return 'Zoom Out';
    case 'pan_right':
      return 'Pan Direita';
    case 'pan_left':
      return 'Pan Esquerda';
    case 'static':
      return 'Estático';
    default:
      return motion || 'Zoom In';
  }
}
