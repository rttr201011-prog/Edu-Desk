(() => {
  const TYPES = {
    linear:   { name: 'Линейная (y = kx + b)', p: ['k','b'], def: {k:1,b:0}, fn: (x,p) => p.k*x + p.b },
    parabola: { name: 'Парабола (y = ax² + bx + c)', p: ['a','b','c'], def: {a:1,b:0,c:0}, fn: (x,p) => p.a*x*x + p.b*x + p.c },
    hyperbola:{ name: 'Гипербола (y = k/x + b)', p: ['k','b'], def: {k:1,b:0}, fn: (x,p) => Math.abs(x)<1e-4 ? NaN : p.k/x + p.b },
    sqrt:     { name: 'Корень (y = a√(x-b) + c)', p: ['a','b','c'], def: {a:1,b:0,c:0}, fn: (x,p) => x<p.b ? NaN : p.a*Math.sqrt(x-p.b) + p.c },
    abs:      { name: 'Модуль (y = a|x-b| + c)', p: ['a','b','c'], def: {a:1,b:0,c:0}, fn: (x,p) => p.a*Math.abs(x-p.b) + p.c },
    sin:      { name: 'Синус (y = a·sin(bx+c)+d)', p: ['a','b','c','d'], def: {a:1,b:1,c:0,d:0}, fn: (x,p) => p.a*Math.sin(p.b*x+p.c)+p.d },
    cos:      { name: 'Косинус (y = a·cos(bx+c)+d)', p: ['a','b','c','d'], def: {a:1,b:1,c:0,d:0}, fn: (x,p) => p.a*Math.cos(p.b*x+p.c)+p.d },
    cubic:    { name: 'Кубическая (y = ax³ + bx + c)', p: ['a','b','c'], def: {a:0.2,b:0,c:0}, fn: (x,p) => p.a*x*x*x + p.b*x + p.c }
  };

  window.edDrawAxisFunctions = (c, obj, range, step, halfLen) => {
    if (!Array.isArray(obj.functions) || !obj.functions.length) return;
    c.save();
    c.beginPath();
    c.rect(-halfLen, -halfLen, halfLen * 2, halfLen * 2);
    c.clip();
    const samples = 400;
    const xMin = -range - 0.85, xMax = range + 0.85, dx = (xMax - xMin) / samples;
    for (const f of obj.functions) {
      const def = TYPES[f.kind];
      if (!def) continue;
      c.strokeStyle = f.color || '#2563eb';
      c.lineWidth = Number(f.width) || 2.5;
      c.lineJoin = 'round';
      c.beginPath();
      let pen = false, prevY = 0;
      for (let i = 0; i <= samples; i++) {
        const x = xMin + i * dx;
        const y = def.fn(x, f.params || def.def);
        const py = -y * step;
        if (!Number.isFinite(y) || Math.abs(py) > halfLen * 2.5 || (pen && Math.abs(py - prevY) > halfLen * 1.2)) {
          pen = false; continue;
        }
        if (!pen) { c.moveTo(x * step, py); pen = true; } else { c.lineTo(x * step, py); }
        prevY = py;
      }
      c.stroke();
    }
    c.restore();
  };
  const modal = document.createElement('div');
  modal.id = 'ed-fn-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:220;display:none;align-items:center;justify-content:center;padding:12px;';
  modal.innerHTML = `<div style="background:#fff;color:#0f172a;border-radius:14px;width:380px;max-width:96vw;max-height:86vh;overflow:auto;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);font-family:system-ui,sans-serif;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <strong style="font-size:15px;">Настройки функций на оси</strong>
      <button id="ed-fn-close" type="button" style="border:none;background:#f1f5f9;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:700;">✕</button>
    </div>
    <div id="ed-fn-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    <button id="ed-fn-add" type="button" style="margin-top:12px;width:100%;padding:8px;border:none;border-radius:9px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;">+ Добавить график</button>
  </div>`;
  document.body.appendChild(modal);

  const listEl = modal.querySelector('#ed-fn-list');
  const refresh = () => { if (window.__edRefresh) window.__edRefresh(); };

  function renderList() {
    const ax = window.__edGetAxis && window.__edGetAxis();
    if (!ax) { modal.style.display = 'none'; return; }
    if (!Array.isArray(ax.functions)) ax.functions = [];
    listEl.innerHTML = ax.functions.length ? '' : '<div style="font-size:13px;color:#64748b;text-align:center;padding:12px;">На этой оси пока нет графиков</div>';
    ax.functions.forEach((f, idx) => {
      const card = document.createElement('div');
      card.style.cssText = 'border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;display:flex;flex-direction:column;gap:8px;';
      const opts = Object.entries(TYPES).map(([k,v]) => `<option value="${k}" ${f.kind===k?'selected':''}>${v.name}</option>`).join('');
      const pKeys = (TYPES[f.kind] || TYPES.linear).p;
      const pInputs = pKeys.map(k => `<label style="display:flex;align-items:center;gap:4px;font-size:12px;font-weight:600;">${k}=<input data-p="${k}" type="number" step="0.5" value="${f.params[k] ?? 0}" style="width:54px;padding:3px 5px;border:1px solid #cbd5e1;border-radius:6px;"></label>`).join('');
      card.innerHTML = `<div style="display:flex;gap:6px;align-items:center;">
        <select data-kind style="flex:1;padding:5px;border:1px solid #cbd5e1;border-radius:7px;font-size:12px;">${opts}</select>
        <input data-color type="color" value="${f.color||'#2563eb'}" style="width:28px;height:28px;border:none;background:none;cursor:pointer;">
        <input data-w type="number" min="1" max="8" step="0.5" value="${f.width||2.5}" title="Толщина" style="width:44px;padding:3px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;">
        <button data-del type="button" style="border:none;background:#fee2e2;color:#dc2626;border-radius:6px;padding:4px 8px;cursor:pointer;font-weight:700;">✕</button>
      </div><div style="display:flex;flex-wrap:wrap;gap:8px;">${pInputs}</div>`;
      card.querySelector('[data-kind]').onchange = (e) => { f.kind = e.target.value; f.params = {...TYPES[f.kind].def}; refresh(); renderList(); };
      card.querySelector('[data-color]').oninput = (e) => { f.color = e.target.value; refresh(); };
      card.querySelector('[data-w]').oninput = (e) => { f.width = Number(e.target.value) || 2.5; refresh(); };
      card.querySelector('[data-del]').onclick = () => { ax.functions.splice(idx, 1); refresh(); renderList(); };
      card.querySelectorAll('[data-p]').forEach(inp => inp.oninput = (e) => { f.params[inp.dataset.p] = Number(e.target.value) || 0; refresh(); });
      listEl.appendChild(card);
    });
  }

  modal.querySelector('#ed-fn-close').onclick = () => modal.style.display = 'none';
  modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
  modal.querySelector('#ed-fn-add').onclick = () => {
    const ax = window.__edGetAxis && window.__edGetAxis();
    if (!ax) return;
    if (!Array.isArray(ax.functions)) ax.functions = [];
    ax.functions.push({ kind: 'parabola', params: {a:1,b:0,c:0}, color: '#2563eb', width: 2.5 });
    refresh(); renderList();
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#axis-fn-btn')) { renderList(); modal.style.display = 'flex'; }
  });
})();
