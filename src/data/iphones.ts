import type { IphoneModel, LineupCategory } from '../types/iphone';
import { GEN_2017_2019 } from './generations/gen2017_2019';
import { GEN_2020_2021 } from './generations/gen2020_2021';
import { GEN_2022_2023 } from './generations/gen2022_2023';
import { GEN_2024 } from './generations/gen2024';
import { GEN_2025_2026 } from './generations/gen2025_2026';

export const ALL_IPHONES: IphoneModel[] = [
  ...GEN_2017_2019,
  ...GEN_2020_2021,
  ...GEN_2022_2023,
  ...GEN_2024,
  ...GEN_2025_2026,
];

// Default newest-first order for catalog browsing
export const IPHONES_NEWEST_FIRST: IphoneModel[] = [...ALL_IPHONES].reverse();

export const DEFAULT_IPHONE_ID = 'iphone-18-pro-max';

export const CATEGORY_LABELS: Record<LineupCategory | 'all', string> = {
  all: 'All',
  pro: 'Pro',
  standard: 'Standard',
  'compact-air': 'mini / Air',
  budget: 'SE / e',
  foldable: 'Duo',
};

export function getIphoneById(id: string): IphoneModel {
  return ALL_IPHONES.find((m) => m.id === id) ?? ALL_IPHONES[ALL_IPHONES.length - 1];
}
