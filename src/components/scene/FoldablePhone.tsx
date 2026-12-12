import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createHalfRoundedRectShape, createRoundedRectShape, MM } from '../../utils/geometry';
import { getBackMaterialProps, getFrameMaterialProps } from '../../utils/materials';
import { buildCameraPartInfo, buildDisplayPartInfo, buildHingePartInfo } from '../../utils/partInfo';
import { CameraModule } from './CameraModule';
import { SideControls } from './SideControls';

interface FoldablePhoneProps {
  model: IphoneModel;
  color: IphoneColor;
  isUnfolded: boolean;
  flashlightOn: boolean;
  screenOn: boolean;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
  onToggleFlashlight: () => void;
}

function createFoldScreenTexture(accentHex: string, title: string, isInner: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = isInner ? 1024 : 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#05060b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createRadialGradient(
    canvas.width * 0.5,
    canvas.height * 0.45,
    20,
    canvas.width * 0.5,
    canvas.height * 0.5,
    isInner ? 480 : 360
  );
  grad.addColorStop(0, `${accentHex}45`);
  grad.addColorStop(0.5, 'rgba(59,130,246,0.18)');
  grad.addColorStop(1, 'rgba(5,6,11,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(canvas.width * 0.5, canvas.height * 0.55, (isInner ? 160 : 110) + i * 48, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `600 ${isInner ? 108 : 84}px -apple-system, BlinkMacSystemFont, Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('9:41', canvas.width / 2, 240);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = `500 ${isInner ? 26 : 22}px -apple-system, BlinkMacSystemFont, Inter, sans-serif`;
  ctx.fillText(title, canvas.width / 2, 145);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function FoldablePhone({
  model,
  color,
  isUnfolded,
  flashlightOn,
  screenOn,
  hoveredPartId,
  onHoverPart,
  onToggleFlashlight,
}: FoldablePhoneProps) {
  const { dimensions, geometry } = model;
  const totalHeight = dimensions.heightMm * MM;
  const unfoldedWidth = (dimensions.unfoldedWidthMm ?? 164.6) * MM;
  const halfWidth = unfoldedWidth / 2;
  const halfDepth = (dimensions.unfoldedThicknessMm ?? 5.2) * MM;
  const cornerR = dimensions.cornerRadiusMm * MM;

  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const rootRef = useRef<THREE.Group>(null);
  const foldProgress = useRef(isUnfolded ? 1 : 0);
  const screenPowerRef = useRef(screenOn ? 1 : 0);
  const innerLeftMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerRightMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const outerMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const offColor = useMemo(() => new THREE.Color('#000000'), []);
  const onColor = useMemo(() => new THREE.Color('#ffffff'), []);

  const framePBR = getFrameMaterialProps(geometry.frameMaterial);
  const backPBR = getBackMaterialProps(geometry.backFinish);

  // Build left and right half chassis geometries
  const {
    leftChassisGeo,
    rightChassisGeo,
    halfBackGeo,
    leftInnerScreenGeo,
    rightInnerScreenGeo,
    outerScreenGeo,
  } = useMemo(() => {
      const bevel = 0.008;
      const extrudeOpts = {
        depth: Math.max(0.01, halfDepth - bevel * 2),
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 4,
        curveSegments: 20,
      };

      const leftShape = createHalfRoundedRectShape(
        halfWidth - bevel * 2,
        totalHeight - bevel * 2,
        cornerR - bevel,
        'left'
      );
      const lGeo = new THREE.ExtrudeGeometry(leftShape, extrudeOpts);
      lGeo.center();

      const rightShape = createHalfRoundedRectShape(
        halfWidth - bevel * 2,
        totalHeight - bevel * 2,
        cornerR - bevel,
        'right'
      );
      const rGeo = new THREE.ExtrudeGeometry(rightShape, extrudeOpts);
      rGeo.center();

      const backShape = createHalfRoundedRectShape(
        halfWidth - 0.02,
        totalHeight - 0.02,
        cornerR - 0.01,
        'right'
      );
      const bGeo = new THREE.ShapeGeometry(backShape, 18);

      // Left inner screen half: maps to U in [0, 0.5]
      const innerLeftShape = createHalfRoundedRectShape(
        halfWidth - 0.022,
        totalHeight - 0.038,
        cornerR - 0.02,
        'left'
      );
      const ilGeo = new THREE.ShapeGeometry(innerLeftShape, 18);
      const ilPos = ilGeo.attributes.position;
      const ilUv = ilGeo.attributes.uv;
      for (let i = 0; i < ilPos.count; i++) {
        const uHalf = (ilPos.getX(i) + halfWidth / 2) / halfWidth;
        ilUv.setXY(i, uHalf * 0.5, (ilPos.getY(i) + totalHeight / 2) / totalHeight);
      }
      ilUv.needsUpdate = true;

      // Right inner screen half: maps to U in [0.5, 1.0] (seamless, unmirrored 7.6" canvas!)
      const innerRightShape = createHalfRoundedRectShape(
        halfWidth - 0.022,
        totalHeight - 0.038,
        cornerR - 0.02,
        'right'
      );
      const irGeo = new THREE.ShapeGeometry(innerRightShape, 18);
      const irPos = irGeo.attributes.position;
      const irUv = irGeo.attributes.uv;
      for (let i = 0; i < irPos.count; i++) {
        const uHalf = (irPos.getX(i) + halfWidth / 2) / halfWidth;
        irUv.setXY(i, 0.5 + uHalf * 0.5, (irPos.getY(i) + totalHeight / 2) / totalHeight);
      }
      irUv.needsUpdate = true;

      const oShape = createRoundedRectShape(halfWidth - 0.055, totalHeight - 0.055, cornerR - 0.02);
      const oGeo = new THREE.ShapeGeometry(oShape, 18);
      const opos = oGeo.attributes.position;
      const ouv = oGeo.attributes.uv;
      for (let i = 0; i < opos.count; i++) {
        ouv.setXY(
          i,
          (opos.getX(i) + (halfWidth - 0.055) / 2) / (halfWidth - 0.055),
          (opos.getY(i) + (totalHeight - 0.055) / 2) / (totalHeight - 0.055)
        );
      }
      ouv.needsUpdate = true;

      return {
        leftChassisGeo: lGeo,
        rightChassisGeo: rGeo,
        halfBackGeo: bGeo,
        leftInnerScreenGeo: ilGeo,
        rightInnerScreenGeo: irGeo,
        outerScreenGeo: oGeo,
      };
    }, [halfWidth, totalHeight, halfDepth, cornerR]);

  const innerTex = useMemo(
    () => createFoldScreenTexture(color.swatchHex, 'iPhone Duo · 7.6" Inner', true),
    [color.swatchHex]
  );
  const outerTex = useMemo(
    () => createFoldScreenTexture(color.swatchHex, 'iPhone Duo · 5.4"', false),
    [color.swatchHex]
  );

  useEffect(() => {
    return () => {
      leftChassisGeo.dispose();
      rightChassisGeo.dispose();
      halfBackGeo.dispose();
      leftInnerScreenGeo.dispose();
      rightInnerScreenGeo.dispose();
      outerScreenGeo.dispose();
      innerTex.dispose();
      outerTex.dispose();
    };
  }, [
    leftChassisGeo,
    rightChassisGeo,
    halfBackGeo,
    leftInnerScreenGeo,
    rightInnerScreenGeo,
    outerScreenGeo,
    innerTex,
    outerTex,
  ]);

  // Smooth fold/unfold animation inside useFrame (no React re-renders)
  // Right wing stays aligned with front/back axes; left wing folds 180 deg around hinge (+Z edge)
  useFrame((_, delta) => {
    const target = isUnfolded ? 1 : 0;
    foldProgress.current = THREE.MathUtils.lerp(foldProgress.current, target, Math.min(1, delta * 5.2));
    const t = foldProgress.current;
    const closed = 1 - t;

    if (leftWingRef.current) {
      leftWingRef.current.rotation.y = closed * Math.PI * 0.992;
      leftWingRef.current.position.z = halfDepth * 0.52;
    }
    if (rightWingRef.current) {
      rightWingRef.current.rotation.y = 0;
      rightWingRef.current.position.z = 0;
    }
    // Keep folded/unfolded chassis centered at (0, 0, 0)
    if (rootRef.current) {
      rootRef.current.position.x = -closed * (halfWidth * 0.5);
      rootRef.current.position.z = -closed * (halfDepth * 0.5);
    }

    // Smoothly power off/on both inner 7.6" and outer 5.4" OLED displays
    const targetPower = screenOn ? 1 : 0;
    screenPowerRef.current = THREE.MathUtils.lerp(
      screenPowerRef.current,
      targetPower,
      Math.min(1, delta * 8)
    );
    const p = screenPowerRef.current;
    const baseEmissive = hoveredPartId === 'display' ? 1.2 : 0.72;
    for (const mat of [innerLeftMatRef.current, innerRightMatRef.current, outerMatRef.current]) {
      if (mat) {
        mat.color.copy(offColor).lerp(onColor, p);
        mat.emissiveIntensity = baseEmissive * p;
      }
    }
  });

  const isHingeHovered = hoveredPartId === 'hinge';
  const isDisplayHovered = hoveredPartId === 'display';
  const isFrontCamHovered = hoveredPartId === 'cam-front';

  return (
    <group ref={rootRef}>
      {/* Central Titanium Precision Hinge */}
      <mesh
        position={[0, 0, -halfDepth * 0.15]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverPart(buildHingePartInfo(isUnfolded, [0, 0, -0.05]));
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHoverPart(null);
        }}
      >
        <cylinderGeometry args={[halfDepth * 0.62, halfDepth * 0.62, totalHeight * 0.96, 20]} />
        <meshPhysicalMaterial
          color={isHingeHovered ? '#3b82f6' : color.frameHex}
          emissive={isHingeHovered ? '#2563eb' : '#000000'}
          emissiveIntensity={isHingeHovered ? 0.5 : 0}
          metalness={framePBR.metalness}
          roughness={framePBR.roughness}
        />
      </mesh>

      {/* LEFT WING (Outer 5.4" Display on back, left half of 7.6" Inner OLED on front) */}
      <group ref={leftWingRef} position={[-0.004, 0, halfDepth * 0.52]}>
        <group position={[-halfWidth / 2, 0, -halfDepth * 0.52]}>
          <mesh geometry={leftChassisGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={color.frameHex}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
              clearcoat={framePBR.clearcoat}
            />
          </mesh>

          {/* Inner OLED Left Half (+Z) */}
          <mesh
            geometry={leftInnerScreenGeo}
            position={[0.005, 0, halfDepth / 2 + 0.002]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildDisplayPartInfo(model, [-halfWidth / 2, 0.05, halfDepth / 2 + 0.04]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <meshPhysicalMaterial
              ref={innerLeftMatRef}
              map={innerTex}
              emissive="#182236"
              emissiveMap={innerTex}
              emissiveIntensity={screenOn ? (isDisplayHovered ? 1.2 : 0.72) : 0}
              roughness={0.08}
              clearcoat={0.9}
            />
          </mesh>

          {/* Outer 5.4" Cover Display (-Z) */}
          <mesh
            geometry={outerScreenGeo}
            position={[0, 0, -halfDepth / 2 - 0.002]}
            rotation={[0, Math.PI, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildDisplayPartInfo(model, [-halfWidth / 2, 0.05, -halfDepth / 2 - 0.04]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <meshPhysicalMaterial
              ref={outerMatRef}
              map={outerTex}
              emissive="#182236"
              emissiveMap={outerTex}
              emissiveIntensity={screenOn ? (isDisplayHovered ? 1.2 : 0.72) : 0}
              roughness={0.05}
              clearcoat={1}
            />
          </mesh>

          {/* Outer Cover Dynamic Island & Selfie Camera */}
          <mesh position={[0, totalHeight / 2 - 0.075, -halfDepth / 2 - 0.0032]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.14, 0.042]} />
            <meshBasicMaterial color="#030305" />
          </mesh>
          <mesh
            position={[-0.032, totalHeight / 2 - 0.075, -halfDepth / 2 - 0.004]}
            rotation={[0, Math.PI, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildCameraPartInfo(model.frontCamera, [-halfWidth / 2, totalHeight / 2 - 0.08, -0.05]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <circleGeometry args={[0.017, 20]} />
            <meshPhysicalMaterial color={isFrontCamHovered ? '#3b82f6' : '#0b1736'} roughness={0.05} />
          </mesh>

          {/* Left side controls */}
          <SideControls
            model={model}
            color={color}
            width={halfWidth}
            height={totalHeight}
            depth={halfDepth}
            hoveredPartId={hoveredPartId}
            onHoverPart={onHoverPart}
            hideRight
          />
        </group>
      </group>

      {/* RIGHT WING (Rear Camera Bar & Flashlight on back, right half of 7.6" Inner OLED on front) */}
      <group ref={rightWingRef} position={[0.004, 0, 0]}>
        <group position={[halfWidth / 2, 0, 0]}>
          <mesh geometry={rightChassisGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={color.frameHex}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
              clearcoat={framePBR.clearcoat}
            />
          </mesh>

          {/* Inner OLED Right Half (+Z) */}
          <mesh
            geometry={rightInnerScreenGeo}
            position={[-0.005, 0, halfDepth / 2 + 0.002]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildDisplayPartInfo(model, [halfWidth / 2, 0.05, halfDepth / 2 + 0.04]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <meshPhysicalMaterial
              ref={innerRightMatRef}
              map={innerTex}
              emissive="#182236"
              emissiveMap={innerTex}
              emissiveIntensity={screenOn ? (isDisplayHovered ? 1.2 : 0.72) : 0}
              roughness={0.08}
              clearcoat={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Matte Ceramic Rear Panel (-Z) */}
          <mesh
            geometry={halfBackGeo}
            position={[0, 0, -halfDepth / 2 - 0.001]}
            rotation={[0, Math.PI, 0]}
            receiveShadow
          >
            <meshPhysicalMaterial
              color={color.backHex}
              metalness={backPBR.metalness}
              roughness={backPBR.roughness}
              clearcoat={backPBR.clearcoat}
            />
          </mesh>

          {/* Rear Dual Fusion Camera Bar & Flashlight */}
          <CameraModule
            model={model}
            color={color}
            panelWidth={halfWidth}
            panelHeight={totalHeight}
            backZ={-halfDepth / 2}
            flashlightOn={flashlightOn}
            hoveredPartId={hoveredPartId}
            onHoverPart={onHoverPart}
            onToggleFlashlight={onToggleFlashlight}
          />

          {/* Right side controls (Power + Camera Control + USB-C port) */}
          <SideControls
            model={model}
            color={color}
            width={halfWidth}
            height={totalHeight}
            depth={halfDepth}
            hoveredPartId={hoveredPartId}
            onHoverPart={onHoverPart}
            hideLeft
          />
        </group>
      </group>
    </group>
  );
}
