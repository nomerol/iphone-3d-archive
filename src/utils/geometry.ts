import * as THREE from 'three';

/** 100 mm = 1.0 Three.js world unit */
export const MM = 0.01;

/**
 * Creates a smooth rounded rectangle THREE.Shape centered at (0, 0).
 */
export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w * 0.95, h * 0.95);
  const shape = new THREE.Shape();

  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  return shape;
}

/**
 * Creates a rounded rectangle shape where only the left or right side is rounded
 * (used for foldable phone halves along the hinge).
 */
export function createHalfRoundedRectShape(
  width: number,
  height: number,
  radius: number,
  roundedSide: 'left' | 'right'
): THREE.Shape {
  const w = width / 2;
  const h = height / 2;
  const rOuter = Math.min(radius, w * 0.9, h * 0.45);
  const rInner = Math.min(0.015, rOuter * 0.25);

  const rTL = roundedSide === 'left' ? rOuter : rInner;
  const rBL = roundedSide === 'left' ? rOuter : rInner;
  const rTR = roundedSide === 'right' ? rOuter : rInner;
  const rBR = roundedSide === 'right' ? rOuter : rInner;

  const shape = new THREE.Shape();
  shape.moveTo(-w + rBL, -h);
  shape.lineTo(w - rBR, -h);
  shape.quadraticCurveTo(w, -h, w, -h + rBR);
  shape.lineTo(w, h - rTR);
  shape.quadraticCurveTo(w, h, w - rTR, h);
  shape.lineTo(-w + rTL, h);
  shape.quadraticCurveTo(-w, h, -w, h - rTL);
  shape.lineTo(-w, -h + rBL);
  shape.quadraticCurveTo(-w, -h, -w + rBL, -h);
  return shape;
}

/**
 * Creates a centered extruded rounded box geometry with bevels.
 */
export function createBeveledRoundedBox(
  width: number,
  height: number,
  depth: number,
  cornerRadius: number,
  bevelSize: number,
  bevelThickness: number,
  bevelSegments = 6,
  curveSegments = 24
): THREE.ExtrudeGeometry {
  const innerW = Math.max(0.01, width - bevelSize * 2);
  const innerH = Math.max(0.01, height - bevelSize * 2);
  const innerR = Math.max(0.005, cornerRadius - bevelSize);
  const extrudeDepth = Math.max(0.002, depth - bevelThickness * 2);

  const shape = createRoundedRectShape(innerW, innerH, innerR);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments,
  });

  geo.center();
  return geo;
}

/**
 * Creates a rounded capsule / pill shape (for vertical dual cameras or Dynamic Island).
 */
export function createPillGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.004
): THREE.ExtrudeGeometry {
  const radius = Math.min(width, height) / 2;
  return createBeveledRoundedBox(width, height, depth, radius, bevel, bevel, 4, 16);
}
