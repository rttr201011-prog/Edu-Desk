(() => {
  const senderId = (() => { try { let id = sessionStorage.getItem('edudesk_sid'); if (!id) { id = 'u_' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('edudesk_sid', id); } return id; } catch (e) { return 'u_' + Math.random().toString(36).slice(2, 10); } })();
  const urlParams = new URLSearchParams(location.search);
  const initialUrlRoom = (urlParams.get('room') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const initialUrlKey = (urlParams.get('k') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const initialUrlRole = (urlParams.get('role') || '').trim().toLowerCase();

  let lockedUrlRoom = initialUrlRoom;
  let pushing = false, polling = false, pointerDown = false, inviteRole = 'admin';
  const revMap = {}, hashMap = {}, membersMap = {}, syncedRooms = {};

  const getMyName = () => {
    try {
      const accBtn = document.querySelector('#cloud-acc-btn, [id*="acc"]');
      const txt = accBtn ? accBtn.textContent.trim() : '';
      if (txt && txt !== 'Аккаунт' && txt.length <= 24) return txt;
    } catch (e) {}
    return 'Участник ' + senderId.slice(-4).toUpperCase();
  };

  const css = `
    .ed-collab-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font:600 13px system-ui,-apple-system,sans-serif;cursor:pointer;white-space:nowrap}
    .ed-collab-btn.live{background:#ecfdf5;border-color:#10b981;color:#065f46}
    .ed-collab-btn.viewer{background:#eff6ff;border-color:#3b82f6;color:#1e40af}
    .ed-collab-dot{width:8px;height:8px;border-radius:50%;background:#94a3b8}
    .ed-collab-btn.live .ed-collab-dot{background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.2)}
    .ed-collab-btn.viewer .ed-collab-dot{background:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.2)}
    .ed-collab-pop{position:fixed;top:62px;right:18px;width:370px;max-width:94vw;max-height:82vh;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 14px 36px rgba(15,23,42,.18);padding:14px;z-index:10000;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;display:none}
    .ed-collab-pop h4{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;align-items:center}
    .ed-collab-row{display:flex;gap:6px;margin-top:8px}
    .ed-collab-inp{flex:1;min-width:0;padding:7px 9px;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;background:#f8fafc;color:#0f172a}
    .ed-collab-act{padding:7px 12px;border-radius:8px;border:none;background:#2563eb;color:#fff;font-weight:600;font-size:12px;cursor:pointer;white-space:nowrap}
    .ed-collab-act.sec{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}
    .ed-collab-act.red{background:#fee2e2;color:#b91c1c}
    .ed-collab-st{font-size:12px;color:#64748b;margin-top:8px}
    .ed-role-seg{display:flex;gap:6px;margin-top:8px}
    .ed-role-opt{flex:1;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-size:12px;font-weight:600;cursor:pointer;text-align:center}
    .ed-role-opt.active{background:#eff6ff;border-color:#2563eb;color:#1d4ed8}
    .ed-members-box{margin-top:10px;border-top:1px solid #e2e8f0;padding-top:8px}
    .ed-member-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;font-size:12px}
    .ed-member-name{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ed-member-sel{padding:4px 6px;border-radius:6px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;font-weight:600;color:#0f172a;cursor:pointer}
    body.ed-readonly #toolbar .tool-btn:not([data-tool="pan"]){opacity:.3;pointer-events:none}
    body.ed-readonly #color-swatches-group,body.ed-readonly #custom-color-input,body.ed-readonly #size-slider,body.ed-readonly #undo-btn,body.ed-readonly #redo-btn,body.ed-readonly #clear-btn,body.ed-readonly #bg-open-btn,body.ed-readonly #axis-open-btn{opacity:.35;pointer-events:none}
    body.ed-readonly [id*="axis"],body.ed-readonly [id*="coord"],body.ed-readonly [class*="axis"]{opacity:.35!important;pointer-events:none!important}
    body.ed-readonly [id*="clear"],body.ed-readonly [id*="undo"],body.ed-readonly [id*="redo"],body.ed-readonly [id*="bg-"],body.ed-readonly [data-action*="clear"]{opacity:.35!important;pointer-events:none!important}
    body.ed-readonly #bg-custom-color,body.ed-readonly #bg-open-btn,body.ed-readonly #bg-pattern-opacity,body.ed-readonly #bg-pattern-opacity-val,body.ed-readonly #clear-board-btn,body.ed-readonly #import-file-input,body.ed-readonly #import-json-btn,body.ed-readonly #redo-btn,body.ed-readonly #undo-btn{opacity:.35!important;pointer-events:none!important}
    body.ed-readonly #ed-fn-add,body.ed-readonly #ed-fn-close,body.ed-readonly #ed-fn-list{opacity:.35!important;pointer-events:none!important}
    body.ed-readonly #ed-fn-modal{display:none!important;pointer-events:none!important}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ed-collab-btn';
  btn.innerHTML = '<span class="ed-collab-dot"></span><span>Доступ</span>';
  const pop = document.createElement('div'); pop.className = 'ed-collab-pop'; document.body.appendChild(pop);

  const getTab = () => typeof getActiveTab === 'function' ? getActiveTab() : (typeof state !== 'undefined' && Array.isArray(state.tabs) ? (state.tabs.find(t => t.id === state.activeTabId) || state.tabs[0]) : null);
  const getTabRoom = (tab) => tab ? String(tab.roomId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '') : '';
  const getTabMeta = (tab) => {
    if (!tab) return { role: 'admin', key: '' };
    if (tab.roomRole || tab.roomKey) return { role: tab.roomRole === 'view' ? 'view' : 'admin', key: String(tab.roomKey || '') };
    try {
      const raw = localStorage.getItem('edudesk_tab_room_meta_' + tab.id);
      if (raw) { const m = JSON.parse(raw); tab.roomRole = m.role === 'view' ? 'view' : 'admin'; tab.roomKey = String(m.key || ''); return { role: tab.roomRole, key: tab.roomKey }; }
    } catch (e) {}
    return { role: 'admin', key: '' };
  };
  const isTabReadOnly = (tab) => Boolean(getTabRoom(tab)) && getTabMeta(tab).role === 'view';

  const applyReadOnlyUI = () => {
    const ro = isTabReadOnly(getTab());
    document.body.classList.toggle('ed-readonly', ro);
    if (ro) {
      if (typeof setTool === 'function' && (typeof currentTool === 'undefined' || currentTool !== 'pan')) {
        setTool('pan');
      } else {
        const panBtn = document.querySelector('#toolbar .tool-btn[data-tool="pan"]');
        if (panBtn && !panBtn.classList.contains('active')) panBtn.click();
      }
    }
  };

  document.addEventListener('pointerdown', (e) => {
    pointerDown = true;
    if (isTabReadOnly(getTab()) && e.target && e.target.tagName === 'CANVAS') applyReadOnlyUI();
  }, true);
  document.addEventListener('pointerup', () => { pointerDown = false; }, true);

  // ed_ro_paste_guard
  ['paste', 'drop'].forEach(ev => document.addEventListener(ev, (e) => {
    if (!isTabReadOnly(getTab())) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true));
  document.addEventListener('click', (e) => {
    if (!isTabReadOnly(getTab())) return;
    const t = e.target && e.target.closest ? e.target.closest('button, [role="button"], .tool-btn, [id*="axis"], [id*="coord"], [class*="axis"]') : null;
    if (!t || t.closest('.ed-collab-pop, .ed-collab-btn')) return;
    const txt = ((t.id || '') + ' ' + (t.className || '') + ' ' + (t.title || '') + ' ' + (t.getAttribute('aria-label') || '') + ' ' + (t.textContent || '')).toLowerCase();
    if (/axis|coord|оси|ось|коорд|график|clear|очист|undo|redo|отмен|повтор|bg-|background|фон|сетк|import|импорт|upload|картинк|встав/.test(txt)) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('pointercancel', () => { pointerDown = false; }, true);
  document.addEventListener('keydown', (e) => {
    if (!isTabReadOnly(getTab())) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    const k = (e.key || '').toLowerCase();
    if (k === 'h' || k === ' ' || k === '+' || k === '-' || k === '=' || k === '0') return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);

  const setTabRoom = (tab, code, role = 'admin', key = '') => {
    if (!tab) return;
    const clean = String(code || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanKey = String(key || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanRole = role === 'view' ? 'view' : 'admin';
    tab.roomId = clean; tab.roomRole = clean ? cleanRole : '';
    if (clean && cleanKey) tab.roomKey = cleanKey; else if (!clean) tab.roomKey = '';
    try {
      if (clean) { localStorage.setItem('edudesk_tab_room_' + tab.id, clean); localStorage.setItem('edudesk_tab_room_meta_' + tab.id, JSON.stringify({ role: tab.roomRole, key: tab.roomKey || '' })); }
      else { localStorage.removeItem('edudesk_tab_room_' + tab.id); localStorage.removeItem('edudesk_tab_room_meta_' + tab.id); }
    } catch (e) {}
    syncUrlWithActiveTab(); syncBtnUI(); applyReadOnlyUI();
  };
  const restoreTabRooms = () => {
    if (typeof state === 'undefined' || !Array.isArray(state.tabs)) return;
    state.tabs.forEach(t => {
      if (!t.roomId) { try { const s = localStorage.getItem('edudesk_tab_room_' + t.id); if (s) t.roomId = s; } catch (e) {} }
      if (t.roomId && !t.roomRole) getTabMeta(t);
    });
  };
  const buildShareUrl = (r, role, key) => {
    const base = (location.protocol === 'file:' && window.__ED_SERVER_ORIGIN)
      ? (window.__ED_SERVER_ORIGIN.replace(/\/+$/, '') + '/?room=' + encodeURIComponent(r))
      : (location.origin + location.pathname + '?room=' + encodeURIComponent(r));
    return role === 'view' ? base + '&role=view' : (key ? base + '&k=' + encodeURIComponent(key) : base);
  };
  const syncUrlWithActiveTab = () => {
    if (location.protocol === 'file:') return;
    const tab = getTab(), r = getTabRoom(tab);
    let target = location.pathname;
    if (r) { const m = getTabMeta(tab); target = location.pathname + '?room=' + encodeURIComponent(r) + (m.role === 'view' ? '&role=view' : (m.key ? '&k=' + encodeURIComponent(m.key) : '')); }
    if (location.pathname + location.search !== target) history.replaceState(null, '', target);
  };
  const mountBtn = () => {
    const actions = document.querySelector('#header .header-actions') || document.querySelector('#header') || document.body;
    if (actions && !btn.parentNode) actions.prepend(btn);
    const drawer = document.querySelector('#mob-drawer');
    if (drawer && !drawer.querySelector('.ed-collab-mob')) {
      const mBtn = btn.cloneNode(true); mBtn.classList.add('ed-collab-mob');
      mBtn.onclick = () => { drawer.classList.remove('open'); togglePop(); }; drawer.prepend(mBtn);
    }
  };
  const syncBtnUI = () => {
    const tab = getTab(), r = getTabRoom(tab), ro = isTabReadOnly(tab);
    document.querySelectorAll('.ed-collab-btn').forEach(b => {
      b.classList.toggle('live', Boolean(r) && !ro); b.classList.toggle('viewer', Boolean(r) && ro);
      const lbl = b.querySelector('span:last-child');
      if (lbl) lbl.textContent = r ? ((ro ? 'Просмотр: ' : 'Доступ: ') + r) : 'Доступ';
    });
  };
  const setStatus = (txt) => { const el = pop.querySelector('.ed-collab-st'); if (el) el.textContent = txt; };
  const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
  const genKey = () => (Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)).slice(0, 10);
  const copyText = (url, inp) => {
    inp.focus(); inp.select(); inp.setSelectionRange(0, 99999);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(() => setStatus('Ссылка скопирована в буфер обмена')).catch(() => setStatus(ok ? 'Ссылка скопирована в буфер обмена' : 'Нажмите Ctrl+C для копирования'));
    else setStatus(ok ? 'Ссылка скопирована в буфер обмена' : 'Нажмите Ctrl+C для копирования');
  };
  const changeMemberRole = async (roomId, targetId, newRole) => {
    const tab = getTab(), meta = getTabMeta(tab);
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: roomId, action: 'set_role', sender: senderId, key: meta.key, targetId, role: newRole })
      });
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.members)) {
        membersMap[roomId] = data.members;
        renderPop();
        setStatus('Роль участника обновлена');
      } else {
        setStatus('Ошибка: ' + ((data && data.error) || res.status));
        renderPop();
      }
    } catch (e) { setStatus('Ошибка смены роли'); }
  };

  const renderMembersHtml = (r, isAdmin) => {
    const list = membersMap[r] || [];
    if (!list.length) return '';
    const rows = list.map(m => {
      const isMe = m.id === senderId;
      const badge = isMe ? ' (Вы)' : (m.isOwner ? ' (Создатель)' : '');
      const canEditThis = isAdmin && !isMe && !m.isOwner;
      const ctrl = canEditThis
        ? `<select class="ed-member-sel" data-mid="${m.id}"><option value="admin" ${m.role === 'admin' ? 'selected' : ''}>Администратор</option><option value="view" ${m.role === 'view' ? 'selected' : ''}>Смотреть</option></select>`
        : `<span style="color:#64748b;font-weight:600">${m.role === 'admin' ? 'Админ' : 'Смотрит'}</span>`;
      return `<div class="ed-member-item"><span class="ed-member-name">${m.name}${badge}</span>${ctrl}</div>`;
    }).join('');
    return `<div class="ed-members-box"><div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:4px">Участники (${list.length})</div>${rows}</div>`;
  };

  const renderPop = () => {
    const tab = getTab(); if (!tab) return;
    const r = getTabRoom(tab), tabTitle = tab.name || 'Текущая доска';
    if (!r) {
      pop.innerHTML = `
        <h4><span>Доступ: ${tabTitle}</span><button type="button" class="ed-collab-act sec" id="ed-c-close">×</button></h4>
        <div style="font-size:13px;color:#475569;line-height:1.45">Создайте постоянный код для доски <b>${tabTitle}</b>.</div>
        <div class="ed-collab-row"><button type="button" class="ed-collab-act" style="width:100%" id="ed-c-create">Создать код для этой доски</button></div>
        <div class="ed-collab-row"><input class="ed-collab-inp" id="ed-c-join-inp" placeholder="Или введите код / ссылку..."><button type="button" class="ed-collab-act sec" id="ed-c-join">Войти</button></div>
        <div class="ed-collab-st">Эта доска сейчас локальная</div>`;
      pop.querySelector('#ed-c-close').onclick = () => { pop.style.display = 'none'; };
      const fitBtn = pop.querySelector('#ed-c-fit'); if (fitBtn) fitBtn.onclick = () => { focusBoardObjects(tab); pop.style.display = 'none'; };
      pop.querySelector('#ed-c-create').onclick = () => { lockedUrlRoom = ''; inviteRole = 'admin'; enterRoomForTab(tab, genCode(), true, 'admin', genKey()); };
      pop.querySelector('#ed-c-join').onclick = () => {
        const raw = (pop.querySelector('#ed-c-join-inp').value || '').trim(); if (!raw) return;
        let code = raw, key = '', role = 'view';
        if (raw.includes('room=')) {
          try {
            const baseOrigin = (location.protocol === 'file:' && window.__ED_SERVER_ORIGIN) ? window.__ED_SERVER_ORIGIN : (location.origin && location.origin !== 'null' ? location.origin : 'https://edudesk.duckdns.org:8443');
            const u = new URL(raw, baseOrigin);
            code = (u.searchParams.get('room') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
            key = (u.searchParams.get('k') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
            role = ((u.searchParams.get('role') || '').toLowerCase() === 'view' || !key) ? 'view' : 'admin';
          } catch (e) {}
        } else { code = raw.replace(/[^a-zA-Z0-9_-]/g, ''); }
        if (code) { lockedUrlRoom = ''; enterRoomForTab(tab, code, false, role, key); }
      };
    } else {
      const meta = getTabMeta(tab), isViewer = meta.role === 'view';
      const shareUrl = isViewer ? buildShareUrl(r, 'view', '') : buildShareUrl(r, inviteRole, meta.key);
      const membersBlock = renderMembersHtml(r, !isViewer);
      if (isViewer) {
        pop.innerHTML = `
          <h4><span>${tabTitle} • ${r}</span><button type="button" class="ed-collab-act sec" id="ed-c-close">×</button></h4>
          <div style="font-size:12px;color:#1e40af;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:7px 9px;margin-bottom:6px"><b>Режим: Только просмотр</b> — можно двигать и масштабировать доску, но не изменять её.</div>
          <div class="ed-collab-row"><input class="ed-collab-inp" id="ed-c-link" readonly value="${shareUrl}"><button type="button" class="ed-collab-act" id="ed-c-copy">Копировать</button></div>
          ${membersBlock}
          <div class="ed-collab-row"><button type="button" class="ed-collab-act sec" id="ed-c-fit">Найти рисунки</button><button type="button" class="ed-collab-act red" style="flex:1" id="ed-c-leave">Выйти</button></div>
          <div class="ed-collab-st">Подключено (только просмотр)</div>`;
      } else {
        pop.innerHTML = `
          <h4><span>${tabTitle} • ${r}</span><button type="button" class="ed-collab-act sec" id="ed-c-close">×</button></h4>
          <div style="font-size:12px;color:#475569">Роль по умолчанию для новой ссылки:</div>
          <div class="ed-role-seg">
            <button type="button" class="ed-role-opt ${inviteRole === 'admin' ? 'active' : ''}" data-r="admin">Администратор (писать)</button>
            <button type="button" class="ed-role-opt ${inviteRole === 'view' ? 'active' : ''}" data-r="view">Смотреть</button>
          </div>
          <div class="ed-collab-row"><input class="ed-collab-inp" id="ed-c-link" readonly value="${shareUrl}"><button type="button" class="ed-collab-act" id="ed-c-copy">Копировать</button></div>
          ${membersBlock}
          <div class="ed-collab-row" style="justify-content:space-between">
            <button type="button" class="ed-collab-act sec" id="ed-c-regen">Пересоздать код</button>
            <button type="button" class="ed-collab-act red" id="ed-c-leave">Закрыть доступ</button>
          </div>
          <div class="ed-collab-st">Код закреплён за этой доской</div>`;
        pop.querySelectorAll('.ed-role-opt').forEach(b => { b.onclick = () => { inviteRole = b.dataset.r === 'view' ? 'view' : 'admin'; renderPop(); }; });
        pop.querySelectorAll('.ed-member-sel').forEach(sel => { sel.onchange = () => changeMemberRole(r, sel.dataset.mid, sel.value); });
        pop.querySelector('#ed-c-regen').onclick = () => { lockedUrlRoom = ''; delete revMap[r]; delete hashMap[r]; delete membersMap[r]; delete syncedRooms[r]; enterRoomForTab(tab, genCode(), true, 'admin', genKey()); };
      }
      pop.querySelector('#ed-c-close').onclick = () => { pop.style.display = 'none'; };
      pop.querySelector('#ed-c-copy').onclick = () => { const inp = pop.querySelector('#ed-c-link'); copyText(inp.value, inp); };
      pop.querySelector('#ed-c-leave').onclick = () => { lockedUrlRoom = ''; delete revMap[r]; delete hashMap[r]; delete membersMap[r]; delete syncedRooms[r]; setTabRoom(tab, ''); if (typeof origScheduleSave === 'function') origScheduleSave(); renderPop(); };
    }
  };
  const togglePop = () => { renderPop(); pop.style.display = pop.style.display === 'block' ? 'none' : 'block'; };
  btn.onclick = togglePop;

  const focusBoardObjects = (tab) => {
    if (!tab || !Array.isArray(tab.objects) || !tab.objects.length || !tab.camera) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) { if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; } };
    tab.objects.forEach(o => {
      if (!o) return;
      if (Array.isArray(o.points)) o.points.forEach(pt => Array.isArray(pt) ? add(pt[0], pt[1]) : add(pt.x, pt.y));
      add(o.x, o.y); add(o.x1, o.y1); add(o.x2, o.y2);
      if (Number.isFinite(o.x) && Number.isFinite(o.w)) add(o.x + o.w, (o.y || 0) + (o.h || 0));
    });
    if (!Number.isFinite(minX)) return;
    const vw = window.innerWidth || 400, vh = window.innerHeight || 700;
    const bw = Math.max(80, maxX - minX + 80), bh = Math.max(80, maxY - minY + 80);
    const z = Math.max(0.25, Math.min(1.2, Math.min(vw / bw, vh / bh)));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    tab.camera.zoom = z;
    tab.camera.x = cx;
    tab.camera.y = cy;
    if (typeof render === 'function') render();
  };

  const getStereo = () => (typeof window.__edGetStereoState === 'function' ? window.__edGetStereoState() : null);
  const serializeSingleTab = (tab) => ({ singleTab: true, tab: { name: tab.name, bgColor: tab.bgColor, bgPattern: tab.bgPattern, objects: Array.isArray(tab.objects) ? tab.objects : [], stereo3d: getStereo() } });
  const tabHash = (tab) => JSON.stringify({ name: tab.name, bgColor: tab.bgColor, bgPattern: tab.bgPattern, objects: Array.isArray(tab.objects) ? tab.objects : [], stereo3d: (tab && tab.stereo3d !== undefined) ? tab.stereo3d : getStereo() });

  const pushActiveTab = async () => {
    const tab = getTab(), r = getTabRoom(tab);
    if (!tab || !r || pushing || isTabReadOnly(tab)) return;
    const h = tabHash(tab); if (h === hashMap[r]) return;
    const meta = getTabMeta(tab); pushing = true;
    try {
      const res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r, key: meta.key, sender: senderId, name: getMyName(), state: serializeSingleTab(tab) }) });
      const data = await res.json();
      if (data && data.ok) {
        revMap[r] = data.rev || (revMap[r] || 0); hashMap[r] = h; syncedRooms[r] = true;
        if (Array.isArray(data.members)) membersMap[r] = data.members;
        setStatus('Синхронизировано (rev ' + revMap[r] + ' • объектов: ' + (tab.objects ? tab.objects.length : 0) + ')');
      } else if (data && data.error) {
        if (res.status === 403) { setTabRoom(tab, r, 'view'); renderPop(); }
        setStatus('Ошибка: ' + data.error);
      }
    } catch (e) { setStatus('Нет связи с сервером'); } finally { pushing = false; }
  };

  const pullActiveTab = async (force = false) => {
    const tab = getTab(), r = getTabRoom(tab);
    if (!tab || !r || polling || pushing) return;
    if (!force && (pointerDown || pushTimer)) return;
    const meta = getTabMeta(tab); polling = true;
    try {
      const q = new URLSearchParams({ id: r, sid: senderId, name: getMyName(), role: meta.role, key: meta.key || '' });
      const res = await fetch('/api/room?' + q.toString());
      const data = await res.json();
      if (!data || !data.ok) { if (data && data.error) setStatus('Ошибка: ' + data.error); return; }
      if (!data.room || !data.room.state) {
        syncedRooms[r] = true;
        if (force && !isTabReadOnly(tab)) await pushActiveTab();
        return;
      }

      if (Array.isArray(data.room.members)) {
        const mSig = (arr) => JSON.stringify((arr || []).map(m => [m.id, m.name, m.role, Boolean(m.isOwner)]));
        const changed = mSig(membersMap[r]) !== mSig(data.room.members);
        membersMap[r] = data.room.members;
        if (changed && pop.style.display === 'block' && !pop.querySelector('.ed-member-sel:focus')) renderPop();
      }
      if (data.room.myRole && data.room.myRole !== meta.role) {
        setTabRoom(tab, r, data.room.myRole);
        if (pop.style.display === 'block') renderPop();
        setStatus(data.room.myRole === 'admin' ? 'Вам выданы права администратора' : 'Ваша роль изменена на просмотр');
      }

      const curRev = revMap[r] || 0;
      if (!force && data.room.rev <= curRev) { syncedRooms[r] = true; return; }
      if (data.room.sender === senderId && !force) { revMap[r] = data.room.rev; syncedRooms[r] = true; return; }
      const incoming = data.room.state;
      const srcTab = incoming.singleTab && incoming.tab ? incoming.tab : (Array.isArray(incoming.tabs) && incoming.tabs[0] ? incoming.tabs[0] : null);
      if (!srcTab) return;
      revMap[r] = data.room.rev; syncedRooms[r] = true;
      const h = tabHash(srcTab); if (h === hashMap[r] && !force) return;
      tab.name = srcTab.name || tab.name; tab.bgColor = srcTab.bgColor || tab.bgColor; tab.bgPattern = srcTab.bgPattern || tab.bgPattern;
      tab.objects = Array.isArray(srcTab.objects) ? srcTab.objects : []; hashMap[r] = h;
      if (srcTab.stereo3d && typeof window.__edSetStereoState === 'function') window.__edSetStereoState(srcTab.stereo3d);
      if (curRev === 0 && tab.objects.length > 0) focusBoardObjects(tab);
      if (typeof renderTabs === 'function') renderTabs();
      if (typeof render === 'function') render();
      if (typeof origScheduleSave === 'function') origScheduleSave(false);
      setStatus((isTabReadOnly(tab) ? 'Просмотр' : 'Обновлено') + ' (rev ' + revMap[r] + ' • объектов: ' + tab.objects.length + ')');
    } catch (e) { console.error('[EduDesk collab]', e); setStatus('Ошибка sync: ' + (e && e.message ? e.message : e)); } finally { polling = false; }
  };

  const enterRoomForTab = async (tab, code, pushCurrent, role = 'admin', key = '') => {
    delete revMap[code]; delete hashMap[code]; delete syncedRooms[code];
    setTabRoom(tab, code, role, key);
    if (typeof origScheduleSave === 'function') origScheduleSave();
    renderPop();
    if (pushCurrent && role !== 'view') await pushActiveTab(); else await pullActiveTab(true);
  };

  let pushTimer = null;
  const schedulePush = () => {
    const tab = getTab(); if (!getTabRoom(tab) || isTabReadOnly(tab)) return;
    clearTimeout(pushTimer); pushTimer = setTimeout(() => { pushTimer = null; pushActiveTab(); }, 50);
  };
  window.__onBoardSave = schedulePush;
  const origScheduleSave = window.scheduleSave;
  window.scheduleSave = function (...args) { if (typeof origScheduleSave === 'function') origScheduleSave.apply(this, args); schedulePush(); };

  const attachLockedUrlRoom = () => {
    if (!lockedUrlRoom || typeof state === 'undefined' || !Array.isArray(state.tabs) || !state.tabs.length) return false;
    const existing = state.tabs.find(t => getTabRoom(t) === lockedUrlRoom);
    const targetTab = existing || getTab();
    const code = lockedUrlRoom;
    lockedUrlRoom = '';
    if (!targetTab) return false;
    const finalRole = initialUrlRole === 'view' ? 'view' : (initialUrlKey ? 'admin' : 'view');
    const finalKey = finalRole === 'admin' ? initialUrlKey : '';
    delete revMap[code]; delete hashMap[code]; delete syncedRooms[code];
    setTabRoom(targetTab, code, finalRole, finalKey);
    state.activeTabId = targetTab.id;
    if (typeof renderTabs === 'function') renderTabs();
    if (typeof render === 'function') render();
    pullActiveTab(true);
    return true;
  };

  let lastObservedTabId = null;
  const watchActiveTab = () => {
    restoreTabRooms();
    attachLockedUrlRoom();
    const tab = getTab(); if (!tab) return;
    applyReadOnlyUI();
    const r = getTabRoom(tab);
    if (r && syncedRooms[r] && !isTabReadOnly(tab) && !pushing && !polling && !pointerDown && !pushTimer) {
      if (tabHash(tab) !== hashMap[r]) schedulePush();
    }
    if (tab.id !== lastObservedTabId) {
      lastObservedTabId = tab.id; syncUrlWithActiveTab(); syncBtnUI();
      if (pop.style.display === 'block') renderPop();
      if (r) pullActiveTab(true);
    }
  };

  const init = () => {
    restoreTabRooms();
    mountBtn();
    if (!attachLockedUrlRoom()) {
      syncUrlWithActiveTab(); syncBtnUI(); applyReadOnlyUI();
      if (getTabRoom(getTab())) pullActiveTab(true);
    }
  };

  setTimeout(init, 150); setInterval(watchActiveTab, 250); setInterval(() => { if (!document.hidden) pullActiveTab(false); }, 300);
  document.addEventListener('pointerdown', e => { if (pop.style.display === 'block' && !pop.contains(e.target) && !e.target.closest('.ed-collab-btn')) pop.style.display = 'none'; });
})();
