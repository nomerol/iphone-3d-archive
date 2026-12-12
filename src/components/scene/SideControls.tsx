import { useEffect, useMemo } from 'react';
import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
import { createPillGeometry } from '../../utils/geometry';
import { getFrameMaterialProps } from '../../utils/materials';
import {
  buildActionButtonPartInfo,
  buildCameraControlPartInfo,
  buildPortPartInfo,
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
  const { geometry } = model;
  const framePBR = getFrameMaterialProps(geometry.frameMaterial);

  const btnDepth = Math.min(0.025, depth * 0.34);
  const btnProtrude = 0.011;
  const isAction = geometry.muteControl === 'action-button';
  const isUsbC = geometry.port === 'usb-c';

  const leftX = -width / 2;
  const rightX = width / 2;
  const bottomY = -height / 2;

  const isActionHovered = hoveredPartId === 'action-button';
  const isCamCtrlHovered = hoveredPartId === 'camera-control';
  const isPortHovered = hoveredPartId === 'port';

  // Sculpted capsule / pill geometries for precision Apple hardware buttons & ports
  const geos = useMemo(() => {
    // Buttons are extruded along Z by default; we rotate them 90 deg around Y to protrude along X
    const volBtn = createPillGeometry(btnDepth, 0.104, btnProtrude + 0.004, 0.003);
    const volSeam = createPillGeometry(btnDepth + 0.005, 0.11, 0.003, 0.001);

    const powerBtn = createPillGeometry(btnDepth, 0.156, btnProtrude + 0.004, 0.003);
    const powerSeam = createPillGeometry(btnDepth + 0.005, 0.162, 0.003, 0.001);

    const actionBtn = createPillGeometry(btnDepth, 0.072, btnProtrude + 0.004, 0.003);
    const actionSeam = createPillGeometry(btnDepth + 0.005, 0.078, 0.003, 0.001);

    // Mute switch housing recess + sculpted toggle slider
    const muteRecess = createPillGeometry(btnDepth * 0.92, 0.068, 0.005, 0.0015);
    const muteSlider = createPillGeometry(btnDepth * 0.72, 0.036, btnProtrude + 0.004, 0.0025);

    // Camera Control recessed sapphire button + outer metallic collar
    const camCtrlRim = createPillGeometry(btnDepth * 1.18, 0.132, 0.004, 0.0015);
    const camCtrlGlass = createPillGeometry(btnDepth * 0.95, 0.118, 0.0045, 0.0015);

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
      muteRecess,
      muteSlider,
      camCtrlRim,
      camCtrlGlass,
      portRim,
      portCavity,
      portTongue,
    };
  }, [btnDepth, btnProtrude, isUsbC]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const speakerXs = [-0.195, -0.17, -0.145, -0.12, 0.12, 0.145, 0.17, 0.195, 0.22];

  return (
    <group>
      {/* LEFT SIDE: Mute Switch / Action Button + Sculpted Volume Up & Down */}
      {!hideLeft && (
        <group>
          {/* Mute Switch or Action Button */}
          <group
            position={[leftX, height * 0.255, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverPart(buildActionButtonPartInfo(model, [leftX - 0.03, height * 0.255, 0]));
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverPart(null);
            }}
          >
            {isAction ? (
              <>
                {/* Precision milled recess seam */}
                <mesh geometry={geos.actionSeam} position={[-0.0006, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshStandardMaterial color="#0c0d11" roughness={0.85} />
                </mesh>
                {/* Sculpted pill Action Button */}
                <mesh geometry={geos.actionBtn} position={[-btnProtrude * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshPhysicalMaterial
                    color={color.frameHex}
                    emissive={isActionHovered ? '#ffffff' : '#000000'}
                    emissiveIntensity={isActionHovered ? 0.35 : 0}
                    metalness={framePBR.metalness}
                    roughness={framePBR.roughness}
                    clearcoat={0.25}
                  />
                </mesh>
              </>
            ) : (
              <>
                {/* Recessed mechanical mute switch channel */}
                <mesh geometry={geos.muteRecess} position={[-0.0004, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshStandardMaterial color="#101116" roughness={0.8} metalness={0.3} />
                </mesh>
                {/* Iconic subtle orange silent indicator strip inside the recess */}
                <mesh position={[-0.0022, 0.014, 0]}>
                  <boxGeometry args={[0.002, 0.016, btnDepth * 0.52]} />
                  <meshStandardMaterial color="#e86a2c" roughness={0.45} />
                </mesh>
                {/* Sculpted metallic mute toggle slider */}
                <mesh geometry={geos.muteSlider} position={[-btnProtrude * 0.48, -0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <meshPhysicalMaterial
                    color={color.frameHex}
                    emissive={isActionHovered ? '#ffffff' : '#000000'}
                    emissiveIntensity={isActionHovered ? 0.35 : 0}
                    metalness={framePBR.metalness}
                    roughness={framePBR.roughness}
                    clearcoat={0.25}
                  />
                </mesh>
              </>
            )}
          </group>

          {/* Volume Up (chamfered pill + milled seam) */}
          <group position={[leftX, height * 0.145, 0]}>
            <mesh geometry={geos.volSeam} position={[-0.0006, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh geometry={geos.volBtn} position={[-btnProtrude * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshPhysicalMaterial
                color={color.frameHex}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={0.25}
              />
            </mesh>
          </group>

          {/* Volume Down (chamfered pill + milled seam) */}
          <group position={[leftX, height * 0.015, 0]}>
            <mesh geometry={geos.volSeam} position={[-0.0006, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh geometry={geos.volBtn} position={[-btnProtrude * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshPhysicalMaterial
                color={color.frameHex}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={0.25}
              />
            </mesh>
          </group>

          {/* Precision antenna dielectric bands on left frame */}
          <mesh position={[leftX - 0.0004, height * 0.36, 0]}>
            <boxGeometry args={[0.0018, 0.013, depth * 0.86]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
          <mesh position={[leftX - 0.0004, -height * 0.36, 0]}>
            <boxGeometry args={[0.0018, 0.013, depth * 0.86]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
        </group>
      )}

      {/* RIGHT SIDE: Sculpted Side/Power Button + Detailed Camera Control */}
      {!hideRight && (
        <group>
          {/* Power / Side Button */}
          <group position={[rightX, height * 0.13, 0]}>
            <mesh geometry={geos.powerSeam} position={[0.0006, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshStandardMaterial color="#0c0d11" roughness={0.85} />
            </mesh>
            <mesh geometry={geos.powerBtn} position={[btnProtrude * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <meshPhysicalMaterial
                color={color.frameHex}
                metalness={framePBR.metalness}
                roughness={framePBR.roughness}
                clearcoat={0.25}
              />
            </mesh>
          </group>

          {/* Camera Control: Chamfered metallic bezel + recessed sapphire glass pill */}
          {geometry.hasCameraControl && (
            <group
              position={[rightX, -height * 0.16, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverPart(buildCameraControlPartInfo([rightX + 0.03, -height * 0.16, 0]));
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverPart(null);
              }}
            >
              {/* Outer chamfered metallic bezel ring */}
              <mesh geometry={geos.camCtrlRim} position={[0.0008, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <meshPhysicalMaterial
                  color={isCamCtrlHovered ? '#e5e7eb' : color.frameHex}
                  emissive={isCamCtrlHovered ? '#ffffff' : '#000000'}
                  emissiveIntensity={isCamCtrlHovered ? 0.35 : 0}
                  metalness={0.95}
                  roughness={0.14}
                />
              </mesh>
              {/* Flush capacitive sapphire surface */}
              <mesh geometry={geos.camCtrlGlass} position={[0.0014, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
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
          <mesh position={[rightX + 0.0004, height * 0.36, 0]}>
            <boxGeometry args={[0.0018, 0.013, depth * 0.86]} />
            <meshStandardMaterial color="#7e828c" roughness={0.55} transparent opacity={0.48} />
          </mesh>
          <mesh position={[rightX + 0.0004, -height * 0.36, 0]}>
            <boxGeometry args={[0.0018, 0.013, depth * 0.86]} />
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
