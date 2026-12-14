import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AspectRatio, ResolvedScene } from '../types.ts';
import { formatDuration, motionLabel } from '../lib/format.ts';

interface VideoPreviewStageProps {
  title: string;
  aspect: AspectRatio;
  scenes: ResolvedScene[];
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
}

function motionClassName(motion?: string): string {
  switch (motion) {
    case 'zoom_out':
      return 'kb-zoom-out';
    case 'pan_right':
      return 'kb-pan-right';
    case 'pan_left':
      return 'kb-pan-left';
    case 'static':
      return '';
    default:
      return 'kb-zoom-in';
  }
}

export function VideoPreviewStage({
  title,
  aspect,
  scenes,
  activeSceneIndex,
  onSelectScene,
}: VideoPreviewStageProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const timerRef = useRef<number | null>(null);

  const safeIndex = Math.min(Math.max(0, activeSceneIndex), Math.max(0, scenes.length - 1));
  const currentScene = scenes[safeIndex];
  const totalSeconds = scenes.reduce((sum, s) => sum + s.estimatedSeconds, 0);
  const elapsedBefore = scenes.slice(0, safeIndex).reduce((sum, s) => sum + s.estimatedSeconds, 0);

  useEffect(() => {
    setIsPlaying(false);
    setFailedImages({});
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [title]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!isPlaying || !currentScene) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const advance = () => {
      if (safeIndex + 1 < scenes.length) {
        onSelectScene(safeIndex + 1);
      } else {
        setIsPlaying(false);
      }
    };

    if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window && currentScene.narration) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentScene.narration);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.08;
      utterance.onend = () => {
        timerRef.current = window.setTimeout(advance, 250);
      };
      utterance.onerror = () => {
        timerRef.current = window.setTimeout(advance, Math.round(currentScene.estimatedSeconds * 1000));
      };
      window.speechSynthesis.speak(utterance);
    } else {
      timerRef.current = window.setTimeout(advance, Math.round(currentScene.estimatedSeconds * 1000));
    }

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, safeIndex, voiceEnabled, currentScene, scenes.length, onSelectScene]);

  const togglePlay = () => {
    if (!scenes.length) return;
    if (!isPlaying && safeIndex === scenes.length - 1) {
      onSelectScene(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setIsPlaying(false);
    onSelectScene(0);
    window.setTimeout(() => setIsPlaying(true), 60);
  };

  const isVertical = aspect === '9:16';

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center">
        {/* Aspect Viewport */}
        <div
          className={`relative overflow-hidden rounded-lg bg-slate-950 border border-slate-800 w-full ${
            isVertical ? 'max-w-[310px] aspect-[9/16]' : 'aspect-video'
          }`}
        >
          {currentScene ? (
            <>
              {currentScene.animatedUrl ? (
                <video
                  key={`vid-${safeIndex}-${currentScene.animatedUrl}`}
                  src={currentScene.animatedUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : currentScene.imageUrl && !failedImages[safeIndex] ? (
                <img
                  key={`img-${safeIndex}-${isPlaying ? 'play' : 'still'}`}
                  src={currentScene.imageUrl}
                  alt={`Cena ${safeIndex + 1} — ${currentScene.caption || title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [safeIndex]: true }))}
                  className={`w-full h-full object-cover ${isPlaying ? motionClassName(currentScene.motion) : ''}`}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
                  <Film className="w-8 h-8 text-slate-500 mb-3" />
                  <p className="text-sm font-medium text-slate-200">Imagem da cena ausente</p>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    {currentScene.image || 'assets/cena_01.jpg'}
                  </p>
                </div>
              )}

              {/* Measured readability scrim */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

              {/* Top scene progress bar */}
              <div className="absolute top-2.5 inset-x-3 flex gap-1">
                {scenes.map((scene, idx) => (
                  <button
                    key={scene.index}
                    type="button"
                    aria-label={`Ir para cena ${idx + 1}`}
                    onClick={() => onSelectScene(idx)}
                    className={`h-1 flex-1 rounded-full transition-colors cursor-pointer ${
                      idx === safeIndex
                        ? 'bg-rose-500'
                        : idx < safeIndex
                          ? 'bg-white/80'
                          : 'bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              {/* Shorts caption preview */}
              <div className="pointer-events-none absolute inset-x-4 bottom-5 flex flex-col items-center text-center gap-2">
                {currentScene.caption && (
                  <p className="font-display font-extrabold tracking-tight text-white text-lg leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                    {currentScene.caption}
                  </p>
                )}
                <p className="text-xs text-slate-100/95 leading-snug line-clamp-3 max-w-[92%]">
                  {currentScene.narration}
                </p>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
              Nenhuma cena configurada.
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="w-full mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!scenes.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pausar' : 'Pré-visualizar'}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              disabled={!scenes.length}
              title="Reiniciar prévia"
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setVoiceEnabled((v) => !v);
              }}
              title={voiceEnabled ? 'Desativar narração PT-BR' : 'Ativar narração PT-BR (navegador)'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                voiceEnabled
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              Voz PT-BR
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <button
              type="button"
              onClick={() => onSelectScene(Math.max(0, safeIndex - 1))}
              disabled={safeIndex === 0}
              className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer"
              aria-label="Cena anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              {safeIndex + 1}/{scenes.length} · {formatDuration(elapsedBefore)} / {formatDuration(totalSeconds)}
            </span>
            <button
              type="button"
              onClick={() => onSelectScene(Math.min(scenes.length - 1, safeIndex + 1))}
              disabled={safeIndex >= scenes.length - 1}
              className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer"
              aria-label="Próxima cena"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active scene technical metadata */}
        {currentScene && (
          <div className="w-full mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums">~{currentScene.estimatedSeconds.toFixed(1)}s</span>
            <span aria-hidden="true">·</span>
            <span>{motionLabel(currentScene.motion)}</span>
            <span aria-hidden="true">·</span>
            <span>{currentScene.animatedUrl ? 'Clipe MP4 animado' : currentScene.animate ? 'Animação marcada (HF)' : 'Ken Burns estático'}</span>
          </div>
        )}
      </div>

      {/* Filmstrip Scene Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs font-semibold text-slate-700">Storyboard ({scenes.length} cenas)</span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{aspect}</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2 max-h-[260px] overflow-y-auto pr-0.5">
          {scenes.map((scene, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={scene.index}
                type="button"
                onClick={() => onSelectScene(idx)}
                className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-rose-600 ring-1 ring-rose-600 bg-rose-50/30'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                  {scene.imageUrl ? (
                    <img
                      src={scene.imageUrl}
                      alt={`Miniatura cena ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                      <Film className="w-4 h-4" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/80 to-transparent" />
                  <span className="absolute bottom-1 left-1.5 text-[11px] font-mono tabular-nums text-white font-medium">
                    #{idx + 1}
                  </span>
                </div>
                <div className="px-1.5 py-1">
                  <p className="text-[11px] text-slate-700 truncate font-medium">
                    {scene.caption || `Cena ${idx + 1}`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
