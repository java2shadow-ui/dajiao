import { engine, Point, Segment, Line, Circle, Midpoint, PerpendicularLine, ParallelLine, IntersectionPoint, AngleMeasurement, Polygon, RotatedPoint, ReflectedPoint, PointOnLine, DynamicText, Button } from './engine';

export function createHandInHand() {
  engine.clear();
  
  // Common vertex A
  const A = new Point(engine.generateId(), 0, 0); A.name = 'A';
  
  // Free points B and D (base points for rotation)
  // B is at bottom-left, D is at top-right
  const B = new Point(engine.generateId(), -100, 150); B.name = 'B';
  const D = new Point(engine.generateId(), 100, -100); D.name = 'D';
  
  engine.addEntity(A);
  engine.addEntity(B);
  engine.addEntity(D);

  // Rotated points (-60 degrees = -PI/3 counter-clockwise)
  // B rotates to C (bottom-right), D rotates to E (top-left)
  const angle = -Math.PI / 3;
  const C = new RotatedPoint(engine.generateId(), A.id, B.id, angle); C.name = 'C';
  const E = new RotatedPoint(engine.generateId(), A.id, D.id, angle); E.name = 'E';
  
  engine.addEntity(C);
  engine.addEntity(E);

  // Triangles ABC and ADE
  engine.addEntity(new Polygon(engine.generateId(), [A.id, B.id, C.id]));
  engine.addEntity(new Polygon(engine.generateId(), [A.id, D.id, E.id]));

  // Hand in hand segments BD and CE
  const BD = new Segment(engine.generateId(), B.id, D.id); 
  BD.color = '#ef4444'; // red
  BD.labelVisible = true; // show length
  
  const CE = new Segment(engine.generateId(), C.id, E.id); 
  CE.color = '#ef4444'; // red
  CE.labelVisible = true; // show length
  
  engine.addEntity(BD);
  engine.addEntity(CE);

  // Add Angle Measurements for BAC and DAE (the 60 degree angles)
  const angleBAC = new AngleMeasurement(engine.generateId(), B.id, A.id, C.id);
  angleBAC.showLabel = false;
  const angleDAE = new AngleMeasurement(engine.generateId(), D.id, A.id, E.id);
  angleDAE.showLabel = false;
  engine.addEntity(angleBAC);
  engine.addEntity(angleDAE);

  // Add Angle Measurements for EAC (red) and DAB (blue) to show they are equal
  const angleEAC = new AngleMeasurement(engine.generateId(), E.id, A.id, C.id, 45);
  angleEAC.color = '#ef4444'; // red
  angleEAC.showLabel = false;
  
  const angleDAB = new AngleMeasurement(engine.generateId(), D.id, A.id, B.id, 60);
  angleDAB.color = '#0ea5e9'; // blue
  angleDAB.showLabel = false;
  
  engine.addEntity(angleEAC);
  engine.addEntity(angleDAB);

  // Add Dynamic Text for information
  const infoText = new DynamicText(engine.generateId(), -350, 250, (eng) => {
    const pA = eng.getEntity(A.id) as Point;
    const pB = eng.getEntity(B.id) as Point;
    const pC = eng.getEntity(C.id) as Point;
    const pD = eng.getEntity(D.id) as Point;
    const pE = eng.getEntity(E.id) as Point;
    
    if (!pA || !pB || !pC || !pD || !pE) return '';

    // Calculate angle EAC (beta)
    const aEAC1 = Math.atan2(pE.y - pA.y, pE.x - pA.x);
    const aEAC2 = Math.atan2(pC.y - pA.y, pC.x - pA.x);
    let angEAC = aEAC2 - aEAC1;
    if (angEAC < 0) angEAC += 2 * Math.PI;
    const degEAC = angEAC * 180 / Math.PI;

    // Calculate angle DAB (alpha)
    const aDAB1 = Math.atan2(pD.y - pA.y, pD.x - pA.x);
    const aDAB2 = Math.atan2(pB.y - pA.y, pB.x - pA.x);
    let angDAB = aDAB2 - aDAB1;
    if (angDAB < 0) angDAB += 2 * Math.PI;
    const degDAB = angDAB * 180 / Math.PI;

    // Calculate lengths
    const lenBD = Math.hypot(pB.x - pD.x, pB.y - pD.y);
    const lenCE = Math.hypot(pC.x - pE.x, pC.y - pE.y);

    return `红色角 β (∠EAC) = ${degEAC.toFixed(1)}°\n蓝色角 α (∠DAB) = ${degDAB.toFixed(1)}°\nBD = ${lenBD.toFixed(1)}\nCE = ${lenCE.toFixed(1)}`;
  });
  engine.addEntity(infoText);
}

export function createDrinkingHorse() {
  engine.clear();
  
  // River line (horizontal)
  const L1 = new Point(engine.generateId(), -400, 0); L1.visible = false;
  const L2 = new Point(engine.generateId(), 400, 0); L2.visible = false;
  engine.addEntity(L1);
  engine.addEntity(L2);
  const river = new Line(engine.generateId(), L1.id, L2.id); 
  river.color = '#4b5563'; // dark gray
  engine.addEntity(river);

  // Label for line l
  const labelL = new DynamicText(engine.generateId(), -350, 20, () => 'l');
  labelL.color = '#000000';
  engine.addEntity(labelL);

  // Points A and B (above the line, so negative y)
  const A = new Point(engine.generateId(), -200, -150); A.name = 'A';
  const B = new Point(engine.generateId(), 200, -250); B.name = 'B';
  engine.addEntity(A);
  engine.addEntity(B);

  // Reflected point A' (below the line)
  const A_prime = new ReflectedPoint(engine.generateId(), river.id, A.id); A_prime.name = "A'";
  engine.addEntity(A_prime);

  // Point P on river
  const P = new PointOnLine(engine.generateId(), river.id, 0.4); P.name = 'P';
  P.color = '#10b981'; // green
  // Hide default label to draw a custom one below the line
  P.labelVisible = false;
  engine.addEntity(P);

  // Custom label for P
  const labelP = new DynamicText(engine.generateId(), 0, 0, (eng) => {
    const pP = eng.getEntity(P.id) as Point;
    if (!pP) return '';
    // Update position of the text to follow P, but below it (positive y)
    const textEntity = eng.getEntity(labelP.id) as DynamicText;
    if (textEntity) {
      textEntity.x = pP.x + 10;
      textEntity.y = pP.y + 25; 
    }
    return 'P';
  });
  labelP.color = '#10b981';
  engine.addEntity(labelP);

  // Path AP (light green)
  const AP = new Segment(engine.generateId(), A.id, P.id); 
  AP.color = '#a7f3d0'; // light green
  engine.addEntity(AP);

  // Path A'P (solid green)
  const A_prime_P = new Segment(engine.generateId(), A_prime.id, P.id);
  A_prime_P.color = '#10b981'; // solid green
  engine.addEntity(A_prime_P);

  // Path PB (solid green)
  const PB = new Segment(engine.generateId(), P.id, B.id); 
  PB.color = '#10b981'; // solid green
  engine.addEntity(PB);
  
  // Auxiliary line AA'
  const AA_prime = new Segment(engine.generateId(), A.id, A_prime.id);
  AA_prime.isAuxiliary = true;
  engine.addEntity(AA_prime);

  // Dynamic Text for AP + PB
  const text = new DynamicText(engine.generateId(), -350, 300, (eng) => {
    const pA = eng.getEntity(A.id) as Point;
    const pB = eng.getEntity(B.id) as Point;
    const pP = eng.getEntity(P.id) as Point;
    const pA_prime = eng.getEntity(A_prime.id) as Point;
    
    if (!pA || !pB || !pP || !pA_prime) return '';
    
    const distAP = Math.hypot(pA.x - pP.x, pA.y - pP.y);
    const distPB = Math.hypot(pB.x - pP.x, pB.y - pP.y);
    const total = distAP + distPB;
    
    // Intersection of A'B and river (y=0)
    // (y - pB.y) / (x - pB.x) = (pA_prime.y - pB.y) / (pA_prime.x - pB.x)
    // y = 0 -> x = pB.x - pB.y * (pA_prime.x - pB.x) / (pA_prime.y - pB.y)
    const minX = pB.x - pB.y * (pA_prime.x - pB.x) / (pA_prime.y - pB.y);
    const isMin = Math.abs(pP.x - minX) < 5;
    
    // Highlight P if it's at the minimum
    pP.selected = isMin; // Make it larger
    
    let str = `AP + PB = ${distAP.toFixed(1)} + ${distPB.toFixed(1)} = ${total.toFixed(1)}`;
    if (isMin) {
      str += '\n(最短路径！当 A\', P, B 三点共线时，AP+PB最小)';
    }
    return str;
  });
  engine.addEntity(text);
}

export function createMidsegment() {
  engine.clear();
  
  const A = new Point(engine.generateId(), 0, -150); A.name = 'A';
  const B = new Point(engine.generateId(), -100, 100); B.name = 'B';
  const C = new Point(engine.generateId(), 150, 100); C.name = 'C';
  engine.addEntity(A);
  engine.addEntity(B);
  engine.addEntity(C);

  engine.addEntity(new Polygon(engine.generateId(), [A.id, B.id, C.id]));

  const D = new Midpoint(engine.generateId(), A.id, B.id); D.name = 'D';
  const E = new Midpoint(engine.generateId(), A.id, C.id); E.name = 'E';
  engine.addEntity(D);
  engine.addEntity(E);

  const DE = new Segment(engine.generateId(), D.id, E.id); DE.color = '#ef4444';
  engine.addEntity(DE);
}

export function createRightTriangleAltitude() {
  engine.clear();
  
  const A = new Point(engine.generateId(), -150, 0); A.name = 'A';
  const B = new Point(engine.generateId(), 150, 0); B.name = 'B';
  engine.addEntity(A);
  engine.addEntity(B);

  const AB = new Segment(engine.generateId(), A.id, B.id);
  engine.addEntity(AB);

  const M = new Midpoint(engine.generateId(), A.id, B.id); M.visible = false;
  engine.addEntity(M);

  const circle = new Circle(engine.generateId(), M.id, A.id); circle.isAuxiliary = true;
  engine.addEntity(circle);

  // We need a point on the circle to make a right triangle.
  // Since we don't have PointOnCircle, we'll just create a free point and let the user drag it,
  // but to make it a strict right triangle, we can use RotatedPoint from M.
  const C = new RotatedPoint(engine.generateId(), M.id, B.id, Math.PI / 3); C.name = 'C';
  engine.addEntity(C);

  engine.addEntity(new Polygon(engine.generateId(), [A.id, B.id, C.id]));

  // Altitude from C to AB
  const altLine = new PerpendicularLine(engine.generateId(), AB.id, C.id); altLine.visible = false;
  engine.addEntity(altLine);

  const D = new IntersectionPoint(engine.generateId(), altLine.id, AB.id); D.name = 'D';
  engine.addEntity(D);

  const CD = new Segment(engine.generateId(), C.id, D.id); CD.color = '#ef4444';
  engine.addEntity(CD);

  // Right angle symbols
  engine.addEntity(new AngleMeasurement(engine.generateId(), A.id, C.id, B.id));
  engine.addEntity(new AngleMeasurement(engine.generateId(), C.id, D.id, B.id));
}

export function createDrinkingHorse2() {
  engine.clear();

  // Base angle AOB
  const O = new Point(engine.generateId(), -100, 150); O.name = 'O';
  const A = new Point(engine.generateId(), 300, 150); A.name = 'A'; A.visible = false;
  const B = new Point(engine.generateId(), 100, -150); B.name = 'B'; B.visible = false;
  
  engine.addEntity(O);
  engine.addEntity(A);
  engine.addEntity(B);

  const rayOA = new Segment(engine.generateId(), O.id, A.id); rayOA.color = '#000000';
  const rayOB = new Segment(engine.generateId(), O.id, B.id); rayOB.color = '#000000';
  engine.addEntity(rayOA);
  engine.addEntity(rayOB);

  // Fixed point P
  const P = new Point(engine.generateId(), 100, 50); P.name = 'P';
  P.color = '#ef4444'; // red
  engine.addEntity(P);

  // Moving points E on OA, F on OB
  const E = new PointOnLine(engine.generateId(), rayOA.id, 0.4); E.name = 'E';
  E.color = '#3b82f6'; // blue
  engine.addEntity(E);

  const F = new PointOnLine(engine.generateId(), rayOB.id, 0.5); F.name = 'F';
  F.color = '#3b82f6'; // blue
  engine.addEntity(F);

  // Path PE, EF and FP
  const PE = new Segment(engine.generateId(), P.id, E.id); PE.color = '#10b981'; // green
  const EF = new Segment(engine.generateId(), E.id, F.id); EF.color = '#f59e0b'; // orange
  const FP = new Segment(engine.generateId(), F.id, P.id); FP.color = '#3b82f6'; // blue
  engine.addEntity(PE);
  engine.addEntity(EF);
  engine.addEntity(FP);

  // Auxiliary lines (hidden by default)
  const P1 = new ReflectedPoint(engine.generateId(), rayOA.id, P.id); P1.name = 'P1';
  P1.visible = false;
  P1.labelVisible = false;
  engine.addEntity(P1);

  const P1E = new Segment(engine.generateId(), P1.id, E.id);
  P1E.isAuxiliary = true;
  P1E.visible = false;
  P1E.color = '#10b981'; // same as PE
  engine.addEntity(P1E);

  const PP1 = new Segment(engine.generateId(), P.id, P1.id);
  PP1.isAuxiliary = true;
  PP1.visible = false;
  engine.addEntity(PP1);

  const perpLine = new PerpendicularLine(engine.generateId(), rayOB.id, P1.id);
  perpLine.isAuxiliary = true;
  perpLine.visible = false; // Always hidden, used for calculation
  engine.addEntity(perpLine);

  const F_min = new IntersectionPoint(engine.generateId(), perpLine.id, rayOB.id);
  F_min.visible = false;
  engine.addEntity(F_min);

  const E_min = new IntersectionPoint(engine.generateId(), perpLine.id, rayOA.id);
  E_min.visible = false;
  engine.addEntity(E_min);

  const P1F_min = new Segment(engine.generateId(), P1.id, F_min.id);
  P1F_min.isAuxiliary = true;
  P1F_min.visible = false;
  engine.addEntity(P1F_min);

  const rightAngle = new AngleMeasurement(engine.generateId(), P1.id, F_min.id, O.id);
  rightAngle.visible = false;
  engine.addEntity(rightAngle);

  // Dynamic Text
  const text = new DynamicText(engine.generateId(), -350, 300, (eng) => {
    const pP = eng.getEntity(P.id) as Point;
    const pE = eng.getEntity(E.id) as Point;
    const pF = eng.getEntity(F.id) as Point;
    const pEmin = eng.getEntity(E_min.id) as Point;
    const pFmin = eng.getEntity(F_min.id) as Point;

    if (!pP || !pE || !pF || !pEmin || !pFmin) return '';

    const distPE = Math.hypot(pP.x - pE.x, pP.y - pE.y);
    const distEF = Math.hypot(pE.x - pF.x, pE.y - pF.y);
    const total = distPE + distEF;

    const isMin = Math.hypot(pE.x - pEmin.x, pE.y - pEmin.y) < 5 && Math.hypot(pF.x - pFmin.x, pF.y - pFmin.y) < 5;

    pE.selected = isMin;
    pF.selected = isMin;

    let str = `PE + EF = ${distPE.toFixed(1)} + ${distEF.toFixed(1)} = ${total.toFixed(1)}`;
    if (isMin) {
      str += '\n(最短路径！当 P1, E, F 共线且垂直于 OB 时，PE+EF 最小)';
    }
    return str;
  });
  engine.addEntity(text);

  // UI Buttons
  const toggleAuxBtn = new Button(engine.generateId(), -350, 200, 120, 30, '显示/隐藏辅助线', () => {
    const p1Ent = engine.getEntity(P1.id);
    if (!p1Ent) return;
    const isVisible = !p1Ent.visible;
    
    const entsToToggle = [P1.id, P1E.id, PP1.id, P1F_min.id, rightAngle.id];
    for (const id of entsToToggle) {
      const ent = engine.getEntity(id);
      if (ent) {
        ent.visible = isVisible;
        if (ent instanceof Point) ent.labelVisible = isVisible;
      }
    }
  });
  engine.addEntity(toggleAuxBtn);

  const snapBtn = new Button(engine.generateId(), -210, 200, 120, 30, '一键最短位置', () => {
    const pEmin = engine.getEntity(E_min.id) as Point;
    const pFmin = engine.getEntity(F_min.id) as Point;
    const pO = engine.getEntity(O.id) as Point;
    const pA = engine.getEntity(A.id) as Point;
    const pB = engine.getEntity(B.id) as Point;
    const pE = engine.getEntity(E.id) as PointOnLine;
    const pF = engine.getEntity(F.id) as PointOnLine;

    if (pEmin && pFmin && pO && pA && pB && pE && pF) {
      // Calculate t for E on OA
      const lOA_2 = Math.hypot(pA.x - pO.x, pA.y - pO.y) ** 2;
      if (lOA_2 > 0) {
        let t = ((pEmin.x - pO.x) * (pA.x - pO.x) + (pEmin.y - pO.y) * (pA.y - pO.y)) / lOA_2;
        pE.t = Math.max(0, Math.min(1, t));
        pE.update(engine);
      }
      
      // Calculate t for F on OB
      const lOB_2 = Math.hypot(pB.x - pO.x, pB.y - pO.y) ** 2;
      if (lOB_2 > 0) {
        let t = ((pFmin.x - pO.x) * (pB.x - pO.x) + (pFmin.y - pO.y) * (pB.y - pO.y)) / lOB_2;
        pF.t = Math.max(0, Math.min(1, t));
        pF.update(engine);
      }
    }
  });
  engine.addEntity(snapBtn);
}

