import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createPillGeometry, createRoundedRectShape, MM } from '../../utils/geometry';
import { getFrameMaterialProps } from '../../utils/materials';
import {
  buildActionButtonPartInfo,
  buildCameraControlPartInfo,
  buildPortPartInfo,
  buildPowerButtonPartInfo,
  buildVolumeButtonPartInfo,
} from '../../utils/partInfo';

interface SideControlsProps {
  model: IphoneModel;
  color: IphoneColor;
  width: number;
  height: number;
  depth: number;
  hoveredPartId: string | null;
  onHoverPart: (part: HoveredPart | null) => void;
  hideLeft?: boolean;
  hideRight?: boolean;
}

/**
 * Creates a sub-millimeter precision extruded rounded pill geometry without the 1 mm floor clamp,
 * ideal for crisp micro-hardware like the Ring/Silent orange indicator and tactile switch ridge.
 */
function createFinePillGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.0004
): THREE.ExtrudeGeometry {
  const safeBevel = Math.min(bevel, width * 0.28, height * 0.28, depth * 0.28);
  const innerW = Math.max(0.001, width - safeBevel * 2);
  const innerH = Math.max(0.001, height - safeBevel * 2);
  const radius = Math.min(innerW, innerH) / 2;
  const shape = createRoundedRectShape(innerW, innerH, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, depth - safeBevel * 2),
    bevelEnabled: safeBevel > 0,
    bevelSize: safeBevel,
    bevelThickness: safeBevel,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

export function SideControls({
  model,
  color,
  width,
  height,
  depth,
  hoveredPartId,
  onHoverPart,
  hideLeft = false,
  hideRight = false,
}: SideControlsProps) {
  const { geometry, dimensions } = model;
  const framePBR = getFrameMaterialProps(geometry.frameMaterial);

  // Default to Silent mode (toggle pushed toward -Z back glass, revealing the iconic vertical orange strip on +Z)
  const [isMuted, setIsMuted] = useState(true);
  const muteSliderRef = useRef<THREE.Group>(null);
  const mutePosZRef = useRef(0);

  const heightMm = height / MM;
  const isFoldable = geometry.formFactor === 'foldable';
  const isSE = geometry.frontStyle === 'home-button';
  const isRoundedFrame = geometry.frameStyle === 'rounded';
  const isAction = geometry.muteControl === 'action-button';
  const isUsbC = geometry.port === 'usb-c';

  // Physical side-button sizing (in world units, 1 mm = 0.01) matching Apple CAD proportions
  const btnDepth = Math.min(2.25 * MM, depth * 0.30);
  const btnProtrude = 0.75 * MM;
  const btnGeoThick = 1.8 * MM;
  // Center shifted slightly inward (+0.15 mm) so outer face sits exactly 0.75 mm proud with zero gap on curved rails
  const btnCenterOffset = btnGeoThick / 2 - btnProtrude;

  // Authentic physical button lengths & inter-button spacing (mm)
  const volLenMm = isFoldable ? 9.8 : isSE ? 10.2 : 11.4;
  const volGapMm = isFoldable ? 2.1 : isSE ? 2.2 : 2.5;
  const actionLenMm = isFoldable ? 6.8 : 7.5;
  const muteRecessLenMm = isSE ? 5.8 : 6.4;
  const topControlGapMm = isFoldable ? 5.2 : isSE ? 5.6 : 6.8;
  const powerLenMm = isFoldable ? 14.8 : isSE ? 10.8 : 17.6;
  const camCtrlLenMm = isFoldable ? 13.8 : 16.0;

  // Ring/Silent switch pocket is wider front-to-back (along Z) to allow horizontal Z-axis toggle travel
  const muteRecessW = isRoundedFrame
    ? Math.min(3.0 * MM, depth * 0.40)
    : Math.min(3.5 * MM, depth * 0.48);
  const muteRecessH = muteRecessLenMm * MM;
  const muteTravelZ = muteRecessW * 0.22;

  // Distance from top edge to center of Mute Switch / Action Button (mm), anchored physically rather than by raw height ratio
  const topControlFromTopMm = isFoldable
    ? 21.5
    : isSE
      ? 24.0
      : THREE.MathUtils.clamp(25.5 + (heightMm - 131.5) * 0.34, 25.0, 36.2);

  const topControlHalfLenMm = (isAction ? actionLenMm : muteRecessLenMm) / 2;
  const volUpFromTopMm = topControlFromTopMm + topControlHalfLenMm + topControlGapMm + volLenMm / 2;
  const volDownFromTopMm = volUpFromTopMm + volLenMm + volGapMm;

  // Side / Power button aligns across from the Volume Up–Down cluster (+1.4 mm below midpoint on Face ID iPhones,
  // or opposite Volume Up on Touch ID SE models)
  const powerFromTopMm = isSE
    ? volUpFromTopMm - 0.5
    : (volUpFromTopMm + volDownFromTopMm) / 2 + 1.4;

  // Camera Control sits on the lower-right edge (~34–39 mm from bottom edge) for landscape shutter ergonomics
  const camCtrlFromBottomMm = isFoldable
    ? 27.5
    : THREE.MathUtils.clamp(34.5 + (heightMm - 147.6) * 0.28, 33.5, 39.5);

  const leftX = -width / 2;
  const rightX = width / 2;
  const topY = height / 2;
  const bottomY = -height / 2;

  const topControlY = topY - topControlFromTopMm * MM;
  const volUpY = topY - volUpFromTopMm * MM;
  const volDownY = topY - volDownFromTopMm * MM;
  const powerY = topY - powerFromTopMm * MM;
  const camCtrlY = bottomY + camCtrlFromBottomMm * MM;

  // Dielectric antenna bands sit just past the corner radius curves
  const antennaOffsetFromEdge = (dimensions.cornerRadiusMm + 4.2) * MM;
  const topAntennaY = topY - antennaOffsetFromEdge;
  const bottomAntennaY = bottomY + antennaOffsetFromEdge;
  const antennaBandZ = isRoundedFrame ? depth * 0.42 : depth * 0.74;

  const isActionHovered = hoveredPartId === 'action-button';
  const isVolUpHovered = hoveredPartId === 'volume-up';
  const isVolDownHovered = hoveredPartId === 'volume-down';
  const isPowerHovered = hoveredPartId === 'power-button';
  const isCamCtrlHovered = hoveredPartId === 'camera-control';
  const isPortHovered = hoveredPartId === 'port';

  // Initialize mute toggle position cleanly when model or recess dimensions change
  useEffect(() => {
    const initialZ = isMuted ? -muteTravelZ : muteTravelZ;
    mutePosZRef.current = initialZ;
    if (muteSliderRef.current) {
      muteSliderRef.current.position.z = initialZ;
    }
  }, [model.id, muteTravelZ]);

  // Smooth mechanical front-to-back animation for the Ring/Silent switch along Z
  useFrame((_, delta) => {
    if (!muteSliderRef.current || isAction) return;
    const targetZ = isMuted ? -muteTravelZ : muteTravelZ;
    mutePosZRef.current = THREE.MathUtils.lerp(
      mutePosZRef.current,
      targetZ,
      Math.min(1, delta * 18)
    );
    muteSliderRef.current.position.z = mutePosZRef.current;
  });

  // Sculpted capsule / pill geometries for precision Apple hardware buttons & ports
  const geos = useMemo(() => {
    const volLen = volLenMm * MM;
    const powerLen = powerLenMm * MM;
    const actionLen = actionLenMm * MM;
    const camCtrlLen = camCtrlLenMm * MM;

    // Buttons are extruded along Z by default; rotated 90 deg around Y to protrude along X
    const volBtn = createPillGeometry(btnDepth, volLen, btnGeoThick, 0.0024);
    const volSeam = createPillGeometry(btnDepth + 0.0042, volLen + 0.0046, 0.008, 0.0012);

    const powerBtn = createPillGeometry(btnDepth, powerLen, btnGeoThick, 0.0024);
    const powerSeam = createPillGeometry(btnDepth + 0.0042, powerLen + 0.0046, 0.008, 0.0012);

    const actionBtn = createPillGeometry(btnDepth, actionLen, btnGeoThick, 0.0024);
    const actionSeam = createPillGeometry(btnDepth + 0.0042, actionLen + 0.0046, 0.008, 0.0012);

    // Authentic Apple Ring/Silent switch: CNC milled oval lip, recessed dark slot,
    // vertical orange silent enamel strip on +Z (front), and sculpted Z-sliding metallic toggle tab
    const muteRim = createPillGeometry(muteRecessW + 0.005, muteRecessH + 0.005, 0.010, 0.0018);
    const muteRecess = createPillGeometry(muteRecessW, muteRecessH, 0.010, 0.0014);
    const muteOrange = createFinePillGeometry(muteRecessW * 0.34, muteRecessH * 0.78, 0.0026, 0.0004);
    const muteSlider = createFinePillGeometry(muteRecessW * 0.45, muteRecessH * 0.80, 0.018, 0.0016);
    const muteSliderRidge = createFinePillGeometry(muteRecessW * 0.27, muteRecessH * 0.72, 0.0036, 0.0009);

    // Camera Control: flush chamfered metallic collar, micro gasket, and capacitive sapphire surface
    const camCtrlRim = createPillGeometry(btnDepth * 1.18, camCtrlLen, 0.008, 0.0014);
    const camCtrlGasket = createPillGeometry(btnDepth * 1.02, camCtrlLen - 0.008, 0.0084, 0.001);
    const camCtrlGlass = createPillGeometry(btnDepth * 0.90, camCtrlLen - 0.014, 0.0088, 0.0012);

    // Charging port bezel + dark cavity (extruded along Z, rotated +90 deg around X to face -Y)
    const portW = isUsbC ? 0.094 : 0.074;
    const portH = isUsbC ? 0.032 : 0.022;
    const portRim = createPillGeometry(portW + 0.012, portH + 0.01, 0.0035, 0.0015);
    const portCavity = createPillGeometry(portW, portH, 0.0045, 0.001);
    const portTongue = createPillGeometry(portW * 0.72, portH * 0.28, 0.005, 0.0006);

    return {
      volBtn,
      volSeam,
      powerBtn,
      powerSeam,
      actionBtn,
      actionSeam,
      muteRim,
      muteRecess,
      muteOrange,
      muteSlider,
      muteSliderRidge,
      camCtrlRim,
      camCtrlGasket,
      camCtrlGlass,
      portRim,
      portCavity,
      portTongue,
    };
  }, [
    btnDepth,
    btnGeoThick,
    volLenMm,
    powerLenMm,
    actionLenMm,
    camCtrlLenMm,
    muteRecessW,
    muteRecessH,
    isUsbC,
  ]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const speakerXs = [-0.195, -0.17, -0.145, -0.12, 0.12, 0.145, 0.17, 0.195, 0.22];

  return (
    <group>
      {/* LEFT SIDE: Ring/Silent Switch or Action Button + Closely Spaced Volume Up & Down */}
      {!hideLeft && (
        <group>
          {/* Ring / Silent Switch or Action Button */}
          <group
            position={[leftX, topControlY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(
                buildActionButtonPartInfo(model, [leftX - 0.03, topControlY, 0], isMuted)
              );
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
            onClick={(e) => {
              if (isAction) return;
              e.stopPropagation();
              const nextMuted = !isMuted;
              setIsMuted(nextMuted);
              onHoverPart(
                buildActionButtonPartInfo(model, [leftX - 0.03, topControlY, 0], nextMuted)
              );
            }}
          >
            {isAction ? (
              <>
                {/* Precision CNC milled clearance seam */}
                <mesh geometry={geos.actionSeam} position={[0.0034, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshStandardMaterial color="#0c0d11" roughness={0.85} />
                </mesh>
                {/* Sculpted pill Action Button */}
                <mesh
                  geometry={geos.actionBtn}
                  position={[btnCenterOffset, 0, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <meshPhysicalMaterial
                    color={color.frameHex}
                    emissive={isActionHovered ? '#ffffff' : '#000000'}
                    emissiveIntensity={isActionHovered ? 0.35 : 0}
                    metalness={framePBR.metalness}
                    roughness={framePBR.roughness}
                    clearcoat={framePBR.clearcoat}
                  />
                </mesh>
              </>
            ) : (
              <>
                {/* CNC chamfered outer housing lip around the switch recess */}
                <mesh geometry={geos.muteRim} position={[0.0044, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshPhysicalMaterial
                    color={color.frameHex}
                    metalness={framePBR.metalness}
                    roughness={framePBR.roughness}
                    clearcoat={framePBR.clearcoat}
                  />
                </mesh>
                {/* Recessed dark mechanical switch pocket */}
                <mesh geometry={geos.muteRecess} position={[0.0041, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshStandardMaterial color="#0b0c10" roughness={0.85} metalness={0.25} />
                </mesh>
                {/* Iconic vertical Apple orange silent indicator along the FRONT (+Z) side of the slot */}
                <mesh
                  geometry={geos.muteOrange}
                  position={[0.0001, 0, muteRecessW * 0.24]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <meshStandardMaterial
                    color="#f25c24"
                    emissive="#ff5a1f"
                    emissiveIntensity={0.08}
                    roughness={0.38}
                    metalness={0.05}
                  />
                </mesh>
                {/* Mechanical metallic toggle tab sliding FRONT (+Z Ring) <-> BACK (-Z Silent) */}
                <group ref={muteSliderRef}>
                  <mesh
                    geometry={geos.muteSlider}
                    position={[-0.0002, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  >
                    <meshPhysicalMaterial
                      color={color.frameHex}
                      emissive={isActionHovered ? '#ffffff' : '#000000'}
                      emissiveIntensity={isActionHovered ? 0.35 : 0}
                      metalness={framePBR.metalness}
                      roughness={framePBR.roughness}
                      clearcoat={framePBR.clearcoat}
                    />
                  </mesh>
                  {/* Tactile machined fingernail catch crown */}
                  <mesh
                    geometry={geos.muteSliderRidge}
                    position={[-0.009, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  >
                    <meshPhysicalMaterial
                      color={color.frameHex}
                      emissive={isActionHovered ? '#ffffff' : '#000000'}
                      emissiveIntensity={isActionHovered ? 0.35 : 0}
                      metalness={Math.min(1, framePBR.metalness + 0.04)}
                      roughness={Math.max(0.08, framePBR.roughness - 0.05)}
                      clearcoat={Math.min(1, framePBR.clearcoat + 0.15)}
                    />
                  </mesh>
                </group>
              </>
            )}
          </group>

          {/* Volume Up (chamfered pill + milled seam) */}
          <group
            position={[leftX, volUpY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildVolumeButtonPartInfo('up', [leftX - 0.03, volUpY, 0]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <mesh geometry={geos.volSeam} position={[0.0034, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh
              geometry={geos.volBtn}
              position={[btnCenterOffset, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <meshPhysicalMaterial
                color={color.frameHex}
                emissive={isVolUpHovered ? '#ffffff' : '#000000'}
                emissiveIntensity={isVolUpHovered ? 0.35 : 0}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={framePBR.clearcoat}
              />
            </mesh>
          </group>

          {/* Volume Down (closely paired ~2.5 mm below Volume Up) */}
          <group
            position={[leftX, volDownY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildVolumeButtonPartInfo('down', [leftX - 0.03, volDownY, 0]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <mesh geometry={geos.volSeam} position={[0.0034, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh
              geometry={geos.volBtn}
              position={[btnCenterOffset, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <meshPhysicalMaterial
                color={color.frameHex}
                emissive={isVolDownHovered ? '#ffffff' : '#000000'}
                emissiveIntensity={isVolDownHovered ? 0.35 : 0}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={framePBR.clearcoat}
              />
            </mesh>
          </group>

          {/* Precision antenna dielectric bands on left frame */}
          <mesh position={[leftX - 0.0004, topAntennaY, 0]}>
            <boxGeometry args={[0.0018, 0.013, antennaBandZ]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
          <mesh position={[leftX - 0.0004, bottomAntennaY, 0]}>
            <boxGeometry args={[0.0018, 0.013, antennaBandZ]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
        </group>
      )}

      {/* RIGHT SIDE: Sculpted Side/Power Button + Lower-Right Flush Camera Control */}
      {!hideRight && (
        <group>
          {/* Power / Side Button */}
          <group
            position={[rightX, powerY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildPowerButtonPartInfo(model, [rightX + 0.03, powerY, 0]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            <mesh geometry={geos.powerSeam} position={[-0.0034, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh
              geometry={geos.powerBtn}
              position={[-btnCenterOffset, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <meshPhysicalMaterial
                color={color.frameHex}
                emissive={isPowerHovered ? '#ffffff' : '#000000'}
                emissiveIntensity={isPowerHovered ? 0.35 : 0}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={framePBR.clearcoat}
              />
            </mesh>
          </group>

          {/* Camera Control: Flush metallic bezel + micro gasket + recessed capacitive sapphire crystal */}
          {geometry.hasCameraControl && (
            <group
              position={[rightX, camCtrlY, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverPart(buildCameraControlPartInfo([rightX + 0.03, camCtrlY, 0]));
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverPart(null);
              }}
            >
              {/* Outer chamfered metallic bezel collar */}
              <mesh geometry={geos.camCtrlRim} position={[-0.0032, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <meshPhysicalMaterial
                  color={isCamCtrlHovered ? '#e5e7eb' : color.frameHex}
                  emissive={isCamCtrlHovered ? '#ffffff' : '#000000'}
                  emissiveIntensity={isCamCtrlHovered ? 0.35 : 0}
                  metalness={0.95}
                  roughness={0.14}
                />
              </mesh>
              {/* Micro recessed dark gasket perimeter */}
              <mesh geometry={geos.camCtrlGasket} position={[-0.0031, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <meshStandardMaterial color="#090a0e" roughness={0.85} />
              </mesh>
              {/* Flush capacitive sapphire glass surface */}
              <mesh geometry={geos.camCtrlGlass} position={[-0.003, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <meshPhysicalMaterial
                  color="#14161c"
                  emissive={isCamCtrlHovered ? '#ffffff' : '#000000'}
                  emissiveIntensity={isCamCtrlHovered ? 0.2 : 0}
                  metalness={0.2}
                  roughness={0.05}
                  clearcoat={1}
                  clearcoatRoughness={0.03}
                />
              </mesh>
            </group>
          )}

          {/* Antenna bands on right frame */}
          <mesh position={[rightX + 0.0004, topAntennaY, 0]}>
            <boxGeometry args={[0.0018, 0.013, antennaBandZ]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
          <mesh position={[rightX + 0.0004, bottomAntennaY, 0]}>
            <boxGeometry args={[0.0018, 0.013, antennaBandZ]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
        </group>
      )}

      {/* BOTTOM EDGE: Detailed USB-C / Lightning Port + Pentalobe Screws + Chamfered Speakers */}
      <group position={[0, bottomY, 0]}>
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverPart(buildPortPartInfo(model, [0, bottomY - 0.03, 0]));
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'auto';
            onHoverPart(null);
          }}
        >
          {/* Outer chamfered metallic port collar */}
          <mesh geometry={geos.portRim} position={[0, -0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <meshPhysicalMaterial
              color={isPortHovered ? '#ffffff' : color.frameHex}
              emissive={isPortHovered ? '#ffffff' : '#000000'}
              emissiveIntensity={isPortHovered ? 0.38 : 0}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>

          {/* Deep dark recessed oval socket cavity */}
          <mesh geometry={geos.portCavity} position={[0, -0.0008, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#07080b" roughness={0.75} metalness={0.25} />
          </mesh>

          {isUsbC ? (
            <>
              {/* Precision internal USB-C tongue */}
              <mesh geometry={geos.portTongue} position={[0, -0.0014, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#272930" metalness={0.55} roughness={0.35} />
              </mesh>
              {/* Subtle gold-plated contact pin strip along tongue */}
              <mesh position={[0, -0.0018, 0.0038]}>
                <boxGeometry args={[0.056, 0.0012, 0.0015]} />
                <meshStandardMaterial color="#c8a85e" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.0018, -0.0038]}>
                <boxGeometry args={[0.056, 0.0012, 0.0015]} />
                <meshStandardMaterial color="#c8a85e" metalness={0.9} roughness={0.25} />
              </mesh>
            </>
          ) : (
            /* Lightning internal metallic retention tabs & gold pins */
            <>
              {[-0.022, -0.014, -0.006, 0.002, 0.01, 0.018].map((px) => (
                <mesh key={px} position={[px, -0.0014, 0.005]}>
                  <boxGeometry args={[0.0035, 0.0015, 0.002]} />
                  <meshStandardMaterial color="#c8a85e" metalness={0.92} roughness={0.22} />
                </mesh>
              ))}
            </>
          )}
        </group>

        {/* Detailed Pentalobe Screws (outer metallic head + tiny recessed dark star core) */}
        {[-0.082, 0.082].map((sx) => (
          <group key={sx} position={[sx, -0.0005, 0]}>
            <mesh>
              <cylinderGeometry args={[0.0085, 0.0085, 0.0024, 18]} />
              <meshPhysicalMaterial color={color.frameHex} metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, -0.0007, 0]}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.0022, 5]} />
              <meshStandardMaterial color="#101116" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Chamfered Speaker & Microphone Perforations */}
        {speakerXs.map((hx) => (
          <group key={hx} position={[hx, -0.0006, 0]}>
            <mesh>
              <cylinderGeometry args={[0.0092, 0.008, 0.0016, 16]} />
              <meshStandardMaterial color="#2a2c34" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.0006, 0]}>
              <cylinderGeometry args={[0.0068, 0.0068, 0.002, 14]} />
              <meshStandardMaterial color="#060709" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
