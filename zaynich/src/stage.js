// The one fixed composition. Nothing here may change during the film.
// Canvas = the LED surface (2208 x 720). The painted "LED boundary" is a dark bezel around the
// corridor mouth; foreground objects are drawn over it to cross the screen plane.
export const W = 2208, H = 720;
export const FPS = 24;

// corridor mouth on screen (pixels, top-left origin) — the inside edge of the bezel
export const WIN = { x0: 318, x1: 1890, y0: 86, y1: 634 };
export const BEZEL = 44; // px, outside WIN

// world: x right, y up, -z into the corridor. Mouth plane z = 0, floor y = 0.
export const CH = 3.0; // corridor height
export const CW = CH * (WIN.x1 - WIN.x0) / (WIN.y1 - WIN.y0); // ≈ 8.606
export const HW = CW / 2;
export const CAM_Y = CH / 2;
export const CAM_D = 4.5; // camera distance in front of the mouth (audience sweet spot)
// vertical fov so the mouth's height maps exactly to the window's height
const visH = CH * H / (WIN.y1 - WIN.y0);
export const FOV = (2 * Math.atan(visH / 2 / CAM_D) * 180) / Math.PI;
export const FOCAL = (H / 2) / Math.tan((FOV * Math.PI) / 360); // px per unit at distance 1
export const DEPTH = 62; // corridor length
// neon portal frames (same cross-section, receding)
export const FRAMES = [0, -2.8, -5.5, -10.7, -17, -24.5, -33, -43, -54];

// project a world point to canvas pixels (for layout / debugging)
export function project(x, y, z) {
  const d = CAM_D - z;
  return [W / 2 + (x * FOCAL) / d, H / 2 - ((y - CAM_Y) * FOCAL) / d];
}
