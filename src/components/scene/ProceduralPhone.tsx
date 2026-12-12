import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createBeveledRoundedBox, createRoundedRectShape, MM } from '../../utils/geometry';
import { getBackMaterialProps, getFrameMaterialProps } from '../../utils/materials';
import { CameraModule } from './CameraModule';
import { ScreenSurface } from './ScreenSurface';
import { SideControls } from './SideControls';

interface ProceduralPhoneProps {
  model: IphoneModel;
  color: IphoneColor;
  flashlightOn: boolean;
  screenOn: boolean;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
  onToggleFlashlight: () => void;
}

/**
 * Minimalist stylized Apple mark (clean silhouette shape for back center)
 */
function createAppleMarkGeometry(scale: number): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  // Clean geometric apple body silhouette
  s.moveTo(0, -0.42 * scale);
  s.bezierCurveTo(0.22 * scale, -0.52 * scale, 0.48 * scale, -0.32 * scale, 0.52 * scale, -0.02 * scale);
  // Iconic right bite
  s.bezierCurveTo(0.36 * scale, 0.04 * scale, 0.36 * scale, 0.28 * scale, 0.5 * scale, 0.36 * scale);
  s.bezierCurveTo(0.42 * scale, 0.5 * scale, 0.22 * scale, 0.54 * scale, 0.06 * scale, 0.44 * scale);
  s.bezierCurveTo(0, 0.41 * scale, -0.06 * scale, 0.44 * scale, -0.06 * scale, 0.44 * scale);
  s.bezierCurveTo(-0.26 * scale, 0.55 * scale, -0.52 * scale, 0.38 * scale, -0.54 * scale, 0.08 * scale);
  s.bezierCurveTo(-0.56 * scale, -0.26 * scale, -0.3 * scale, -0.52 * scale, -0.08 * scale, -0.44 * scale);
  s.quadraticCurveTo(0, -0.41 * scale, 0, -0.42 * scale);
  return new THREE.ShapeGeometry(s, 14);
}

function createAppleLeafGeometry(scale: number): THREE.ShapeGeometry {
  const leaf = new THREE.Shape();
  leaf.moveTo(0.02 * scale, 0.5 * scale);
  leaf.quadraticCurveTo(0.22 * scale, 0.56 * scale, 0.26 * scale, 0.78 * scale);
  leaf.quadraticCurveTo(0.04 * scale, 0.76 * scale, 0.02 * scale, 0.5 * scale);
  return new THREE.ShapeGeometry(leaf, 10);
}

export function ProceduralPhone({
  model,
  color,
  flashlightOn,
  screenOn,
  hoveredPartId,
  onHoverPart,
  onToggleFlashlight,
}: ProceduralPhoneProps) {
  const { dimensions, geometry } = model;

  const width = dimensions.widthMm * MM;
  const height = dimensions.heightMm * MM;
  const depth = dimensions.thicknessMm * MM;
  const cornerRadius = dimensions.cornerRadiusMm * MM;
  const bezel = dimensions.bezelMm * MM;

  const isRoundedFrame = geometry.frameStyle === 'rounded';
  const bevelSize = isRoundedFrame ? depth * 0.42 : depth * 0.14;
  const bevelThickness = isRoundedFrame ? depth * 0.42 : depth * 0.12;

  const frameGeo = useMemo(
    () =>
      createBeveledRoundedBox(
        width,
        height,
        depth,
        cornerRadius,
        bevelSize,
        bevelThickness,
        isRoundedFrame ? 8 : 4,
        20
      ),
    [width, height, depth, cornerRadius, bevelSize, bevelThickness, isRoundedFrame]
  );

  const backGlassGeo = useMemo(() => {
    const inset = isRoundedFrame ? depth * 0.32 : 0.014;
    const shape = createRoundedRectShape(
      width - inset * 2,
      height - inset * 2,
      Math.max(0.015, cornerRadius - inset)
    );
    return new THREE.ShapeGeometry(shape, 18);
  }, [width, height, depth, cornerRadius, isRoundedFrame]);

  const logoScale = Math.min(width, height) * 0.15;
  const appleBodyGeo = useMemo(() => createAppleMarkGeometry(logoScale), [logoScale]);
  const appleLeafGeo = useMemo(() => createAppleLeafGeometry(logoScale), [logoScale]);

  useEffect(() => {
    return () => {
      frameGeo.dispose();
      backGlassGeo.dispose();
      appleBodyGeo.dispose();
      appleLeafGeo.dispose();
    };
  }, [frameGeo, backGlassGeo, appleBodyGeo, appleLeafGeo]);

  const framePBR = getFrameMaterialProps(geometry.frameMaterial);
  const backPBR = getBackMaterialProps(geometry.backFinish);

  const backZ = -depth / 2;
  const frontZ = depth / 2;

  return (
    <group>
      {/* Main Structural Metal Frame */}
      <mesh geometry={frameGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color.frameHex}
          metalness={framePBR.metalness}
          roughness={framePBR.roughness}
          clearcoat={framePBR.clearcoat}
          clearcoatRoughness={framePBR.clearcoatRoughness}
          envMapIntensity={framePBR.envMapIntensity}
        />
      </mesh>

      {/* Back Glass / Ceramic Shield Panel */}
      <mesh
        geometry={backGlassGeo}
        position={[0, 0, backZ - 0.0008]}
        rotation={[0, Math.PI, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color={color.backHex}
          metalness={backPBR.metalness}
          roughness={backPBR.roughness}
          clearcoat={backPBR.clearcoat}
          clearcoatRoughness={backPBR.clearcoatRoughness}
          envMapIntensity={backPBR.envMapIntensity}
        />
      </mesh>

      {/* Subtle Apple Emblem at Center of Back */}
      <group position={[0, 0.01, backZ - 0.0018]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={appleBodyGeo}>
          <meshPhysicalMaterial
            color={color.frameHex}
            metalness={0.85}
            roughness={0.14}
            clearcoat={0.8}
            transparent
            opacity={0.72}
          />
        </mesh>
        <mesh geometry={appleLeafGeo}>
          <meshPhysicalMaterial
            color={color.frameHex}
            metalness={0.85}
            roughness={0.14}
            clearcoat={0.8}
            transparent
            opacity={0.72}
          />
        </mesh>
      </group>

      {/* Front Display, Notch / Dynamic Island / Home Button & Front Camera */}
      <ScreenSurface
        model={model}
        color={color}
        width={width}
        height={height}
        frontZ={frontZ}
        cornerRadius={cornerRadius}
        bezel={bezel}
        screenOn={screenOn}
        hoveredPartId={hoveredPartId}
        onHoverPart={onHoverPart}
      />

      {/* Rear Camera System, LiDAR & True Tone Flashlight */}
      <CameraModule
        model={model}
        color={color}
        panelWidth={width}
        panelHeight={height}
        backZ={backZ}
        flashlightOn={flashlightOn}
        hoveredPartId={hoveredPartId}
        onHoverPart={onHoverPart}
        onToggleFlashlight={onToggleFlashlight}
      />

      {/* Side Buttons, Camera Control, Antenna Bands & Charging Port */}
      <SideControls
        model={model}
        color={color}
        width={width}
        height={height}
        depth={depth}
        hoveredPartId={hoveredPartId}
        onHoverPart={onHoverPart}
      />
    </group>
  );
}
