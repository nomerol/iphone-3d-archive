import type { BackFinishType, FrameMaterialType } from '../types/iphone';

export interface FramePBR {
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
}

export interface BackGlassPBR {
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
}

export function getFrameMaterialProps(type: FrameMaterialType): FramePBR {
  switch (type) {
    case 'stainless-steel':
      return {
        metalness: 0.96,
        roughness: 0.11,
        clearcoat: 0.35,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.5,
      };
    case 'titanium':
      return {
        metalness: 0.88,
        roughness: 0.27,
        clearcoat: 0.12,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.25,
      };
    case 'aluminum':
    default:
      return {
        metalness: 0.84,
        roughness: 0.24,
        clearcoat: 0.15,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.2,
      };
  }
}

export function getBackMaterialProps(finish: BackFinishType): BackGlassPBR {
  switch (finish) {
    case 'glossy-glass':
      return {
        metalness: 0.08,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.35,
      };
    case 'matte-ceramic':
      return {
        metalness: 0.12,
        roughness: 0.28,
        clearcoat: 0.42,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.1,
      };
    case 'matte-glass':
    default:
      return {
        metalness: 0.06,
        roughness: 0.36,
        clearcoat: 0.32,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.0,
      };
  }
}
