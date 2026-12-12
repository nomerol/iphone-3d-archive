import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createRoundedRectShape, MM } from '../../utils/geometry';
import { buildCameraPartInfo, buildDisplayPartInfo } from '../../utils/partInfo';
import { createStockWallpaperTexture } from '../../utils/wallpapers';

interface ScreenSurfaceProps {
  model: IphoneModel;
  color: IphoneColor;
  width: number;
  height: number;
  frontZ: number;
  cornerRadius: number;
  bezel: number;
  screenOn: boolean;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
}

export function ScreenSurface({
  model,
  color,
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
    const shape = createRoundedRectShape(
      width - 0.012,
      height - 0.012,
      Math.max(0.01, cornerRadius - 0.008)
    );
    return new THREE.ShapeGeometry(shape, 24);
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
    const geo = new THREE.ShapeGeometry(shape, 24);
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

  const screenTex = useMemo(
    () => createStockWallpaperTexture(model, color),
    [model, color]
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
    return new THREE.ShapeGeometry(shape, 18);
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
      const baseEmissive = isDisplayHighlighted ? 0.92 : 0.72;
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
          roughness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.045}
        />
      </mesh>

      {/* Active OLED/LCD Display Panel with Authentic Out-of-the-Box Stock Wallpaper */}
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
          emissive="#ffffff"
          emissiveMap={screenTex}
          emissiveIntensity={screenOn ? 0.72 : 0}
          roughness={0.065}
          metalness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.045}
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
          <circleGeometry args={[0.019, 28]} />
          <meshPhysicalMaterial
            color="#0b1736"
            metalness={0.2}
            roughness={0.05}
            iridescence={0.8}
          />
        </mesh>
        {isFrontCamHighlighted && (
          <mesh position={[0, 0, 0.001]}>
            <ringGeometry args={[0.022, 0.027, 32]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.62} />
          </mesh>
        )}
      </group>

      {/* Classic Home Button with Touch ID metallic ring (iPhone SE 2 / 3) */}
      {isHomeButton && (
        <group position={[0, -height / 2 + 0.082, frontZ + 0.0025]}>
          <mesh>
            <ringGeometry args={[0.048, 0.056, 40]} />
            <meshStandardMaterial color="#686b73" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -0.0005]}>
            <circleGeometry args={[0.048, 36]} />
            <meshPhysicalMaterial color="#09090d" roughness={0.08} clearcoat={1} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export const SCREEN_MM_HELPER = MM;
