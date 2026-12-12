export type CameraRole = 'main' | 'ultrawide' | 'telephoto' | 'front';

export type CameraLayout =
  | 'single'
  | 'vertical-pill'
  | 'square-dual-vertical'
  | 'square-dual-diagonal'
  | 'square-triple'
  | 'bar-single'
  | 'bar-triple'
  | 'duo-bar-dual';

export type FrameStyle = 'rounded' | 'flat';
export type FrameMaterialType = 'stainless-steel' | 'aluminum' | 'titanium';
export type BackFinishType = 'glossy-glass' | 'matte-glass' | 'matte-ceramic';

export type FrontStyle =
  | 'home-button'
  | 'notch-wide'
  | 'notch-small'
  | 'dynamic-island'
  | 'dynamic-island-small';

export type PortType = 'lightning' | 'usb-c';
export type MuteControlType = 'switch' | 'action-button';
export type FormFactor = 'slab' | 'foldable';

export type LineupCategory = 'pro' | 'standard' | 'compact-air' | 'budget' | 'foldable';

export interface IphoneColor {
  id: string;
  name: string;
  shortName: string;
  swatchHex: string;
  backHex: string;
  frameHex: string;
  plateauHex?: string;
}

export interface CameraSpec {
  id: string;
  role: CameraRole;
  name: string;
  megapixels: string;
  sensor: string;
  aperture: string;
  focalLength: string;
  zoom?: string;
  stabilization: string;
  features: string[];
}

export interface DisplaySpec {
  sizeInches: number;
  secondarySizeInches?: number; // For iPhone Duo outer screen
  panelType: string;
  resolution: string;
  ppi: number;
  refreshRate: string;
  peakBrightness: string;
  protection: string;
}

export interface ChipSpec {
  name: string;
  process: string;
  cpu: string;
  gpu: string;
  neuralEngine: string;
  ram: string;
}

export interface BatterySpec {
  capacityMah: number;
  videoPlaybackHours: number;
  charging: string;
  magsafe: boolean;
}

export interface DimensionsSpec {
  heightMm: number;
  widthMm: number;
  thicknessMm: number;
  unfoldedWidthMm?: number;
  unfoldedThicknessMm?: number;
  weightG: number;
  cornerRadiusMm: number;
  bezelMm: number;
  cameraBumpMm: number;
}

export interface HardwareGeometry {
  formFactor: FormFactor;
  frameStyle: FrameStyle;
  frameMaterial: FrameMaterialType;
  backFinish: BackFinishType;
  frontStyle: FrontStyle;
  cameraLayout: CameraLayout;
  lensDiameterMm: number;
  hasLidar: boolean;
  port: PortType;
  muteControl: MuteControlType;
  hasCameraControl: boolean;
  hasMagSafeRing?: boolean;
}

export interface IphoneModel {
  id: string;
  name: string;
  series: string;
  year: number;
  releaseDate: string;
  category: LineupCategory;
  tagline: string;
  dimensions: DimensionsSpec;
  geometry: HardwareGeometry;
  colors: IphoneColor[];
  display: DisplaySpec;
  chip: ChipSpec;
  cameras: CameraSpec[];
  frontCamera: CameraSpec;
  battery: BatterySpec;
  waterResistance: string;
  connectivity: string[];
  storageOptions: string[];
  materialsSummary: string;
}

export interface HoveredPart {
  id: string;
  category: 'camera' | 'display' | 'body' | 'port' | 'sensor' | 'flash' | 'control';
  title: string;
  subtitle: string;
  details: { label: string; value: string }[];
  anchor?: [number, number, number];
}

export type CameraPreset = 'front' | 'back' | 'cameras' | 'side' | 'iso';
