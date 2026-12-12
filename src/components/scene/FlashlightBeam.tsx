import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FlashlightBeamProps {
  position: [number, number, number];
  radius: number;
  active: boolean;
  isHighlighted: boolean;
  onPointerOver: () => void;
  onPointerOut: () => void;
  onClick?: () => void;
}

const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uIntensity;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    // CylinderGeometry UV: vUv.y = 1.0 at LED origin (radiusTop), 0.0 at far wide end (radiusBottom)
    float distFade = pow(clamp(vUv.y, 0.0, 1.0), 2.1);
    float originSoft = smoothstep(1.0, 0.965, vUv.y);
    float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float edgeSoft = pow(ndotv, 2.2);

    float alpha = distFade * originSoft * edgeSoft * uOpacity * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// Soft radial-gradient glow right on the LED lens — never a hard disc, never bleeds onto lenses
const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float dist = length(vUv - vec2(0.5)) * 2.0;
    float falloff = pow(clamp(1.0 - dist, 0.0, 1.0), 2.8);
    gl_FragColor = vec4(1.0, 0.96, 0.86, falloff * 0.65 * uIntensity);
  }
`;

export function FlashlightBeam({
  position,
  radius,
  active,
  isHighlighted,
  onPointerOver,
  onPointerOut,
  onClick,
}: FlashlightBeamProps) {
  const intensityRef = useRef(0);
  const spotRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const outerBeamRef = useRef<THREE.Mesh>(null);
  const innerBeamRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const outerBeamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        uniforms: {
          uIntensity: { value: 0 },
          uColor: { value: new THREE.Color('#fff4d8') },
          uOpacity: { value: 0.34 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const innerBeamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        uniforms: {
          uIntensity: { value: 0 },
          uColor: { value: new THREE.Color('#ffffff') },
          uOpacity: { value: 0.4 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const haloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HALO_VERTEX_SHADER,
        fragmentShader: HALO_FRAGMENT_SHADER,
        uniforms: {
          uIntensity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      outerBeamMat.dispose();
      innerBeamMat.dispose();
      haloMat.dispose();
    };
  }, [outerBeamMat, innerBeamMat, haloMat]);

  useEffect(() => {
    if (spotRef.current && targetRef.current) {
      spotRef.current.target = targetRef.current;
    }
  }, []);

  useFrame((_, delta) => {
    const targetVal = active ? 1 : 0;
    intensityRef.current = THREE.MathUtils.lerp(
      intensityRef.current,
      targetVal,
      Math.min(1, delta * 9)
    );

    const k = intensityRef.current;
    outerBeamMat.uniforms.uIntensity.value = k;
    innerBeamMat.uniforms.uIntensity.value = k;
    haloMat.uniforms.uIntensity.value = k;

    const showBeams = k > 0.008;
    if (outerBeamRef.current) outerBeamRef.current.visible = showBeams;
    if (innerBeamRef.current) innerBeamRef.current.visible = showBeams;
    if (haloRef.current) haloRef.current.visible = showBeams;

    if (spotRef.current) {
      spotRef.current.intensity = k * 15;
    }
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = k * 4.2;
    }
  });

  const outerLength = 2.75;
  const innerLength = 1.85;
  const outerEndRadius = 0.84;
  const innerEndRadius = 0.36;

  return (
    <group position={position}>
      {/* Recessed metallic trim ring around LED */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.001]}>
        <cylinderGeometry args={[radius * 1.1, radius * 1.1, 0.004, 36]} />
        <meshStandardMaterial color="#b4b6bc" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* True Tone Diffuser Lens (Interactive hotspot) */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, -0.003]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onPointerOver();
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onPointerOut();
        }}
        onClick={(e) => {
          if (onClick) {
            e.stopPropagation();
            onClick();
          }
        }}
      >
        <cylinderGeometry args={[radius, radius, 0.004, 36]} />
        <meshStandardMaterial
          ref={ledMatRef}
          color={active ? '#fff9e8' : '#e9dfc9'}
          emissive="#fff2cf"
          emissiveIntensity={0}
          roughness={0.22}
          metalness={0.05}
          toneMapped={false}
        />
      </mesh>

      {/* Compact soft radial-gradient optical glow strictly within flash zone */}
      <mesh
        ref={haloRef}
        position={[0, 0, -0.006]}
        rotation={[0, Math.PI, 0]}
        visible={false}
        raycast={() => null}
      >
        <planeGeometry args={[radius * 2.5, radius * 2.5]} />
        <primitive object={haloMat} attach="material" />
      </mesh>

      {/* Subtle delicate white hover ring */}
      {isHighlighted && (
        <mesh position={[0, 0, -0.006]} rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[radius * 1.18, radius * 1.32, 36]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.62} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Spotlight target straight out the back (-Z) */}
      <object3D ref={targetRef} position={[0, 0, -3.2]} />

      {/* Real SpotLight shining out the back (-Z) */}
      <spotLight
        ref={spotRef}
        position={[0, 0, -0.015]}
        color="#fff6e2"
        intensity={0}
        distance={6.0}
        angle={0.54}
        penumbra={0.85}
        decay={1.35}
      />

      {/* Volumetric Outer Light Beam Frustum (64 radial segments for silky smoothness) */}
      <mesh
        ref={outerBeamRef}
        position={[0, 0, -outerLength / 2 - 0.005]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[radius * 0.78, outerEndRadius, outerLength, 64, 1, true]} />
        <primitive object={outerBeamMat} attach="material" />
      </mesh>

      {/* Volumetric Inner Hot Core Beam */}
      <mesh
        ref={innerBeamRef}
        position={[0, 0, -innerLength / 2 - 0.005]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[radius * 0.55, innerEndRadius, innerLength, 48, 1, true]} />
        <primitive object={innerBeamMat} attach="material" />
      </mesh>
    </group>
  );
}
