import { Camera, Cpu, Flashlight, Monitor, Radio, SlidersHorizontal, Usb } from 'lucide-react';
import type { HoveredPart } from '../../types/iphone';

interface HoverInspectorHUDProps {
  part: HoveredPart | null;
  enabled: boolean;
}

function getCategoryIcon(category: HoveredPart['category']) {
  switch (category) {
    case 'camera':
      return <Camera className="w-3.5 h-3.5 text-blue-400" />;
    case 'flash':
      return <Flashlight className="w-3.5 h-3.5 text-amber-300" />;
    case 'sensor':
      return <Radio className="w-3.5 h-3.5 text-purple-400" />;
    case 'display':
      return <Monitor className="w-3.5 h-3.5 text-sky-400" />;
    case 'port':
      return <Usb className="w-3.5 h-3.5 text-emerald-400" />;
    case 'control':
      return <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />;
    default:
      return <Cpu className="w-3.5 h-3.5 text-zinc-300" />;
  }
}

export function HoverTooltip3D({ part, enabled }: HoverInspectorHUDProps) {
  if (!enabled || !part) return null;

  return (
    <div className="pointer-events-none absolute left-5 bottom-28 z-20 w-72 max-w-[calc(100%-2.5rem)] rounded-2xl border border-blue-400/30 bg-[#0b0c12]/88 backdrop-blur-xl p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.72)] text-left transition-all duration-150">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-500/12 border border-blue-400/25">
          {getCategoryIcon(part.category)}
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold leading-tight text-white">
            {part.title}
          </div>
          {part.subtitle && (
            <div className="mt-0.5 text-[11px] leading-snug text-zinc-400">
              {part.subtitle}
            </div>
          )}
        </div>
      </div>

      {part.details.length > 0 && (
        <div className="mt-2.5 space-y-1.5 border-t border-white/8 pt-2.5">
          {part.details.map((d) => (
            <div key={d.label} className="flex items-baseline justify-between gap-3 text-[11px]">
              <span className="shrink-0 text-zinc-500">{d.label}</span>
              <span className="text-right font-medium text-zinc-200">{d.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
