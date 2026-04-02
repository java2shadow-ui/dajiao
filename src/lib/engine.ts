import * as math from 'mathjs';
import { Point2D, distance, distanceToLine, distanceToInfiniteLine, lineIntersection, circleLineIntersection, circleCircleIntersection, projectPointOnLine, angleBetween } from './math';
export type { Point2D };

export type Camera = { x: number; y: number; zoom: number };
export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'dashdot' | 'dashdotdot';

export abstract class Entity {
  id: string;
  type: string;
  name: string = '';
  color: string = '#2563eb'; // blue-600
  selected: boolean = false;
  dependencies: string[] = [];
  visible: boolean = true;
  labelVisible: boolean = true;
  step: number = 0;
  isAuxiliary: boolean = false;
  showCoords: boolean = false;
  lineWidth: number = 2;
  lineStyle: LineStyle = 'solid';
  opacity: number = 1;
  fillOpacity: number = 0.2;
  locked: boolean = false;

  constructor(id: string, type: string) {
    this.id = id;
    this.type = type;
  }

  abstract update(engine: GeometryEngine): void;
  abstract draw(ctx: CanvasRenderingContext2D, camera: Camera): void;
  abstract distanceTo(p: Point2D, camera: Camera): number;
  
  getScreenCoords(p: Point2D, camera: Camera): Point2D {
    return {
      x: (p.x - camera.x) * camera.zoom + ctx_width / 2,
      y: (p.y - camera.y) * camera.zoom + ctx_height / 2
    };
  }
}

// Global vars for screen conversion in draw methods
let ctx_width = 800;
let ctx_height = 600;
export function setCanvasSize(w: number, h: number) {
  ctx_width = w;
  ctx_height = h;
}

function toScreen(p: Point2D, camera: Camera): Point2D {
  return {
    x: (p.x - camera.x) * camera.zoom + ctx_width / 2,
    y: ctx_height / 2 - (p.y - camera.y) * camera.zoom
  };
}

function toWorld(p: Point2D, camera: Camera): Point2D {
  return {
    x: (p.x - ctx_width / 2) / camera.zoom + camera.x,
    y: camera.y - (p.y - ctx_height / 2) / camera.zoom
  };
}

function setLineStyle(ctx: CanvasRenderingContext2D, style: LineStyle, width: number) {
  switch (style) {
    case 'dashed': ctx.setLineDash([width * 4, width * 2]); break;
    case 'dotted': ctx.setLineDash([width, width * 2]); break;
    case 'dashdot': ctx.setLineDash([width * 4, width * 2, width, width * 2]); break;
    case 'dashdotdot': ctx.setLineDash([width * 4, width * 2, width, width * 2, width, width * 2]); break;
    default: ctx.setLineDash([]); break;
  }
}

// --- ENTITIES ---

export class Point extends Entity {
  x: number;
  y: number;
  isFree: boolean = true;

  constructor(id: string, x: number, y: number) {
    super(id, 'point');
    this.x = x;
    this.y = y;
    this.color = '#dc2626'; // red-600
  }

  update(engine: GeometryEngine) {
    // Free points don't update themselves based on others
  }

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const sp = toScreen(this, camera);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, this.selected ? 6 : 4, 0, 2 * Math.PI);
    ctx.fillStyle = this.selected ? '#fca5a5' : this.color;
    ctx.globalAlpha = this.opacity;
    ctx.fill();
    ctx.lineWidth = this.lineWidth;
    ctx.strokeStyle = '#991b1b';
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    if (this.labelVisible && this.name) {
      ctx.fillStyle = '#000';
      ctx.font = '14px sans-serif';
      let label = this.name;
      if (this.showCoords) {
        label += `(${Math.round(this.x)}, ${Math.round(-this.y)})`;
      }
      ctx.fillText(label, sp.x + 8, sp.y - 8);
    }
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const sp = toScreen(this, camera);
    return distance(sp, p);
  }
}

export class Slider extends Entity {
  variableName: string;
  min: number;
  max: number;
  value: number;
  step: number;
  x: number; // world x
  y: number; // world y
  width: number = 150;

  constructor(id: string, variableName: string, min: number, max: number, value: number, x: number, y: number) {
    super(id, 'slider');
    this.variableName = variableName;
    this.min = min;
    this.max = max;
    this.value = value;
    this.step = (max - min) / 100;
    this.x = x;
    this.y = y;
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const sp = toScreen({ x: this.x, y: this.y }, camera);
    
    // Draw track
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x + this.width, sp.y);
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Draw active part
    const ratio = (this.value - this.min) / (this.max - this.min);
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x + this.width * ratio, sp.y);
    ctx.strokeStyle = this.color;
    ctx.stroke();

    // Draw knob
    ctx.beginPath();
    ctx.arc(sp.x + this.width * ratio, sp.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${this.variableName} = ${this.value.toFixed(2)}`, sp.x, sp.y - 15);
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const sp = toScreen({ x: this.x, y: this.y }, camera);
    const ratio = (this.value - this.min) / (this.max - this.min);
    const knobPos = { x: sp.x + this.width * ratio, y: sp.y };
    return distance(p, knobPos);
  }

  setValueFromPoint(p: Point2D, camera: Camera) {
    const sp = toScreen({ x: this.x, y: this.y }, camera);
    let ratio = (p.x - sp.x) / this.width;
    ratio = Math.max(0, Math.min(1, ratio));
    this.value = this.min + ratio * (this.max - this.min);
  }
}

export type FunctionForm = 'y=f(x)' | 'x=f(y)' | 'parametric';

export class FunctionPlot extends Entity {
  expression: string;
  form: FunctionForm;
  range: [number, number];
  parametricExpr?: { x: string; y: string };
  points: Point2D[] = [];
  specialPoints: { x: number; y: number; label: string }[] = [];

  constructor(id: string, expression: string, form: FunctionForm = 'y=f(x)', range: [number, number] = [-10, 10]) {
    super(id, 'function');
    this.expression = expression;
    this.form = form;
    this.range = range;
  }

  update(engine: GeometryEngine) {
    this.points = [];
    this.specialPoints = [];
    const scope = engine.getScope();
    
    try {
      if (this.form === 'y=f(x)') {
        const node = math.parse(this.expression);
        const code = node.compile();
        const step = (this.range[1] - this.range[0]) / 400;
        
        let prevY: number | null = null;
        for (let x = this.range[0]; x <= this.range[1]; x += step) {
          const y = code.evaluate({ ...scope, x });
          if (typeof y === 'number' && isFinite(y)) {
            this.points.push({ x, y });
            
            // Find Zeros (simple sign change)
            if (prevY !== null && prevY * y <= 0) {
              this.specialPoints.push({ x: x - step/2, y: 0, label: '零点' });
            }
            prevY = y;
          }
        }

        // Find Vertices (where derivative is zero)
        try {
          const dNode = math.derivative(this.expression, 'x');
          const dCode = dNode.compile();
          let prevDY: number | null = null;
          for (let x = this.range[0]; x <= this.range[1]; x += step * 2) {
            const dy = dCode.evaluate({ ...scope, x });
            if (typeof dy === 'number' && isFinite(dy)) {
              if (prevDY !== null && prevDY * dy <= 0) {
                const y = code.evaluate({ ...scope, x: x - step });
                this.specialPoints.push({ x: x - step, y, label: '顶点' });
              }
              prevDY = dy;
            }
          }
        } catch (de) { /* ignore if derivative fails */ }

      } else if (this.form === 'x=f(y)') {
        const node = math.parse(this.expression);
        const code = node.compile();
        const step = (this.range[1] - this.range[0]) / 400;
        for (let y = this.range[0]; y <= this.range[1]; y += step) {
          const x = code.evaluate({ ...scope, y });
          if (typeof x === 'number' && isFinite(x)) {
            this.points.push({ x, y });
          }
        }
      } else if (this.form === 'parametric' && this.parametricExpr) {
        const nodeX = math.parse(this.parametricExpr.x);
        const nodeY = math.parse(this.parametricExpr.y);
        const codeX = nodeX.compile();
        const codeY = nodeY.compile();
        const step = (this.range[1] - this.range[0]) / 400;
        for (let t = this.range[0]; t <= this.range[1]; t += step) {
          const x = codeX.evaluate({ ...scope, t });
          const y = codeY.evaluate({ ...scope, t });
          if (typeof x === 'number' && isFinite(x) && typeof y === 'number' && isFinite(y)) {
            this.points.push({ x, y });
          }
        }
      }
    } catch (e) {
      console.error('Error evaluating function:', e);
    }
  }

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible || this.points.length < 2) return;

    ctx.beginPath();
    const sp0 = toScreen(this.points[0], camera);
    ctx.moveTo(sp0.x, sp0.y);

    for (let i = 1; i < this.points.length; i++) {
      const sp = toScreen(this.points[i], camera);
      const prevSp = toScreen(this.points[i-1], camera);
      if (distance(sp, prevSp) < 1000) {
        ctx.lineTo(sp.x, sp.y);
      } else {
        ctx.moveTo(sp.x, sp.y);
      }
    }

    ctx.strokeStyle = this.selected ? '#93c5fd' : this.color;
    ctx.lineWidth = this.selected ? this.lineWidth + 2 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Special Points
    for (const p of this.specialPoints) {
      const sp = toScreen(p, camera);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3, 0, 2 * Math.PI);
      ctx.fillStyle = this.color;
      ctx.fill();
      ctx.font = '10px sans-serif';
      ctx.fillText(`${p.label}(${p.x.toFixed(2)}, ${p.y.toFixed(2)})`, sp.x + 5, sp.y - 5);
    }

    // Label
    if (this.labelVisible && this.points.length > 0) {
      // Find a point that is within the screen bounds to place the label
      let targetPoint = this.points[Math.floor(this.points.length / 2)];
      
      // Try to find a point that is visible on screen
      for (let i = 0; i < this.points.length; i += 20) {
        const sp = toScreen(this.points[i], camera);
        if (sp.x > 50 && sp.x < ctx_width - 50 && sp.y > 50 && sp.y < ctx_height - 50) {
          targetPoint = this.points[i];
          break;
        }
      }

      const smid = toScreen(targetPoint, camera);
      ctx.fillStyle = this.color;
      ctx.font = 'italic 16px serif';
      ctx.shadowBlur = 4;
      ctx.shadowColor = 'rgba(255,255,255,0.8)';
      
      let label = '';
      const formattedExpr = this.expression
        .replace(/\^2/g, '²')
        .replace(/\^3/g, '³')
        .replace(/\*/g, '·')
        .replace(/sqrt\((.*?)\)/g, '√($1)')
        .replace(/pi/g, 'π');

      if (this.form === 'y=f(x)') label = `y = ${formattedExpr}`;
      else if (this.form === 'x=f(y)') label = `x = ${formattedExpr}`;
      else if (this.form === 'parametric') label = `x=${this.parametricExpr?.x}, y=${this.parametricExpr?.y}`;
      
      ctx.fillText(label, smid.x + 15, smid.y - 15);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    let minDist = Infinity;
    for (let i = 0; i < this.points.length - 1; i++) {
      const sp1 = toScreen(this.points[i], camera);
      const sp2 = toScreen(this.points[i+1], camera);
      const d = distanceToLine(p, sp1, sp2);
      if (d < minDist) minDist = d;
    }
    return minDist;
  }
}

export class Segment extends Entity {
  p1Id: string;
  p2Id: string;

  constructor(id: string, p1Id: string, p2Id: string) {
    super(id, 'segment');
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.dependencies = [p1Id, p2Id];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2) return;

    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);

    ctx.beginPath();
    ctx.moveTo(sp1.x, sp1.y);
    ctx.lineTo(sp2.x, sp2.y);
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 2 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
    
    if (this.labelVisible) {
      const len = distance(p1, p2).toFixed(1);
      const mx = (sp1.x + sp2.x) / 2;
      const my = (sp1.y + sp2.y) / 2;
      ctx.fillStyle = this.color;
      ctx.font = '12px sans-serif';
      ctx.fillText(len, mx + 5, my - 5);
    }
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2) return Infinity;
    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);
    return distanceToLine(p, sp1, sp2);
  }
}

export class Line extends Entity {
  p1Id: string;
  p2Id: string;

  constructor(id: string, p1Id: string, p2Id: string) {
    super(id, 'line');
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.dependencies = [p1Id, p2Id];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2 || (p1.x === p2.x && p1.y === p2.y)) return;

    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);

    const dx = sp2.x - sp1.x;
    const dy = sp2.y - sp1.y;
    const len = Math.hypot(dx, dy);
    const nx = dx / len;
    const ny = dy / len;

    const ext = 3000; // Extend far enough
    ctx.beginPath();
    ctx.moveTo(sp1.x - nx * ext, sp1.y - ny * ext);
    ctx.lineTo(sp2.x + nx * ext, sp2.y + ny * ext);
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2) return Infinity;
    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);
    return distanceToInfiniteLine(p, sp1, sp2);
  }
}

export class Ray extends Entity {
  p1Id: string;
  p2Id: string;

  constructor(id: string, p1Id: string, p2Id: string) {
    super(id, 'ray');
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.dependencies = [p1Id, p2Id];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2 || (p1.x === p2.x && p1.y === p2.y)) return;

    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);

    const dx = sp2.x - sp1.x;
    const dy = sp2.y - sp1.y;
    const len = Math.hypot(dx, dy);
    const nx = dx / len;
    const ny = dy / len;

    const ext = 5000;
    ctx.beginPath();
    ctx.moveTo(sp1.x, sp1.y);
    ctx.lineTo(sp1.x + nx * ext, sp1.y + ny * ext);
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !p2) return Infinity;
    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);
    
    // Check if point is "behind" the ray origin
    const dx = sp2.x - sp1.x;
    const dy = sp2.y - sp1.y;
    const dpx = p.x - sp1.x;
    const dpy = p.y - sp1.y;
    const dot = dx * dpx + dy * dpy;
    
    if (dot < 0) return distance(p, sp1);
    return distanceToInfiniteLine(p, sp1, sp2);
  }
}

export class Circle extends Entity {
  centerId: string;
  pointId: string;

  constructor(id: string, centerId: string, pointId: string) {
    super(id, 'circle');
    this.centerId = centerId;
    this.pointId = pointId;
    this.dependencies = [centerId, pointId];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const c = engine.getEntity(this.centerId) as Point;
    const p = engine.getEntity(this.pointId) as Point;
    if (!c || !p) return;

    const sc = toScreen(c, camera);
    const sp = toScreen(p, camera);
    const r = distance(sc, sp);

    ctx.beginPath();
    ctx.arc(sc.x, sc.y, r, 0, 2 * Math.PI);
    
    // Fill
    ctx.globalAlpha = this.fillOpacity;
    ctx.fillStyle = this.color;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const c = engine.getEntity(this.centerId) as Point;
    const pt = engine.getEntity(this.pointId) as Point;
    if (!c || !pt) return Infinity;
    const sc = toScreen(c, camera);
    const spt = toScreen(pt, camera);
    const r = distance(sc, spt);
    const d = distance(sc, p);
    
    // If inside the circle, return 0 (perfect hit)
    if (d <= r) return 0;
    // Otherwise return distance to edge
    return d - r;
  }
}

export class CircleFixed extends Entity {
  centerId: string;
  radius: number; // in world units

  constructor(id: string, centerId: string, radius: number) {
    super(id, 'circle');
    this.centerId = centerId;
    this.radius = radius;
    this.dependencies = [centerId];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const c = engine.getEntity(this.centerId) as Point;
    if (!c) return;

    const sc = toScreen(c, camera);
    const r = this.radius * camera.zoom;

    ctx.beginPath();
    ctx.arc(sc.x, sc.y, r, 0, 2 * Math.PI);
    
    // Fill
    ctx.globalAlpha = this.fillOpacity;
    ctx.fillStyle = this.color;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const c = engine.getEntity(this.centerId) as Point;
    if (!c) return Infinity;
    const sc = toScreen(c, camera);
    const r = this.radius * camera.zoom;
    const d = distance(sc, p);
    if (d <= r) return 0;
    return d - r;
  }
}

export class CircleCompass extends Entity {
  p1Id: string;
  p2Id: string;
  centerId: string;

  constructor(id: string, p1Id: string, p2Id: string, centerId: string) {
    super(id, 'circle');
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.centerId = centerId;
    this.dependencies = [p1Id, p2Id, centerId];
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    const c = engine.getEntity(this.centerId) as Point;
    if (!p1 || !p2 || !c) return;

    const sc = toScreen(c, camera);
    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);
    const r = distance(sp1, sp2);

    ctx.beginPath();
    ctx.arc(sc.x, sc.y, r, 0, 2 * Math.PI);
    
    // Fill
    ctx.globalAlpha = this.fillOpacity;
    ctx.fillStyle = this.color;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    ctx.globalAlpha = this.opacity;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    const c = engine.getEntity(this.centerId) as Point;
    if (!p1 || !p2 || !c) return Infinity;
    const sc = toScreen(c, camera);
    const sp1 = toScreen(p1, camera);
    const sp2 = toScreen(p2, camera);
    const r = distance(sp1, sp2);
    const d = distance(sc, p);
    if (d <= r) return 0;
    return d - r;
  }
}

// --- CONSTRAINTS ---

export class RotatedPoint extends Point {
  centerId: string;
  pointId: string;
  angle: number; // in radians

  constructor(id: string, centerId: string, pointId: string, angle: number) {
    super(id, 0, 0);
    this.type = 'rotated';
    this.centerId = centerId;
    this.pointId = pointId;
    this.angle = angle;
    this.dependencies = [centerId, pointId];
    this.isFree = false;
  }

  update(engine: GeometryEngine) {
    const c = engine.getEntity(this.centerId) as Point;
    const p = engine.getEntity(this.pointId) as Point;
    if (c && p) {
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      this.x = c.x + dx * cos - dy * sin;
      this.y = c.y + dx * sin + dy * cos;
    }
  }
}

export class ReflectedPoint extends Point {
  lineId: string;
  pointId: string;

  constructor(id: string, lineId: string, pointId: string) {
    super(id, 0, 0);
    this.type = 'reflected';
    this.lineId = lineId;
    this.pointId = pointId;
    this.dependencies = [lineId, pointId];
    this.isFree = false;
  }

  update(engine: GeometryEngine) {
    const line = engine.getEntity(this.lineId) as Line | Segment;
    const p = engine.getEntity(this.pointId) as Point;
    if (line && p) {
      const l1 = engine.getEntity(line.p1Id) as Point;
      const l2 = engine.getEntity(line.p2Id) as Point;
      if (l1 && l2) {
        const l2_2 = distance(l1, l2) ** 2;
        if (l2_2 === 0) return;
        const t = ((p.x - l1.x) * (l2.x - l1.x) + (p.y - l1.y) * (l2.y - l1.y)) / l2_2;
        const projX = l1.x + t * (l2.x - l1.x);
        const projY = l1.y + t * (l2.y - l1.y);
        
        this.x = projX + (projX - p.x);
        this.y = projY + (projY - p.y);
      }
    }
  }
}

export class PointOnLine extends Point {
  lineId: string;
  t: number;

  constructor(id: string, lineId: string, t: number) {
    super(id, 0, 0);
    this.type = 'pointOnLine';
    this.lineId = lineId;
    this.t = t;
    this.dependencies = [lineId];
    this.isFree = true; // Draggable, but constrained in canvas
  }

  update(engine: GeometryEngine) {
    const line = engine.getEntity(this.lineId) as Line | Segment;
    if (line) {
      const p1 = engine.getEntity(line.p1Id) as Point;
      const p2 = engine.getEntity(line.p2Id) as Point;
      if (p1 && p2) {
        this.x = p1.x + this.t * (p2.x - p1.x);
        this.y = p1.y + this.t * (p2.y - p1.y);
      }
    }
  }
}

export class FixedAnglePoint extends Point {
  p1Id: string;
  vertexId: string;
  angle: number; // in radians
  distance: number;

  constructor(id: string, p1Id: string, vertexId: string, angle: number, distance: number) {
    super(id, 0, 0);
    this.type = 'fixed_angle_point';
    this.p1Id = p1Id;
    this.vertexId = vertexId;
    this.angle = angle;
    this.distance = distance;
    this.dependencies = [p1Id, vertexId];
    this.isFree = true;
  }

  update(engine: GeometryEngine) {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const v = engine.getEntity(this.vertexId) as Point;
    if (p1 && v) {
      const baseAngle = Math.atan2(p1.y - v.y, p1.x - v.x);
      const targetAngle = baseAngle + this.angle;
      this.x = v.x + Math.cos(targetAngle) * this.distance;
      this.y = v.y + Math.sin(targetAngle) * this.distance;
    }
  }
}

export class Button extends Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  onClick: () => void;

  constructor(id: string, x: number, y: number, width: number, height: number, text: string, onClick: () => void) {
    super(id, 'button');
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.text = text;
    this.onClick = onClick;
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const sp = toScreen({x: this.x, y: this.y}, camera);
    
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(sp.x, sp.y, this.width, this.height, 6);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.text, sp.x + this.width / 2, sp.y + this.height / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const sp = toScreen({x: this.x, y: this.y}, camera);
    if (p.x >= sp.x && p.x <= sp.x + this.width && p.y >= sp.y && p.y <= sp.y + this.height) {
      return 0;
    }
    return Infinity;
  }
}

export class DynamicText extends Entity {
  x: number;
  y: number;
  textFn: (engine: GeometryEngine) => string;
  
  constructor(id: string, x: number, y: number, textFn: (engine: GeometryEngine) => string) {
    super(id, 'text');
    this.x = x;
    this.y = y;
    this.textFn = textFn;
  }
  
  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const sp = toScreen({x: this.x, y: this.y}, camera);
    ctx.fillStyle = this.color;
    ctx.font = '16px sans-serif';
    
    const lines = this.textFn(engine).split('\n');
    lines.forEach((line, i) => {
      ctx.fillText(line, sp.x, sp.y + i * 24);
    });
  }
  
  update() {}
  distanceTo() { return Infinity; }
}

export class Midpoint extends Point {
  p1Id: string;
  p2Id: string;

  constructor(id: string, p1Id: string, p2Id: string) {
    super(id, 0, 0);
    this.type = 'midpoint';
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.dependencies = [p1Id, p2Id];
    this.isFree = false;
    this.color = '#d97706'; // amber-600
  }

  update(engine: GeometryEngine) {
    const p1 = engine.getEntity(this.p1Id) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (p1 && p2) {
      this.x = (p1.x + p2.x) / 2;
      this.y = (p1.y + p2.y) / 2;
    }
  }
}

export class ParallelLine extends Line {
  lineId: string;
  pointId: string;

  constructor(id: string, lineId: string, pointId: string) {
    super(id, pointId, pointId); // p1 is the point, p2 will be calculated
    this.type = 'parallel';
    this.lineId = lineId;
    this.pointId = pointId;
    this.dependencies = [lineId, pointId];
    
    // We need a hidden point to define the line direction
    const p2 = new Point(id + '_p2', 0, 0);
    p2.visible = false;
    p2.isFree = false;
    engine.addEntity(p2);
    this.p2Id = p2.id;
  }

  update(engine: GeometryEngine) {
    const line = engine.getEntity(this.lineId) as Line | Segment;
    const p = engine.getEntity(this.pointId) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    
    if (line && p && p2) {
      const lp1 = engine.getEntity(line.p1Id) as Point;
      const lp2 = engine.getEntity(line.p2Id) as Point;
      if (lp1 && lp2) {
        const dx = lp2.x - lp1.x;
        const dy = lp2.y - lp1.y;
        p2.x = p.x + dx;
        p2.y = p.y + dy;
      }
    }
  }
}

export class PerpendicularLine extends Line {
  lineId: string;
  pointId: string;

  constructor(id: string, lineId: string, pointId: string) {
    super(id, pointId, pointId);
    this.type = 'perpendicular';
    this.lineId = lineId;
    this.pointId = pointId;
    this.dependencies = [lineId, pointId];
    
    const p2 = new Point(id + '_p2', 0, 0);
    p2.visible = false;
    p2.isFree = false;
    engine.addEntity(p2);
    this.p2Id = p2.id;
  }

  update(engine: GeometryEngine) {
    const line = engine.getEntity(this.lineId) as Line | Segment;
    const p = engine.getEntity(this.pointId) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    
    if (line && p && p2) {
      const lp1 = engine.getEntity(line.p1Id) as Point;
      const lp2 = engine.getEntity(line.p2Id) as Point;
      if (lp1 && lp2) {
        const dx = lp2.x - lp1.x;
        const dy = lp2.y - lp1.y;
        // Perpendicular direction: (-dy, dx)
        p2.x = p.x - dy;
        p2.y = p.y + dx;
      }
    }
  }
}

export class IntersectionPoint extends Point {
  obj1Id: string;
  obj2Id: string;
  index: number; // 0 or 1 for circle intersections

  constructor(id: string, obj1Id: string, obj2Id: string, index: number = 0) {
    super(id, 0, 0);
    this.type = 'intersection';
    this.obj1Id = obj1Id;
    this.obj2Id = obj2Id;
    this.index = index;
    this.dependencies = [obj1Id, obj2Id];
    this.isFree = false;
    this.color = '#9333ea'; // purple-600
  }

  update(engine: GeometryEngine) {
    const o1 = engine.getEntity(this.obj1Id);
    const o2 = engine.getEntity(this.obj2Id);
    if (!o1 || !o2) return;

    let pts: Point2D[] = [];

    // Line-Line
    if ((o1 instanceof Line || o1 instanceof Segment) && (o2 instanceof Line || o2 instanceof Segment)) {
      const p1 = engine.getEntity(o1.p1Id) as Point;
      const p2 = engine.getEntity(o1.p2Id) as Point;
      const p3 = engine.getEntity(o2.p1Id) as Point;
      const p4 = engine.getEntity(o2.p2Id) as Point;
      if (p1 && p2 && p3 && p4) {
        const pt = lineIntersection(p1, p2, p3, p4);
        if (pt) pts = [pt];
      }
    }
    // Circle-Line
    else if (o1 instanceof Circle && (o2 instanceof Line || o2 instanceof Segment)) {
      const c = engine.getEntity(o1.centerId) as Point;
      const cp = engine.getEntity(o1.pointId) as Point;
      const p1 = engine.getEntity(o2.p1Id) as Point;
      const p2 = engine.getEntity(o2.p2Id) as Point;
      if (c && cp && p1 && p2) {
        pts = circleLineIntersection(c, distance(c, cp), p1, p2);
      }
    }
    else if ((o1 instanceof Line || o1 instanceof Segment) && o2 instanceof Circle) {
      const p1 = engine.getEntity(o1.p1Id) as Point;
      const p2 = engine.getEntity(o1.p2Id) as Point;
      const c = engine.getEntity(o2.centerId) as Point;
      const cp = engine.getEntity(o2.pointId) as Point;
      if (c && cp && p1 && p2) {
        pts = circleLineIntersection(c, distance(c, cp), p1, p2);
      }
    }
    // Circle-Circle
    else if (o1 instanceof Circle && o2 instanceof Circle) {
      const c1 = engine.getEntity(o1.centerId) as Point;
      const cp1 = engine.getEntity(o1.pointId) as Point;
      const c2 = engine.getEntity(o2.centerId) as Point;
      const cp2 = engine.getEntity(o2.pointId) as Point;
      if (c1 && cp1 && c2 && cp2) {
        pts = circleCircleIntersection(c1, distance(c1, cp1), c2, distance(c2, cp2));
      }
    }

    if (pts.length > 0) {
      const pt = pts[Math.min(this.index, pts.length - 1)];
      this.x = pt.x;
      this.y = pt.y;
      this.visible = true;
    } else {
      this.visible = false; // Intersection doesn't exist
    }
  }
}

export class AngleMeasurement extends Entity {
  p1Id: string;
  centerId: string;
  p2Id: string;
  radius: number;
  showLabel: boolean;

  constructor(id: string, p1Id: string, centerId: string, p2Id: string, radius: number = 30) {
    super(id, 'angle');
    this.p1Id = p1Id;
    this.centerId = centerId;
    this.p2Id = p2Id;
    this.radius = radius;
    this.showLabel = true;
    this.dependencies = [p1Id, centerId, p2Id];
    this.color = '#16a34a'; // green-600
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible) return;
    const p1 = engine.getEntity(this.p1Id) as Point;
    const c = engine.getEntity(this.centerId) as Point;
    const p2 = engine.getEntity(this.p2Id) as Point;
    if (!p1 || !c || !p2) return;

    const sp1 = toScreen(p1, camera);
    const sc = toScreen(c, camera);
    const sp2 = toScreen(p2, camera);

    const a1 = Math.atan2(sp1.y - sc.y, sp1.x - sc.x);
    const a2 = Math.atan2(sp2.y - sc.y, sp2.x - sc.x);
    let angle = a2 - a1;
    if (angle < 0) angle += 2 * Math.PI;

    const deg = angle * 180 / Math.PI;
    const isRightAngle = Math.abs(deg - 90) < 0.1 || Math.abs(deg - 270) < 0.1;

    if (isRightAngle) {
      const size = 15;
      const p1x = sc.x + Math.cos(a1) * size;
      const p1y = sc.y + Math.sin(a1) * size;
      const p2x = sc.x + Math.cos(a2) * size;
      const p2y = sc.y + Math.sin(a2) * size;
      const px = sc.x + Math.cos(a1) * size + Math.cos(a2) * size;
      const py = sc.y + Math.sin(a1) * size + Math.sin(a2) * size;
      
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(px, py);
      ctx.lineTo(p2x, p2y);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.lineWidth;
      ctx.globalAlpha = this.opacity;
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    } else {
      const radius = this.radius;
      ctx.beginPath();
      ctx.moveTo(sc.x, sc.y);
      ctx.arc(sc.x, sc.y, radius, a1, a2, false);
      ctx.closePath();
      ctx.globalAlpha = this.fillOpacity;
      ctx.fillStyle = this.color;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, radius, a1, a2, false);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.lineWidth;
      ctx.globalAlpha = this.opacity;
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      if (this.showLabel) {
        const midAngle = a1 + angle / 2;
        const textR = radius + 15;
        const tx = sc.x + Math.cos(midAngle) * textR;
        const ty = sc.y + Math.sin(midAngle) * textR;
        
        ctx.fillStyle = '#000';
        ctx.font = '12px sans-serif';
        ctx.fillText(deg.toFixed(1) + '°', tx - 10, ty + 4);
      }
    }
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const c = engine.getEntity(this.centerId) as Point;
    if (!c) return Infinity;
    const sc = toScreen(c, camera);
    const sp = toScreen(p, camera);
    const d = Math.sqrt((sc.x - sp.x) ** 2 + (sc.y - sp.y) ** 2);
    return Math.abs(d - this.radius) < 10 ? 0 : Infinity;
  }
}

export class Polygon extends Entity {
  pointIds: string[];

  constructor(id: string, pointIds: string[]) {
    super(id, 'polygon');
    this.pointIds = pointIds;
    this.dependencies = [...pointIds];
    this.color = '#f59e0b'; // amber-500
  }

  update(engine: GeometryEngine) {}

  draw(ctx: CanvasRenderingContext2D, camera: Camera) {
    if (!this.visible || this.pointIds.length < 3) return;
    
    const pts = this.pointIds.map(id => engine.getEntity(id) as Point).filter(Boolean);
    if (pts.length !== this.pointIds.length) return;

    ctx.beginPath();
    const sp0 = toScreen(pts[0], camera);
    ctx.moveTo(sp0.x, sp0.y);
    for (let i = 1; i < pts.length; i++) {
      const sp = toScreen(pts[i], camera);
      ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    
    ctx.globalAlpha = this.fillOpacity;
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.globalAlpha = this.opacity;
    ctx.strokeStyle = this.selected ? '#93c5fd' : (this.isAuxiliary ? '#9ca3af' : this.color);
    ctx.lineWidth = this.selected ? this.lineWidth + 1.5 : this.lineWidth;
    if (this.isAuxiliary) ctx.setLineDash([5, 5]);
    else setLineStyle(ctx, this.lineStyle, ctx.lineWidth);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;

    if (this.labelVisible) {
      // Calculate area (Shoelace formula)
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const j = (i + 1) % pts.length;
        area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
      }
      area = Math.abs(area / 2);

      // Centroid
      let cx = 0, cy = 0;
      for (const p of pts) { cx += p.x; cy += p.y; }
      cx /= pts.length; cy /= pts.length;
      
      const sc = toScreen({x: cx, y: cy}, camera);
      ctx.fillStyle = '#000';
      ctx.font = '12px sans-serif';
      ctx.fillText(`S=${area.toFixed(1)}`, sc.x - 15, sc.y);
    }
  }

  distanceTo(p: Point2D, camera: Camera): number {
    const pts = this.pointIds.map(id => engine.getEntity(id) as Point).filter(Boolean);
    if (pts.length < 3) return Infinity;
    
    const spts = pts.map(pt => toScreen(pt, camera));
    
    // Point-in-polygon check (Ray casting algorithm)
    let inside = false;
    for (let i = 0, j = spts.length - 1; i < spts.length; j = i++) {
      const xi = spts[i].x, yi = spts[i].y;
      const xj = spts[j].x, yj = spts[j].y;
      
      const intersect = ((yi > p.y) !== (yj > p.y)) &&
        (p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    
    if (inside) return 0;

    let minDist = Infinity;
    for (let i = 0; i < spts.length; i++) {
      const j = (i + 1) % spts.length;
      minDist = Math.min(minDist, distanceToLine(p, spts[i], spts[j]));
    }
    return minDist;
  }
}

// --- ENGINE ---

export class GeometryEngine {
  entities: Map<string, Entity> = new Map();
  nextId: number = 1;
  letterIndex: number = 0;
  currentStep: number = 0;
  maxStep: number = 0;
  examMode: boolean = false;

  getScope(): any {
    const scope: any = {};
    for (const ent of this.entities.values()) {
      if (ent instanceof Slider) {
        scope[ent.variableName] = ent.value;
      }
    }
    return scope;
  }

  history: { entities: Map<string, Entity>, nextId: number, letterIndex: number }[] = [];

  saveState() {
    const clonedEntities = new Map<string, Entity>();
    for (const [id, ent] of this.entities.entries()) {
      const clone = Object.assign(Object.create(Object.getPrototypeOf(ent)), ent);
      clone.dependencies = [...ent.dependencies];
      if (clone.pointIds) clone.pointIds = [...clone.pointIds];
      clonedEntities.set(id, clone);
    }
    this.history.push({
      entities: clonedEntities,
      nextId: this.nextId,
      letterIndex: this.letterIndex
    });
    // Limit history size to prevent memory leaks
    if (this.history.length > 50) {
      this.history.shift();
    }
  }

  undo() {
    if (this.history.length > 0) {
      const state = this.history.pop()!;
      this.entities = state.entities;
      this.nextId = state.nextId;
      this.letterIndex = state.letterIndex;
    }
  }

  addEntity(entity: Entity) {
    this.entities.set(entity.id, entity);
    if (entity instanceof Point && entity.isFree && !entity.name) {
      entity.name = this.getNextLetter();
    }
    if (entity.step === 0) {
      this.maxStep++;
      entity.step = this.maxStep;
    } else {
      this.maxStep = Math.max(this.maxStep, entity.step);
    }
    this.currentStep = this.maxStep;
    entity.update(this);
    this.updateDependencies(entity.id);
    this.updateFunctionIntersections();
  }

  removeEntity(id: string) {
    // Find all entities that depend on this one
    const toRemove = new Set<string>([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [eid, ent] of this.entities.entries()) {
        if (!toRemove.has(eid) && ent.dependencies.some(dep => toRemove.has(dep))) {
          toRemove.add(eid);
          changed = true;
        }
      }
    }
    
    for (const eid of toRemove) {
      this.entities.delete(eid);
    }
  }

  getEntity(id: string): Entity | undefined {
    return this.entities.get(id);
  }

  generateId(): string {
    return `e_${this.nextId++}`;
  }

  getNextLetter(): string {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const letter = letters[this.letterIndex % 26];
    const suffix = Math.floor(this.letterIndex / 26);
    this.letterIndex++;
    return suffix > 0 ? `${letter}${suffix}` : letter;
  }

  // Update all entities that depend on the given entity ID
  updateDependencies(id: string) {
    const visited = new Set<string>();
    const queue = [id];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      // Find dependents
      for (const [eid, ent] of this.entities.entries()) {
        if (ent.dependencies.includes(currentId) || (ent instanceof FunctionPlot && this.getEntity(currentId) instanceof Slider)) {
          ent.update(this);
          queue.push(eid);
        }
      }
    }
    this.updateFunctionIntersections();
  }

  updateFunctionIntersections() {
    const functions = Array.from(this.entities.values()).filter(e => e instanceof FunctionPlot && e.form === 'y=f(x)') as FunctionPlot[];
    for (let i = 0; i < functions.length; i++) {
      for (let j = i + 1; j < functions.length; j++) {
        const f1 = functions[i];
        const f2 = functions[j];
        // Simple intersection by checking sign changes of f1(x) - f2(x)
        const scope = this.getScope();
        try {
          const node1 = math.parse(f1.expression);
          const node2 = math.parse(f2.expression);
          const c1 = node1.compile();
          const c2 = node2.compile();
          
          const min = Math.max(f1.range[0], f2.range[0]);
          const max = Math.min(f1.range[1], f2.range[1]);
          const step = (max - min) / 200;
          
          let prevDiff: number | null = null;
          for (let x = min; x <= max; x += step) {
            const y1 = c1.evaluate({ ...scope, x });
            const y2 = c2.evaluate({ ...scope, x });
            const diff = y1 - y2;
            if (prevDiff !== null && prevDiff * diff <= 0) {
              const ix = x - step/2;
              const iy = c1.evaluate({ ...scope, x: ix });
              f1.specialPoints.push({ x: ix, y: iy, label: '交点' });
              f2.specialPoints.push({ x: ix, y: iy, label: '交点' });
            }
            prevDiff = diff;
          }
        } catch (e) {}
      }
    }
  }

  clear() {
    this.saveState();
    this.entities.clear();
    this.nextId = 1;
    this.letterIndex = 0;
    this.currentStep = 0;
    this.maxStep = 0;
  }

  getVisibleEntities(): Entity[] {
    return Array.from(this.entities.values()).filter(e => {
      if (!e.visible) return false;
      if (e.step > this.currentStep) return false;
      if (this.examMode && e.isAuxiliary) return false;
      return true;
    });
  }

  getEntitiesAt(p: Point2D, camera: Camera, threshold: number = 10): Entity[] {
    const hits: { entity: Entity; dist: number }[] = [];
    for (const ent of this.getVisibleEntities()) {
      const dist = ent.distanceTo(p, camera);
      if (dist < threshold) {
        hits.push({ entity: ent, dist });
      }
    }
    return hits.sort((a, b) => a.dist - b.dist).map(h => h.entity);
  }

  // Helper to create a point, or return existing if close
  getOrCreatePointAt(p: Point2D, camera: Camera, screenP: Point2D): Point {
    const hits = this.getEntitiesAt(screenP, camera, 15);
    const existingPoint = hits.find(e => e instanceof Point) as Point;
    if (existingPoint) return existingPoint;

    const pt = new Point(this.generateId(), p.x, p.y);
    this.addEntity(pt);
    return pt;
  }
}

export const engine = new GeometryEngine();
