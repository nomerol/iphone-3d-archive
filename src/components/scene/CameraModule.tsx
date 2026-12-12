import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { CameraSpec, HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createBeveledRoundedBox, createPillGeometry, MM } from '../../utils/geometry';
import { getBackMaterialProps, getFrameMaterialProps } from '../../utils/materials';
import { buildCameraPartInfo, buildFlashPartInfo, buildLidarPartInfo } from '../../utils/partInfo';
import { FlashlightBeam } from './FlashlightBeam';

interface CameraModuleProps {
  model: IphoneModel;
  color: IphoneColor;
  /** Width of the panel this camera module sits on (in Three.js units) */
  panelWidth: number;
  /** Height of the panel this camera module sits on (in Three.js units) */
  panelHeight: number;
  /** Z coordinate of the back surface (usually -depth / 2) */
  backZ: number;
  flashlightOn: boolean;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
  onToggleFlashlight?: () => void;
}

interface LensPlacement {
  x: number;
  y: number;
  spec: CameraSpec;
  diameter: number;
}

interface LensUnitProps {
  placement: LensPlacement;
  zBase: number;
  protrusion: number;
  ringColor: string;
  frameMetalness: number;
  frameRoughness: number;
  isHighlighted: boolean;
  hasVariableAperture?: boolean;
  onHover: (part: HoveredPart | null) => void;
}

function LensUnit({
  placement,
  zBase,
  protrusion,
  ringColor,
  frameMetalness,
  frameRoughness,
  isHighlighted,
  hasVariableAperture,
  onHover,
}: LensUnitProps) {
  const { x, y, spec, diameter } = placement;
  const outerR = diameter / 2;
  const innerGlassR = outerR * 0.84;
  const apertureR = outerR * (spec.role === 'main' ? 0.39 : spec.role === 'telephoto' ? 0.34 : 0.3);

  const handleOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(buildCameraPartInfo(spec, [x, y, zBase - protrusion - 0.015]));
  };

  const handleOut = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHover(null);
  };

  return (
    <group position={[x, y, zBase]}>
      {/* Outer machined metallic camera ring */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, -protrusion / 2]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <cylinderGeometry args={[outerR, outerR * 1.03, protrusion, 48]} />
        <meshPhysicalMaterial
          color={ringColor}
          metalness={frameMetalness}
          roughness={frameRoughness}
          clearcoat={0.25}
        />
      </mesh>

      {/* Deep black anodized interior barrel */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -protrusion * 0.52]}>
        <cylinderGeometry args={[innerGlassR, innerGlassR, protrusion * 0.98, 32]} />
        <meshStandardMaterial color="#090a0e" metalness={0.3} roughness={0.65} />
      </mesh>

      {/* Variable aperture iris ring for iPhone 18 Pro main lens */}
      {hasVariableAperture && spec.role === 'main' && (
        <mesh position={[0, 0, -protrusion * 0.82]} rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[apertureR * 0.92, apertureR * 1.48, 8]} />
          <meshStandardMaterial
            color="#2b303c"
            metalness={0.85}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Inner optical element (dark bluish-purple multi-coated glass) */}
      <mesh
        position={[0, 0, -protrusion * 0.78]}
        scale={[1, 1, 0.35]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <sphereGeometry args={[apertureR, 24, 16]} />
        <meshPhysicalMaterial
          color="#0a1633"
          metalness={0.2}
          roughness={0.05}
          clearcoat={1}
          iridescence={0.85}
          iridescenceIOR={1.55}
        />
      </mesh>

      {/* Tiny specular glint core inside optics */}
      <mesh position={[apertureR * 0.25, apertureR * 0.22, -protrusion * 0.93]}>
        <circleGeometry args={[apertureR * 0.22, 16]} />
        <meshBasicMaterial color="#4b7bec" transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Flush outer sapphire crystal cover */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, -protrusion - 0.0005]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <cylinderGeometry args={[innerGlassR, innerGlassR, 0.002, 32]} />
        <meshPhysicalMaterial
          color="#080c14"
          metalness={0.1}
          roughness={0.03}
          transparent
          opacity={0.58}
          clearcoat={1}
          clearcoatRoughness={0.02}
          iridescence={0.65}
          iridescenceIOR={1.45}
        />
      </mesh>

      {/* Subtle delicate white hover ring */}
      {isHighlighted && (
        <mesh position={[0, 0, -protrusion - 0.004]} rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[outerR * 1.045, outerR * 1.095, 48]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.62} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export function CameraModule({
  model,
  color,
  panelWidth,
  panelHeight,
  backZ,
  flashlightOn,
  hoveredPartId,
  onHoverPart,
  onToggleFlashlight,
}: CameraModuleProps) {
  const { geometry, dimensions, cameras } = model;
  const layout = geometry.cameraLayout;
  const lensD = geometry.lensDiameterMm * MM;
  const bumpDepth = dimensions.cameraBumpMm * MM;
  const plateauDepth = bumpDepth * 0.56;
  const lensProtrusion = bumpDepth * 0.44;

  const framePBR = getFrameMaterialProps(geometry.frameMaterial);
  const backPBR = getBackMaterialProps(geometry.backFinish);
  const plateauColor = color.plateauHex ?? color.backHex;

  // Compute plateau geometry and exact coordinates of lenses, flash, LiDAR, mic
  // Remember: Back view looks toward +Z, so top-left on the back is (+X, +Y)!
  const config = useMemo(() => {
    const mainCam = cameras.find((c) => c.role === 'main') ?? cameras[0];
    const uwCam = cameras.find((c) => c.role === 'ultrawide');
    const teleCam = cameras.find((c) => c.role === 'telephoto');

    const topY = panelHeight / 2;
    const leftBackX = panelWidth / 2; // Top-left when looking at the back

    let plateauGeo: THREE.BufferGeometry | null = null;
    let plateauPos: [number, number, number] = [0, 0, backZ - plateauDepth / 2];
    let plateauIsDark = false;
    let lenses: LensPlacement[] = [];
    let flashPos: [number, number, number] = [0, 0, backZ - plateauDepth];
    let flashRadius = 0.032;
    let lidarPos: [number, number, number] | null = null;
    let micPos: [number, number, number] = [0, 0, backZ - plateauDepth];

    if (layout === 'single') {
      const margin = 0.12;
      const cx = leftBackX - margin;
      const cy = topY - margin;
      lenses = [{ x: cx, y: cy, spec: mainCam, diameter: lensD }];
      // XR/16e/17e have flash below or beside; SE has flash to the right (toward -X)
      const isSE = model.series === 'iPhone SE';
      flashPos = isSE
        ? [cx - lensD * 1.22, cy, backZ - 0.002]
        : [cx - lensD * 0.02, cy - lensD * 1.15, backZ - 0.002];
      micPos = isSE
        ? [cx - lensD * 0.72, cy, backZ - 0.002]
        : [cx - lensD * 0.02, cy - lensD * 0.72, backZ - 0.002];
      flashRadius = 0.024;
    } else if (layout === 'vertical-pill') {
      const isModernPill = model.year >= 2024; // iPhone 16 / 17
      const pillW = isModernPill ? lensD * 1.24 : lensD * 1.32;
      const pillH = isModernPill ? lensD * 2.45 : lensD * 2.98;
      const cx = leftBackX - pillW / 2 - 0.065;
      const cy = topY - pillH / 2 - 0.065;
      plateauGeo = createPillGeometry(pillW, pillH, plateauDepth, 0.004);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];
      plateauIsDark = !isModernPill;

      const offsetY = isModernPill ? pillH * 0.24 : pillH * 0.305;
      lenses = [
        { x: cx, y: cy + offsetY, spec: mainCam, diameter: lensD },
        ...(uwCam || teleCam
          ? [{ x: cx, y: cy - offsetY, spec: (uwCam ?? teleCam)!, diameter: lensD }]
          : []),
      ];

      if (isModernPill) {
        // Flash sits cleanly outside the pill toward center (-X)
        flashPos = [cx - pillW * 0.82, cy + 0.005, backZ - 0.002];
        micPos = [cx - pillW * 0.82, cy - 0.06, backZ - 0.002];
        flashRadius = 0.026;
      } else {
        // iPhone X / XS: flash sits cleanly centered between the two lenses inside the pill
        flashPos = [cx, cy, backZ - plateauDepth];
        micPos = [cx, cy - offsetY * 0.42, backZ - plateauDepth];
        flashRadius = 0.02;
      }
    } else if (layout === 'square-dual-vertical' || layout === 'square-dual-diagonal') {
      const sqSize = Math.max(0.29, lensD * 2.55);
      const cx = leftBackX - sqSize / 2 - 0.05;
      const cy = topY - sqSize / 2 - 0.05;
      plateauGeo = createBeveledRoundedBox(sqSize, sqSize, plateauDepth, sqSize * 0.25, 0.005, 0.005, 5, 20);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];

      const d = sqSize * 0.24;
      const secondCam = uwCam ?? teleCam;
      if (layout === 'square-dual-vertical') {
        lenses = [
          { x: cx + d * 0.9, y: cy + d, spec: mainCam, diameter: lensD },
          ...(secondCam ? [{ x: cx + d * 0.9, y: cy - d, spec: secondCam, diameter: lensD }] : []),
        ];
        flashPos = [cx - d * 0.9, cy + d * 0.82, backZ - plateauDepth];
        micPos = [cx - d * 0.9, cy - d * 0.58, backZ - plateauDepth];
      } else {
        // Diagonal (13, 14, 15)
        lenses = [
          { x: cx + d, y: cy + d, spec: mainCam, diameter: lensD },
          ...(secondCam ? [{ x: cx - d, y: cy - d, spec: secondCam, diameter: lensD }] : []),
        ];
        flashPos = [cx - d, cy + d, backZ - plateauDepth];
        micPos = [cx + d, cy - d, backZ - plateauDepth];
      }
      flashRadius = 0.026;
    } else if (layout === 'square-triple') {
      const sqSize = Math.max(0.33, lensD * 2.66);
      const cx = leftBackX - sqSize / 2 - 0.044;
      const cy = topY - sqSize / 2 - 0.044;
      plateauGeo = createBeveledRoundedBox(sqSize, sqSize, plateauDepth, sqSize * 0.24, 0.005, 0.005, 5, 20);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];

      const dx = sqSize * 0.245;
      const dy = sqSize * 0.248;
      lenses = [
        { x: cx + dx, y: cy + dy, spec: mainCam, diameter: lensD },
        ...(teleCam ? [{ x: cx + dx, y: cy - dy, spec: teleCam, diameter: lensD }] : []),
        ...(uwCam ? [{ x: cx - dx * 0.94, y: cy, spec: uwCam, diameter: lensD }] : []),
      ];

      flashPos = [cx - dx * 0.94, cy + sqSize * 0.365, backZ - plateauDepth];
      if (geometry.hasLidar) {
        lidarPos = [cx - dx * 0.94, cy - sqSize * 0.365, backZ - plateauDepth];
      }
      micPos = [cx - dx * 0.2, cy - sqSize * 0.375, backZ - plateauDepth];
      flashRadius = 0.025;
    } else if (layout === 'bar-single') {
      // iPhone Air sleek wide horizontal camera plateau
      const barW = panelWidth * 0.84;
      const barH = lensD * 1.42;
      const cx = 0;
      const cy = topY - barH / 2 - 0.055;
      plateauGeo = createPillGeometry(barW, barH, plateauDepth, 0.005);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];

      lenses = [{ x: barW / 2 - barH / 2, y: cy, spec: mainCam, diameter: lensD }];
      flashPos = [-barW / 2 + barH * 0.55, cy, backZ - plateauDepth];
      micPos = [-barW / 2 + barH * 0.98, cy, backZ - plateauDepth];
      flashRadius = 0.026;
    } else if (layout === 'bar-triple') {
      // iPhone 17 Pro / 18 Pro full-width precision machined plateau
      const barW = panelWidth * 0.88;
      const barH = Math.max(0.35, lensD * 2.48);
      const cx = 0;
      const cy = topY - barH / 2 - 0.048;
      plateauGeo = createBeveledRoundedBox(barW, barH, plateauDepth, barH * 0.26, 0.006, 0.006, 5, 22);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];

      const clusterX = barW / 2 - barH * 0.52;
      const dx = barH * 0.23;
      const dy = barH * 0.24;
      lenses = [
        { x: clusterX + dx, y: cy + dy, spec: mainCam, diameter: lensD },
        ...(teleCam ? [{ x: clusterX + dx, y: cy - dy, spec: teleCam, diameter: lensD }] : []),
        ...(uwCam ? [{ x: clusterX - dx * 0.95, y: cy, spec: uwCam, diameter: lensD }] : []),
      ];

      // Flash + LiDAR neatly aligned on the far right (back view -> -X)
      const rightEdgeX = -barW / 2 + 0.085;
      flashPos = [rightEdgeX, cy + dy * 0.98, backZ - plateauDepth];
      if (geometry.hasLidar) {
        lidarPos = [rightEdgeX, cy - dy * 0.98, backZ - plateauDepth];
      }
      micPos = [rightEdgeX, cy, backZ - plateauDepth];
      flashRadius = 0.028;
    } else if (layout === 'duo-bar-dual') {
      // iPhone Duo compact horizontal dual-lens camera bar
      const barW = panelWidth * 0.78;
      const barH = lensD * 1.48;
      const cx = 0;
      const cy = topY - barH / 2 - 0.06;
      plateauGeo = createPillGeometry(barW, barH, plateauDepth, 0.005);
      plateauPos = [cx, cy, backZ - plateauDepth / 2];

      const secondCam = uwCam ?? teleCam;
      lenses = [
        { x: barW * 0.26, y: cy, spec: mainCam, diameter: lensD },
        ...(secondCam ? [{ x: barW * 0.26 - lensD * 1.28, y: cy, spec: secondCam, diameter: lensD }] : []),
      ];
      flashPos = [-barW * 0.34, cy, backZ - plateauDepth];
      micPos = [-barW * 0.2, cy, backZ - plateauDepth];
      flashRadius = 0.026;
    }

    return {
      plateauGeo,
      plateauPos,
      plateauIsDark,
      lenses,
      flashPos,
      flashRadius,
      lidarPos,
      micPos,
    };
  }, [layout, panelWidth, panelHeight, backZ, plateauDepth, lensD, cameras, geometry.hasLidar, model.series, model.year]);

  useEffect(() => {
    return () => {
      config.plateauGeo?.dispose();
    };
  }, [config.plateauGeo]);

  const zLensBase = config.plateauGeo ? backZ - plateauDepth : backZ;
  const hasVariableAperture = model.id === 'iphone-18-pro' || model.id === 'iphone-18-pro-max';

  return (
    <group>
      {/* Camera Plateau / Island */}
      {config.plateauGeo && (
        <mesh geometry={config.plateauGeo} position={config.plateauPos}>
          <meshPhysicalMaterial
            color={config.plateauIsDark ? '#0e0f13' : plateauColor}
            metalness={
              layout === 'bar-triple' ? framePBR.metalness * 0.75 : config.plateauIsDark ? 0.2 : backPBR.metalness
            }
            roughness={
              layout === 'bar-triple'
                ? framePBR.roughness
                : config.plateauIsDark
                  ? 0.08
                  : Math.max(0.08, backPBR.roughness - 0.14)
            }
            clearcoat={0.75}
            clearcoatRoughness={0.08}
          />
        </mesh>
      )}

      {/* Individual Camera Lenses */}
      {config.lenses.map((placement) => (
        <LensUnit
          key={placement.spec.id}
          placement={placement}
          zBase={zLensBase}
          protrusion={config.plateauGeo ? lensProtrusion : bumpDepth}
          ringColor={color.frameHex}
          frameMetalness={framePBR.metalness}
          frameRoughness={framePBR.roughness}
          isHighlighted={hoveredPartId === placement.spec.id}
          hasVariableAperture={hasVariableAperture}
          onHover={onHoverPart}
        />
      ))}

      {/* True Tone LED Flash & Volumetric Beam */}
      <FlashlightBeam
        position={config.flashPos}
        radius={config.flashRadius}
        active={flashlightOn}
        isHighlighted={hoveredPartId === 'flash'}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
          onHoverPart(buildFlashPartInfo(model, flashlightOn, config.flashPos));
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHoverPart(null);
        }}
        onClick={onToggleFlashlight}
      />

      {/* LiDAR Scanner (Pro Models) */}
      {config.lidarPos && (
        <group position={config.lidarPos}>
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0, -0.002]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildLidarPartInfo(config.lidarPos!));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <cylinderGeometry args={[0.026, 0.026, 0.004, 28]} />
            <meshPhysicalMaterial
              color="#0d0e13"
              metalness={0.35}
              roughness={0.12}
              clearcoat={0.9}
            />
          </mesh>
          {hoveredPartId === 'lidar' && (
            <mesh position={[0, 0, -0.005]} rotation={[0, Math.PI, 0]}>
              <ringGeometry args={[0.031, 0.036, 36]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.62} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      )}

      {/* Rear noise-canceling microphone pinhole */}
      <mesh position={[config.micPos[0], config.micPos[1], config.micPos[2] - 0.002]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.003, 12]} />
        <meshStandardMaterial color="#0b0b0e" roughness={0.9} />
      </mesh>
    </group>
  );
}
