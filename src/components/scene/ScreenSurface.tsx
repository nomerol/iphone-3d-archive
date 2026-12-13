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

/**
 * Builds an authentic Apple notch silhouette centered vertically around y = 0:
 * - Top edge flares OUTWARD via smooth concave fillets seamlessly into the top bezel (with a cap overlap so there is zero seam).
 * - Bottom corners use smooth continuous convex curves matching real iPhone X–14 / 16e / 17e hardware.
 */
function createNotchShape(
  width: number,
  height: number,
  topFillet: number,
  bottomRadius: number,
  bezelOverlap: number
): THREE.Shape {
  const hw = width / 2;
  const yTop = height / 2;
  const yBot = -height / 2;
  const yCap = yTop + bezelOverlap;
  const rTop = Math.min(topFillet, height * 0.32);
  const rBot = Math.min(bottomRadius, hw * 0.65, height - rTop - 0.004);

  const shape = new THREE.Shape();
  // Top cap overlapping into the black bezel (left to right along the bezel interior)
  shape.moveTo(-hw - rTop, yCap);
  shape.lineTo(-hw - rTop, yTop);
  // Top-left concave outward flare from horizontal bezel into left notch wall
  shape.bezierCurveTo(
    -hw - rTop * 0.34,
    yTop,
    -hw,
    yTop - rTop * 0.34,
    -hw,
    yTop - rTop
  );
  // Left vertical wall down to bottom-left corner
  shape.lineTo(-hw, yBot + rBot);
  // Bottom-left smooth convex corner
  shape.bezierCurveTo(
    -hw,
    yBot + rBot * 0.34,
    -hw + rBot * 0.34,
    yBot,
    -hw + rBot,
    yBot
  );
  // Bottom straight edge
  shape.lineTo(hw - rBot, yBot);
  // Bottom-right smooth convex corner
  shape.bezierCurveTo(
    hw - rBot * 0.34,
    yBot,
    hw,
    yBot + rBot * 0.34,
    hw,
    yBot + rBot
  );
  // Right vertical wall up to top-right concave fillet
  shape.lineTo(hw, yTop - rTop);
  // Top-right concave outward flare back into the top bezel
  shape.bezierCurveTo(
    hw,
    yTop - rTop * 0.34,
    hw + rTop * 0.34,
    yTop,
    hw + rTop,
    yTop
  );
  shape.lineTo(hw + rTop, yCap);
  shape.closePath();

  return shape;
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
  const isWideNotch = frontStyle === 'notch-wide';
  const isSmallNotch = frontStyle === 'notch-small';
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

  // Authentic physical Notch or Dynamic Island dimensions
  const cutout = useMemo(() => {
    if (frontStyle === 'notch-wide') {
      // iPhone X – 12 series: ~34.5 mm physical TrueDepth notch width, 6.4 mm depth
      const w = Math.min(0.345, displayDims.w * 0.56);
      const h = 0.064;
      return { type: 'notch' as const, w, h, y: displayDims.h / 2 - h / 2 };
    }
    if (frontStyle === 'notch-small') {
      // iPhone 13 / 14 / 16e / 17e: ~20% narrower (~26.8 mm) and slightly deeper (6.8 mm)
      const w = Math.min(0.268, displayDims.w * 0.44);
      const h = 0.068;
      return { type: 'notch' as const, w, h, y: displayDims.h / 2 - h / 2 };
    }
    if (frontStyle === 'dynamic-island') {
      return { type: 'island' as const, w: 0.215, h: 0.062, y: displayDims.h / 2 - 0.072 };
    }
    if (frontStyle === 'dynamic-island-small') {
      return { type: 'island' as const, w: 0.145, h: 0.050, y: displayDims.h / 2 - 0.066 };
    }
    return { type: 'none' as const, w: 0, h: 0, y: displayDims.h / 2 + 0.065 };
  }, [frontStyle, displayDims.w, displayDims.h]);

  const islandGeo = useMemo(() => {
    if (cutout.type === 'none') return null;
    if (cutout.type === 'notch') {
      const topFillet = isSmallNotch ? 0.016 : 0.017;
      const bottomRadius = isSmallNotch ? 0.032 : 0.03;
      const bezelOverlap = Math.min(bezel * 0.72, 0.02);
      const shape = createNotchShape(cutout.w, cutout.h, topFillet, bottomRadius, bezelOverlap);
      return new THREE.ShapeGeometry(shape, 24);
    }
    const shape = createRoundedRectShape(cutout.w, cutout.h, cutout.h / 2);
    return new THREE.ShapeGeometry(shape, 20);
  }, [cutout, isSmallNotch, bezel]);

  // Rounded capsule earpiece speaker grille geometry
  const earpieceDims = useMemo(() => {
    if (isHomeButton) {
      return { w: 0.098, h: 0.0095, y: height / 2 - 0.075 };
    }
    if (isWideNotch) {
      // On iPhone X – 12, earpiece sits centered vertically inside the wide notch
      return { w: 0.108, h: 0.0095, y: cutout.y + 0.002 };
    }
    // On iPhone 13+ (narrow notch & Dynamic Island), earpiece is tucked flush at the very top bezel edge
    return {
      w: 0.114,
      h: 0.0072,
      y: displayDims.h / 2 + Math.min(bezel * 0.48, 0.014),
    };
  }, [isHomeButton, isWideNotch, height, cutout.y, displayDims.h, bezel]);

  const earpieceGeo = useMemo(() => {
    const shape = createRoundedRectShape(earpieceDims.w, earpieceDims.h, earpieceDims.h / 2);
    return new THREE.ShapeGeometry(shape, 12);
  }, [earpieceDims.w, earpieceDims.h]);

  useEffect(() => () => frontGlassGeo.dispose(), [frontGlassGeo]);
  useEffect(() => () => displayGeo.dispose(), [displayGeo]);
  useEffect(() => () => screenTex.dispose(), [screenTex]);
  useEffect(() => () => islandGeo?.dispose(), [islandGeo]);
  useEffect(() => () => earpieceGeo.dispose(), [earpieceGeo]);

  // Authentic Front Camera & Face ID IR sensor positions per generation
  const frontCamPos: [number, number, number] = useMemo(() => {
    if (isHomeButton) {
      return [-0.078, height / 2 - 0.075, frontZ + 0.0048];
    }
    if (isWideNotch) {
      // iPhone X – 12: selfie camera sits to the RIGHT of the centered earpiece
      return [cutout.w * 0.285, cutout.y, frontZ + 0.0048];
    }
    if (isSmallNotch) {
      // iPhone 13 / 14 / 16e / 17e: Apple moved the selfie camera to the LEFT side of the narrow notch
      return [-cutout.w * 0.275, cutout.y - 0.002, frontZ + 0.0048];
    }
    // Dynamic Island: selfie camera sits on the RIGHT side of the pill
    return [cutout.w * 0.28, cutout.y, frontZ + 0.0048];
  }, [isHomeButton, isWideNotch, isSmallNotch, height, frontZ, cutout]);

  const irSensorPos: [number, number, number] | null = useMemo(() => {
    if (isHomeButton) return null;
    if (isWideNotch) {
      return [-cutout.w * 0.285, cutout.y, frontZ + 0.0044];
    }
    if (isSmallNotch) {
      return [cutout.w * 0.23, cutout.y - 0.002, frontZ + 0.0044];
    }
    return [-cutout.w * 0.22, cutout.y, frontZ + 0.0044];
  }, [isHomeButton, isWideNotch, isSmallNotch, frontZ, cutout]);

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

      {/* Seamless Glossy Ceramic-Shield Notch or Dynamic Island */}
      {islandGeo && (
        <mesh geometry={islandGeo} position={[0, cutout.y, frontZ + 0.0032]}>
          <meshPhysicalMaterial
            color="#040407"
            metalness={0.04}
            roughness={0.06}
            clearcoat={1}
            clearcoatRoughness={0.045}
          />
        </mesh>
      )}

      {/* Rounded Earpiece Speaker Grille */}
      <mesh geometry={earpieceGeo} position={[0, earpieceDims.y, frontZ + 0.004]}>
        <meshStandardMaterial color="#1a1c24" roughness={0.88} metalness={0.25} />
      </mesh>

      {/* Subtle TrueDepth Face ID IR Optical Sensor */}
      {irSensorPos && (
        <mesh position={irSensorPos}>
          <circleGeometry args={[0.0125, 22]} />
          <meshPhysicalMaterial
            color="#090e1f"
            metalness={0.15}
            roughness={0.08}
            clearcoat={0.9}
          />
        </mesh>
      )}

      {/* Front Camera Lens (Interactive hotspot) */}
      <group position={frontCamPos}>
        {/* Outer dark lens ring */}
        <mesh position={[0, 0, -0.0003]}>
          <circleGeometry args={[0.0185, 28]} />
          <meshStandardMaterial color="#0b0d14" roughness={0.3} metalness={0.4} />
        </mesh>
        {/* Blue-tinted coated optical element */}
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
          <circleGeometry args={[0.0155, 28]} />
          <meshPhysicalMaterial
            color="#0b1a3d"
            metalness={0.22}
            roughness={0.04}
            iridescence={0.85}
            clearcoat={1}
          />
        </mesh>
        {isFrontCamHighlighted && (
          <mesh position={[0, 0, 0.001]}>
            <ringGeometry args={[0.021, 0.026, 32]} />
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
