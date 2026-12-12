(() => {
  const STORAGE_KEY = 'eduboard_stereo3d_v1';

  // ===== 3D VECTOR MATH =====
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
  const mul = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  });
  const len = (a) => Math.hypot(a.x, a.y, a.z);
  const norm = (a) => {
    const l = len(a);
    return l > 1e-9 ? mul(a, 1 / l) : { x: 0, y: 0, z: 0 };
  };
  const dist3 = (a, b) => len(sub(a, b));

  // ===== SHAPE CATALOG =====
  const SHAPES = {
    tetra: { name: 'Тетраэдр (пирамида 3-уг.)', dims: ['a', 'h'] },
    pyr4: { name: 'Пирамида 4-угольная', dims: ['a', 'b', 'h'] },
    pyr6: { name: 'Пирамида 6-угольная', dims: ['a', 'h'] },
    cube: { name: 'Куб', dims: ['a'] },
    box: { name: 'Параллелепипед', dims: ['a', 'b', 'h'] },
    prism3: { name: 'Призма 3-угольная', dims: ['a', 'h'] },
    prism6: { name: 'Призма 6-угольная', dims: ['a', 'h'] },
    octa: { name: 'Октаэдр', dims: ['a', 'h'] },
  };

  function buildShapeGeometry(type, dims) {
    const a = Math.max(0.8, Number(dims.a) || 4);
    const b = Math.max(0.8, Number(dims.b) || 3);
    const h = Math.max(0.8, Number(dims.h) || 4);
    const verts = []; // { id, label, x, y, z }
    const edges = []; // [idx1, idx2]
    const faces = []; // [idx...] (CCW outward)

    const addV = (id, label, x, y, z) => {
      verts.push({ id, label, x, y, z });
      return verts.length - 1;
    };

    if (type === 'tetra') {
      const R = a / Math.sqrt(3);
      const y0 = -h / 3;
      const yTop = (2 * h) / 3;
      // Base A, B, C
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 2) + (i * 2 * Math.PI) / 3;
        addV('v' + i, ['A', 'B', 'C'][i], R * Math.cos(ang), y0, R * Math.sin(ang));
      }
      addV('v3', 'S', 0, yTop, 0);
      edges.push([0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]);
      faces.push([0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]);
    } else if (type === 'pyr4') {
      const hx = a / 2, hz = b / 2, y0 = -h / 3, yTop = (2 * h) / 3;
      addV('v0', 'A', -hx, y0, hz);
      addV('v1', 'B', hx, y0, hz);
      addV('v2', 'C', hx, y0, -hz);
      addV('v3', 'D', -hx, y0, -hz);
      addV('v4', 'S', 0, yTop, 0);
      edges.push([0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]);
      faces.push([0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]);
    } else if (type === 'pyr6') {
      const R = a, y0 = -h / 3, yTop = (2 * h) / 3;
      const names = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        addV('v' + i, names[i], R * Math.cos(ang), y0, R * Math.sin(ang));
      }
      addV('v6', 'S', 0, yTop, 0);
      for (let i = 0; i < 6; i++) {
        edges.push([i, (i + 1) % 6], [i, 6]);
        faces.push([i, (i + 1) % 6, 6]);
      }
      faces.push([5, 4, 3, 2, 1, 0]);
    } else if (type === 'cube' || type === 'box') {
      const hx = a / 2;
      const hz = (type === 'cube' ? a : b) / 2;
      const hy = (type === 'cube' ? a : h) / 2;
      const bot = ['A', 'B', 'C', 'D'];
      const top = ['A1', 'B1', 'C1', 'D1'];
      const coords = [
        [-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz],
      ];
      coords.forEach(([x, z], i) => addV('v' + i, bot[i], x, -hy, z));
      coords.forEach(([x, z], i) => addV('v' + (i + 4), top[i], x, hy, z));
      for (let i = 0; i < 4; i++) {
        const n = (i + 1) % 4;
        edges.push([i, n], [i + 4, n + 4], [i, i + 4]);
        faces.push([i, n, n + 4, i + 4]);
      }
      faces.push([3, 2, 1, 0], [4, 5, 6, 7]);
    } else if (type === 'prism3') {
      const R = a / Math.sqrt(3), hy = h / 2;
      const bot = ['A', 'B', 'C'], top = ['A1', 'B1', 'C1'];
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 2) + (i * 2 * Math.PI) / 3;
        addV('v' + i, bot[i], R * Math.cos(ang), -hy, R * Math.sin(ang));
      }
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 2) + (i * 2 * Math.PI) / 3;
        addV('v' + (i + 3), top[i], R * Math.cos(ang), hy, R * Math.sin(ang));
      }
      for (let i = 0; i < 3; i++) {
        const n = (i + 1) % 3;
        edges.push([i, n], [i + 3, n + 3], [i, i + 3]);
        faces.push([i, n, n + 3, i + 3]);
      }
      faces.push([2, 1, 0], [3, 4, 5]);
    } else if (type === 'prism6') {
      const R = a, hy = h / 2;
      const bot = ['A', 'B', 'C', 'D', 'E', 'F'];
      const top = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        addV('v' + i, bot[i], R * Math.cos(ang), -hy, R * Math.sin(ang));
      }
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        addV('v' + (i + 6), top[i], R * Math.cos(ang), hy, R * Math.sin(ang));
      }
      for (let i = 0; i < 6; i++) {
        const n = (i + 1) % 6;
        edges.push([i, n], [i + 6, n + 6], [i, i + 6]);
        faces.push([i, n, n + 6, i + 6]);
      }
      faces.push([5, 4, 3, 2, 1, 0], [6, 7, 8, 9, 10, 11]);
    } else if (type === 'octa') {
      const r = a / Math.SQRT2, hy = h / 2;
      addV('v0', 'A', -r, 0, r);
      addV('v1', 'B', r, 0, r);
      addV('v2', 'C', r, 0, -r);
      addV('v3', 'D', -r, 0, -r);
      addV('v4', 'S', 0, hy, 0);
      addV('v5', 'S1', 0, -hy, 0);
      for (let i = 0; i < 4; i++) {
        const n = (i + 1) % 4;
        edges.push([i, n], [i, 4], [i, 5]);
        faces.push([i, n, 4], [n, i, 5]);
      }
    }

    return { verts, edges, faces };
  }

  // ===== STATE =====
  let stereoState = {
    shape: 'tetra',
    dims: { a: 4, b: 3, h: 4 },
    vertexLabels: {}, // vId -> custom label
    extraPoints: [],  // { id, label, kind: 'edge'|'free', edgeIdx?, t?, pos?: {x,y,z} }
    lines: [],        // { id, p1Id, p2Id, infinite: false, color }
    sections: [],     // { id, pointIds: [], color }
    dashedHidden: true,
    showGrid: true,
    activeColor: '#2563eb',
    cam: { yaw: 0.65, pitch: 0.42, zoom: 72, panX: 0, panY: 0 },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.shape && SHAPES[parsed.shape]) {
          stereoState = Object.assign({}, stereoState, parsed);
          stereoState.cam = Object.assign({ yaw: 0.65, pitch: 0.42, zoom: 72, panX: 0, panY: 0 }, parsed.cam || {});
          stereoState.dims = Object.assign({ a: 4, b: 3, h: 4 }, parsed.dims || {});
        }
      }
    } catch (e) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stereoState));
    } catch (e) {}
  }

  loadState();

  let historyStack = [];
  function pushUndo() {
    historyStack.push(JSON.stringify({
      vertexLabels: stereoState.vertexLabels,
      extraPoints: stereoState.extraPoints,
      lines: stereoState.lines,
      sections: stereoState.sections,
    }));
    if (historyStack.length > 40) historyStack.shift();
  }

  function undo() {
    if (!historyStack.length) return;
    const snap = JSON.parse(historyStack.pop());
    stereoState.vertexLabels = snap.vertexLabels || {};
    stereoState.extraPoints = snap.extraPoints || [];
    stereoState.lines = snap.lines || [];
    stereoState.sections = snap.sections || [];
    pendingPointId = null;
    sectionPoints = [];
    saveState();
    renderAll();
  }

  // ===== GEOMETRY RESOLUTION =====
  function getGeo() {
    const geo = buildShapeGeometry(stereoState.shape, stereoState.dims);
    geo.verts.forEach((v) => {
      if (stereoState.vertexLabels[v.id]) v.label = stereoState.vertexLabels[v.id];
    });
    return geo;
  }

  function getAllPoints(geo) {
    const pts = geo.verts.map((v) => ({
      id: v.id,
      label: v.label,
      x: v.x,
      y: v.y,
      z: v.z,
      isVertex: true,
    }));
    for (const ep of stereoState.extraPoints) {
      let pos = ep.pos;
      if (ep.kind === 'edge' && geo.edges[ep.edgeIdx]) {
        const [i1, i2] = geo.edges[ep.edgeIdx];
        const a = geo.verts[i1], b = geo.verts[i2];
        pos = {
          x: a.x + (b.x - a.x) * ep.t,
          y: a.y + (b.y - a.y) * ep.t,
          z: a.z + (b.z - a.z) * ep.t,
        };
      }
      if (pos) {
        pts.push({
          id: ep.id,
          label: ep.label,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          isVertex: false,
          kind: ep.kind,
        });
      }
    }
    return pts;
  }

  function nextFreeLetter(geo) {
    const used = new Set(getAllPoints(geo).map((p) => String(p.label || '').toUpperCase()));
    const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < alpha.length; i++) {
      if (!used.has(alpha[i])) return alpha[i];
    }
    for (let n = 2; n < 20; n++) {
      for (let i = 0; i < alpha.length; i++) {
        const cand = alpha[i] + n;
        if (!used.has(cand)) return cand;
      }
    }
    return 'P' + (stereoState.extraPoints.length + 1);
  }

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 8);
  }

  // ===== 3D LINE INTERSECTIONS =====
  function closestPointsBetweenLines(p1, d1, p2, d2) {
    // p1 + s*d1, p2 + t*d2 (d1, d2 normalized)
    const r = sub(p1, p2);
    const a = dot(d1, d1);
    const e = dot(d2, d2);
    const f = dot(d2, r);
    const b = dot(d1, d2);
    const denom = a * e - b * b;
    if (denom < 1e-7) return null; // parallel
    const c = dot(d1, r);
    const s = (b * f - c * e) / denom;
    const t = (a * f - b * c) / denom;
    const q1 = add(p1, mul(d1, s));
    const q2 = add(p2, mul(d2, t));
    const gap = dist3(q1, q2);
    return { s, t, q1, q2, gap };
  }

  function pointInPolygon3D(pt, polyVerts, normal) {
    if (polyVerts.length < 3) return false;
    for (let i = 0; i < polyVerts.length; i++) {
      const a = polyVerts[i];
      const b = polyVerts[(i + 1) % polyVerts.length];
      const edge = sub(b, a);
      const toPt = sub(pt, a);
      const cr = cross(edge, toPt);
      if (dot(cr, normal) < -1e-4) return false;
    }
    return true;
  }

  function computeNewIntersectionsForLine(lineObj) {
    const geo = getGeo();
    const pts = getAllPoints(geo);
    const byId = Object.fromEntries(pts.map((p) => [p.id, p]));
    const A = byId[lineObj.p1Id], B = byId[lineObj.p2Id];
    if (!A || !B) return 0;
    const dir = norm(sub(B, A));
    if (len(dir) < 1e-6) return 0;

    const segLen = dist3(A, B);
    const sMin = lineObj.infinite ? -35 : -1.1;
    const sMax = lineObj.infinite ? 35 : segLen + 1.1;

    const candidates = [];

    // 1. Intersections with polyhedron edges
    geo.edges.forEach(([i1, i2], edgeIdx) => {
      const eA = geo.verts[i1], eB = geo.verts[i2];
      const eVec = sub(eB, eA);
      const eLen = len(eVec);
      if (eLen < 1e-6) return;
      const eDir = mul(eVec, 1 / eLen);
      const res = closestPointsBetweenLines(A, dir, eA, eDir);
      if (!res || res.gap > 0.09) return;
      if (res.s < sMin || res.s > sMax) return;
      const tNorm = res.t / eLen;
      if (tNorm >= -0.01 && tNorm <= 1.01) {
        const tClamped = Math.max(0, Math.min(1, tNorm));
        candidates.push({ kind: 'edge', edgeIdx, t: tClamped, pos: res.q2 });
      }
    });

    // 2. Intersections with other drawn lines
    stereoState.lines.forEach((other) => {
      if (other.id === lineObj.id) return;
      const C = byId[other.p1Id], D = byId[other.p2Id];
      if (!C || !D) return;
      const oDir = norm(sub(D, C));
      const oLen = dist3(C, D);
      const oMin = other.infinite ? -35 : -1.1;
      const oMax = other.infinite ? 35 : oLen + 1.1;
      const res = closestPointsBetweenLines(A, dir, C, oDir);
      if (!res || res.gap > 0.09) return;
      if (res.s < sMin || res.s > sMax) return;
      if (res.t < oMin || res.t > oMax) return;
      candidates.push({ kind: 'free', pos: mul(add(res.q1, res.q2), 0.5) });
    });

    // 3. Intersections with polyhedron faces (when line pierces a face)
    if (lineObj.infinite) {
      geo.faces.forEach((fIdxList) => {
        const poly = fIdxList.map((idx) => geo.verts[idx]);
        if (poly.length < 3) return;
        const n = norm(cross(sub(poly[1], poly[0]), sub(poly[2], poly[0])));
        const denom = dot(n, dir);
        if (Math.abs(denom) < 0.02) return; // parallel to face
        const s = dot(n, sub(poly[0], A)) / denom;
        if (s < sMin || s > sMax) return;
        const hit = add(A, mul(dir, s));
        if (pointInPolygon3D(hit, poly, n)) {
          candidates.push({ kind: 'free', pos: hit });
        }
      });
    }

    let added = 0;
    for (const cand of candidates) {
      const currentPts = getAllPoints(geo);
      const dup = currentPts.some((p) => dist3(p, cand.pos) < 0.14);
      if (dup) continue;
      const label = nextFreeLetter(geo);
      const newPt = cand.kind === 'edge'
        ? { id: uid('pt'), label, kind: 'edge', edgeIdx: cand.edgeIdx, t: cand.t }
        : { id: uid('pt'), label, kind: 'free', pos: cand.pos };
      stereoState.extraPoints.push(newPt);
      added++;
    }
    return added;
  }

  // ===== UI MOUNTING =====
  const css = `
    #ed-stereo-tab-btn {
      display: inline-flex; align-items: center; gap: 5px;
      height: 32px; padding: 0 11px; border-radius: 8px;
      border: 1px solid #93c5fd; background: #eff6ff; color: #1d4ed8;
      font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
      flex-shrink: 0; transition: all .15s;
    }
    #ed-stereo-tab-btn:hover { background: #dbeafe; }
    #ed-stereo-tab-btn.active {
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      color: #fff; border-color: #1d4ed8; box-shadow: 0 2px 8px rgba(37,99,235,0.28);
    }
    #ed-stereo-workspace {
      position: fixed; left: 0; right: 0; bottom: 0; top: 49px;
      z-index: 35; background: #0b1120; color: #f8fafc;
      display: none; flex-direction: row; overflow: hidden;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }
    #ed-stereo-workspace.open { display: flex; }
    .st3d-left {
      width: 248px; min-width: 220px; background: #0f172a;
      border-right: 1px solid #1e293b; padding: 12px;
      display: flex; flex-direction: column; gap: 10px; overflow-y: auto; z-index: 2;
    }
    .st3d-canvas-wrap {
      flex: 1; position: relative; overflow: hidden;
      background: radial-gradient(circle at 50% 45%, #172554 0%, #0b1120 75%);
      touch-action: none;
    }
    #ed-stereo-canvas { width: 100%; height: 100%; display: block; cursor: grab; }
    #ed-stereo-canvas.dragging { cursor: grabbing; }
    .st3d-sec-title {
      font-size: 11px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; color: #94a3b8; margin-bottom: 4px;
    }
    .st3d-btn-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .st3d-tool-btn, .st3d-shape-btn {
      padding: 7px 8px; border-radius: 8px; border: 1px solid #334155;
      background: #1e293b; color: #e2e8f0; font-size: 12px; font-weight: 500;
      cursor: pointer; text-align: left; transition: all .12s;
    }
    .st3d-tool-btn:hover, .st3d-shape-btn:hover { background: #334155; }
    .st3d-tool-btn.active, .st3d-shape-btn.active {
      background: #2563eb; border-color: #60a5fa; color: #fff; font-weight: 600;
    }
    .st3d-slider-row {
      display: flex; align-items: center; justify-content: space-between;
      gap: 8px; font-size: 12px; color: #cbd5e1; margin-bottom: 4px;
    }
    .st3d-slider-row input[type=range] { flex: 1; accent-color: #3b82f6; }
    .st3d-verts-list {
      display: flex; flex-wrap: wrap; gap: 4px;
    }
    .st3d-vchip {
      padding: 3px 7px; border-radius: 6px; background: #1e293b;
      border: 1px solid #334155; color: #e2e8f0; font-size: 11.5px; font-weight: 600;
      cursor: pointer;
    }
    .st3d-vchip:hover { border-color: #60a5fa; background: #334155; }
    .st3d-hud {
      position: absolute; left: 14px; bottom: 14px;
      background: rgba(15, 23, 42, 0.86); border: 1px solid #334155;
      border-radius: 10px; padding: 8px 12px; font-size: 12px; color: #cbd5e1;
      pointer-events: none; max-width: 440px; backdrop-filter: blur(6px);
    }
    .st3d-top-hud {
      position: absolute; right: 14px; top: 14px; display: flex; gap: 6px;
    }
    .st3d-mini-btn {
      padding: 6px 10px; border-radius: 8px; border: 1px solid #334155;
      background: rgba(15, 23, 42, 0.88); color: #f8fafc; font-size: 12px;
      font-weight: 600; cursor: pointer; backdrop-filter: blur(6px);
    }
    .st3d-mini-btn:hover { background: #1e293b; border-color: #60a5fa; }
    @media (max-width: 768px) {
      #ed-stereo-workspace { flex-direction: column; top: 88px; }
      .st3d-left { width: 100%; height: 210px; border-right: none; border-bottom: 1px solid #1e293b; }
    }
  `;
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  const tabBtn = document.createElement('button');
  tabBtn.id = 'ed-stereo-tab-btn';
  tabBtn.type = 'button';
  tabBtn.innerHTML = '🧊 Стереометрия 3D';
  tabBtn.title = 'Открыть 3D пространство для стереометрии';

  const ws = document.createElement('div');
  ws.id = 'ed-stereo-workspace';
  ws.innerHTML = `
    <aside class="st3d-left">
      <div>
        <div class="st3d-sec-title">Инструменты</div>
        <div class="st3d-btn-grid">
          <button class="st3d-tool-btn active" data-st-tool="orbit">🔄 Вращать</button>
          <button class="st3d-tool-btn" data-st-tool="line">📏 Прямая (2 т.)</button>
          <button class="st3d-tool-btn" data-st-tool="edgept">📍 Точка на ребре</button>
          <button class="st3d-tool-btn" data-st-tool="section">⬡ Сечение</button>
          <button class="st3d-tool-btn" data-st-tool="rename">✏️ Имя точки</button>
          <button class="st3d-tool-btn" data-st-tool="delete">🗑 Удалить</button>
        </div>
      </div>

      <div>
        <div class="st3d-sec-title">3D Фигура</div>
        <div class="st3d-btn-grid" id="st3d-shapes-list"></div>
      </div>

      <div>
        <div class="st3d-sec-title">Размеры граней</div>
        <div id="st3d-dims-box"></div>
      </div>

      <div>
        <div class="st3d-sec-title">Вершины и точки (клик — переименовать)</div>
        <div class="st3d-verts-list" id="st3d-verts-list"></div>
      </div>

      <div>
        <div class="st3d-sec-title">Вид и цвет</div>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:5px;">
          <input type="checkbox" id="st3d-dashed-chk" ${stereoState.dashedHidden ? 'checked' : ''}>
          <span>Пунктир невидимых рёбер</span>
        </label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:6px;">
          <input type="checkbox" id="st3d-grid-chk" ${stereoState.showGrid ? 'checked' : ''}>
          <span>Сетка плоскости</span>
        </label>
        <div style="display:flex;gap:6px;align-items:center;">
          <span style="font-size:12px;color:#94a3b8;">Цвет:</span>
          <input type="color" id="st3d-color-inp" value="${stereoState.activeColor}" style="width:32px;height:24px;border:none;background:none;cursor:pointer;">
        </div>
      </div>

      <div style="display:flex;gap:6px;margin-top:auto;">
        <button class="st3d-tool-btn" id="st3d-undo-btn" style="flex:1;text-align:center;">↶ Отмена</button>
        <button class="st3d-tool-btn" id="st3d-clear-btn" style="flex:1;text-align:center;color:#fca5a5;">Очистить</button>
      </div>
    </aside>

    <div class="st3d-canvas-wrap">
      <canvas id="ed-stereo-canvas"></canvas>
      <div class="st3d-top-hud">
        <button class="st3d-mini-btn" id="st3d-reset-cam">🎯 Сброс камеры</button>
        <button class="st3d-mini-btn" id="st3d-close-btn">✕ К доске 2D</button>
      </div>
      <div class="st3d-hud" id="st3d-hud">
        Тяните мышью для вращения 3D. Выберите «Прямая (2 т.)», нажмите 2 точки — прямая вытянется за грани; клик по торчащему отрезку продлит её до бесконечности.
      </div>
    </div>
  `;
  document.body.appendChild(ws);

  const canvas = ws.querySelector('#ed-stereo-canvas');
  const ctx = canvas.getContext('2d');
  const hud = ws.querySelector('#st3d-hud');

  let activeTool = 'orbit';
  let pendingPointId = null;
  let sectionPoints = [];
  let hoveredPointId = null;
  let hoveredEdgeIdx = null;
  let hoveredLineId = null;
  let isOpen = false;

  // ===== 3D PROJECTION =====
  function getBasis() {
    const cy = Math.cos(stereoState.cam.yaw), sy = Math.sin(stereoState.cam.yaw);
    const cp = Math.cos(stereoState.cam.pitch), sp = Math.sin(stereoState.cam.pitch);
    // Camera rotates world by yaw around Y, then pitch around X
    const rot = (p) => {
      const x1 = p.x * cy - p.z * sy;
      const z1 = p.x * sy + p.z * cy;
      const y2 = p.y * cp - z1 * sp;
      const z2 = p.y * sp + z1 * cp;
      return { x: x1, y: y2, z: z2 };
    };
    // View vector in world space (camera looking along -Z in view space)
    const viewDir = {
      x: sy * cp,
      y: -sp,
      z: cy * cp,
    };
    return { rot, viewDir };
  }

  function project(p, basis, w, h) {
    const r = basis.rot(p);
    const persp = 18 / Math.max(4, 18 - r.z);
    const scale = stereoState.cam.zoom * persp;
    return {
      sx: w / 2 + stereoState.cam.panX + r.x * scale,
      sy: h / 2 + stereoState.cam.panY - r.y * scale,
      depth: r.z,
      scale,
    };
  }

  function distToSeg2D(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return { d: Math.hypot(px - x1, py - y1), t: 0 };
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return { d: Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)), t };
  }

  // ===== RENDER =====
  let lastGeoCache = null;

  function render3D() {
    if (!isOpen) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(100, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const basis = getBasis();
    const geo = getGeo();
    const pts = getAllPoints(geo);
    const byId = Object.fromEntries(pts.map((p) => [p.id, p]));
    const projPts = {};
    pts.forEach((p) => { projPts[p.id] = project(p, basis, w, h); });
    lastGeoCache = { geo, pts, byId, projPts, w, h, basis };

    // 1. Optional reference grid on y = minY
    if (stereoState.showGrid) {
      let minY = Infinity;
      geo.verts.forEach((v) => { if (v.y < minY) minY = v.y; });
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let g = -6; g <= 6; g += 1.5) {
        const a = project({ x: g, y: minY, z: -6 }, basis, w, h);
        const b = project({ x: g, y: minY, z: 6 }, basis, w, h);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        const c = project({ x: -6, y: minY, z: g }, basis, w, h);
        const d = project({ x: 6, y: minY, z: g }, basis, w, h);
        ctx.beginPath(); ctx.moveTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Face visibility (front-facing if normal dot viewDir > 0)
    const faceVisible = geo.faces.map((fList) => {
      const a = geo.verts[fList[0]], b = geo.verts[fList[1]], c = geo.verts[fList[2]];
      const n = cross(sub(b, a), sub(c, a));
      return dot(n, basis.viewDir) > 0;
    });

    // Subtle translucent fill for faces
    const sortedFaces = geo.faces.map((fList, idx) => {
      const avgZ = fList.reduce((acc, vi) => acc + projPts[geo.verts[vi].id].depth, 0) / fList.length;
      return { fList, idx, avgZ, vis: faceVisible[idx] };
    }).sort((a, b) => a.avgZ - b.avgZ);

    sortedFaces.forEach(({ fList, vis }) => {
      ctx.beginPath();
      fList.forEach((vi, k) => {
        const pr = projPts[geo.verts[vi].id];
        if (k === 0) ctx.moveTo(pr.sx, pr.sy);
        else ctx.lineTo(pr.sx, pr.sy);
      });
      ctx.closePath();
      ctx.fillStyle = vis ? 'rgba(59, 130, 246, 0.08)' : 'rgba(30, 41, 59, 0.14)';
      ctx.fill();
    });

    // 3. Sections (user-drawn polygons)
    stereoState.sections.forEach((sec) => {
      const sPts = sec.pointIds.map((id) => projPts[id]).filter(Boolean);
      if (sPts.length < 3) return;
      ctx.save();
      ctx.beginPath();
      sPts.forEach((pr, i) => (i === 0 ? ctx.moveTo(pr.sx, pr.sy) : ctx.lineTo(pr.sx, pr.sy)));
      ctx.closePath();
      ctx.fillStyle = (sec.color || '#2563eb') + '44';
      ctx.fill();
      ctx.strokeStyle = sec.color || '#2563eb';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    });

    // Active draft section
    if (activeTool === 'section' && sectionPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      sectionPoints.forEach((id, i) => {
        const pr = projPts[id];
        if (pr) i === 0 ? ctx.moveTo(pr.sx, pr.sy) : ctx.lineTo(pr.sx, pr.sy);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 4. Polyhedron edges (hidden edges dashed!)
    geo.edges.forEach(([i1, i2], eIdx) => {
      let isFront = false;
      if (!stereoState.dashedHidden) {
        isFront = true;
      } else {
        for (let fi = 0; fi < geo.faces.length; fi++) {
          const fl = geo.faces[fi];
          if (fl.includes(i1) && fl.includes(i2) && faceVisible[fi]) {
            isFront = true;
            break;
          }
        }
      }
      const p1 = projPts[geo.verts[i1].id];
      const p2 = projPts[geo.verts[i2].id];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      if (hoveredEdgeIdx === eIdx) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.2;
      } else if (isFront) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
      }
      ctx.stroke();
      ctx.restore();
    });

    // 5. Constructed lines (with protruding tails or infinite!)
    stereoState.lines.forEach((ln) => {
      const A = byId[ln.p1Id], B = byId[ln.p2Id];
      if (!A || !B) return;
      const dir = norm(sub(B, A));
      if (len(dir) < 1e-6) return;
      const segLen = dist3(A, B);
      const extBefore = ln.infinite ? 35 : 1.1;
      const extAfter = ln.infinite ? 35 : 1.1;
      const Pstart = add(A, mul(dir, -extBefore));
      const Pend = add(A, mul(dir, segLen + extAfter));
      const prS = project(Pstart, basis, w, h);
      const prE = project(Pend, basis, w, h);
      const prA = projPts[ln.p1Id];
      const prB = projPts[ln.p2Id];

      ln._screen = { x1: prS.sx, y1: prS.sy, x2: prE.sx, y2: prE.sy, ax: prA.sx, ay: prA.sy, bx: prB.sx, by: prB.sy };

      ctx.save();
      // Protruding tails slightly dashed/glowing to show they can be clicked to extend!
      ctx.strokeStyle = hoveredLineId === ln.id ? '#facc15' : (ln.color || '#3b82f6');
      ctx.lineWidth = hoveredLineId === ln.id ? 3.2 : 2.3;
      ctx.beginPath();
      ctx.moveTo(prA.sx, prA.sy);
      ctx.lineTo(prB.sx, prB.sy);
      ctx.stroke();

      ctx.beginPath();
      if (!ln.infinite) ctx.setLineDash([4, 3]);
      ctx.moveTo(prS.sx, prS.sy);
      ctx.lineTo(prA.sx, prA.sy);
      ctx.moveTo(prB.sx, prB.sy);
      ctx.lineTo(prE.sx, prE.sy);
      ctx.stroke();
      ctx.restore();
    });

    // 6. Points and labels (sorted back-to-front)
    const sortedPts = [...pts].sort((a, b) => projPts[a.id].depth - projPts[b.id].depth);
    sortedPts.forEach((p) => {
      const pr = projPts[p.id];
      const isPending = pendingPointId === p.id || sectionPoints.includes(p.id);
      const isHover = hoveredPointId === p.id;
      const r = isPending || isHover ? 6.5 : (p.isVertex ? 4.8 : 4.4);

      ctx.save();
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      ctx.fillStyle = isPending ? '#f59e0b' : (isHover ? '#facc15' : (p.isVertex ? '#38bdf8' : '#34d399'));
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Label with readable dark halo
      ctx.font = '700 13.5px Inter, system-ui, sans-serif';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(11, 17, 32, 0.92)';
      ctx.strokeText(p.label, pr.sx + 8, pr.sy - 6);
      ctx.fillStyle = isPending ? '#fde047' : '#f8fafc';
      ctx.fillText(p.label, pr.sx + 8, pr.sy - 6);
      ctx.restore();
    });
  }

  // ===== SIDEBAR CONTROLS =====
  function renderSidebar() {
    const shapesEl = ws.querySelector('#st3d-shapes-list');
    shapesEl.innerHTML = '';
    Object.entries(SHAPES).forEach(([k, info]) => {
      const b = document.createElement('button');
      b.className = 'st3d-shape-btn' + (stereoState.shape === k ? ' active' : '');
      b.textContent = info.name;
      b.onclick = () => {
        pushUndo();
        stereoState.shape = k;
        stereoState.vertexLabels = {};
        stereoState.extraPoints = [];
        stereoState.lines = [];
        stereoState.sections = [];
        pendingPointId = null;
        sectionPoints = [];
        saveState();
        renderAll();
      };
      shapesEl.appendChild(b);
    });

    const dimsBox = ws.querySelector('#st3d-dims-box');
    dimsBox.innerHTML = '';
    const dimNames = { a: 'Ребро a', b: 'Ширина b', h: 'Высота h' };
    SHAPES[stereoState.shape].dims.forEach((dk) => {
      const row = document.createElement('div');
      row.className = 'st3d-slider-row';
      row.innerHTML = `<span style="width:62px;">${dimNames[dk]}</span>
        <input type="range" min="1" max="9" step="0.2" value="${stereoState.dims[dk] || 4}">
        <span style="width:28px;text-align:right;">${Number(stereoState.dims[dk] || 4).toFixed(1)}</span>`;
      const inp = row.querySelector('input');
      const valEl = row.querySelectorAll('span')[1];
      inp.oninput = () => {
        stereoState.dims[dk] = Number(inp.value);
        valEl.textContent = Number(inp.value).toFixed(1);
        saveState();
        render3D();
      };
      dimsBox.appendChild(row);
    });

    const vList = ws.querySelector('#st3d-verts-list');
    vList.innerHTML = '';
    const geo = getGeo();
    getAllPoints(geo).forEach((p) => {
      const chip = document.createElement('button');
      chip.className = 'st3d-vchip';
      chip.textContent = p.label;
      chip.title = 'Нажмите, чтобы переименовать точку ' + p.label;
      chip.onclick = () => promptRenamePoint(p);
      vList.appendChild(chip);
    });
  }

  function promptRenamePoint(pt) {
    const next = prompt(`Новое обозначение для точки "${pt.label}":`, pt.label);
    if (next === null) return;
    const clean = next.trim().slice(0, 6);
    if (!clean) return;
    pushUndo();
    if (pt.isVertex) {
      stereoState.vertexLabels[pt.id] = clean;
    } else {
      const ep = stereoState.extraPoints.find((x) => x.id === pt.id);
      if (ep) ep.label = clean;
    }
    saveState();
    renderAll();
  }

  function renderAll() {
    renderSidebar();
    render3D();
  }

  ws.querySelectorAll('[data-st-tool]').forEach((btn) => {
    btn.onclick = () => {
      activeTool = btn.dataset.stTool;
      pendingPointId = null;
      sectionPoints = [];
      ws.querySelectorAll('[data-st-tool]').forEach((b) => b.classList.toggle('active', b === btn));
      const hints = {
        orbit: 'Тяните по сцене для вращения, колесо мыши — масштаб, ПКМ/Shift — сдвиг.',
        line: 'Нажмите 2 точки, чтобы провести прямую. Клик по торчащему концу прямой продлит её в бесконечность!',
        edgept: 'Нажмите на любое ребро фигуры, чтобы поставить на нём точку (автоматически на свободную букву).',
        section: 'Нажмите по очереди на 3+ точки контура и кликните первую точку снова, чтобы замкнуть сечение.',
        rename: 'Нажмите на любую вершину или точку, чтобы переименовать её.',
        delete: 'Нажмите на построенную прямую, точку или сечение для удаления.',
      };
      hud.textContent = hints[activeTool] || '';
      render3D();
    };
  });

  ws.querySelector('#st3d-dashed-chk').onchange = (e) => {
    stereoState.dashedHidden = e.target.checked;
    saveState();
    render3D();
  };
  ws.querySelector('#st3d-grid-chk').onchange = (e) => {
    stereoState.showGrid = e.target.checked;
    saveState();
    render3D();
  };
  ws.querySelector('#st3d-color-inp').oninput = (e) => {
    stereoState.activeColor = e.target.value;
    saveState();
  };
  ws.querySelector('#st3d-undo-btn').onclick = undo;
  ws.querySelector('#st3d-clear-btn').onclick = () => {
    pushUndo();
    stereoState.extraPoints = [];
    stereoState.lines = [];
    stereoState.sections = [];
    pendingPointId = null;
    sectionPoints = [];
    saveState();
    renderAll();
  };
  ws.querySelector('#st3d-reset-cam').onclick = () => {
    stereoState.cam = { yaw: 0.65, pitch: 0.42, zoom: 72, panX: 0, panY: 0 };
    saveState();
    render3D();
  };

  // ===== POINTER & TOUCH INTERACTION =====
  let ptrDown = false;
  let ptrMoved = false;
  let ptrMode = 'orbit';
  let startX = 0, startY = 0, lastX = 0, lastY = 0;

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function hitTest(sx, sy) {
    if (!lastGeoCache) return {};
    const { geo, pts, projPts } = lastGeoCache;
    let bestPt = null, bestPtD = 16;
    pts.forEach((p) => {
      const pr = projPts[p.id];
      const d = Math.hypot(sx - pr.sx, sy - pr.sy);
      if (d < bestPtD) { bestPtD = d; bestPt = p; }
    });

    let bestLine = null, bestLineD = 11, bestLineTail = false;
    stereoState.lines.forEach((ln) => {
      if (!ln._screen) return;
      const s = ln._screen;
      const res = distToSeg2D(sx, sy, s.x1, s.y1, s.x2, s.y2);
      if (res.d < bestLineD) {
        bestLineD = res.d;
        bestLine = ln;
        // Check if click is on one of the protruding ends (outside [A, B])
        const dA = Math.hypot(sx - s.ax, sy - s.ay);
        const dB = Math.hypot(sx - s.bx, sy - s.by);
        const segAB = Math.hypot(s.bx - s.ax, s.by - s.ay);
        bestLineTail = (dA > segAB + 4 || dB > segAB + 4) || distToSeg2D(sx, sy, s.ax, s.ay, s.bx, s.by).d > 10;
      }
    });

    let bestEdge = null, bestEdgeD = 11, bestEdgeT = 0.5;
    geo.edges.forEach(([i1, i2], idx) => {
      const p1 = projPts[geo.verts[i1].id];
      const p2 = projPts[geo.verts[i2].id];
      const res = distToSeg2D(sx, sy, p1.sx, p1.sy, p2.sx, p2.sy);
      if (res.d < bestEdgeD) {
        bestEdgeD = res.d;
        bestEdge = idx;
        bestEdgeT = Math.abs(res.t - 0.5) < 0.08 ? 0.5 : res.t;
      }
    });

    return { pt: bestPt, line: bestLine, lineTail: bestLineTail, edgeIdx: bestEdge, edgeT: bestEdgeT };
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    const p = getPos(e);
    ptrDown = true;
    ptrMoved = false;
    startX = lastX = p.x;
    startY = lastY = p.y;
    ptrMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = getPos(e);
    if (ptrDown) {
      const dx = p.x - lastX, dy = p.y - lastY;
      if (Math.hypot(p.x - startX, p.y - startY) > 4) ptrMoved = true;
      if (ptrMoved) {
        if (ptrMode === 'pan') {
          stereoState.cam.panX += dx;
          stereoState.cam.panY += dy;
        } else {
          stereoState.cam.yaw += dx * 0.009;
          stereoState.cam.pitch = Math.max(-1.48, Math.min(1.48, stereoState.cam.pitch + dy * 0.009));
        }
        render3D();
      }
      lastX = p.x; lastY = p.y;
      return;
    }

    const hit = hitTest(p.x, p.y);
    const nextPt = hit.pt ? hit.pt.id : null;
    const nextEdge = activeTool === 'edgept' && !hit.pt ? hit.edgeIdx : null;
    const nextLine = !hit.pt && hit.line ? hit.line.id : null;
    if (nextPt !== hoveredPointId || nextEdge !== hoveredEdgeIdx || nextLine !== hoveredLineId) {
      hoveredPointId = nextPt;
      hoveredEdgeIdx = nextEdge;
      hoveredLineId = nextLine;
      render3D();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    canvas.classList.remove('dragging');
    if (!ptrDown) return;
    ptrDown = false;
    if (ptrMoved) {
      saveState();
      return;
    }
    const p = getPos(e);
    const hit = hitTest(p.x, p.y);

    // Click on protruding tail of a line extends it to infinity (in orbit or line mode!)
    if (!hit.pt && hit.line && (activeTool === 'line' || activeTool === 'orbit')) {
      if (!hit.line.infinite) {
        pushUndo();
        hit.line.infinite = true;
        const added = computeNewIntersectionsForLine(hit.line);
        saveState();
        renderAll();
        hud.textContent = added > 0
          ? `Прямая продлена до бесконечности! Новых точек пересечения: ${added}.`
          : 'Прямая продлена до бесконечности.';
        return;
      }
    }

    if (activeTool === 'line') {
      if (!hit.pt) return;
      if (!pendingPointId) {
        pendingPointId = hit.pt.id;
        hud.textContent = `Первая точка: ${hit.pt.label}. Выберите вторую точку...`;
        render3D();
      } else if (pendingPointId !== hit.pt.id) {
        pushUndo();
        const ln = {
          id: uid('ln'),
          p1Id: pendingPointId,
          p2Id: hit.pt.id,
          infinite: false,
          color: stereoState.activeColor || '#3b82f6',
        };
        stereoState.lines.push(ln);
        const added = computeNewIntersectionsForLine(ln);
        pendingPointId = null;
        saveState();
        renderAll();
        hud.textContent = added > 0
          ? `Прямая проведена! Появились новые точки пересечения (${added}). Клик по торчащему концу продлит её.`
          : 'Прямая проведена и вытянута за грани. Клик по торчащему концу продлит её до бесконечности.';
      } else {
        pendingPointId = null;
        render3D();
      }
    } else if (activeTool === 'edgept') {
      if (hit.edgeIdx !== null && hit.edgeIdx !== undefined) {
        pushUndo();
        const geo = getGeo();
        const label = nextFreeLetter(geo);
        stereoState.extraPoints.push({
          id: uid('pt'),
          label,
          kind: 'edge',
          edgeIdx: hit.edgeIdx,
          t: hit.edgeT,
        });
        saveState();
        renderAll();
        hud.textContent = `Поставлена точка ${label} на ребре` + (hit.edgeT === 0.5 ? ' (середина)' : '') + '.';
      }
    } else if (activeTool === 'section') {
      if (!hit.pt) return;
      if (sectionPoints.length >= 3 && hit.pt.id === sectionPoints[0]) {
        pushUndo();
        stereoState.sections.push({
          id: uid('sec'),
          pointIds: [...sectionPoints],
          color: stereoState.activeColor || '#2563eb',
        });
        sectionPoints = [];
        saveState();
        renderAll();
        hud.textContent = 'Сечение построено!';
      } else if (!sectionPoints.includes(hit.pt.id)) {
        sectionPoints.push(hit.pt.id);
        render3D();
      }
    } else if (activeTool === 'rename') {
      if (hit.pt) promptRenamePoint(hit.pt);
    } else if (activeTool === 'delete') {
      if (hit.pt && !hit.pt.isVertex) {
        pushUndo();
        stereoState.extraPoints = stereoState.extraPoints.filter((x) => x.id !== hit.pt.id);
        stereoState.lines = stereoState.lines.filter((l) => l.p1Id !== hit.pt.id && l.p2Id !== hit.pt.id);
        stereoState.sections = stereoState.sections.filter((s) => !s.pointIds.includes(hit.pt.id));
        saveState();
        renderAll();
      } else if (hit.line) {
        pushUndo();
        stereoState.lines = stereoState.lines.filter((l) => l.id !== hit.line.id);
        saveState();
        renderAll();
      }
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    stereoState.cam.zoom = Math.max(20, Math.min(260, stereoState.cam.zoom * f));
    render3D();
    saveState();
  }, { passive: false });

  // ===== OPEN / CLOSE INTEGRATION WITH TABS =====
  function setStereoOpen(open) {
    isOpen = open;
    ws.classList.toggle('open', open);
    tabBtn.classList.toggle('active', open);
    if (open) renderAll();
  }

  tabBtn.onclick = () => setStereoOpen(!isOpen);
  ws.querySelector('#st3d-close-btn').onclick = () => setStereoOpen(false);

  // Close 3D view if user clicks a normal 2D student tab
  document.addEventListener('click', (e) => {
    if (isOpen && (e.target.closest('.student-tab') || e.target.closest('#add-tab-btn'))) {
      setStereoOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen) render3D();
  });

  const mount = () => {
    const wrapper = document.querySelector('#header .tabs-wrapper');
    if (wrapper && !document.getElementById('ed-stereo-tab-btn')) {
      wrapper.appendChild(tabBtn);
    }
  };
  mount();
  setTimeout(mount, 300);
})();
