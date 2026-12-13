import { useEffect, useRef } from 'react';
import {
  BatteryCharging,
  Camera,
  Cpu,
  Droplets,
  Flashlight,
  Layers,
  Monitor,
  Radio,
  Ruler,
  Scale,
  Wifi,
} from 'lucide-react';
import type { IphoneColor, IphoneModel } from '../../types/iphone';

interface SpecsPanelProps {
  model: IphoneModel;
  color: IphoneColor;
  activePartId: string | null;
  flashlightOn: boolean;
  onHoverSpecPart: (partId: string | null) => void;
}

export function SpecsPanel({
  model,
  color,
  activePartId,
  flashlightOn,
  onHoverSpecPart,
}: SpecsPanelProps) {
  const partRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Smoothly scroll highlighted spec card into view when hovering a 3D component
  useEffect(() => {
    if (!activePartId) return;
    const el = partRefs.current[activePartId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activePartId]);

  const cardClass = (id: string) =>
    `rounded-2xl border p-3 transition-all duration-200 ${
      activePartId === id
        ? 'border-white/40 bg-white/[0.08] shadow-[0_0_20px_rgba(255,255,255,0.08)]'
        : 'border-white/8 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]'
    }`;

  return (
    <aside className="glass-panel flex h-full w-[345px] shrink-0 flex-col border-y-0 border-r-0 z-20">
      {/* Model Hero Header */}
      <div className="border-b border-white/8 px-4 pt-4 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-300">
            {model.releaseDate}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-zinc-400">
            <Droplets className="h-3 w-3 text-sky-400" />
            {model.waterResistance.split(' ')[0]}
          </span>
        </div>

        <h2 className="mt-2 text-[19px] font-semibold tracking-tight text-white">
          {model.name}
        </h2>
        <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
          {model.tagline}
        </p>

        {/* Active Color Indicator */}
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-1.5">
          <span
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25 shadow-inner"
            style={{ backgroundColor: color.swatchHex }}
          />
          <span className="truncate text-[11.5px] text-zinc-200">{color.name}</span>
        </div>

        {/* Physical Proportions Grid */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/8 bg-white/[0.025] px-2.5 py-2">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
              <Ruler className="h-3 w-3" /> Dimensions (mm)
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-zinc-100">
              {model.dimensions.heightMm} × {model.dimensions.widthMm} × {model.dimensions.thicknessMm}
            </div>
            {model.dimensions.unfoldedWidthMm && (
              <div className="mt-0.5 text-[10px] text-purple-300">
                Unfolded: {model.dimensions.heightMm} × {model.dimensions.unfoldedWidthMm} ×{' '}
                {model.dimensions.unfoldedThicknessMm} mm
              </div>
            )}
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.025] px-2.5 py-2">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
              <Scale className="h-3 w-3" /> Weight & Bump
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-zinc-100">
              {model.dimensions.weightG} g
            </div>
            <div className="mt-0.5 text-[10px] text-zinc-400">
              Camera bump: +{model.dimensions.cameraBumpMm} mm
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Technical Specs */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* CAMERAS SECTION */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Camera className="h-3.5 w-3.5 text-blue-400" />
              Camera System ({model.cameras.length} + Front)
            </h3>
            <span className="text-[10px] text-zinc-500">Hover to highlight 3D</span>
          </div>

          <div className="space-y-2">
            {model.cameras.map((cam) => (
              <div
                key={cam.id}
                ref={(el) => {
                  partRefs.current[cam.id] = el;
                }}
                onMouseEnter={() => onHoverSpecPart(cam.id)}
                onMouseLeave={() => onHoverSpecPart(null)}
                className={`${cardClass(cam.id)} cursor-pointer`}
              >
                <div className="flex flex-wrap items-start justify-between gap-1.5">
                  <div className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-white">
                    {cam.name}
                  </div>
                  <span className="shrink-0 rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-300">
                    {cam.aperture}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                  <div>
                    <span className="text-zinc-500">Sensor: </span>
                    <span className="text-zinc-200">{cam.sensor}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Focal: </span>
                    <span className="text-zinc-200">{cam.focalLength}</span>
                  </div>
                  {cam.zoom && (
                    <div className="col-span-2">
                      <span className="text-zinc-500">Zoom: </span>
                      <span className="text-zinc-200">{cam.zoom}</span>
                    </div>
                  )}
                  <div className="col-span-2">
                    <span className="text-zinc-500">Stabilization: </span>
                    <span className="text-zinc-200">{cam.stabilization}</span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {cam.features.map((f) => (
                    <span
                      key={f}
                      className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-300"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            {/* Front Camera */}
            <div
              ref={(el) => {
                partRefs.current[model.frontCamera.id] = el;
              }}
              onMouseEnter={() => onHoverSpecPart(model.frontCamera.id)}
              onMouseLeave={() => onHoverSpecPart(null)}
              className={`${cardClass(model.frontCamera.id)} cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[12px] font-semibold text-zinc-100">
                  Front: {model.frontCamera.name}
                </div>
                <span className="rounded-md bg-white/8 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  {model.frontCamera.aperture}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-zinc-400">
                {model.frontCamera.sensor} · {model.frontCamera.focalLength}
              </div>
            </div>

            {/* LiDAR & Flash Mini Cards */}
            <div className="grid grid-cols-2 gap-2">
              <div
                ref={(el) => {
                  partRefs.current['flash'] = el;
                }}
                onMouseEnter={() => onHoverSpecPart('flash')}
                onMouseLeave={() => onHoverSpecPart(null)}
                className={`${cardClass('flash')} cursor-pointer`}
              >
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-100">
                  <Flashlight className={`h-3.5 w-3.5 ${flashlightOn ? 'text-amber-300' : 'text-zinc-400'}`} />
                  True Tone
                </div>
                <div className="mt-1 text-[10.5px] text-zinc-400">
                  {flashlightOn ? 'Flashlight active' : model.year >= 2022 ? 'Adaptive LED' : 'Quad-LED'}
                </div>
              </div>

              {model.geometry.hasLidar && (
                <div
                  ref={(el) => {
                    partRefs.current['lidar'] = el;
                  }}
                  onMouseEnter={() => onHoverSpecPart('lidar')}
                  onMouseLeave={() => onHoverSpecPart(null)}
                  className={`${cardClass('lidar')} cursor-pointer`}
                >
                  <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-100">
                    <Radio className="h-3.5 w-3.5 text-purple-400" />
                    LiDAR
                  </div>
                  <div className="mt-1 text-[10.5px] text-zinc-400">dToF scanner (5 m)</div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* DISPLAY SECTION */}
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Monitor className="h-3.5 w-3.5 text-sky-400" />
            Display
          </h3>
          <div
            ref={(el) => {
              partRefs.current['display'] = el;
            }}
            onMouseEnter={() => onHoverSpecPart('display')}
            onMouseLeave={() => onHoverSpecPart(null)}
            className={`${cardClass('display')} cursor-pointer space-y-1.5 text-[11.5px]`}
          >
            <div className="font-semibold text-white">
              {model.display.sizeInches}" {model.display.panelType}
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Resolution</span>
              <span className="text-zinc-200">{model.display.resolution} ({model.display.ppi} ppi)</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Refresh Rate</span>
              <span className="text-zinc-200">{model.display.refreshRate}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Peak Brightness</span>
              <span className="text-zinc-200">{model.display.peakBrightness}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Protection</span>
              <span className="text-zinc-200 text-right">{model.display.protection}</span>
            </div>
          </div>
        </section>

        {/* CHIP & MEMORY SECTION */}
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Cpu className="h-3.5 w-3.5 text-indigo-400" />
            Chip & Memory
          </h3>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3 space-y-1.5 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">{model.chip.name}</span>
              <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                {model.chip.process}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-zinc-400">
              <span>CPU</span>
              <span className="text-right text-zinc-200">{model.chip.cpu}</span>
            </div>
            <div className="flex justify-between gap-2 text-zinc-400">
              <span>GPU</span>
              <span className="text-right text-zinc-200">{model.chip.gpu}</span>
            </div>
            <div className="flex justify-between gap-2 text-zinc-400">
              <span>RAM</span>
              <span className="text-right text-zinc-200">{model.chip.ram}</span>
            </div>
            <div className="pt-1 flex flex-wrap gap-1">
              {model.storageOptions.map((st) => (
                <span key={st} className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-300">
                  {st}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* BATTERY & PORT SECTION */}
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
            Battery & Port
          </h3>
          <div
            ref={(el) => {
              partRefs.current['port'] = el;
            }}
            onMouseEnter={() => onHoverSpecPart('port')}
            onMouseLeave={() => onHoverSpecPart(null)}
            className={`${cardClass('port')} cursor-pointer space-y-1.5 text-[11.5px]`}
          >
            <div className="flex justify-between text-zinc-400">
              <span>Capacity</span>
              <span className="font-semibold text-zinc-100">{model.battery.capacityMah} mAh</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Video Playback</span>
              <span className="text-zinc-200">Up to {model.battery.videoPlaybackHours}h</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Port</span>
              <span className="uppercase text-zinc-200">{model.geometry.port}</span>
            </div>
            <div className="text-[11px] text-zinc-400 pt-0.5">{model.battery.charging}</div>
          </div>
        </section>

        {/* MATERIALS & CONNECTIVITY */}
        <section className="pb-2">
          <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Layers className="h-3.5 w-3.5 text-zinc-400" />
            Materials & Connectivity
          </h3>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3 space-y-2 text-[11.5px]">
            <p className="text-zinc-300 leading-relaxed">{model.materialsSummary}</p>
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <Wifi className="h-3 w-3 text-zinc-500 mr-0.5" />
              {model.connectivity.map((c) => (
                <span key={c} className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-300">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
