import type { CameraSpec, HoveredPart, IphoneModel } from '../types/iphone';

export function buildCameraPartInfo(
  cam: CameraSpec,
  anchor?: [number, number, number]
): HoveredPart {
  const details: { label: string; value: string }[] = [
    { label: 'Resolution', value: cam.megapixels },
    { label: 'Sensor', value: cam.sensor },
    { label: 'Aperture', value: cam.aperture },
    { label: 'Focal Length', value: cam.focalLength },
  ];
  if (cam.zoom) {
    details.push({ label: 'Zoom', value: cam.zoom });
  }
  details.push({ label: 'Stabilization', value: cam.stabilization });

  return {
    id: cam.id,
    category: 'camera',
    title: cam.name,
    subtitle: cam.features.slice(0, 2).join(' · '),
    details,
    anchor,
  };
}

export function buildLidarPartInfo(anchor?: [number, number, number]): HoveredPart {
  return {
    id: 'lidar',
    category: 'sensor',
    title: 'LiDAR Scanner',
    subtitle: 'Direct Time-of-Flight (dToF) laser rangefinder',
    details: [
      { label: 'Range', value: 'Up to 5 meters' },
      { label: 'Autofocus', value: 'Up to 6× faster in low light' },
      { label: 'Capabilities', value: 'Night mode portraits, 3D scanning & AR' },
    ],
    anchor,
  };
}

export function buildFlashPartInfo(
  model: IphoneModel,
  flashlightOn: boolean,
  anchor?: [number, number, number]
): HoveredPart {
  const isAdaptive = model.year >= 2022;
  return {
    id: 'flash',
    category: 'flash',
    title: isAdaptive ? 'Adaptive True Tone Flash' : 'True Tone Flash with Slow Sync',
    subtitle: flashlightOn ? 'Flashlight is currently active' : 'Click Flashlight below or tap lens to toggle',
    details: [
      { label: 'LED Array', value: isAdaptive ? '9-LED adaptive light matrix' : 'Quad-LED True Tone' },
      { label: 'Beam Control', value: isAdaptive ? 'Adapts pattern to focal length' : 'Color-temperature matched' },
    ],
    anchor,
  };
}

export function buildDisplayPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const { display } = model;
  return {
    id: 'display',
    category: 'display',
    title: `${display.sizeInches}" Display`,
    subtitle: display.panelType,
    details: [
      { label: 'Resolution', value: `${display.resolution} (${display.ppi} ppi)` },
      { label: 'Refresh Rate', value: display.refreshRate },
      { label: 'Peak Brightness', value: display.peakBrightness },
      { label: 'Protection', value: display.protection },
    ],
    anchor,
  };
}

export function buildPortPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const isUsbC = model.geometry.port === 'usb-c';
  const isProSpeed = isUsbC && (model.category === 'pro' || model.category === 'foldable');
  return {
    id: 'port',
    category: 'port',
    title: isUsbC ? 'USB-C Connector' : 'Lightning Connector',
    subtitle: isProSpeed
      ? 'USB 3.2 Gen 2 (up to 10 Gb/s)'
      : isUsbC
        ? 'USB 2.0 (up to 480 Mb/s)'
        : 'Apple 8-pin reversible connector',
    details: [
      { label: 'Charging', value: model.battery.charging },
      { label: 'Battery', value: `${model.battery.capacityMah} mAh (up to ${model.battery.videoPlaybackHours}h video)` },
    ],
    anchor,
  };
}

export function buildActionButtonPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number],
  isMuted = true
): HoveredPart {
  const isAction = model.geometry.muteControl === 'action-button';
  return {
    id: 'action-button',
    category: 'control',
    title: isAction ? 'Action Button' : 'Ring / Silent Switch',
    subtitle: isAction
      ? 'Customizable quick-action button'
      : isMuted
        ? 'Silent mode active · Click switch to toggle'
        : 'Ring mode active · Click switch to toggle',
    details: isAction
      ? [
          { label: 'Actions', value: 'Flashlight, Camera, Silent, Voice Memo, Shortcuts' },
          { label: 'Feedback', value: 'Precision Taptic Engine haptic response' },
        ]
      : [
          { label: 'State', value: isMuted ? 'Silent (Orange indicator exposed)' : 'Ring (Normal audio)' },
          { label: 'Mechanism', value: 'Front-to-back mechanical rocker toggle' },
        ],
    anchor,
  };
}

export function buildVolumeButtonPartInfo(
  direction: 'up' | 'down',
  anchor?: [number, number, number]
): HoveredPart {
  return {
    id: direction === 'up' ? 'volume-up' : 'volume-down',
    category: 'control',
    title: direction === 'up' ? 'Volume Up Button' : 'Volume Down Button',
    subtitle: 'Machined tactile side control',
    details: [
      { label: 'Functions', value: 'Media & ringer volume, camera shutter, QuickTake' },
      { label: 'Shortcuts', value: 'Press with Side Button for Screenshot or Emergency SOS' },
    ],
    anchor,
  };
}

export function buildPowerButtonPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const isSE = model.geometry.frontStyle === 'home-button';
  return {
    id: 'power-button',
    category: 'control',
    title: isSE ? 'Sleep / Wake Button' : 'Side Button',
    subtitle: isSE ? 'Power & screen lock control' : 'Power, Siri & Apple Pay control',
    details: isSE
      ? [{ label: 'Functions', value: 'Wake / sleep display, power off, lock screen' }]
      : [
          { label: 'Press & Hold', value: 'Siri & Apple Intelligence' },
          { label: 'Double-Click', value: 'Apple Pay & Wallet authentication' },
        ],
    anchor,
  };
}

export function buildCameraControlPartInfo(anchor?: [number, number, number]): HoveredPart {
  return {
    id: 'camera-control',
    category: 'control',
    title: 'Camera Control',
    subtitle: 'Flush sapphire crystal tactile & capacitive control',
    details: [
      { label: 'Sensors', value: 'Force sensor + capacitive touch slide' },
      { label: 'Controls', value: 'Zoom, Exposure, Depth, Styles & Visual Intelligence' },
    ],
    anchor,
  };
}

export function buildHingePartInfo(
  isOpen: boolean,
  anchor?: [number, number, number]
): HoveredPart {
  return {
    id: 'hinge',
    category: 'body',
    title: 'Precision Duo Hinge',
    subtitle: isOpen ? 'Unfolded (5.2 mm ultra-thin profile)' : 'Folded flat with zero gap (11.3 mm)',
    details: [
      { label: 'Materials', value: 'Titanium & carbon fiber, zero-gap fold' },
      { label: 'Modes', value: 'Multi-angle hold with Flex tabletop support' },
    ],
    anchor,
  };
}
