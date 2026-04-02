import React, { useEffect, useRef, useState, useMemo } from 'react';
import { engine, Entity, Point, Segment, Line, Ray, Circle, CircleFixed, CircleCompass, Midpoint, PerpendicularLine, ParallelLine, IntersectionPoint, ReflectedPoint, AngleMeasurement, Polygon, Camera, setCanvasSize, Point2D, PointOnLine, Slider, FunctionPlot, FixedAnglePoint } from '../lib/engine';
import { distance, projectPointOnLine } from '../lib/math';
import StylePopup from './StylePopup';
import FunctionModal from './FunctionModal';
import SettingsSidebar from './SettingsSidebar';

type ToolType = 'SELECT' | 'POINT' | 'SEGMENT' | 'LINE' | 'RAY' | 'CIRCLE' | 'CIRCLE_RADIUS' | 'COMPASS' | 'MIDPOINT' | 'PERPENDICULAR' | 'PARALLEL' | 'INTERSECT' | 'POLYGON' | 'ANGLE' | 'ANGLE_FIXED' | 'REFLECTION' | 'DELETE' | 'BOX_SELECT' | 'FUNCTION' | 'SLIDER' | 'TOGGLE_LABEL' | 'TOGGLE_VISIBLE' | 'CHANGE_ID' | 'TEXT' | 'SEGMENT_LENGTH' | 'POLYLINE';

interface GeometryCanvasProps {
  tool: ToolType;
  onSelectionChange: (selectedIds: string[]) => void;
  showGrid: boolean;
  setShowGrid: (v: boolean) => void;
  showAxes: boolean;
  setShowAxes: (v: boolean) => void;
  isDrawingAuxiliary: boolean;
  selectedColor: string;
  renderTrigger: number;
  forceRender: () => void;
  onStatusChange: (status: string) => void;
  isFunctionModalOpen: boolean;
  setIsFunctionModalOpen: (v: boolean) => void;
}

export default function GeometryCanvas({ 
  tool, 
  onSelectionChange, 
  showGrid, 
  setShowGrid,
  showAxes, 
  setShowAxes,
  isDrawingAuxiliary, 
  selectedColor, 
  renderTrigger, 
  forceRender, 
  onStatusChange,
  isFunctionModalOpen,
  setIsFunctionModalOpen
}: GeometryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, zoom: 80 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<Point2D | null>(null);
  const [draggedPoint, setDraggedPoint] = useState<Point | null>(null);
  const [draggedSlider, setDraggedSlider] = useState<Slider | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [tempPoints, setTempPoints] = useState<Point[]>([]); // For multi-click tools
  const [popupPos, setPopupPos] = useState<{ x: number, y: number } | null>(null);
  const [clickStartPos, setClickStartPos] = useState<{ x: number, y: number } | null>(null);
  const [editingFunctionId, setEditingFunctionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarTarget, setSidebarTarget] = useState<'COORDINATES' | 'ENTITY' | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [fixedAngleValue, setFixedAngleValue] = useState<number | null>(null);
  const [isShiftPressed, setIsShiftPressed] = useState(false);

  const selectedEntity = useMemo(() => {
    if (selectedIds.size === 1) {
      const id = Array.from(selectedIds)[0];
      return engine.getEntity(id as string) || null;
    }
    return null;
  }, [selectedIds, renderTrigger]);

  // Render loop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Shift') setIsShiftPressed(true); };
    const handleKeyUp = (e: KeyboardEvent) => { if (e.key === 'Shift') setIsShiftPressed(false); };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        setCanvasSize(width, height);
      }

      ctx.clearRect(0, 0, width, height);

      // Draw Grid
      if (showGrid) {
        ctx.strokeStyle = '#f3f4f6';
        ctx.lineWidth = 1;
        const step = 1; // 1 unit grid
        const gridSize = step * camera.zoom;
        
        const startX = Math.floor((camera.x - (width / 2) / camera.zoom) / step) * step;
        const endX = Math.ceil((camera.x + (width / 2) / camera.zoom) / step) * step;
        const startY = Math.floor((camera.y - (height / 2) / camera.zoom) / step) * step;
        const endY = Math.ceil((camera.y + (height / 2) / camera.zoom) / step) * step;

        ctx.beginPath();
        for (let x = startX; x <= endX; x += step) {
          const sx = (x - camera.x) * camera.zoom + width / 2;
          ctx.moveTo(sx, 0); ctx.lineTo(sx, height);
        }
        for (let y = startY; y <= endY; y += step) {
          const sy = height / 2 - (y - camera.y) * camera.zoom;
          ctx.moveTo(0, sy); ctx.lineTo(width, sy);
        }
        ctx.stroke();
      }

      // Draw Axes
      if (showAxes) {
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 2;
        const cx = width / 2 - camera.x * camera.zoom;
        const cy = height / 2 + camera.y * camera.zoom;
        
        ctx.beginPath();
        if (cx >= 0 && cx <= width) { ctx.moveTo(cx, 0); ctx.lineTo(cx, height); }
        if (cy >= 0 && cy <= height) { ctx.moveTo(0, cy); ctx.lineTo(width, cy); }
        ctx.stroke();

        // Draw labels for -5 to 5
        ctx.fillStyle = '#6b7280';
        ctx.font = '12px sans-serif';
        for (let i = -5; i <= 5; i++) {
          if (i === 0) continue;
          const sx = (i - camera.x) * camera.zoom + width / 2;
          const sy = height / 2 + camera.y * camera.zoom;
          ctx.fillText(i.toString(), sx - 4, sy + 15);
          
          const sy2 = height / 2 - (i - camera.y) * camera.zoom;
          const sx2 = width / 2 - camera.x * camera.zoom;
          ctx.fillText(i.toString(), sx2 - 15, sy2 + 4);
        }
      }

      // Draw Entities
      for (const ent of engine.getVisibleEntities()) {
        ent.selected = selectedIds.has(ent.id);
        ent.draw(ctx, camera);
      }

      // Draw temp state for tools
      if (tempPoints.length > 0) {
        const mousePos = dragStart; // Using dragStart as current mouse pos during tool use
        if (mousePos) {
          const sp1 = {
            x: (tempPoints[0].x - camera.x) * camera.zoom + width / 2,
            y: height / 2 - (tempPoints[0].y - camera.y) * camera.zoom
          };
          ctx.strokeStyle = '#94a3b8';
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          if (tool === 'SEGMENT' || tool === 'LINE' || tool === 'RAY' || tool === 'CIRCLE' || tool === 'COMPASS') {
            ctx.moveTo(sp1.x, sp1.y);
            ctx.lineTo(mousePos.x, mousePos.y);
            
            if (tool === 'CIRCLE' || tool === 'COMPASS') {
              const r = distance(sp1, mousePos);
              ctx.moveTo(sp1.x + r, sp1.y);
              ctx.arc(sp1.x, sp1.y, r, 0, 2 * Math.PI);
            }
          } else if (tool === 'POLYGON') {
            ctx.moveTo(sp1.x, sp1.y);
            for(let i=1; i<tempPoints.length; i++) {
              const sp = {
                x: (tempPoints[i].x - camera.x) * camera.zoom + width / 2,
                y: height / 2 - (tempPoints[i].y - camera.y) * camera.zoom
              };
              ctx.lineTo(sp.x, sp.y);
            }
            ctx.lineTo(mousePos.x, mousePos.y);
          } else if (tool === 'ANGLE_FIXED' && tempPoints.length === 2 && fixedAngleValue !== null) {
            const p1 = tempPoints[0];
            const v = tempPoints[1];
            const sp1 = {
              x: (p1.x - camera.x) * camera.zoom + width / 2,
              y: height / 2 - (p1.y - camera.y) * camera.zoom
            };
            const sv = {
              x: (v.x - camera.x) * camera.zoom + width / 2,
              y: height / 2 - (v.y - camera.y) * camera.zoom
            };
            
            // Draw first side
            ctx.beginPath();
            ctx.moveTo(sp1.x, sp1.y);
            ctx.lineTo(sv.x, sv.y);
            ctx.stroke();
            
            // Draw preview arc
            const a1 = Math.atan2(sv.y - sp1.y, sp1.x - sv.x);
            const targetRad = (fixedAngleValue * Math.PI) / 180;
            
            // Determine direction based on mouse
            let am = Math.atan2(sv.y - mousePos.y, mousePos.x - sv.x);
            if (isShiftPressed) {
              am = Math.round(am / (Math.PI / 4)) * (Math.PI / 4);
            }
            let diff = am - a1;
            while (diff > Math.PI) diff -= 2 * Math.PI;
            while (diff < -Math.PI) diff += 2 * Math.PI;
            const finalRad = diff >= 0 ? targetRad : -targetRad;
            
            ctx.beginPath();
            ctx.arc(sv.x, sv.y, 30, -a1, -(a1 + finalRad), finalRad >= 0);
            ctx.stroke();
            
            // Draw second side preview
            const dist = distance(sv, mousePos);
            ctx.beginPath();
            ctx.moveTo(sv.x, sv.y);
            ctx.lineTo(sv.x + Math.cos(a1 + finalRad) * dist, sv.y - Math.sin(a1 + finalRad) * dist);
            ctx.stroke();
          } else if (tool === 'ANGLE' && tempPoints.length > 0 && mousePos) {
            const pts = tempPoints.map(p => ({
              x: (p.x - camera.x) * camera.zoom + width / 2,
              y: height / 2 - (p.y - camera.y) * camera.zoom
            }));
            
            ctx.strokeStyle = '#94a3b8';
            ctx.setLineDash([5, 5]);
            
            if (tempPoints.length === 1) {
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              ctx.lineTo(mousePos.x, mousePos.y);
              ctx.stroke();
            } else if (tempPoints.length === 2) {
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              ctx.lineTo(pts[1].x, pts[1].y);
              ctx.lineTo(mousePos.x, mousePos.y);
              ctx.stroke();
              
              const a1 = Math.atan2(pts[1].y - pts[0].y, pts[0].x - pts[1].x);
              const a2 = Math.atan2(pts[1].y - mousePos.y, mousePos.x - pts[1].x);
              let angle = a2 - a1;
              if (angle < 0) angle += 2 * Math.PI;
              
              ctx.beginPath();
              ctx.arc(pts[1].x, pts[1].y, 30, -a1, -(a1 + angle), true);
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [camera, showGrid, showAxes, selectedIds, tempPoints, tool, dragStart, renderTrigger, isShiftPressed]);

  const toWorld = (sx: number, sy: number): Point2D => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    return {
      x: (sx - canvas.width / 2) / camera.zoom + camera.x,
      y: camera.y - (sy - canvas.height / 2) / camera.zoom
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wp = toWorld(sx, sy);

    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      // Pan
      setIsDragging(true);
      setDragStart({ x: sx, y: sy });
      return;
    }

    setClickStartPos({ x: sx, y: sy });
    const hits = engine.getEntitiesAt({ x: sx, y: sy }, camera);

    // Check for button clicks first
    const button = hits.find(h => h.type === 'button');
    if (button && 'onClick' in button) {
      engine.saveState();
      (button as any).onClick();
      return;
    }

    if (tool === 'SELECT') {
      const slider = hits.find(h => h instanceof Slider) as Slider;
      const pt = hits.find(h => h instanceof Point && h.isFree) as Point;
      
      if (slider) {
        engine.saveState();
        setDraggedSlider(slider);
        slider.setValueFromPoint({ x: sx, y: sy }, camera);
        if (!e.ctrlKey) {
          setSelectedIds(new Set([slider.id]));
          setSelectedEntityId(slider.id);
          setSidebarTarget('ENTITY');
          setIsSidebarOpen(true);
        }
        forceRender();
      } else if (pt) {
        engine.saveState();
        setDraggedPoint(pt);
        if (!e.ctrlKey) {
          setSelectedIds(new Set([pt.id]));
          setSelectedEntityId(pt.id);
          setSidebarTarget('ENTITY');
          setIsSidebarOpen(true);
        } else {
          const newSel = new Set(selectedIds);
          newSel.has(pt.id) ? newSel.delete(pt.id) : newSel.add(pt.id);
          setSelectedIds(newSel);
          if (newSel.size === 1) {
            setSelectedEntityId(Array.from(newSel)[0]);
            setSidebarTarget('ENTITY');
            setIsSidebarOpen(true);
          } else {
            setIsSidebarOpen(false);
          }
        }
      } else if (hits.length > 0) {
        const ent = hits[0];
        if (!e.ctrlKey) {
          setSelectedIds(new Set([ent.id]));
          setSelectedEntityId(ent.id);
          setSidebarTarget('ENTITY');
          setIsSidebarOpen(true);
        } else {
          const newSel = new Set(selectedIds);
          newSel.has(ent.id) ? newSel.delete(ent.id) : newSel.add(ent.id);
          setSelectedIds(newSel);
          if (newSel.size === 1) {
            setSelectedEntityId(Array.from(newSel)[0]);
            setSidebarTarget('ENTITY');
            setIsSidebarOpen(true);
          } else {
            setIsSidebarOpen(false);
          }
        }
      } else {
        setSelectedIds(new Set());
        setPopupPos(null);
        setIsSidebarOpen(false);
      }
      onSelectionChange(Array.from(selectedIds));
    } 
    else if (tool === 'DELETE') {
      if (hits.length > 0) {
        engine.saveState();
        engine.removeEntity(hits[0].id);
      }
    }
    else {
      // Creation tools
      engine.saveState();
      let targetPt = hits.find(h => h instanceof Point) as Point;
      
      if (!targetPt && (tool === 'POINT' || tool === 'SEGMENT' || tool === 'LINE' || tool === 'CIRCLE' || tool === 'CIRCLE_RADIUS' || tool === 'COMPASS' || tool === 'POLYGON' || tool === 'ANGLE' || tool === 'RAY')) {
        targetPt = new Point(engine.generateId(), wp.x, wp.y);
        targetPt.isAuxiliary = isDrawingAuxiliary;
        targetPt.color = selectedColor;
        engine.addEntity(targetPt);
      }

      if (tool === 'POINT') {
        // Already added
      } else if (tool === 'SEGMENT' || tool === 'LINE' || tool === 'RAY' || tool === 'CIRCLE' || tool === 'COMPASS') {
        if (tempPoints.length === 0 && targetPt) {
          setTempPoints([targetPt]);
          setDragStart({ x: sx, y: sy });
        } else if (tempPoints.length === 1 && targetPt) {
          let newEnt;
          if (tool === 'SEGMENT') {
            newEnt = new Segment(engine.generateId(), tempPoints[0].id, targetPt.id);
          } else if (tool === 'LINE') {
            newEnt = new Line(engine.generateId(), tempPoints[0].id, targetPt.id);
          } else if (tool === 'RAY') {
            newEnt = new Ray(engine.generateId(), tempPoints[0].id, targetPt.id);
          } else if (tool === 'CIRCLE') {
            newEnt = new Circle(engine.generateId(), tempPoints[0].id, targetPt.id);
          } else if (tool === 'COMPASS') {
            // Compass: radius = dist(p1, p2), center = p2
            newEnt = new CircleCompass(engine.generateId(), tempPoints[0].id, targetPt.id, targetPt.id);
            // Also add the radius segment
            const segment = new Segment(engine.generateId(), tempPoints[0].id, targetPt.id);
            segment.isAuxiliary = true;
            engine.addEntity(segment);
          }
          if (newEnt) {
            newEnt.isAuxiliary = isDrawingAuxiliary;
            newEnt.color = selectedColor;
            engine.addEntity(newEnt);
          }
          setTempPoints([]);
        }
      } else if (tool === 'CIRCLE_RADIUS') {
        if (targetPt) {
          const radiusStr = window.prompt('请输入圆的半径:', '1');
          if (radiusStr !== null) {
            const radius = parseFloat(radiusStr);
            if (!isNaN(radius) && radius > 0) {
              const circle = new CircleFixed(engine.generateId(), targetPt.id, radius);
              circle.isAuxiliary = isDrawingAuxiliary;
              circle.color = selectedColor;
              engine.addEntity(circle);
            }
          }
        }
      } else if (tool === 'MIDPOINT') {
        const targetSeg = hits.find(h => h instanceof Segment) as Segment;
        if (targetSeg) {
          const newEnt = new Midpoint(engine.generateId(), targetSeg.p1Id, targetSeg.p2Id);
          newEnt.isAuxiliary = isDrawingAuxiliary;
          newEnt.color = selectedColor;
          engine.addEntity(newEnt);
        } else if (targetPt) {
          if (tempPoints.length === 0) setTempPoints([targetPt]);
          else if (tempPoints.length === 1) {
            const newEnt = new Midpoint(engine.generateId(), tempPoints[0].id, targetPt.id);
            newEnt.isAuxiliary = isDrawingAuxiliary;
            newEnt.color = selectedColor;
            engine.addEntity(newEnt);
            setTempPoints([]);
          }
        }
      } else if (tool === 'PERPENDICULAR' || tool === 'PARALLEL') {
        const targetLine = hits.find(h => h instanceof Line || h instanceof Segment);
        if (tempPoints.length === 0 && targetLine) {
          setTempPoints([new Point(targetLine.id, 0, 0)]);
        } else if (tempPoints.length === 1 && targetPt) {
          const lineId = tempPoints[0].id;
          let newEnt;
          if (tool === 'PERPENDICULAR') {
            newEnt = new PerpendicularLine(engine.generateId(), lineId, targetPt.id);
          } else {
            newEnt = new ParallelLine(engine.generateId(), lineId, targetPt.id);
          }
          newEnt.isAuxiliary = isDrawingAuxiliary;
          newEnt.color = selectedColor;
          engine.addEntity(newEnt);
          setTempPoints([]);
        } else if (tempPoints.length === 0 && targetPt) {
           setTempPoints([targetPt]);
        } else if (tempPoints.length === 1 && targetLine) {
           const ptId = tempPoints[0].id;
           let newEnt;
           if (tool === 'PERPENDICULAR') {
            newEnt = new PerpendicularLine(engine.generateId(), targetLine.id, ptId);
          } else {
            newEnt = new ParallelLine(engine.generateId(), targetLine.id, ptId);
          }
          newEnt.isAuxiliary = isDrawingAuxiliary;
          newEnt.color = selectedColor;
          engine.addEntity(newEnt);
          setTempPoints([]);
        }
      } else if (tool === 'REFLECTION') {
        const targetLine = hits.find(h => h instanceof Line || h instanceof Segment);
        if (tempPoints.length === 0 && targetLine) {
          setTempPoints([new Point(targetLine.id, 0, 0)]);
        } else if (tempPoints.length === 1 && targetPt) {
          const lineId = tempPoints[0].id;
          const newEnt = new ReflectedPoint(engine.generateId(), lineId, targetPt.id);
          newEnt.isAuxiliary = isDrawingAuxiliary;
          newEnt.color = selectedColor;
          if (targetPt.name) newEnt.name = targetPt.name + "'";
          engine.addEntity(newEnt);
          setTempPoints([]);
        } else if (tempPoints.length === 0 && targetPt) {
          setTempPoints([targetPt]);
        } else if (tempPoints.length === 1 && targetLine) {
          const ptId = tempPoints[0].id;
          const sourcePt = engine.getEntity(ptId) as Point;
          const newEnt = new ReflectedPoint(engine.generateId(), targetLine.id, ptId);
          newEnt.isAuxiliary = isDrawingAuxiliary;
          newEnt.color = selectedColor;
          if (sourcePt && sourcePt.name) newEnt.name = sourcePt.name + "'";
          engine.addEntity(newEnt);
          setTempPoints([]);
        }
      } else if (tool === 'INTERSECT') {
        const targetLine = hits.find(h => h instanceof Line || h instanceof Segment || h instanceof Circle);
        if (tempPoints.length === 0 && targetLine) {
           setTempPoints([new Point(targetLine.id, 0, 0)]);
        } else if (tempPoints.length === 1 && targetLine && targetLine.id !== tempPoints[0].id) {
           const newEnt = new IntersectionPoint(engine.generateId(), tempPoints[0].id, targetLine.id, 0);
           newEnt.isAuxiliary = isDrawingAuxiliary;
           newEnt.color = selectedColor;
           engine.addEntity(newEnt);
           // Add second intersection if circle-circle or circle-line
           const o1 = engine.getEntity(tempPoints[0].id);
           if (o1 instanceof Circle || targetLine instanceof Circle) {
              const newEnt2 = new IntersectionPoint(engine.generateId(), tempPoints[0].id, targetLine.id, 1);
              newEnt2.isAuxiliary = isDrawingAuxiliary;
              newEnt2.color = selectedColor;
              engine.addEntity(newEnt2);
           }
           setTempPoints([]);
        }
      } else if (tool === 'FUNCTION') {
        const targetFunc = hits.find(h => h instanceof FunctionPlot) as FunctionPlot;
        if (targetFunc) {
          setSelectedIds(new Set([targetFunc.id]));
          setSelectedEntityId(targetFunc.id);
          setSidebarTarget('ENTITY');
          setIsSidebarOpen(true);
          onSelectionChange([targetFunc.id]);
        } else {
          // Clicked on background/axes
          setSidebarTarget('COORDINATES');
          setIsSidebarOpen(true);
          setSelectedIds(new Set());
          onSelectionChange([]);
        }
      } else if (tool === 'SLIDER') {
        const varName = window.prompt('请输入变量名:', 'a') || 'a';
        const slider = new Slider(engine.generateId(), varName, -5, 5, 1, wp.x, wp.y);
        slider.color = selectedColor;
        engine.addEntity(slider);
        forceRender();
      } else if (tool === 'POLYGON') {
        if (targetPt) {
          if (tempPoints.length > 2 && targetPt.id === tempPoints[0].id) {
            const newEnt = new Polygon(engine.generateId(), tempPoints.map(p => p.id));
            newEnt.isAuxiliary = isDrawingAuxiliary;
            newEnt.color = selectedColor;
            engine.addEntity(newEnt);
            setTempPoints([]);
          } else {
            setTempPoints([...tempPoints, targetPt]);
          }
        }
      } else if (tool === 'ANGLE_FIXED') {
        if (fixedAngleValue === null) {
          const val = window.prompt('请输入角度大小 (度):', '45');
          if (val) {
            setFixedAngleValue(parseFloat(val));
          } else {
            return;
          }
        }

        let targetPt = hits.find(h => h instanceof Point) as Point;
        const wp = toWorld(sx, sy);
        
        if (!targetPt) {
          let nx = wp.x;
          let ny = wp.y;
          if (e.shiftKey && tempPoints.length > 0) {
            const last = tempPoints[tempPoints.length - 1];
            const dx = nx - last.x;
            const dy = ny - last.y;
            const angle = Math.atan2(dy, dx);
            const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
            const dist = Math.sqrt(dx * dx + dy * dy);
            nx = last.x + Math.cos(snapped) * dist;
            ny = last.y + Math.sin(snapped) * dist;
          }
          targetPt = new Point(engine.generateId(), nx, ny);
          targetPt.isAuxiliary = isDrawingAuxiliary;
          targetPt.color = selectedColor;
          engine.addEntity(targetPt);
        }

        if (tempPoints.length < 2) {
          setTempPoints([...tempPoints, targetPt]);
        } else if (tempPoints.length === 2 && fixedAngleValue !== null) {
          const p1 = tempPoints[0];
          const v = tempPoints[1];
          const p2_click = targetPt;
          
          const v1 = { x: p1.x - v.x, y: p1.y - v.y };
          const v2 = { x: p2_click.x - v.x, y: p2_click.y - v.y };
          const a1 = Math.atan2(v1.y, v1.x);
          const a2_click = Math.atan2(v2.y, v2.x);
          
          let diff = a2_click - a1;
          while (diff > Math.PI) diff -= 2 * Math.PI;
          while (diff < -Math.PI) diff += 2 * Math.PI;
          
          const targetRad = (fixedAngleValue * Math.PI) / 180;
          const finalRad = diff >= 0 ? targetRad : -targetRad;
          
          const dist = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
          const p2 = new FixedAnglePoint(engine.generateId(), p1.id, v.id, finalRad, dist);
          p2.isAuxiliary = isDrawingAuxiliary;
          p2.color = selectedColor;
          engine.addEntity(p2);
          
          const angleEnt = new AngleMeasurement(engine.generateId(), p1.id, v.id, p2.id);
          angleEnt.isAuxiliary = isDrawingAuxiliary;
          angleEnt.color = selectedColor;
          engine.addEntity(angleEnt);
          
          // Also add segments for the sides
          const s1 = new Segment(engine.generateId(), p1.id, v.id);
          s1.isAuxiliary = isDrawingAuxiliary;
          s1.color = selectedColor;
          engine.addEntity(s1);
          
          const s2 = new Segment(engine.generateId(), v.id, p2.id);
          s2.isAuxiliary = isDrawingAuxiliary;
          s2.color = selectedColor;
          engine.addEntity(s2);

          setTempPoints([]);
          setFixedAngleValue(null);
        }
      } else if (tool === 'ANGLE') {
        let targetPt = hits.find(h => h instanceof Point) as Point;
        const wp = toWorld(sx, sy);
        if (!targetPt) {
          targetPt = new Point(engine.generateId(), wp.x, wp.y);
          targetPt.isAuxiliary = isDrawingAuxiliary;
          targetPt.color = selectedColor;
          engine.addEntity(targetPt);
        }
        if (targetPt) {
          if (tempPoints.length < 2) {
            setTempPoints([...tempPoints, targetPt]);
          } else if (tempPoints.length === 2) {
            const newEnt = new AngleMeasurement(engine.generateId(), tempPoints[0].id, tempPoints[1].id, targetPt.id);
            newEnt.isAuxiliary = isDrawingAuxiliary;
            newEnt.color = selectedColor;
            engine.addEntity(newEnt);
            
            // Add segments for the sides if they don't exist
            const s1 = new Segment(engine.generateId(), tempPoints[0].id, tempPoints[1].id);
            s1.isAuxiliary = isDrawingAuxiliary;
            s1.color = selectedColor;
            engine.addEntity(s1);
            
            const s2 = new Segment(engine.generateId(), tempPoints[1].id, targetPt.id);
            s2.isAuxiliary = isDrawingAuxiliary;
            s2.color = selectedColor;
            engine.addEntity(s2);

            setTempPoints([]);
          }
        }
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Cursor feedback
    const hits = engine.getEntitiesAt({ x: sx, y: sy }, camera);
    if (hits.length > 0) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = tool === 'SELECT' ? 'default' : 'crosshair';
    }

    if (isDragging && dragStart) {
      const dx = (sx - dragStart.x) / camera.zoom;
      const dy = (sy - dragStart.y) / camera.zoom;
      setCamera(c => ({ ...c, x: c.x - dx, y: c.y - dy }));
      setDragStart({ x: sx, y: sy });
    } else if (draggedSlider) {
      draggedSlider.setValueFromPoint({ x: sx, y: sy }, camera);
      engine.updateDependencies(draggedSlider.id);
      forceRender();
    } else if (draggedPoint) {
      const wp = toWorld(sx, sy);
      if (draggedPoint instanceof PointOnLine) {
        const line = engine.getEntity(draggedPoint.lineId) as Line | Segment;
        if (line) {
          const p1 = engine.getEntity(line.p1Id) as Point;
          const p2 = engine.getEntity(line.p2Id) as Point;
          if (p1 && p2) {
            const l2_2 = distance(p1, p2) ** 2;
            if (l2_2 > 0) {
              let t = ((wp.x - p1.x) * (p2.x - p1.x) + (wp.y - p1.y) * (p2.y - p1.y)) / l2_2;
              if (line instanceof Segment) {
                t = Math.max(0, Math.min(1, t));
              }
              draggedPoint.t = t;
              draggedPoint.update(engine);
            }
          }
        }
      } else if (draggedPoint instanceof FixedAnglePoint) {
        const v = engine.getEntity(draggedPoint.vertexId) as Point;
        if (v) {
          draggedPoint.distance = Math.sqrt((wp.x - v.x) ** 2 + (wp.y - v.y) ** 2);
          draggedPoint.update(engine);
        }
      } else {
        draggedPoint.x = wp.x;
        draggedPoint.y = wp.y;
      }
      engine.updateDependencies(draggedPoint.id);
    } else if (tempPoints.length > 0) {
      setDragStart({ x: sx, y: sy }); // Use dragStart to store mouse pos for drawing temp lines
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (clickStartPos && tool === 'SELECT') {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const dist = Math.sqrt((sx - clickStartPos.x) ** 2 + (sy - clickStartPos.y) ** 2);
        
        // Only show popup if mouse didn't move much (a click, not a drag)
        if (dist < 5) {
          const hits = engine.getEntitiesAt({ x: sx, y: sy }, camera);
          if (hits.length > 0) {
            setPopupPos({ x: sx, y: sy });
          } else {
            setPopupPos(null);
          }
        } else {
          // If moved, hide popup
          setPopupPos(null);
        }
      }
    }
    setIsDragging(false);
    setDraggedPoint(null);
    setDraggedSlider(null);
    setClickStartPos(null);
    if (tempPoints.length === 0) setDragStart(null);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    
    const hits = engine.getEntitiesAt({ x: sx, y: sy }, camera);
    const pt = hits.find(h => h instanceof Point) as Point;
    const slider = hits.find(h => h instanceof Slider) as Slider;
    const func = hits.find(h => h instanceof FunctionPlot) as FunctionPlot;
    
    if (pt) {
      const newName = window.prompt('请输入点的新名字:', pt.name);
      if (newName !== null) {
        engine.saveState();
        pt.name = newName;
        forceRender();
      }
    } else if (slider) {
      const newName = window.prompt('请输入变量名:', slider.variableName);
      if (newName) {
        engine.saveState();
        slider.variableName = newName;
        forceRender();
      }
    } else if (func) {
      setEditingFunctionId(func.id);
      setIsFunctionModalOpen(true);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    setCamera(c => ({ ...c, zoom: Math.max(0.1, Math.min(10, c.zoom * zoomFactor)) }));
  };

  // Reset temp state when tool changes
  useEffect(() => {
    setTempPoints([]);
    setDragStart(null);
    setFixedAngleValue(null);
  }, [tool]);

  // Update status message
  useEffect(() => {
    let status = '';
    const count = tempPoints.length;

    switch (tool) {
      case 'SELECT':
        status = '拖动点改变图形，双击点修改名字，按住 Ctrl 多选';
        break;
      case 'POINT':
        status = '点击空白处创建点';
        break;
      case 'SEGMENT':
        status = count === 0 ? '点击第一个点' : '点击第二个点创建线段';
        break;
      case 'LINE':
        status = count === 0 ? '点击第一个点' : '点击第二个点创建直线';
        break;
      case 'CIRCLE':
        status = count === 0 ? '点击圆心点' : '点击圆周上的点';
        break;
      case 'MIDPOINT':
        status = count === 0 ? '点击一条线段，或点击第一个点' : '点击第二个点求中点';
        break;
      case 'PERPENDICULAR':
        status = count === 0 ? '点击参考线（直线或线段）' : '点击垂足经过的点';
        break;
      case 'PARALLEL':
        status = count === 0 ? '点击参考线（直线或线段）' : '点击平行线经过的点';
        break;
      case 'INTERSECT':
        status = count === 0 ? '点击第一条线或圆' : '点击第二条线或圆求交点';
        break;
      case 'POLYGON':
        status = count === 0 ? '点击第一个顶点' : `已选 ${count} 个点，继续点击或点击起点闭合`;
        break;
      case 'ANGLE':
        status = count === 0 ? '点击第一条边上的点' : (count === 1 ? '点击顶点' : '点击第二条边上的点');
        break;
      case 'ANGLE_FIXED':
        status = count === 0 ? '选定角一边上的一点' : (count === 1 ? '选定角的顶点' : '选定角另一边上的一点');
        break;
      case 'REFLECTION':
        status = count === 0 ? '点击对称轴（直线或线段）' : '点击要反射的点';
        break;
      case 'DELETE':
        status = '点击图形进行删除';
        break;
    }
    onStatusChange(status);
  }, [tool, tempPoints, onStatusChange]);

  return (
    <div className="w-full h-full relative">
      <canvas
        ref={canvasRef}
        className="w-full h-full touch-none cursor-crosshair"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        onContextMenu={e => e.preventDefault()}
      />

      <SettingsSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        target={sidebarTarget}
        selectedEntity={selectedEntity}
        showGrid={showGrid}
        setShowGrid={setShowGrid}
        showAxes={showAxes}
        setShowAxes={setShowAxes}
        forceRender={forceRender}
        onEditFunction={(id) => {
          setEditingFunctionId(id);
          setIsFunctionModalOpen(true);
        }}
      />

      {selectedEntity && popupPos && (
        <StylePopup 
          entity={selectedEntity}
          position={popupPos}
          onUpdate={forceRender}
          onDelete={() => {
            engine.saveState();
            engine.removeEntity(selectedEntity.id);
            setSelectedIds(new Set());
            setPopupPos(null);
            forceRender();
          }}
          onClose={() => {
            setSelectedIds(new Set());
            setPopupPos(null);
          }}
        />
      )}

      <FunctionModal
        isOpen={isFunctionModalOpen}
        onClose={() => {
          setIsFunctionModalOpen(false);
          setEditingFunctionId(null);
        }}
        initialData={editingFunctionId ? (engine.getEntity(editingFunctionId) as FunctionPlot) : undefined}
          onConfirm={(data) => {
            engine.saveState();
            if (editingFunctionId) {
              const func = engine.getEntity(editingFunctionId) as FunctionPlot;
              func.expression = data.expression;
              func.form = data.form;
              func.range = data.range;
              func.parametricExpr = data.parametricExpr;
              func.update(engine);
            } else {
              const func = new FunctionPlot(engine.generateId(), data.expression, data.form, data.range);
              if (data.parametricExpr) func.parametricExpr = data.parametricExpr;
              
              // Color sequence for functions
              const functionColors = ['#2563eb', '#f59e0b', '#16a34a', '#dc2626', '#9333ea'];
              const existingFunctions = Array.from(engine.entities.values()).filter(e => e instanceof FunctionPlot);
              func.color = functionColors[existingFunctions.length % functionColors.length];
              
              engine.addEntity(func);
            }
            setIsFunctionModalOpen(false);
            setEditingFunctionId(null);
            forceRender();
          }}
      />
    </div>
  );
}
