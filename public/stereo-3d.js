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
    tetra: { name: 'Тетраэдр', dims: ['a', 'h'] },
    pyr4: { name: 'Пирамида 4-уг.', dims: ['a', 'b', 'h'] },
    pyr6: { name: 'Пирамида 6-уг.', dims: ['a', 'h'] },
    cube: { name: 'Куб', dims: ['a'] },
    box: { name: 'Параллелепипед', dims: ['a', 'b', 'h'] },
    prism3: { name: 'Призма 3-уг.', dims: ['a', 'h'] },
    prism6: { name: 'Призма 6-уг.', dims: ['a', 'h'] },
    octa: { name: 'Октаэдр', dims: ['a', 'h'] },
  };

  function buildShapeGeometry(type, dims) {
    const a = Math.max(0.8, Number(dims.a) || 4);
    const b = Math.max(0.8, Number(dims.b) || 3);
    const h = Math.max(0.8, Number(dims.h) || 4);
    const verts = [];
    const edges = [];
    const edgeDims = [];
    const faces = []; // { verts: [idx...], dimKey: 'a'|'b'|'h' }

    const addV = (id, label, x, y, z) => {
      verts.push({ id, label, x, y, z });
      return verts.length - 1;
    };

    if (type === 'tetra') {
      const R = a / Math.sqrt(3);
      const y0 = -h / 3;
      const yTop = (2 * h) / 3;
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 2) + (i * 2 * Math.PI) / 3;
        addV('v' + i, ['A', 'B', 'C'][i], R * Math.cos(ang), y0, R * Math.sin(ang));
      }
      addV('v3', 'S', 0, yTop, 0);
      edges.push([0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]);
      edgeDims.push('a', 'a', 'a', 'h', 'h', 'h');
      faces.push(
        { verts: [0, 2, 1], dimKey: 'a' },
        { verts: [0, 1, 3], dimKey: 'h' },
        { verts: [1, 2, 3], dimKey: 'h' },
        { verts: [2, 0, 3], dimKey: 'h' }
      );
    } else if (type === 'pyr4') {
      const hx = a / 2, hz = b / 2, y0 = -h / 3, yTop = (2 * h) / 3;
      addV('v0', 'A', -hx, y0, hz);
      addV('v1', 'B', hx, y0, hz);
      addV('v2', 'C', hx, y0, -hz);
      addV('v3', 'D', -hx, y0, -hz);
      addV('v4', 'S', 0, yTop, 0);
      edges.push([0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]);
      edgeDims.push('a', 'b', 'a', 'b', 'h', 'h', 'h', 'h');
      faces.push(
        { verts: [0, 3, 2, 1], dimKey: 'h' },
        { verts: [0, 1, 4], dimKey: 'b' },
        { verts: [1, 2, 4], dimKey: 'a' },
        { verts: [2, 3, 4], dimKey: 'b' },
        { verts: [3, 0, 4], dimKey: 'a' }
      );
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
        edgeDims.push('a', 'h');
        faces.push({ verts: [i, (i + 1) % 6, 6], dimKey: 'a' });
      }
      faces.push({ verts: [5, 4, 3, 2, 1, 0], dimKey: 'h' });
    } else if (type === 'cube' || type === 'box') {
      const hx = a / 2;
      const hz = (type === 'cube' ? a : b) / 2;
      const hy = (type === 'cube' ? a : h) / 2;
      const bot = ['A', 'B', 'C', 'D'];
      const top = ['A1', 'B1', 'C1', 'D1'];
      const coords = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]];
      coords.forEach(([x, z], i) => addV('v' + i, bot[i], x, -hy, z));
      coords.forEach(([x, z], i) => addV('v' + (i + 4), top[i], x, hy, z));
      const sideDims = type === 'cube' ? ['a', 'a', 'a', 'a'] : ['b', 'a', 'b', 'a'];
      const eHorizDims = type === 'cube' ? ['a', 'a', 'a', 'a'] : ['a', 'b', 'a', 'b'];
      const eVertDim = type === 'cube' ? 'a' : 'h';
      for (let i = 0; i < 4; i++) {
        const n = (i + 1) % 4;
        edges.push([i, n], [i + 4, n + 4], [i, i + 4]);
        edgeDims.push(eHorizDims[i], eHorizDims[i], eVertDim);
        faces.push({ verts: [i, n, n + 4, i + 4], dimKey: sideDims[i] });
      }
      faces.push(
        { verts: [3, 2, 1, 0], dimKey: type === 'cube' ? 'a' : 'h' },
        { verts: [4, 5, 6, 7], dimKey: type === 'cube' ? 'a' : 'h' }
      );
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
        edgeDims.push('a', 'a', 'h');
        faces.push({ verts: [i, n, n + 3, i + 3], dimKey: 'a' });
      }
      faces.push({ verts: [2, 1, 0], dimKey: 'h' }, { verts: [3, 4, 5], dimKey: 'h' });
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
        edgeDims.push('a', 'a', 'h');
        faces.push({ verts: [i, n, n + 6, i + 6], dimKey: 'a' });
      }
      faces.push({ verts: [5, 4, 3, 2, 1, 0], dimKey: 'h' }, { verts: [6, 7, 8, 9, 10, 11], dimKey: 'h' });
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
        edgeDims.push('a', 'h', 'h');
        faces.push({ verts: [i, n, 4], dimKey: 'a' }, { verts: [n, i, 5], dimKey: 'h' });
      }
    }

    return { verts, edges, edgeDims, faces };
  }

  // ===== STATE =====
  let stereoState = {
    shape: 'pyr4',
    dims: { a: 4, b: 4, h: 4.5 },
    vertexLabels: {},
    vertexOffsets: {},
    extraPoints: [], // { id, label, kind: 'edge'|'line'|'free', edgeIdx?, t?, lineId?, s?, pos?: {x,y,z} }
    lines: [],       // { id, p1Id, p2Id, infNeg: false, infPos: false, color }
    sections: [],    // { id, pointIds: [], color }
    dashedHidden: true,
    showGrid: true,
    invertWheel: false,
    activeColor: '#3b82f6',
    cam: { yaw: 0.55, pitch: 0.36, zoom: 74, panX: 0, panY: 0 },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.shape && SHAPES[parsed.shape]) {
          stereoState = Object.assign({}, stereoState, parsed);
          stereoState.cam = Object.assign({ yaw: 0.55, pitch: 0.36, zoom: 74, panX: 0, panY: 0 }, parsed.cam || {});
          stereoState.dims = Object.assign({ a: 4, b: 4, h: 4.5 }, parsed.dims || {});
        }
      }
    } catch (e) {}
  }

  function saveState(broadcast = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stereoState));
    } catch (e) {}
    if (broadcast && typeof window.__onBoardSave === 'function') {
      window.__onBoardSave();
    }
  }

  loadState();

  // Expose for collab-room.js sync
  window.__edGetStereoState = () => ({
    shape: stereoState.shape,
    dims: stereoState.dims,
    vertexLabels: stereoState.vertexLabels,
    vertexOffsets: stereoState.vertexOffsets,
    extraPoints: stereoState.extraPoints,
    lines: stereoState.lines,
    sections: stereoState.sections,
  });
  window.__edSetStereoState = (incoming) => {
    if (!incoming || !incoming.shape || !SHAPES[incoming.shape]) return;
    stereoState.shape = incoming.shape;
    stereoState.dims = Object.assign({ a: 4, b: 4, h: 4.5 }, incoming.dims || {});
    stereoState.vertexLabels = incoming.vertexLabels || {};
    stereoState.vertexOffsets = incoming.vertexOffsets || {};
    stereoState.extraPoints = Array.isArray(incoming.extraPoints) ? incoming.extraPoints : [];
    stereoState.lines = Array.isArray(incoming.lines) ? incoming.lines : [];
    stereoState.sections = Array.isArray(incoming.sections) ? incoming.sections : [];
    saveState(false);
    if (isOpen) renderAll();
  };

  let historyStack = [];
  function pushUndo() {
    historyStack.push(JSON.stringify({
      shape: stereoState.shape,
      dims: stereoState.dims,
      vertexLabels: stereoState.vertexLabels,
      vertexOffsets: stereoState.vertexOffsets,
      extraPoints: stereoState.extraPoints,
      lines: stereoState.lines,
      sections: stereoState.sections,
    }));
    if (historyStack.length > 40) historyStack.shift();
  }

  function undo() {
    if (!historyStack.length) return;
    const snap = JSON.parse(historyStack.pop());
    stereoState.shape = snap.shape || stereoState.shape;
    stereoState.dims = snap.dims || stereoState.dims;
    stereoState.vertexLabels = snap.vertexLabels || {};
    stereoState.vertexOffsets = snap.vertexOffsets || {};
    stereoState.extraPoints = snap.extraPoints || [];
    stereoState.lines = snap.lines || [];
    stereoState.sections = snap.sections || [];
    pendingPointId = null;
    lastLinePair = null;
    sectionPoints = [];
    saveState();
    renderAll();
  }

  // ===== GEOMETRY RESOLUTION =====
  function getGeo() {
    const geo = buildShapeGeometry(stereoState.shape, stereoState.dims);
    geo.verts.forEach((v) => {
      if (stereoState.vertexLabels[v.id]) v.label = stereoState.vertexLabels[v.id];
      const off = stereoState.vertexOffsets && stereoState.vertexOffsets[v.id];
      if (off) {
        v.x += off.x || 0;
        v.y += off.y || 0;
        v.z += off.z || 0;
      }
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
      movable: false,
    }));
    const byId = Object.fromEntries(pts.map((p) => [p.id, p]));

    // Resolve edge points first
    for (const ep of stereoState.extraPoints) {
      if (ep.kind === 'edge' && geo.edges[ep.edgeIdx]) {
        const [i1, i2] = geo.edges[ep.edgeIdx];
        const a = geo.verts[i1], b = geo.verts[i2];
        const pt = {
          id: ep.id,
          label: ep.label,
          x: a.x + (b.x - a.x) * ep.t,
          y: a.y + (b.y - a.y) * ep.t,
          z: a.z + (b.z - a.z) * ep.t,
          isVertex: false,
          movable: true,
          kind: 'edge',
          edgeIdx: ep.edgeIdx,
        };
        pts.push(pt);
        byId[pt.id] = pt;
      }
    }

    // Resolve line-bound and free points
    for (const ep of stereoState.extraPoints) {
      if (ep.kind === 'edge') continue;
      let pos = ep.pos;
      let movable = false;
      if (ep.kind === 'line' && ep.lineId) {
        const ln = stereoState.lines.find((l) => l.id === ep.lineId);
        if (ln && byId[ln.p1Id] && byId[ln.p2Id]) {
          const A = byId[ln.p1Id], B = byId[ln.p2Id];
          const d = norm(sub(B, A));
          pos = add(A, mul(d, ep.s || 0));
          movable = true;
        }
      }
      if (pos) {
        const pt = {
          id: ep.id,
          label: ep.label,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          isVertex: false,
          movable,
          kind: ep.kind,
          lineId: ep.lineId,
        };
        pts.push(pt);
        byId[pt.id] = pt;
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
    const r = sub(p1, p2);
    const a = dot(d1, d1);
    const e = dot(d2, d2);
    const f = dot(d2, r);
    const b = dot(d1, d2);
    const denom = a * e - b * b;
    if (denom < 1e-7) return null;
    const c = dot(d1, r);
    const s = (b * f - c * e) / denom;
    const t = (a * f - b * c) / denom;
    const q1 = add(p1, mul(d1, s));
    const q2 = add(p2, mul(d2, t));
    return { s, t, q1, q2, gap: dist3(q1, q2) };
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
    const sMin = lineObj.infNeg ? -35 : -1.1;
    const sMax = lineObj.infPos ? 35 : segLen + 1.1;

    const candidates = [];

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
        candidates.push({ kind: 'edge', edgeIdx, t: Math.max(0, Math.min(1, tNorm)), pos: res.q2 });
      }
    });

    stereoState.lines.forEach((other) => {
      if (other.id === lineObj.id) return;
      const C = byId[other.p1Id], D = byId[other.p2Id];
      if (!C || !D) return;
      const oDir = norm(sub(D, C));
      const oLen = dist3(C, D);
      const oMin = other.infNeg ? -35 : -1.1;
      const oMax = other.infPos ? 35 : oLen + 1.1;
      const res = closestPointsBetweenLines(A, dir, C, oDir);
      if (!res || res.gap > 0.09) return;
      if (res.s < sMin || res.s > sMax) return;
      if (res.t < oMin || res.t > oMax) return;
      candidates.push({ kind: 'free', pos: mul(add(res.q1, res.q2), 0.5) });
    });

    let added = 0;
    for (const cand of candidates) {
      const currentPts = getAllPoints(geo);
      if (currentPts.some((p) => dist3(p, cand.pos) < 0.14)) continue;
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
      width: 244px; min-width: 220px; background: #0f172a;
      border-right: 1px solid #1e293b; padding: 12px;
      display: flex; flex-direction: column; gap: 11px; overflow-y: auto; z-index: 2;
    }
    .st3d-canvas-wrap {
      flex: 1; position: relative; overflow: hidden;
      background: radial-gradient(circle at 50% 45%, #172554 0%, #0b1120 75%);
      touch-action: none;
    }
    #ed-stereo-canvas { width: 100%; height: 100%; display: block; cursor: grab; }
    .st3d-sec-title {
      font-size: 11px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; color: #94a3b8; margin-bottom: 5px;
    }
    .st3d-btn-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .st3d-btn, .st3d-shape-btn {
      padding: 7px 8px; border-radius: 8px; border: 1px solid #334155;
      background: #1e293b; color: #e2e8f0; font-size: 12px; font-weight: 500;
      cursor: pointer; text-align: left; transition: all .12s;
    }
    .st3d-btn:hover, .st3d-shape-btn:hover { background: #334155; }
    .st3d-btn.active, .st3d-shape-btn.active {
      background: #2563eb; border-color: #60a5fa; color: #fff; font-weight: 600;
    }
    .st3d-verts-list { display: flex; flex-wrap: wrap; gap: 4px; }
    .st3d-vchip {
      padding: 3px 7px; border-radius: 6px; background: #1e293b;
      border: 1px solid #334155; color: #e2e8f0; font-size: 11.5px; font-weight: 600;
      cursor: pointer;
    }
    .st3d-vchip:hover { border-color: #60a5fa; background: #334155; }
    .st3d-hud {
      position: absolute; left: 14px; bottom: 14px;
      background: rgba(15, 23, 42, 0.88); border: 1px solid #334155;
      border-radius: 10px; padding: 8px 12px; font-size: 12px; color: #cbd5e1;
      pointer-events: none; max-width: 480px; backdrop-filter: blur(6px);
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
    #st3d-settings-modal {
      position: fixed; inset: 0; z-index: 90;
      background: rgba(2, 6, 23, 0.65); backdrop-filter: blur(3px);
      display: none; align-items: center; justify-content: center;
    }
    #st3d-settings-modal.open { display: flex; }
    .st3d-modal-card {
      width: 360px; max-width: 92vw; background: #0f172a;
      border: 1px solid #334155; border-radius: 14px; padding: 16px;
      color: #f8fafc; box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      display: flex; flex-direction: column; gap: 12px;
    }
    .st3d-modal-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 15px; font-weight: 700;
    }
    #st3d-rename-pop {
      position: absolute; z-index: 40; display: none;
      background: #0f172a; border: 1px solid #3b82f6; border-radius: 10px;
      padding: 8px 10px; box-shadow: 0 10px 28px rgba(0,0,0,0.45);
      color: #f8fafc; gap: 6px; align-items: center;
    }
    #st3d-rename-pop.open { display: flex; }
    #st3d-rename-inp {
      width: 72px; padding: 4px 7px; border-radius: 6px;
      border: 1px solid #475569; background: #1e293b; color: #fff;
      font-size: 13px; font-weight: 600; outline: none;
    }
    #st3d-rename-inp:focus { border-color: #60a5fa; }
    @media (max-width: 900px), (pointer: coarse) and (max-width: 1100px) {
      #ed-stereo-workspace { flex-direction: column-reverse; }
      .st3d-left {
        width: 100%; max-height: 36vh; min-width: 0;
        border-right: none; border-top: 1px solid #1e293b;
        padding: 10px; gap: 8px;
      }
      .st3d-btn-grid { grid-template-columns: repeat(3, 1fr); }
      .st3d-shape-btn, .st3d-btn { padding: 8px 6px; font-size: 11.5px; }
      .st3d-hud { left: 8px; right: 8px; bottom: 8px; max-width: none; font-size: 11px; padding: 6px 9px; }
      .st3d-top-hud { right: 8px; top: 8px; }
      .st3d-mini-btn { padding: 7px 10px; font-size: 12px; }
      #st3d-rename-pop { max-width: calc(100vw - 24px); }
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
        <div class="st3d-sec-title">3D Фигура</div>
        <div class="st3d-btn-grid" id="st3d-shapes-list"></div>
      </div>

      <div>
        <div class="st3d-sec-title">Построение</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button class="st3d-btn" id="st3d-section-btn" style="width:100%;">⬡ Замкнуть сечение</button>
          <button class="st3d-btn" id="st3d-settings-open" style="width:100%;">⚙️ Настройки стереометрии</button>
        </div>
        <div id="st3d-mode-badge" style="display:none;margin-top:6px;padding:6px 8px;border-radius:8px;background:#1e3a8a;border:1px solid #3b82f6;font-size:11.5px;color:#dbeafe;justify-content:space-between;align-items:center;gap:6px;">
          <span id="st3d-mode-badge-txt"></span>
          <button type="button" id="st3d-mode-exit" style="background:#2563eb;color:#fff;border:none;border-radius:5px;padding:2px 6px;cursor:pointer;font-size:11px;">✕</button>
        </div>
      </div>

      <div style="display:flex;gap:6px;margin-top:auto;">
        <button class="st3d-btn" id="st3d-undo-btn" style="flex:1;text-align:center;">↶ Отмена</button>
        <button class="st3d-btn" id="st3d-clear-btn" style="flex:1;text-align:center;color:#fca5a5;">Очистить</button>
      </div>
    </aside>

    <div class="st3d-canvas-wrap">
      <canvas id="ed-stereo-canvas"></canvas>
      <div id="st3d-rename-pop">
        <span style="font-size:12px;color:#93c5fd;font-weight:600;">Переименовать:</span>
        <input id="st3d-rename-inp" type="text" maxlength="6" placeholder="A">
        <button type="button" id="st3d-rename-ok" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;font-weight:600;">OK</button>
        <button type="button" id="st3d-rename-del" title="Удалить точку (Delete)" style="background:#991b1b;color:#fecaca;border:none;border-radius:6px;padding:4px 7px;cursor:pointer;font-size:12px;">🗑</button>
        <button type="button" id="st3d-rename-cancel" style="background:#334155;color:#e2e8f0;border:none;border-radius:6px;padding:4px 7px;cursor:pointer;font-size:12px;">✕</button>
      </div>
      <div class="st3d-top-hud">
        <button class="st3d-mini-btn" id="st3d-step-minus" style="display:none;background:#1e3a8a;border-color:#3b82f6;">➖</button>
        <button class="st3d-mini-btn" id="st3d-step-plus" style="display:none;background:#1e3a8a;border-color:#3b82f6;">➕</button>
        <button class="st3d-mini-btn" id="st3d-reset-cam">🎯 Сброс камеры</button>
        <button class="st3d-mini-btn" id="st3d-close-btn">✕ К доске 2D</button>
      </div>
      <div class="st3d-hud" id="st3d-hud">
        Зажмите ЛКМ на пустом месте — вращение. Клик по ребру — новая точка. Клик по 2 точкам — прямая (повторный клик по конечной точке или хвостику продлит её).
      </div>
    </div>

    <div id="st3d-settings-modal">
      <div class="st3d-modal-card">
        <div class="st3d-modal-head">
          <span>⚙️ Настройки стереометрии</span>
          <button type="button" class="st3d-mini-btn" id="st3d-settings-close">✕</button>
        </div>
        <div>
          <div class="st3d-sec-title">Редактирование фигуры (клик + колёсико)</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button type="button" class="st3d-btn active" data-st-editmode="none">✏️ Обычный режим (достроение)</button>
            <button type="button" class="st3d-btn" data-st-editmode="face">📐 Изменение грани</button>
            <button type="button" class="st3d-btn" data-st-editmode="edge">📏 Изменение рёбер</button>
          </div>
        </div>
        <div>
          <div class="st3d-sec-title">Вид и управление</div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin-bottom:6px;">
            <input type="checkbox" id="st3d-dashed-chk" ${stereoState.dashedHidden ? 'checked' : ''}>
            <span>Пунктир невидимых рёбер</span>
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin-bottom:6px;">
            <input type="checkbox" id="st3d-grid-chk" ${stereoState.showGrid ? 'checked' : ''}>
            <span>Сетка плоскости</span>
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin-bottom:8px;">
            <input type="checkbox" id="st3d-invwheel-chk" ${stereoState.invertWheel ? 'checked' : ''}>
            <span>Инверсия колёсика (грань / ребро)</span>
          </label>
          <div style="display:flex;gap:8px;align-items:center;">
            <span style="font-size:12.5px;color:#94a3b8;">Цвет линий и сечений:</span>
            <input type="color" id="st3d-color-inp" value="${stereoState.activeColor}" style="width:36px;height:26px;border:none;background:none;cursor:pointer;">
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(ws);

  const canvas = ws.querySelector('#ed-stereo-canvas');
  const ctx = canvas.getContext('2d');
  const hud = ws.querySelector('#st3d-hud');
  const settingsModal = ws.querySelector('#st3d-settings-modal');
  const renamePop = ws.querySelector('#st3d-rename-pop');
  const renameInp = ws.querySelector('#st3d-rename-inp');
  let renameTargetPt = null;

  let editMode = 'none'; // 'none' | 'face' | 'edge'
  let sectionMode = false;
  let selectedFaceIdx = null;
  let selectedEdgeIdx = null;
  let pendingPointId = null;
  let lastLinePair = null; // { lineId, p1Id, p2Id }
  let sectionPoints = [];
  let hoveredPointId = null;
  let hoveredEdgeIdx = null;
  let hoveredEdgeT = 0.5;
  let hoveredLineId = null;
  let hoveredFaceIdx = null;
  let isOpen = false;

  // ===== 3D PROJECTION =====
  function getBasis() {
    const cy = Math.cos(stereoState.cam.yaw), sy = Math.sin(stereoState.cam.yaw);
    const cp = Math.cos(stereoState.cam.pitch), sp = Math.sin(stereoState.cam.pitch);
    // Rotates world coordinates into view space (+Z is toward the camera)
    const rot = (p) => {
      const x1 = p.x * cy - p.z * sy;
      const z1 = p.x * sy + p.z * cy;
      const y2 = p.y * cp - z1 * sp;
      const z2 = p.y * sp + z1 * cp;
      return { x: x1, y: y2, z: z2 };
    };
    return { rot };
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
      view: r,
    };
  }

  function distToSeg2D(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return { d: Math.hypot(px - x1, py - y1), t: 0 };
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return { d: Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)), t };
  }

  function pointInPoly2D(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].sx, yi = poly[i].sy;
      const xj = poly[j].sx, yj = poly[j].sy;
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi)) {
        inside = !inside;
      }
    }
    return inside;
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

    // Shape centroid in world space for guaranteed outward normal orientation
    const shapeCenter = geo.verts.reduce((acc, v) => add(acc, v), { x: 0, y: 0, z: 0 });
    shapeCenter.x /= geo.verts.length;
    shapeCenter.y /= geo.verts.length;
    shapeCenter.z /= geo.verts.length;
    const viewCenter = basis.rot(shapeCenter);

    // 1. Optional floor grid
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

    // 2. Face visibility in view space (camera at (0, 0, +18) looking toward -Z)
    const camPosView = { x: 0, y: 0, z: 18 };
    const faceVisible = geo.faces.map((fObj) => {
      const fList = fObj.verts;
      const v0 = projPts[geo.verts[fList[0]].id].view;
      const v1 = projPts[geo.verts[fList[1]].id].view;
      const v2 = projPts[geo.verts[fList[2]].id].view;
      let n = cross(sub(v1, v0), sub(v2, v0));
      const fCenter = fList.reduce((acc, vi) => add(acc, projPts[geo.verts[vi].id].view), { x: 0, y: 0, z: 0 });
      fCenter.x /= fList.length; fCenter.y /= fList.length; fCenter.z /= fList.length;
      if (dot(n, sub(fCenter, viewCenter)) < 0) n = mul(n, -1);
      return dot(n, sub(camPosView, fCenter)) > 0;
    });

    const sortedFaces = geo.faces.map((fObj, idx) => {
      const fList = fObj.verts;
      const avgZ = fList.reduce((acc, vi) => acc + projPts[geo.verts[vi].id].depth, 0) / fList.length;
      return { fList, idx, avgZ, vis: faceVisible[idx] };
    }).sort((a, b) => a.avgZ - b.avgZ);

    sortedFaces.forEach(({ fList, idx, vis }) => {
      ctx.beginPath();
      fList.forEach((vi, k) => {
        const pr = projPts[geo.verts[vi].id];
        if (k === 0) ctx.moveTo(pr.sx, pr.sy);
        else ctx.lineTo(pr.sx, pr.sy);
      });
      ctx.closePath();
      if (editMode === 'face' && selectedFaceIdx === idx) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      } else if (editMode === 'face' && hoveredFaceIdx === idx && vis) {
        ctx.fillStyle = 'rgba(96, 165, 250, 0.24)';
      } else {
        ctx.fillStyle = vis ? 'rgba(59, 130, 246, 0.09)' : 'rgba(15, 23, 42, 0.06)';
      }
      ctx.fill();
    });

    // 3. Sections
    stereoState.sections.forEach((sec) => {
      const sPts = sec.pointIds.map((id) => projPts[id]).filter(Boolean);
      if (sPts.length < 3) return;
      ctx.save();
      ctx.beginPath();
      sPts.forEach((pr, i) => (i === 0 ? ctx.moveTo(pr.sx, pr.sy) : ctx.lineTo(pr.sx, pr.sy)));
      ctx.closePath();
      ctx.fillStyle = (sec.color || '#3b82f6') + '48';
      ctx.fill();
      ctx.strokeStyle = sec.color || '#3b82f6';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    });

    if (sectionMode && sectionPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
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
          const fl = geo.faces[fi].verts;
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
      if (editMode === 'edge' && selectedEdgeIdx === eIdx) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4.0;
      } else if (editMode !== 'face' && hoveredEdgeIdx === eIdx) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.2;
      } else if (isFront) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.3;
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Edge hover preview dot
    if (editMode === 'none' && hoveredEdgeIdx !== null && !hoveredPointId) {
      const [i1, i2] = geo.edges[hoveredEdgeIdx];
      const a = geo.verts[i1], b = geo.verts[i2];
      const pos = {
        x: a.x + (b.x - a.x) * hoveredEdgeT,
        y: a.y + (b.y - a.y) * hoveredEdgeT,
        z: a.z + (b.z - a.z) * hoveredEdgeT,
      };
      const pr = project(pos, basis, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.restore();
    }

    // 5. Constructed lines
    stereoState.lines.forEach((ln) => {
      const A = byId[ln.p1Id], B = byId[ln.p2Id];
      if (!A || !B) return;
      const dir = norm(sub(B, A));
      if (len(dir) < 1e-6) return;
      const segLen = dist3(A, B);
      const extBefore = ln.infNeg ? 35 : 1.1;
      const extAfter = ln.infPos ? 35 : 1.1;
      const Pstart = add(A, mul(dir, -extBefore));
      const Pend = add(A, mul(dir, segLen + extAfter));
      const prS = project(Pstart, basis, w, h);
      const prE = project(Pend, basis, w, h);
      const prA = projPts[ln.p1Id];
      const prB = projPts[ln.p2Id];

      ln._screen = { x1: prS.sx, y1: prS.sy, x2: prE.sx, y2: prE.sy, ax: prA.sx, ay: prA.sy, bx: prB.sx, by: prB.sy };

      ctx.save();
      ctx.strokeStyle = hoveredLineId === ln.id ? '#facc15' : (ln.color || '#3b82f6');
      ctx.lineWidth = hoveredLineId === ln.id ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(prA.sx, prA.sy);
      ctx.lineTo(prB.sx, prB.sy);
      ctx.stroke();

      ctx.beginPath();
      if (!ln.infNeg) ctx.setLineDash([4, 3]);
      ctx.moveTo(prS.sx, prS.sy);
      ctx.lineTo(prA.sx, prA.sy);
      ctx.stroke();

      ctx.beginPath();
      if (!ln.infPos) ctx.setLineDash([4, 3]); else ctx.setLineDash([]);
      ctx.moveTo(prB.sx, prB.sy);
      ctx.lineTo(prE.sx, prE.sy);
      ctx.stroke();
      ctx.restore();
    });

    // 6. Points and labels
    const sortedPts = [...pts].sort((a, b) => projPts[a.id].depth - projPts[b.id].depth);
    sortedPts.forEach((p) => {
      const pr = projPts[p.id];
      const isPending = pendingPointId === p.id || sectionPoints.includes(p.id);
      const isHover = hoveredPointId === p.id;
      const r = isPending || isHover ? 6.5 : (p.isVertex ? 4.8 : 4.6);

      ctx.save();
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      ctx.fillStyle = isPending ? '#f59e0b' : (isHover ? '#facc15' : (p.isVertex ? '#38bdf8' : '#34d399'));
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.font = '700 13.5px Inter, system-ui, sans-serif';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(11, 17, 32, 0.92)';
      ctx.strokeText(p.label, pr.sx + 8, pr.sy - 6);
      ctx.fillStyle = isPending ? '#fde047' : '#f8fafc';
      ctx.fillText(p.label, pr.sx + 8, pr.sy - 6);
      ctx.restore();
    });

    lastGeoCache.sortedFaces = sortedFaces;
    updateRenamePopPos(projPts);
  }

  function updateRenamePopPos(projPts) {
    if (!renameTargetPt || !renamePop.classList.contains('open')) return;
    const pr = projPts && projPts[renameTargetPt.id];
    if (!pr) { renamePop.classList.remove('open'); renameTargetPt = null; return; }
    const wrap = canvas.parentElement.getBoundingClientRect();
    const x = Math.max(8, Math.min(wrap.width - 230, pr.sx + 12));
    const y = Math.max(8, Math.min(wrap.height - 46, pr.sy - 18));
    renamePop.style.left = Math.round(x) + 'px';
    renamePop.style.top = Math.round(y) + 'px';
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
        stereoState.vertexOffsets = {};
        stereoState.extraPoints = [];
        stereoState.lines = [];
        stereoState.sections = [];
        pendingPointId = null;
        lastLinePair = null;
        selectedFaceIdx = null;
        selectedEdgeIdx = null;
        sectionPoints = [];
        saveState();
        renderAll();
      };
      shapesEl.appendChild(b);
    });

    ws.querySelectorAll('[data-st-editmode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.stEditmode === editMode);
    });
    const badge = ws.querySelector('#st3d-mode-badge');
    const badgeTxt = ws.querySelector('#st3d-mode-badge-txt');
    if (editMode === 'face') {
      badge.style.display = 'flex';
      badgeTxt.textContent = '📐 Изменение грани';
    } else if (editMode === 'edge') {
      badge.style.display = 'flex';
      badgeTxt.textContent = '📏 Изменение рёбер';
    } else {
      badge.style.display = 'none';
    }
    const showStepBtns = (editMode === 'face' && selectedFaceIdx !== null) || (editMode === 'edge' && selectedEdgeIdx !== null);
    ws.querySelector('#st3d-step-minus').style.display = showStepBtns ? 'inline-block' : 'none';
    ws.querySelector('#st3d-step-plus').style.display = showStepBtns ? 'inline-block' : 'none';
    ws.querySelector('#st3d-section-btn').classList.toggle('active', sectionMode);
  }

  function promptRenamePoint(pt) {
    renameTargetPt = pt;
    renameInp.value = pt.label;
    renamePop.classList.add('open');
    if (lastGeoCache) updateRenamePopPos(lastGeoCache.projPts);
    setTimeout(() => { renameInp.focus(); renameInp.select(); }, 10);
  }

  function commitRename() {
    if (!renameTargetPt) return;
    const clean = renameInp.value.trim().slice(0, 6);
    if (clean) {
      pushUndo();
      if (renameTargetPt.isVertex) {
        stereoState.vertexLabels[renameTargetPt.id] = clean;
      } else {
        const ep = stereoState.extraPoints.find((x) => x.id === renameTargetPt.id);
        if (ep) ep.label = clean;
      }
      saveState();
    }
    renameTargetPt = null;
    renamePop.classList.remove('open');
    renderAll();
  }

  function deletePointById(ptId) {
    if (!ptId) return false;
    const isExtra = stereoState.extraPoints.some((x) => x.id === ptId);
    if (!isExtra) {
      hud.textContent = 'Основные вершины фигуры удалить нельзя (их можно только переименовать).';
      return false;
    }
    pushUndo();
    stereoState.extraPoints = stereoState.extraPoints.filter((x) => x.id !== ptId);
    stereoState.lines = stereoState.lines.filter((l) => l.p1Id !== ptId && l.p2Id !== ptId);
    stereoState.sections = stereoState.sections.filter((s) => !s.pointIds.includes(ptId));
    if (pendingPointId === ptId) pendingPointId = null;
    if (renameTargetPt && renameTargetPt.id === ptId) {
      renameTargetPt = null;
      renamePop.classList.remove('open');
    }
    saveState();
    renderAll();
    hud.textContent = 'Точка удалена.';
    return true;
  }

  ws.querySelector('#st3d-rename-ok').onclick = commitRename;
  ws.querySelector('#st3d-rename-del').onclick = () => {
    if (renameTargetPt) deletePointById(renameTargetPt.id);
  };
  ws.querySelector('#st3d-rename-cancel').onclick = () => {
    renameTargetPt = null;
    renamePop.classList.remove('open');
  };
  renameInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
    else if (e.key === 'Escape') { renameTargetPt = null; renamePop.classList.remove('open'); }
    else if (e.key === 'Delete' || (e.key === 'Backspace' && renameInp.value === '')) {
      e.preventDefault();
      e.stopPropagation();
      if (renameTargetPt) deletePointById(renameTargetPt.id);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key !== 'Backspace' && e.key !== 'Delete') return;
    if (document.activeElement === renameInp) return;
    const targetId = (renameTargetPt && renameTargetPt.id) || pendingPointId;
    if (targetId) {
      e.preventDefault();
      e.stopPropagation();
      deletePointById(targetId);
    }
  }, true);

  function renderAll() {
    renderSidebar();
    render3D();
  }

  function setEditMode(mode) {
    editMode = mode;
    if (mode !== 'none') sectionMode = false;
    selectedFaceIdx = null;
    selectedEdgeIdx = null;
    pendingPointId = null;
    renderSidebar();
    if (mode === 'face') {
      hud.textContent = 'Режим грани: нажмите на грань фигуры и крутите колёсико мыши.';
    } else if (mode === 'edge') {
      hud.textContent = 'Режим рёбер: нажмите на ребро фигуры и крутите колёсико мыши.';
    } else {
      hud.textContent = 'Обычный режим: зажмите ЛКМ для вращения, клик по ребру — точка, по 2 точкам — прямая.';
    }
    render3D();
  }

  ws.querySelector('#st3d-settings-open').onclick = () => settingsModal.classList.add('open');
  ws.querySelector('#st3d-settings-close').onclick = () => settingsModal.classList.remove('open');
  settingsModal.onclick = (e) => { if (e.target === settingsModal) settingsModal.classList.remove('open'); };
  ws.querySelectorAll('[data-st-editmode]').forEach((b) => {
    b.onclick = () => {
      setEditMode(b.dataset.stEditmode);
      settingsModal.classList.remove('open');
    };
  });
  ws.querySelector('#st3d-mode-exit').onclick = () => setEditMode('none');

  ws.querySelector('#st3d-section-btn').onclick = () => {
    sectionMode = !sectionMode;
    if (sectionMode) { editMode = 'none'; selectedFaceIdx = null; selectedEdgeIdx = null; }
    sectionPoints = [];
    pendingPointId = null;
    renderSidebar();
    hud.textContent = sectionMode
      ? 'Нажимайте на точки контура по очереди и нажмите первую точку снова, чтобы закрасить сечение.'
      : 'Обычный режим: зажмите ЛКМ для вращения, клик по ребру — точка, по 2 точкам — прямая.';
    render3D();
  };

  ws.querySelector('#st3d-dashed-chk').onchange = (e) => {
    stereoState.dashedHidden = e.target.checked;
    saveState(false);
    render3D();
  };
  ws.querySelector('#st3d-grid-chk').onchange = (e) => {
    stereoState.showGrid = e.target.checked;
    saveState(false);
    render3D();
  };
  ws.querySelector('#st3d-invwheel-chk').onchange = (e) => {
    stereoState.invertWheel = e.target.checked;
    saveState(false);
  };
  ws.querySelector('#st3d-color-inp').oninput = (e) => {
    stereoState.activeColor = e.target.value;
    saveState(false);
  };
  ws.querySelector('#st3d-undo-btn').onclick = undo;
  ws.querySelector('#st3d-clear-btn').onclick = () => {
    pushUndo();
    stereoState.extraPoints = [];
    stereoState.lines = [];
    stereoState.sections = [];
    pendingPointId = null;
    lastLinePair = null;
    sectionPoints = [];
    saveState();
    renderAll();
  };
  ws.querySelector('#st3d-reset-cam').onclick = () => {
    stereoState.cam = { yaw: 0.55, pitch: 0.36, zoom: 74, panX: 0, panY: 0 };
    saveState(false);
    render3D();
  };

  // ===== POINTER & TOUCH INTERACTION =====
  let ptrDown = false;
  let ptrMoved = false;
  let ptrMode = 'orbit'; // 'orbit' | 'pan' | 'drag_pt'
  let dragPtObj = null;
  let startX = 0, startY = 0, lastX = 0, lastY = 0;

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function hitTest(sx, sy, isTouch = false) {
    if (!lastGeoCache) return {};
    const { geo, pts, projPts, sortedFaces } = lastGeoCache;
    let bestPt = null, bestPtD = isTouch ? 24 : 16;
    pts.forEach((p) => {
      const pr = projPts[p.id];
      const d = Math.hypot(sx - pr.sx, sy - pr.sy);
      if (d < bestPtD) { bestPtD = d; bestPt = p; }
    });

    let bestLine = null, bestLineD = isTouch ? 18 : 11, bestLineEnd = 'both';
    stereoState.lines.forEach((ln) => {
      if (!ln._screen) return;
      const s = ln._screen;
      const res = distToSeg2D(sx, sy, s.x1, s.y1, s.x2, s.y2);
      if (res.d < bestLineD) {
        bestLineD = res.d;
        bestLine = ln;
        const dA = Math.hypot(sx - s.ax, sy - s.ay);
        const dB = Math.hypot(sx - s.bx, sy - s.by);
        bestLineEnd = dA < dB ? 'neg' : 'pos';
      }
    });

    let bestEdge = null, bestEdgeD = isTouch ? 18 : 11, bestEdgeT = 0.5;
    geo.edges.forEach(([i1, i2], idx) => {
      const p1 = projPts[geo.verts[i1].id];
      const p2 = projPts[geo.verts[i2].id];
      const res = distToSeg2D(sx, sy, p1.sx, p1.sy, p2.sx, p2.sy);
      if (res.d < bestEdgeD) {
        bestEdgeD = res.d;
        bestEdge = idx;
        bestEdgeT = Math.abs(res.t - 0.5) < 0.06 ? 0.5 : res.t;
      }
    });

    let bestFace = null;
    if (sortedFaces) {
      for (let i = sortedFaces.length - 1; i >= 0; i--) {
        const f = sortedFaces[i];
        if (!f.vis) continue;
        const poly = f.fList.map((vi) => projPts[geo.verts[vi].id]);
        if (pointInPoly2D(sx, sy, poly)) {
          bestFace = f.idx;
          break;
        }
      }
    }

    return { pt: bestPt, line: bestLine, lineEnd: bestLineEnd, edgeIdx: bestEdge, edgeT: bestEdgeT, faceIdx: bestFace };
  }

  function updateCursor(hit) {
    if (ptrDown && ptrMode === 'orbit') { canvas.style.cursor = 'grabbing'; return; }
    if (ptrDown && ptrMode === 'drag_pt') { canvas.style.cursor = 'move'; return; }
    if (editMode === 'face') {
      canvas.style.cursor = (hit && hit.faceIdx !== null) ? 'pointer' : 'grab';
      return;
    }
    if (editMode === 'edge') {
      canvas.style.cursor = (hit && hit.edgeIdx !== null && hit.edgeIdx !== undefined) ? 'pointer' : 'grab';
      return;
    }
    if (hit && (hit.pt || hit.edgeIdx !== null || hit.line)) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'grab';
    }
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  let touchPinching = false;
  let lastPinchDist = 0;
  let lastPinchMid = null;

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length >= 2) {
      touchPinching = true;
      ptrDown = false;
      const r = canvas.getBoundingClientRect();
      const a = e.touches[0], b = e.touches[1];
      lastPinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      lastPinchMid = { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
      e.preventDefault();
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (!touchPinching || e.touches.length < 2) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const a = e.touches[0], b = e.touches[1];
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const mid = { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
    if (lastPinchDist > 0) {
      stereoState.cam.zoom = Math.max(20, Math.min(260, stereoState.cam.zoom * (d / lastPinchDist)));
    }
    if (lastPinchMid) {
      stereoState.cam.panX += mid.x - lastPinchMid.x;
      stereoState.cam.panY += mid.y - lastPinchMid.y;
    }
    lastPinchDist = d;
    lastPinchMid = mid;
    render3D();
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    if (e.touches.length < 2 && touchPinching) {
      touchPinching = false;
      saveState(false);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (touchPinching) return;
    const p = getPos(e);
    const hit = hitTest(p.x, p.y, e.pointerType === 'touch');
    ptrDown = true;
    ptrMoved = false;
    startX = lastX = p.x;
    startY = lastY = p.y;
    dragPtObj = null;

    if (e.button === 2 || e.shiftKey) {
      ptrMode = 'pan';
    } else if (editMode === 'none' && !sectionMode && hit.pt && hit.pt.movable) {
      ptrMode = 'drag_pt';
      dragPtObj = hit.pt;
      pushUndo();
    } else {
      ptrMode = 'orbit';
    }
    canvas.setPointerCapture(e.pointerId);
    updateCursor(hit);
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
        } else if (ptrMode === 'drag_pt' && dragPtObj && lastGeoCache) {
          const ep = stereoState.extraPoints.find((x) => x.id === dragPtObj.id);
          if (ep && ep.kind === 'edge') {
            const [i1, i2] = lastGeoCache.geo.edges[ep.edgeIdx];
            const p1 = lastGeoCache.projPts[lastGeoCache.geo.verts[i1].id];
            const p2 = lastGeoCache.projPts[lastGeoCache.geo.verts[i2].id];
            const vx = p2.sx - p1.sx, vy = p2.sy - p1.sy;
            const l2 = vx * vx + vy * vy;
            if (l2 > 1e-4) {
              ep.t = Math.max(0.02, Math.min(0.98, ((p.x - p1.sx) * vx + (p.y - p1.sy) * vy) / l2));
            }
          }
        } else {
          // Non-inverted horizontal orbit!
          stereoState.cam.yaw -= dx * 0.009;
          stereoState.cam.pitch = Math.max(-1.48, Math.min(1.48, stereoState.cam.pitch + dy * 0.009));
        }
        render3D();
      }
      lastX = p.x; lastY = p.y;
      return;
    }

    const hit = hitTest(p.x, p.y);
    updateCursor(hit);
    const nextPt = editMode === 'none' && hit.pt ? hit.pt.id : null;
    const nextEdge = (editMode === 'edge' || (editMode === 'none' && !hit.pt)) ? hit.edgeIdx : null;
    const nextEdgeT = hit.edgeT || 0.5;
    const nextLine = editMode === 'none' && !hit.pt && hit.line ? hit.line.id : null;
    const nextFace = editMode === 'face' ? hit.faceIdx : null;
    if (nextPt !== hoveredPointId || nextEdge !== hoveredEdgeIdx || nextLine !== hoveredLineId || nextFace !== hoveredFaceIdx || Math.abs(nextEdgeT - hoveredEdgeT) > 0.01) {
      hoveredPointId = nextPt;
      hoveredEdgeIdx = nextEdge;
      hoveredEdgeT = nextEdgeT;
      hoveredLineId = nextLine;
      hoveredFaceIdx = nextFace;
      render3D();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!ptrDown) return;
    const wasDragPt = ptrMode === 'drag_pt';
    ptrDown = false;
    ptrMode = 'orbit';
    dragPtObj = null;
    if (ptrMoved) {
      if (wasDragPt) { saveState(); renderAll(); }
      else saveState(false);
      updateCursor(null);
      return;
    }

    const p = getPos(e);
    const hit = hitTest(p.x, p.y, e.pointerType === 'touch');
    updateCursor(hit);

    // Face edit mode: click face to select for wheel resizing
    if (editMode === 'face') {
      selectedFaceIdx = hit.faceIdx !== null ? hit.faceIdx : null;
      renderSidebar();
      hud.textContent = selectedFaceIdx !== null
        ? 'Грань выбрана! Крутите колёсико мыши или жмите ➕/➖ для изменения размера.'
        : 'Нажмите на грань фигуры, чтобы выбрать её.';
      render3D();
      return;
    }

    // Edge edit mode: click edge to select for wheel resizing
    if (editMode === 'edge') {
      selectedEdgeIdx = (hit.edgeIdx !== null && hit.edgeIdx !== undefined) ? hit.edgeIdx : null;
      renderSidebar();
      hud.textContent = selectedEdgeIdx !== null
        ? 'Ребро выбрано! Крутите колёсико мыши или жмите ➕/➖ для изменения длины.'
        : 'Нажмите на ребро фигуры, чтобы выбрать его.';
      render3D();
      return;
    }

    // Section mode
    if (sectionMode) {
      if (!hit.pt) return;
      if (sectionPoints.length >= 3 && hit.pt.id === sectionPoints[0]) {
        pushUndo();
        stereoState.sections.push({
          id: uid('sec'),
          pointIds: [...sectionPoints],
          color: stereoState.activeColor || '#3b82f6',
        });
        sectionPoints = [];
        sectionMode = false;
        saveState();
        renderAll();
        hud.textContent = 'Сечение построено!';
      } else if (!sectionPoints.includes(hit.pt.id)) {
        sectionPoints.push(hit.pt.id);
        render3D();
      }
      return;
    }

    // 1. Click on a point
    if (hit.pt) {
      // Repeat click on end point of the just-drawn line -> extend to infinity!
      if (!pendingPointId && lastLinePair && (hit.pt.id === lastLinePair.p1Id || hit.pt.id === lastLinePair.p2Id)) {
        const ln = stereoState.lines.find((l) => l.id === lastLinePair.lineId);
        if (ln) {
          pushUndo();
          if (hit.pt.id === ln.p2Id) ln.infPos = true;
          if (hit.pt.id === ln.p1Id) ln.infNeg = true;
          const added = computeNewIntersectionsForLine(ln);
          lastLinePair = null;
          saveState();
          renderAll();
          hud.textContent = added > 0
            ? `Прямая продлена до бесконечности! Найдено пересечений: ${added}.`
            : 'Прямая продлена до бесконечности.';
          return;
        }
      }

      if (!pendingPointId) {
        pendingPointId = hit.pt.id;
        hud.textContent = `Выбрана точка ${hit.pt.label}. Нажмите вторую точку для прямой (или нажмите ${hit.pt.label} ещё раз, чтобы переименовать).`;
        render3D();
      } else if (pendingPointId === hit.pt.id) {
        pendingPointId = null;
        render3D();
        promptRenamePoint(hit.pt);
      } else {
        pushUndo();
        const ln = {
          id: uid('ln'),
          p1Id: pendingPointId,
          p2Id: hit.pt.id,
          infNeg: false,
          infPos: false,
          color: stereoState.activeColor || '#3b82f6',
        };
        stereoState.lines.push(ln);
        lastLinePair = { lineId: ln.id, p1Id: ln.p1Id, p2Id: ln.p2Id };
        const added = computeNewIntersectionsForLine(ln);
        pendingPointId = null;
        saveState();
        renderAll();
        hud.textContent = added > 0
          ? `Прямая проведена (новые точки: ${added}). Нажмите повторно на конечную точку или на хвостик, чтобы продлить в бесконечность.`
          : 'Прямая проведена. Нажмите повторно на конечную точку или на хвостик, чтобы продлить в бесконечность.';
      }
      return;
    }

    // 2. Click on protruding line tail -> extend to infinity!
    if (hit.line) {
      if (!hit.line.infNeg || !hit.line.infPos) {
        pushUndo();
        if (hit.lineEnd === 'neg') hit.line.infNeg = true;
        else hit.line.infPos = true;
        const added = computeNewIntersectionsForLine(hit.line);
        saveState();
        renderAll();
        hud.textContent = added > 0
          ? `Прямая продлена до бесконечности! Найдено пересечений: ${added}.`
          : 'Прямая продлена до бесконечности.';
        return;
      }
    }

    // 3. Click on an edge -> place a new point with next free English letter!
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
      pendingPointId = null;
      lastLinePair = null;
      saveState();
      renderAll();
      hud.textContent = `Поставлена точка ${label} на ребре` + (hit.edgeT === 0.5 ? ' (середина)' : '') + '. Её можно двигать мышью!';
      return;
    }

    pendingPointId = null;
    lastLinePair = null;
    render3D();
  });

  function applyGeometryStep(sign) {
    if (editMode === 'face' && selectedFaceIdx !== null && lastGeoCache) {
      const fObj = lastGeoCache.geo.faces[selectedFaceIdx];
      if (fObj) {
        const dk = fObj.dimKey || 'a';
        const dir = sign * (stereoState.invertWheel ? -1 : 1);
        stereoState.dims[dk] = Math.max(0.8, Math.min(10, Number(stereoState.dims[dk] || 4) + dir * 0.25));
        saveState();
        render3D();
        hud.textContent = `Размер грани (${dk}): ${stereoState.dims[dk].toFixed(2)}`;
        return true;
      }
    }
    if (editMode === 'edge' && selectedEdgeIdx !== null && lastGeoCache) {
      const pair = lastGeoCache.geo.edges[selectedEdgeIdx];
      if (pair) {
        const v1 = lastGeoCache.geo.verts[pair[0]];
        const v2 = lastGeoCache.geo.verts[pair[1]];
        const curLen = dist3(v1, v2);
        const dir = norm(sub(v2, v1));
        const step = sign * (stereoState.invertWheel ? -1 : 1) * 0.25;
        const nextLen = Math.max(0.6, Math.min(18, curLen + step));
        const actualDelta = nextLen - curLen;
        if (Math.abs(actualDelta) > 1e-6 && len(dir) > 1e-6) {
          if (!stereoState.vertexOffsets) stereoState.vertexOffsets = {};
          const o1 = stereoState.vertexOffsets[v1.id] || { x: 0, y: 0, z: 0 };
          const o2 = stereoState.vertexOffsets[v2.id] || { x: 0, y: 0, z: 0 };
          stereoState.vertexOffsets[v1.id] = {
            x: o1.x - dir.x * (actualDelta / 2),
            y: o1.y - dir.y * (actualDelta / 2),
            z: o1.z - dir.z * (actualDelta / 2),
          };
          stereoState.vertexOffsets[v2.id] = {
            x: o2.x + dir.x * (actualDelta / 2),
            y: o2.y + dir.y * (actualDelta / 2),
            z: o2.z + dir.z * (actualDelta / 2),
          };
          saveState();
          render3D();
          hud.textContent = `Длина ребра ${v1.label}${v2.label}: ${nextLen.toFixed(2)}`;
        }
        return true;
      }
    }
    return false;
  }

  ws.querySelector('#st3d-step-minus').onclick = () => applyGeometryStep(-1);
  ws.querySelector('#st3d-step-plus').onclick = () => applyGeometryStep(1);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (applyGeometryStep(e.deltaY > 0 ? 1 : -1)) return;
    const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    stereoState.cam.zoom = Math.max(20, Math.min(260, stereoState.cam.zoom * f));
    render3D();
    saveState(false);
  }, { passive: false });

  // ===== OPEN / CLOSE INTEGRATION WITH TABS =====
  function syncWorkspaceTop() {
    const hdr = document.getElementById('header');
    if (hdr) ws.style.top = Math.round(hdr.getBoundingClientRect().bottom) + 'px';
  }

  function setStereoOpen(open) {
    isOpen = open;
    if (open) syncWorkspaceTop();
    ws.classList.toggle('open', open);
    tabBtn.classList.toggle('active', open);
    if (open) renderAll();
  }

  tabBtn.onclick = () => setStereoOpen(!isOpen);
  ws.querySelector('#st3d-close-btn').onclick = () => setStereoOpen(false);

  document.addEventListener('click', (e) => {
    if (isOpen && (e.target.closest('.student-tab') || e.target.closest('#add-tab-btn'))) {
      setStereoOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen) { syncWorkspaceTop(); render3D(); }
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
