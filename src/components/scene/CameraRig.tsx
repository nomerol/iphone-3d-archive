import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraPreset } from '../../types/iphone';

interface CameraRigProps {
  /** Only triggers a camera glide when trigger increments (explicit preset click or initial load) */
  presetCommand: { preset: CameraPreset; trigger: number };
  flashlightOn: boolean;
  isWideModel: boolean;
  onUserOrbit: () => void;
}

const PRESET_VIEWS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { pos: [-1.75, 0.38, -2.75], target: [0, 0, 0] },
  front: { pos: [0, 0, 3.15], target: [0, 0, 0] },
  back: { pos: [0, 0, -3.15], target: [0, 0, 0] },
  cameras: { pos: [0.35, 0.55, -1.68], target: [0.08, 0.44, -0.05] },
  side: { pos: [2.95, 0.05, 0.18], target: [0, 0, 0] },
};

export function CameraRig({
  presetCommand,
  flashlightOn,
  isWideModel,
  onUserOrbit,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();

  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...PRESET_VIEWS.iso.pos));
  const goalTarget = useRef(new THREE.Vector3(...PRESET_VIEWS.iso.target));
  const prevFlashRef = useRef(flashlightOn);

  const isWideRef = useRef(isWideModel);
  const sizeRef = useRef(size);
  isWideRef.current = isWideModel;
  sizeRef.current = size;

  // Move camera ONLY when presetCommand.trigger changes (initial mount or explicit preset button click)
  useEffect(() => {
    const view = PRESET_VIEWS[presetCommand.preset];
    const { width, height } = sizeRef.current;
    const aspect = width / Math.max(1, height);
    const narrowFactor = aspect < 0.85 ? Math.min(1.6, 0.88 / Math.max(0.42, aspect)) : 1;
    const wideModelFactor = isWideRef.current && presetCommand.preset !== 'cameras' ? 1.32 : 1;
    const scale = narrowFactor * wideModelFactor;

    goalPos.current.set(view.pos[0] * scale, view.pos[1] * scale, view.pos[2] * scale);
    goalTarget.current.set(...view.target);
    animatingRef.current = true;
  }, [presetCommand.preset, presetCommand.trigger]);

  // If user activates flashlight while looking straight at the front screen, orbit gently to rear 3/4
  useEffect(() => {
    if (flashlightOn && !prevFlashRef.current) {
      if (camera.position.z > 0.2) {
        goalPos.current.set(-1.6, 0.3, -2.75);
        goalTarget.current.set(0, 0, -0.15);
        animatingRef.current = true;
      }
    }
    prevFlashRef.current = flashlightOn;
  }, [flashlightOn, camera]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const speed = Math.min(1, delta * 5.2);
    camera.position.lerp(goalPos.current, speed);
    controlsRef.current.target.lerp(goalTarget.current, speed);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goalPos.current) < 0.012 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.012
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.85}
      zoomSpeed={0.9}
      minDistance={1.05}
      maxDistance={6.5}
      onStart={() => {
        animatingRef.current = false;
        onUserOrbit();
      }}
    />
  );
}
