export type DeviceType = "pump" | "tank" | "pipe" | "box";

export interface SplatCloud {
  /** Flat [x,y,z, x,y,z, ...] positions, local to the device's own origin. */
  positions: Float32Array;
  /** Per-point size multiplier (adds a little organic variation to the splats). */
  sizes: Float32Array;
  count: number;
}

/** Deterministic PRNG (mulberry32) so a given device renders identically every load. */
function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleCylinderSurface(
  rng: () => number,
  count: number,
  radius: number,
  height: number,
  centerY: number,
  jitter: number
): number[] {
  const pts: number[] = [];
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const y = centerY + (rng() - 0.5) * height;
    const r = radius + (rng() - 0.5) * jitter;
    pts.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
  }
  return pts;
}

function sampleSphereSurface(
  rng: () => number,
  count: number,
  radius: number,
  center: [number, number, number],
  jitter: number
): number[] {
  const pts: number[] = [];
  for (let i = 0; i < count; i++) {
    const u = rng() * 2 - 1;
    const theta = rng() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = radius + (rng() - 0.5) * jitter;
    pts.push(center[0] + Math.cos(theta) * s * r, center[1] + u * r, center[2] + Math.sin(theta) * s * r);
  }
  return pts;
}

function sampleBoxSurface(
  rng: () => number,
  count: number,
  size: [number, number, number],
  jitter: number
): number[] {
  const pts: number[] = [];
  const [sx, sy, sz] = size;
  for (let i = 0; i < count; i++) {
    const face = Math.floor(rng() * 6);
    const a = (rng() - 0.5 + (rng() - 0.5) * jitter * 0.1) * sx;
    const b = (rng() - 0.5 + (rng() - 0.5) * jitter * 0.1) * sy;
    const c = (rng() - 0.5 + (rng() - 0.5) * jitter * 0.1) * sz;
    if (face === 0) pts.push(sx / 2, b, c);
    else if (face === 1) pts.push(-sx / 2, b, c);
    else if (face === 2) pts.push(a, sy / 2, c);
    else if (face === 3) pts.push(a, -sy / 2, c);
    else if (face === 4) pts.push(a, b, sz / 2);
    else pts.push(a, b, -sz / 2);
  }
  return pts;
}

/** Generates a procedural Gaussian-splat point cloud for a device shape.
 *
 * These are synthetic splats (no photogrammetry/capture involved) — each
 * device is approximated as a cloud of soft gaussians sampled over a simple
 * parametric surface, rendered with per-point size/color jitter so it reads
 * as a splat cloud rather than a hard-edged mesh.
 */
export function generateDeviceSplat(type: DeviceType, seed: number, count = 2400): SplatCloud {
  const rng = makeRng(seed);
  let raw: number[];

  switch (type) {
    case "tank":
      raw = [
        ...sampleCylinderSurface(rng, Math.round(count * 0.85), 0.9, 1.8, 0, 0.08),
        ...sampleCylinderSurface(rng, Math.round(count * 0.15), 0.5, 0.3, 1.05, 0.06),
      ];
      break;
    case "pump":
      raw = [
        ...sampleSphereSurface(rng, Math.round(count * 0.55), 0.75, [0, 0, 0], 0.1),
        ...sampleSphereSurface(rng, Math.round(count * 0.25), 0.4, [0.55, 0.35, 0], 0.06),
        ...sampleCylinderSurface(rng, Math.round(count * 0.2), 0.18, 0.9, 0, 0.05).map((v, i) =>
          i % 3 === 1 ? v + 0.55 : v
        ),
      ];
      break;
    case "pipe":
      raw = sampleCylinderSurface(rng, count, 0.32, 2.6, 0, 0.05).flatMap((_, i, arr) => {
        if (i % 3 !== 0) return [];
        // rotate cylinder axis (default along Y) to lie along X
        const [cx, cy, cz] = [arr[i], arr[i + 1], arr[i + 2]];
        return [cy, cx, cz];
      });
      break;
    default:
      raw = sampleBoxSurface(rng, count, [1, 1, 1], 0.1);
  }

  const positions = new Float32Array(raw);
  const actualCount = positions.length / 3;
  const sizes = new Float32Array(actualCount);
  for (let i = 0; i < actualCount; i++) sizes[i] = 0.6 + rng() * 0.8;

  return { positions, sizes, count: actualCount };
}
