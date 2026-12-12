import { BookOpen, Eye, EyeOff, Flashlight, Monitor, MonitorOff, Rotate3D } from 'lucide-react';
import type { CameraPreset, IphoneColor, IphoneModel } from '../../types/iphone';

interface ViewportControlsProps {
  model: IphoneModel;
  selectedColor: IphoneColor;
  onSelectColor: (color: IphoneColor) => void;
  flashlightOn: boolean;
  onToggleFlashlight: () => void;
  screenOn: boolean;
  onToggleScreen: () => void;
  isUnfolded: boolean;
  onToggleFold: () => void;
  showTooltips: boolean;
  onToggleTooltips: () => void;
  activePreset: CameraPreset;
  onSelectPreset: (preset: CameraPreset) => void;
}

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'iso', label: '3D-обзор' },
  { id: 'back', label: 'Сзади' },
  { id: 'cameras', label: 'Камеры' },
  { id: 'front', label: 'Спереди' },
  { id: 'side', label: 'Сбоку' },
];

export function ViewportControls({
  model,
  selectedColor,
  onSelectColor,
  flashlightOn,
  onToggleFlashlight,
  screenOn,
  onToggleScreen,
  isUnfolded,
  onToggleFold,
  showTooltips,
  onToggleTooltips,
  activePreset,
  onSelectPreset,
}: ViewportControlsProps) {
  return (
    <>
      {/* TOP BAR: Model quick badge + Camera angle presets + Optional Flashlight Banner */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex flex-col gap-2 px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto glass-pill flex items-center gap-2.5 rounded-full px-3.5 py-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa]" />
            <span className="text-[12.5px] font-semibold text-white">{model.name}</span>
            <span className="text-[11px] text-zinc-400">
              {model.dimensions.heightMm} × {model.dimensions.widthMm} × {model.dimensions.thicknessMm} мм
            </span>
          </div>

          {/* Camera Presets */}
          <div className="pointer-events-auto glass-pill flex items-center gap-1 rounded-full p-1">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPreset(p.id)}
                className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition cursor-pointer ${
                  activePreset === p.id
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* FLASHLIGHT STATUS PILL (stacked cleanly in flow — never overlaps presets) */}
        {flashlightOn && (
          <div className="flex justify-center">
            <div className="flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/12 backdrop-blur-md px-3.5 py-1 text-[11px] font-medium text-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse" />
              Фонарик включён · Студийный свет приглушён
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM FLOATING DOCK: Official Colorways + Flashlight + Fold + Tooltips */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-2 px-4">
        <div className="pointer-events-auto glass-pill flex flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
          {/* Official Color Swatches strictly for this model */}
          <div className="flex items-center gap-2 pr-2 border-r border-white/10">
            <div className="flex items-center gap-1.5">
              {model.colors.map((c) => {
                const isSelected = c.id === selectedColor.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    title={c.name}
                    onClick={() => onSelectColor(c)}
                    className={`relative h-6 w-6 rounded-full transition-transform cursor-pointer ${
                      isSelected
                        ? 'scale-110 ring-2 ring-blue-400 ring-offset-2 ring-offset-[#121218]'
                        : 'hover:scale-110 ring-1 ring-white/20'
                    }`}
                    style={{ backgroundColor: c.swatchHex }}
                  />
                );
              })}
            </div>
            <span className="hidden xl:inline-block max-w-[140px] truncate text-[11.5px] font-medium text-zinc-300 ml-1">
              {selectedColor.shortName}
            </span>
          </div>

          {/* Flashlight Button */}
          <button
            type="button"
            onClick={onToggleFlashlight}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-medium transition cursor-pointer ${
              flashlightOn
                ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                : 'bg-white/[0.06] text-zinc-200 border border-white/10 hover:bg-white/[0.12]'
            }`}
          >
            <Flashlight className={`h-3.5 w-3.5 ${flashlightOn ? 'text-amber-300' : 'text-zinc-400'}`} />
            {flashlightOn ? 'Выкл. фонарик' : 'Фонарик'}
          </button>

          {/* Screen Power On/Off Button */}
          <button
            type="button"
            onClick={onToggleScreen}
            title={screenOn ? 'Потушить экран' : 'Включить экран'}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-medium transition cursor-pointer ${
              screenOn
                ? 'bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/22'
                : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:bg-white/[0.1] hover:text-zinc-200'
            }`}
          >
            {screenOn ? (
              <Monitor className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <MonitorOff className="h-3.5 w-3.5 text-zinc-500" />
            )}
            {screenOn ? 'Потушить экран' : 'Включить экран'}
          </button>

          {/* Foldable Open/Close Control exclusively for iPhone Duo */}
          {model.geometry.formFactor === 'foldable' && (
            <button
              type="button"
              onClick={onToggleFold}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-medium transition cursor-pointer ${
                isUnfolded
                  ? 'bg-purple-500/25 text-purple-200 border border-purple-400/45'
                  : 'bg-white/[0.06] text-zinc-200 border border-white/10 hover:bg-white/[0.12]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-purple-300" />
              {isUnfolded ? 'Сложить Duo' : 'Разложить Duo'}
            </button>
          )}

          {/* Hover Tooltips Toggle */}
          <button
            type="button"
            onClick={onToggleTooltips}
            title="Всплывающие 3D-подсказки при наведении"
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-medium transition cursor-pointer ${
              showTooltips
                ? 'bg-blue-500/18 text-blue-200 border border-blue-400/35'
                : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:text-zinc-200'
            }`}
          >
            {showTooltips ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Хотспоты</span>
          </button>
        </div>

        {/* Subtle usage hint */}
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
          <Rotate3D className="h-3 w-3" />
          <span>Тяните мышью для вращения 360° · Наведите на линзы камеры, LiDAR, экран или порт</span>
        </div>
      </div>
    </>
  );
}
