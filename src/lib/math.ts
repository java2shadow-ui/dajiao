export type Point2D = { x: number; y: number };

export function distance(p1: Point2D, p2: Point2D): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function distanceToLine(p: Point2D, l1: Point2D, l2: Point2D): number {
  const l2_2 = distance(l1, l2) ** 2;
  if (l2_2 === 0) return distance(p, l1);
  let t = ((p.x - l1.x) * (l2.x - l1.x) + (p.y - l1.y) * (l2.y - l1.y)) / l2_2;
  t = Math.max(0, Math.min(1, t));
  return distance(p, { x: l1.x + t * (l2.x - l1.x), y: l1.y + t * (l2.y - l1.y) });
}

export function distanceToInfiniteLine(p: Point2D, l1: Point2D, l2: Point2D): number {
  const num = Math.abs((l2.y - l1.y) * p.x - (l2.x - l1.x) * p.y + l2.x * l1.y - l2.y * l1.x);
  const den = distance(l1, l2);
  return den === 0 ? distance(p, l1) : num / den;
}

export function lineIntersection(
  p1: Point2D, p2: Point2D, p3: Point2D, p4: Point2D
): Point2D | null {
  const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(denom) < 1e-6) return null; // Parallel

  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
  return {
    x: p1.x + t * (p2.x - p1.x),
    y: p1.y + t * (p2.y - p1.y)
  };
}

export function circleLineIntersection(
  center: Point2D, radius: number, p1: Point2D, p2: Point2D
): Point2D[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const a = dx * dx + dy * dy;
  const b = 2 * (dx * (p1.x - center.x) + dy * (p1.y - center.y));
  const c = (p1.x - center.x) ** 2 + (p1.y - center.y) ** 2 - radius ** 2;
  const det = b * b - 4 * a * c;

  if (a <= 1e-6 || det < 0) return [];
  if (det === 0) {
    const t = -b / (2 * a);
    return [{ x: p1.x + t * dx, y: p1.y + t * dy }];
  }

  const t1 = (-b + Math.sqrt(det)) / (2 * a);
  const t2 = (-b - Math.sqrt(det)) / (2 * a);
  return [
    { x: p1.x + t1 * dx, y: p1.y + t1 * dy },
    { x: p1.x + t2 * dx, y: p1.y + t2 * dy }
  ];
}

export function circleCircleIntersection(
  c1: Point2D, r1: number, c2: Point2D, r2: number
): Point2D[] {
  const d = distance(c1, c2);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d === 0) return [];

  const a = (r1 ** 2 - r2 ** 2 + d ** 2) / (2 * d);
  const h = Math.sqrt(r1 ** 2 - a ** 2);
  const p2 = {
    x: c1.x + a * (c2.x - c1.x) / d,
    y: c1.y + a * (c2.y - c1.y) / d
  };

  if (h === 0) return [p2];

  return [
    {
      x: p2.x + h * (c2.y - c1.y) / d,
      y: p2.y - h * (c2.x - c1.x) / d
    },
    {
      x: p2.x - h * (c2.y - c1.y) / d,
      y: p2.y + h * (c2.x - c1.x) / d
    }
  ];
}

export function angleBetween(p1: Point2D, center: Point2D, p2: Point2D): number {
  const a1 = Math.atan2(p1.y - center.y, p1.x - center.x);
  const a2 = Math.atan2(p2.y - center.y, p2.x - center.x);
  let angle = a2 - a1;
  if (angle < 0) angle += 2 * Math.PI;
  return angle;
}

export function projectPointOnLine(p: Point2D, l1: Point2D, l2: Point2D): Point2D {
  const l2_2 = distance(l1, l2) ** 2;
  if (l2_2 === 0) return { ...l1 };
  const t = ((p.x - l1.x) * (l2.x - l1.x) + (p.y - l1.y) * (l2.y - l1.y)) / l2_2;
  return { x: l1.x + t * (l2.x - l1.x), y: l1.y + t * (l2.y - l1.y) };
}
