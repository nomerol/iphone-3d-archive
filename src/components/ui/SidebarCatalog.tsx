import { memo, useMemo, useState } from 'react';
import { ArrowDownUp, Search, Smartphone, X } from 'lucide-react';
import { ALL_IPHONES, CATEGORY_LABELS } from '../../data/iphones';
import type { IphoneModel, LineupCategory } from '../../types/iphone';

interface SidebarCatalogProps {
  selectedId: string;
  onSelect: (model: IphoneModel) => void;
}

const CATEGORIES: Array<LineupCategory | 'all'> = [
  'all',
  'pro',
  'standard',
  'compact-air',
  'budget',
  'foldable',
];

export const SidebarCatalog = memo(function SidebarCatalog({
  selectedId,
  onSelect,
}: SidebarCatalogProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<LineupCategory | 'all'>('all');
  const [newestFirst, setNewestFirst] = useState(true);

  const groupedModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = ALL_IPHONES.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.chip.name.toLowerCase().includes(q) ||
        String(m.year).includes(q) ||
        m.tagline.toLowerCase().includes(q)
      );
    });

    const ordered = newestFirst ? [...filtered].reverse() : filtered;

    const groups: { year: number; items: IphoneModel[] }[] = [];
    for (const item of ordered) {
      let group = groups.find((g) => g.year === item.year);
      if (!group) {
        group = { year: item.year, items: [] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  }, [query, category, newestFirst]);

  const totalShown = useMemo(
    () => groupedModels.reduce((acc, g) => acc + g.items.length, 0),
    [groupedModels]
  );

  return (
    <aside className="glass-panel flex h-full w-[290px] shrink-0 flex-col border-y-0 border-l-0 z-20">
      {/* Header */}
      <div className="border-b border-white/8 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/25 to-indigo-500/20 border border-blue-400/25">
              <Smartphone className="h-4 w-4 text-blue-300" />
            </div>
            <div>
              <h1 className="text-[14px] font-semibold tracking-tight text-white">
                iPhone 3D Архив
              </h1>
              <p className="text-[11px] text-zinc-400">
                iPhone X — 2026 · {ALL_IPHONES.length} моделей
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewestFirst((v) => !v)}
            title={newestFirst ? 'Сначала новые (2026 → 2017)' : 'Хронологически (2017 → 2026)'}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск модели, года, чипа..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-1.5 pl-8 pr-7 text-[12px] text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-blue-500/50 focus:bg-white/[0.07]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-400/35'
                    : 'bg-white/[0.04] text-zinc-400 border border-transparent hover:bg-white/[0.08] hover:text-zinc-200'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Model List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3.5">
        {groupedModels.length === 0 ? (
          <div className="px-3 py-10 text-center text-[12px] text-zinc-500">
            Ничего не найдено по запросу «{query}»
          </div>
        ) : (
          groupedModels.map((group) => (
            <div key={group.year}>
              <div className="sticky top-0 z-10 mb-1.5 flex items-center justify-between bg-[#0e0e12]/90 backdrop-blur-md px-2 py-1 rounded-md">
                <span className="text-[11px] font-semibold tracking-wider text-zinc-400">
                  {group.year}
                </span>
                <span className="text-[10px] text-zinc-600">{group.items.length}</span>
              </div>

              <div className="space-y-1">
                {group.items.map((model) => {
                  const isSelected = model.id === selectedId;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => onSelect(model)}
                      className={`group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-500/16 border border-blue-400/35 shadow-[0_0_20px_rgba(59,130,246,0.12)]'
                          : 'border border-transparent hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-[12.5px] font-medium ${
                              isSelected ? 'text-white' : 'text-zinc-200 group-hover:text-white'
                            }`}
                          >
                            {model.name}
                          </span>
                          {model.geometry.formFactor === 'foldable' && (
                            <span className="rounded bg-purple-500/20 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-purple-300">
                              Fold
                            </span>
                          )}
                          {model.id === 'iphone-air' && (
                            <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sky-300">
                              5.6 мм
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-zinc-500">
                          <span>{model.display.sizeInches}"</span>
                          <span>·</span>
                          <span className="truncate">{model.chip.name.replace('Apple ', '')}</span>
                        </div>
                      </div>

                      {/* Official colorway mini-dots */}
                      <div className="flex shrink-0 -space-x-1">
                        {model.colors.slice(0, 4).map((c) => (
                          <span
                            key={c.id}
                            className="h-2.5 w-2.5 rounded-full border border-black/60"
                            style={{ backgroundColor: c.swatchHex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer count */}
      <div className="border-t border-white/8 px-4 py-2 text-[10.5px] text-zinc-500 flex items-center justify-between">
        <span>Показано: {totalShown}</span>
        <span>Масштаб 1:1 (мм)</span>
      </div>
    </aside>
  );
});
