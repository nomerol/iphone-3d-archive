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
    float distFade = pow(clamp(vUv.y, 0.0, 1.0), 1.9);
    // Softly feather the exact origin edge so there is no hard cut right at the diffuser
    float originSoft = smoothstep(1.0, 0.96, vUv.y);
    // Soft Fresnel-like edge rolloff so silhouette sides fade smoothly into air
    float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float edgeSoft = pow(ndotv, 1.85);

    float alpha = distFade * originSoft * edgeSoft * uOpacity * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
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
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const outerBeamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        uniforms: {
          uIntensity: { value: 0 },
          uColor: { value: new THREE.Color('#fff4d8') },
          uOpacity: { value: 0.36 },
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
          uOpacity: { value: 0.44 },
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
    };
  }, [outerBeamMat, innerBeamMat]);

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

    const showBeams = k > 0.008;
    if (outerBeamRef.current) outerBeamRef.current.visible = showBeams;
    if (innerBeamRef.current) innerBeamRef.current.visible = showBeams;

    if (spotRef.current) {
      spotRef.current.intensity = k * 16;
    }
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = k * 5.2;
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = k * 0.45;
    }
  });

  const outerLength = 2.75;
  const innerLength = 1.85;
  const outerEndRadius = 0.88;
  const innerEndRadius = 0.38;

  return (
    <group position={position}>
      {/* Recessed metallic trim ring around LED */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.001]}>
        <cylinderGeometry args={[radius * 1.12, radius * 1.12, 0.004, 32]} />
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
        <cylinderGeometry args={[radius, radius, 0.004, 32]} />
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

      {/* Soft lens-surface optical glow disc */}
      <mesh position={[0, 0, -0.007]} rotation={[0, Math.PI, 0]} raycast={() => null}>
        <circleGeometry args={[radius * 2.2, 32]} />
        <meshBasicMaterial
          ref={haloMatRef}
          color="#fff4d6"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle highlight ring on hover */}
      {isHighlighted && (
        <mesh position={[0, 0, -0.006]} rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[radius * 1.25, radius * 1.55, 36]} />
          <meshBasicMaterial color="#60a5fa" transparent opacity={0.9} side={THREE.DoubleSide} />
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
        angle={0.56}
        penumbra={0.85}
        decay={1.35}
      />

      {/*
        Volumetric Outer Light Beam Frustum:
        +Math.PI/2 around X maps +Y (radiusTop = LED size) to +Z (at LED z=0)
        and -Y (radiusBottom = wide cone) to -Z (expanding outward away from back of phone).
      */}
      <mesh
        ref={outerBeamRef}
        position={[0, 0, -outerLength / 2 - 0.005]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[radius * 0.85, outerEndRadius, outerLength, 44, 1, true]} />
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
        <cylinderGeometry args={[radius * 0.65, innerEndRadius, innerLength, 36, 1, true]} />
        <primitive object={innerBeamMat} attach="material" />
      </mesh>
    </group>
  );
}
