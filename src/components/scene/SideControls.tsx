import type { HoveredPart, IphoneColor, IphoneModel } from '../../types/iphone';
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
  /** Optional flags for foldable models where buttons sit on specific edges */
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
  const btnDepth = Math.min(0.026, depth * 0.34);
  const btnProtrude = 0.009;
  const isAction = geometry.muteControl === 'action-button';
  const isUsbC = geometry.port === 'usb-c';

  const leftX = -width / 2 - btnProtrude / 2;
  const rightX = width / 2 + btnProtrude / 2;
  const bottomY = -height / 2;

  const isActionHovered = hoveredPartId === 'action-button';
  const isCamCtrlHovered = hoveredPartId === 'camera-control';
  const isPortHovered = hoveredPartId === 'port';

  return (
    <group>
      {/* LEFT SIDE: Mute Switch / Action Button + Volume Up & Down */}
      {!hideLeft && (
        <group>
          {/* Mute Switch or Action Button */}
          <mesh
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
            <boxGeometry args={[btnProtrude, isAction ? 0.072 : 0.052, btnDepth]} />
            <meshPhysicalMaterial
              color={isActionHovered ? '#3b82f6' : color.frameHex}
              emissive={isActionHovered ? '#2563eb' : '#000000'}
              emissiveIntensity={isActionHovered ? 0.6 : 0}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
            />
          </mesh>

          {/* Volume Up */}
          <mesh position={[leftX, height * 0.145, 0]}>
            <boxGeometry args={[btnProtrude, 0.105, btnDepth]} />
            <meshPhysicalMaterial
              color={color.frameHex}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
            />
          </mesh>

          {/* Volume Down */}
          <mesh position={[leftX, height * 0.015, 0]}>
            <boxGeometry args={[btnProtrude, 0.105, btnDepth]} />
            <meshPhysicalMaterial
              color={color.frameHex}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
            />
          </mesh>

          {/* Antenna bands on left side */}
          <mesh position={[-width / 2 - 0.0005, height * 0.36, 0]}>
            <boxGeometry args={[0.002, 0.014, depth * 0.88]} />
            <meshStandardMaterial color="#8a8c94" roughness={0.6} transparent opacity={0.45} />
          </mesh>
          <mesh position={[-width / 2 - 0.0005, -height * 0.36, 0]}>
            <boxGeometry args={[0.002, 0.014, depth * 0.88]} />
            <meshStandardMaterial color="#8a8c94" roughness={0.6} transparent opacity={0.45} />
          </mesh>
        </group>
      )}

      {/* RIGHT SIDE: Power Button + optional Camera Control */}
      {!hideRight && (
        <group>
          {/* Power / Side button */}
          <mesh position={[rightX, height * 0.13, 0]}>
            <boxGeometry args={[btnProtrude, 0.155, btnDepth]} />
            <meshPhysicalMaterial
              color={color.frameHex}
              metalness={framePBR.metalness}
              roughness={framePBR.roughness}
            />
          </mesh>

          {/* Camera Control button (iPhone 16 / 17 / 18 / Air / Duo) */}
          {geometry.hasCameraControl && (
            <mesh
              position={[width / 2 + 0.002, -height * 0.16, 0]}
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
              <boxGeometry args={[0.005, 0.125, btnDepth * 1.1]} />
              <meshPhysicalMaterial
                color={isCamCtrlHovered ? '#3b82f6' : '#181a20'}
                emissive={isCamCtrlHovered ? '#2563eb' : '#000000'}
                emissiveIntensity={isCamCtrlHovered ? 0.65 : 0}
                metalness={0.35}
                roughness={0.1}
                clearcoat={1}
              />
            </mesh>
          )}

          {/* Antenna bands on right side */}
          <mesh position={[width / 2 + 0.0005, height * 0.36, 0]}>
            <boxGeometry args={[0.002, 0.014, depth * 0.88]} />
            <meshStandardMaterial color="#8a8c94" roughness={0.6} transparent opacity={0.45} />
          </mesh>
          <mesh position={[width / 2 + 0.0005, -height * 0.36, 0]}>
            <boxGeometry args={[0.002, 0.014, depth * 0.88]} />
            <meshStandardMaterial color="#8a8c94" roughness={0.6} transparent opacity={0.45} />
          </mesh>
        </group>
      )}

      {/* BOTTOM EDGE: Charging Port (USB-C / Lightning) + Speaker Grills + Screws */}
      <group position={[0, bottomY, 0]}>
        {/* Port outer rim & dark recessed cavity */}
        <mesh
          position={[0, -0.0008, 0]}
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
          <boxGeometry args={[isUsbC ? 0.09 : 0.072, 0.004, isUsbC ? 0.028 : 0.018]} />
          <meshStandardMaterial
            color={isPortHovered ? '#3b82f6' : '#0c0d11'}
            emissive={isPortHovered ? '#2563eb' : '#000000'}
            emissiveIntensity={isPortHovered ? 0.8 : 0}
            roughness={0.5}
          />
        </mesh>

        {/* USB-C internal tongue */}
        {isUsbC && (
          <mesh position={[0, -0.0012, 0]}>
            <boxGeometry args={[0.064, 0.002, 0.007]} />
            <meshStandardMaterial color="#585a62" metalness={0.7} roughness={0.3} />
          </mesh>
        )}

        {/* Pentalobe screws */}
        {[-0.075, 0.075].map((sx) => (
          <mesh key={sx} position={[sx, -0.0006, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.002, 12]} />
            <meshStandardMaterial color="#6d7078" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}

        {/* Speaker & mic micro-perforations */}
        {[-0.17, -0.145, -0.12, 0.12, 0.145, 0.17, 0.195].map((hx) => (
          <mesh key={hx} position={[hx, -0.0008, 0]}>
            <cylinderGeometry args={[0.0065, 0.0065, 0.002, 10]} />
            <meshStandardMaterial color="#09090c" roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
