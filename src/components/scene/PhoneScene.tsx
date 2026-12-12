import { Suspense, useRef } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, SMAA } from '@react-three/postprocessing';
import { SMAAPreset } from 'postprocessing';
import * as THREE from 'three';
import type { CameraPreset, HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { MM } from '../../utils/geometry';
import { CameraRig } from './CameraRig';
import { FoldablePhone } from './FoldablePhone';
import { HoverTooltip3D } from './HoverTooltip3D';
import { ProceduralPhone } from './ProceduralPhone';

interface PhoneSceneProps {
  model: IphoneModel;
  color: IphoneColor;
  flashlightOn: boolean;
  screenOn: boolean;
  isUnfolded: boolean;
  presetCommand: { preset: CameraPreset; trigger: number };
  hoveredPart: HoveredPart | null;
  highlightedPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
  onToggleFlashlight: () => void;
  onUserOrbit: () => void;
}

const STUDIO_BG = new THREE.Color('#090a0f');
const DARK_ROOM_BG = new THREE.Color('#010103');

function StudioLighting({ flashlightOn }: { flashlightOn: boolean }) {
  const { scene } = useThree();
  const dimRef = useRef(0);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const bgRef = useRef(STUDIO_BG.clone());

  useFrame((_, delta) => {
    const target = flashlightOn ? 1 : 0;
    dimRef.current = THREE.MathUtils.lerp(dimRef.current, target, Math.min(1, delta * 4.5));
    const d = dimRef.current;

    const lightFactor = THREE.MathUtils.lerp(1.0, 0.14, d);
    if (ambientRef.current) ambientRef.current.intensity = 0.42 * lightFactor;
    if (keyRef.current) keyRef.current.intensity = 1.65 * lightFactor;
    if (rimRef.current) rimRef.current.intensity = 1.15 * lightFactor;
    if (fillRef.current) fillRef.current.intensity = 0.75 * lightFactor;

    scene.environmentIntensity = THREE.MathUtils.lerp(1.0, 0.16, d);
    bgRef.current.copy(STUDIO_BG).lerp(DARK_ROOM_BG, d);
    scene.background = bgRef.current;
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.42} color="#dce7ff" />
      <directionalLight
        ref={keyRef}
        position={[3.5, 4.2, -3.5]}
        intensity={1.65}
        color="#ffffff"
      />
      <directionalLight
        ref={rimRef}
        position={[-3.5, 2.0, 3.2]}
        intensity={1.15}
        color="#bfd6ff"
      />
      <directionalLight
        ref={fillRef}
        position={[0, -2.5, -2.5]}
        intensity={0.75}
        color="#e5ecff"
      />

      {/* High-resolution 1024px baked studio cubemap (frames=1 -> zero per-frame GPU cost, razor-smooth screen reflections!) */}
      <Environment resolution={1024} frames={1}>
        {/* Broad soft overhead canopy */}
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 6, -2]}
          scale={[12, 4.5, 1]}
          rotation={[Math.PI / 2.4, 0, 0]}
          color="#ffffff"
        />
        {/* Left cool studio softbox for crisp chamfer highlights */}
        <Lightformer
          form="rect"
          intensity={1.7}
          position={[-6, 1.5, 2.5]}
          scale={[4.5, 9, 1]}
          rotation={[0, Math.PI / 2.3, 0]}
          color="#ddeaff"
        />
        {/* Right warm studio softbox */}
        <Lightformer
          form="rect"
          intensity={1.75}
          position={[6, 1.8, -1.5]}
          scale={[4.5, 9, 1]}
          rotation={[0, -Math.PI / 2.3, 0]}
          color="#fff5e8"
        />
        {/* Gentle wide front-overhead gradient fill (no sharp ring artifact on black glass!) */}
        <Lightformer
          form="rect"
          intensity={0.65}
          position={[0, 4.2, 6.5]}
          scale={[10, 3.2, 1]}
          rotation={[Math.PI / 5, Math.PI, 0]}
          color="#cfdcf2"
        />
        {/* Subtle bottom rim bounce */}
        <Lightformer
          form="rect"
          intensity={0.5}
          position={[0, -5, 1.5]}
          scale={[10, 4, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          color="#8fa6c9"
        />
      </Environment>
    </>
  );
}

export function PhoneScene({
  model,
  color,
  flashlightOn,
  screenOn,
  isUnfolded,
  presetCommand,
  hoveredPart,
  highlightedPartId,
  onHoverPart,
  onToggleFlashlight,
  onUserOrbit,
}: PhoneSceneProps) {
  const shadowY = -(model.dimensions.heightMm * MM) / 2 - 0.14;
  const activeHighlight = hoveredPart?.id ?? highlightedPartId;
  const isWideModel = model.geometry.formFactor === 'foldable' && isUnfolded;

  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [-1.75, 0.38, -2.75], fov: 36, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onPointerMissed={() => onHoverPart(null)}
      >
        <Suspense fallback={null}>
          <StudioLighting flashlightOn={flashlightOn} />

          {/* Subtle dark studio backdrop plane to catch real SpotLight beam softly */}
          <mesh position={[0, shadowY - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[7, 64]} />
            <meshStandardMaterial
              color={flashlightOn ? '#0c0d12' : '#090a0f'}
              roughness={0.82}
              metalness={0.15}
            />
          </mesh>

          <group>
            {model.geometry.formFactor === 'foldable' ? (
              <FoldablePhone
                model={model}
                color={color}
                isUnfolded={isUnfolded}
                flashlightOn={flashlightOn}
                screenOn={screenOn}
                hoveredPartId={activeHighlight}
                onHoverPart={onHoverPart}
                onToggleFlashlight={onToggleFlashlight}
              />
            ) : (
              <ProceduralPhone
                model={model}
                color={color}
                flashlightOn={flashlightOn}
                screenOn={screenOn}
                hoveredPartId={activeHighlight}
                onHoverPart={onHoverPart}
                onToggleFlashlight={onToggleFlashlight}
              />
            )}
          </group>

          {/* Baked soft shadow (frames=1 = zero per-frame GPU cost) */}
          <ContactShadows
            key={`${model.id}-${isUnfolded}`}
            position={[0, shadowY, 0]}
            opacity={flashlightOn ? 0.2 : 0.55}
            scale={3.6}
            blur={2.4}
            far={2.2}
            frames={1}
            resolution={256}
          />

          <CameraRig
            presetCommand={presetCommand}
            flashlightOn={flashlightOn}
            isWideModel={isWideModel}
            onUserOrbit={onUserOrbit}
          />

          {/* Hardware 4x MSAA + SMAA High anti-aliasing + mipmapBlur Bloom for flashlight */}
          <EffectComposer multisampling={4}>
            <Bloom
              mipmapBlur
              luminanceThreshold={1.15}
              intensity={flashlightOn ? 1.1 : 0.3}
              radius={0.55}
            />
            <SMAA preset={SMAAPreset.HIGH} />
          </EffectComposer>
        </Suspense>
      </Canvas>

      {/* Always-on crisp native-DPI floating HUD inspector card */}
      <HoverTooltip3D part={hoveredPart} />
    </div>
  );
}
