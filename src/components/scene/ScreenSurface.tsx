import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoveredPart, IphoneModel } from '../../types/iphone';
import { createRoundedRectShape, MM } from '../../utils/geometry';
import { buildCameraPartInfo, buildDisplayPartInfo } from '../../utils/partInfo';

interface ScreenSurfaceProps {
  model: IphoneModel;
  width: number;
  height: number;
  frontZ: number;
  cornerRadius: number;
  bezel: number;
  screenOn: boolean;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
}

/**
 * Generates a lightweight procedural dark-mode subtle wallpaper canvas texture
 * that looks sleek and premium without heavy external image files.
 */
function createScreenTexture(accentHex: string, year: number, isHomeButton: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian OLED base
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle ambient aurora glow matching the device's colorway
  const grad1 = ctx.createRadialGradient(256, 360, 20, 256, 420, 340);
  grad1.addColorStop(0, `${accentHex}44`);
  grad1.addColorStop(0.55, `${accentHex}18`);
  grad1.addColorStop(1, 'rgba(5,6,10,0)');
  ctx.fillStyle = grad1;
  ctx.fillRect(0, 0, 512, 1024);

  const grad2 = ctx.createRadialGradient(140, 740, 10, 256, 720, 300);
  grad2.addColorStop(0, 'rgba(59, 130, 246, 0.22)');
  grad2.addColorStop(0.6, 'rgba(99, 102, 241, 0.08)');
  grad2.addColorStop(1, 'rgba(5,6,10,0)');
  ctx.fillStyle = grad2;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle curved light ribbons
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(256, 560 + i * 26, 220 - i * 18, 95 + i * 15, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Minimalist iOS Lock Screen clock
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '600 104px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('9:41', 256, isHomeButton ? 240 : 250);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText(`iPhone · ${year}`, 256, isHomeButton ? 145 : 155);

  // Subtle home indicator bar on bezel-less models
  if (!isHomeButton) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    const barW = 175;
    const barH = 7;
    const bx = (512 - barW) / 2;
    const by = 985;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 4);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function ScreenSurface({
  model,
  width,
  height,
  frontZ,
  cornerRadius,
  bezel,
  screenOn,
  hoveredPartId,
  onHoverPart,
}: ScreenSurfaceProps) {
  const { frontStyle } = model.geometry;
  const isHomeButton = frontStyle === 'home-button';
  const displayMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const powerRef = useRef(screenOn ? 1 : 0);
  const offColor = useMemo(() => new THREE.Color('#000000'), []);
  const onColor = useMemo(() => new THREE.Color('#ffffff'), []);

  // Full front black glass plate
  const frontGlassGeo = useMemo(() => {
    const shape = createRoundedRectShape(width - 0.012, height - 0.012, Math.max(0.01, cornerRadius - 0.008));
    return new THREE.ShapeGeometry(shape, 18);
  }, [width, height, cornerRadius]);

  // Active OLED/LCD display area
  const displayDims = useMemo(() => {
    if (isHomeButton) {
      const w = width - bezel * 2.1;
      const h = height * 0.76;
      return { w, h, r: 0.006 };
    }
    const w = width - bezel * 2;
    const h = height - bezel * 2;
    const r = Math.max(0.02, cornerRadius - bezel * 0.85);
    return { w, h, r };
  }, [width, height, bezel, cornerRadius, isHomeButton]);

  const displayGeo = useMemo(() => {
    const shape = createRoundedRectShape(displayDims.w, displayDims.h, displayDims.r);
    const geo = new THREE.ShapeGeometry(shape, 18);
    // Normalize UVs to [0, 1] for texture mapping
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, (x + displayDims.w / 2) / displayDims.w, (y + displayDims.h / 2) / displayDims.h);
    }
    uv.needsUpdate = true;
    return geo;
  }, [displayDims]);

  const accentHex = model.colors[0]?.swatchHex ?? '#3b82f6';
  const screenTex = useMemo(
    () => createScreenTexture(accentHex, model.year, isHomeButton),
    [accentHex, model.year, isHomeButton]
  );

  useEffect(() => {
    return () => {
      frontGlassGeo.dispose();
      displayGeo.dispose();
      screenTex.dispose();
    };
  }, [frontGlassGeo, displayGeo, screenTex]);

  // Notch or Dynamic Island dimensions
  const cutout = useMemo(() => {
    if (frontStyle === 'notch-wide') {
      return { type: 'notch' as const, w: width * 0.49, h: 0.072, y: displayDims.h / 2 - 0.036 };
    }
    if (frontStyle === 'notch-small') {
      return { type: 'notch' as const, w: width * 0.37, h: 0.068, y: displayDims.h / 2 - 0.034 };
    }
    if (frontStyle === 'dynamic-island') {
      return { type: 'island' as const, w: 0.215, h: 0.064, y: displayDims.h / 2 - 0.072 };
    }
    if (frontStyle === 'dynamic-island-small') {
      return { type: 'island' as const, w: 0.145, h: 0.052, y: displayDims.h / 2 - 0.066 };
    }
    return { type: 'none' as const, w: 0, h: 0, y: displayDims.h / 2 + 0.065 };
  }, [frontStyle, width, displayDims.h]);

  const islandGeo = useMemo(() => {
    if (cutout.type === 'none') return null;
    const r = cutout.type === 'island' ? cutout.h / 2 : 0.024;
    const shape = createRoundedRectShape(cutout.w, cutout.h, r);
    return new THREE.ShapeGeometry(shape, 14);
  }, [cutout]);

  useEffect(() => {
    return () => {
      islandGeo?.dispose();
    };
  }, [islandGeo]);

  const frontCamPos: [number, number, number] = useMemo(() => {
    if (isHomeButton) {
      return [-0.07, height / 2 - 0.075, frontZ + 0.005];
    }
    const camX = cutout.type === 'island' ? cutout.w * 0.27 : cutout.w * 0.22;
    return [camX, cutout.y, frontZ + 0.005];
  }, [isHomeButton, height, frontZ, cutout]);

  const isDisplayHighlighted = hoveredPartId === 'display';
  const isFrontCamHighlighted = hoveredPartId === 'cam-front';

  useFrame((_, delta) => {
    const target = screenOn ? 1 : 0;
    powerRef.current = THREE.MathUtils.lerp(powerRef.current, target, Math.min(1, delta * 8));
    if (displayMatRef.current) {
      const p = powerRef.current;
      displayMatRef.current.color.copy(offColor).lerp(onColor, p);
      const baseEmissive = isDisplayHighlighted ? 1.25 : 0.72;
      displayMatRef.current.emissiveIntensity = baseEmissive * p;
    }
  });

  return (
    <group>
      {/* Full Front Black Glass Bezel */}
      <mesh geometry={frontGlassGeo} position={[0, 0, frontZ + 0.0008]}>
        <meshPhysicalMaterial
          color="#060609"
          metalness={0.05}
          roughness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.03}
        />
      </mesh>

      {/* Active OLED/LCD Display Panel */}
      <mesh
        geometry={displayGeo}
        position={[0, 0, frontZ + 0.002]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverPart(buildDisplayPartInfo(model, [0, 0.08, frontZ + 0.02]));
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHoverPart(null);
        }}
      >
        <meshPhysicalMaterial
          ref={displayMatRef}
          map={screenTex}
          emissive="#1a2234"
          emissiveMap={screenTex}
          emissiveIntensity={screenOn ? (isDisplayHighlighted ? 1.25 : 0.72) : 0}
          roughness={0.05}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.025}
        />
      </mesh>

      {/* Notch or Dynamic Island */}
      {islandGeo && (
        <mesh geometry={islandGeo} position={[0, cutout.y, frontZ + 0.0032]}>
          <meshBasicMaterial color="#030305" />
        </mesh>
      )}

      {/* Earpiece speaker slit */}
      <mesh
        position={[0, isHomeButton ? height / 2 - 0.075 : displayDims.h / 2 - 0.004, frontZ + 0.0038]}
      >
        <planeGeometry args={[0.11, 0.009]} />
        <meshStandardMaterial color="#181920" roughness={0.85} />
      </mesh>

      {/* Front Camera Lens (Interactive hotspot) */}
      <group position={frontCamPos}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverPart(buildCameraPartInfo(model.frontCamera, frontCamPos));
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'auto';
            onHoverPart(null);
          }}
        >
          <circleGeometry args={[0.019, 24]} />
          <meshPhysicalMaterial
            color="#0b1736"
            metalness={0.2}
            roughness={0.05}
            iridescence={0.8}
          />
        </mesh>
        {isFrontCamHighlighted && (
          <mesh position={[0, 0, 0.001]}>
            <ringGeometry args={[0.024, 0.034, 28]} />
            <meshBasicMaterial color="#3b82f6" transparent opacity={0.95} />
          </mesh>
        )}
      </group>

      {/* Classic Home Button with Touch ID metallic ring (iPhone SE 2 / 3) */}
      {isHomeButton && (
        <group position={[0, -height / 2 + 0.082, frontZ + 0.0025]}>
          <mesh>
            <ringGeometry args={[0.048, 0.056, 36]} />
            <meshStandardMaterial color="#686b73" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -0.0005]}>
            <circleGeometry args={[0.048, 32]} />
            <meshPhysicalMaterial color="#09090d" roughness={0.08} clearcoat={1} />
          </mesh>
        </group>
      )}

      {/* Subtle border highlight when display is hovered */}
      {isDisplayHighlighted && (
        <mesh position={[0, 0, frontZ + 0.003]} raycast={() => null}>
          <ringGeometry
            args={[
              Math.min(displayDims.w, displayDims.h) * 0.48,
              Math.min(displayDims.w, displayDims.h) * 0.49,
              4,
            ]}
          />
          <meshBasicMaterial color="#3b82f6" transparent opacity={0} />
        </mesh>
      )}
    </group>
  );
}

export const SCREEN_MM_HELPER = MM;
