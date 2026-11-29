export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/favicon.ico') {
      return new Response(null, { status: 204 });
    }

    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    // Совместные комнаты
    if (url.pathname === '/api/room') {
      try {
        if (!env.EDUBOARD_KV) {
          return new Response(JSON.stringify({ ok: false, error: 'EDUBOARD_KV не привязана' }), { status: 500, headers });
        }
        const now = Date.now();
        if (request.method === 'GET') {
          const roomId = String(url.searchParams.get('id') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
          if (!roomId) return new Response(JSON.stringify({ ok: false, error: 'Нет id комнаты' }), { status: 400, headers });
          const sid = String(url.searchParams.get('sid') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
          const sname = String(url.searchParams.get('name') || '').trim().slice(0, 32);
          const srole = String(url.searchParams.get('role') || '').trim().toLowerCase();
          const skey = String(url.searchParams.get('key') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');

          const raw = await env.EDUBOARD_KV.get('room:' + roomId);
          if (!raw) return new Response(JSON.stringify({ ok: true, room: null }), { status: 200, headers });
          const roomObj = JSON.parse(raw);
          const members = roomObj.members || {};
          let dirty = false;

          for (const k of Object.keys(members)) {
            if (now - (members[k].lastSeen || 0) > 45000) { delete members[k]; dirty = true; }
          }

          const hasKey = Boolean(roomObj.editKey && skey === roomObj.editKey);
          if (!roomObj.ownerId && sid && hasKey) { roomObj.ownerId = sid; dirty = true; }
          const isOwner = Boolean(sid && roomObj.ownerId && sid === roomObj.ownerId);

          let myRole = 'view';
          if (sid) {
            if (!members[sid]) {
              members[sid] = {
                id: sid,
                name: sname || ('Участник ' + sid.slice(-4)),
                role: (isOwner || (hasKey && srole !== 'view')) ? 'admin' : 'view',
                isOwner,
                lastSeen: now
              };
              dirty = true;
            } else {
              if (sname && members[sid].name !== sname) { members[sid].name = sname; dirty = true; }
              if (members[sid].isOwner !== isOwner) { members[sid].isOwner = isOwner; dirty = true; }
              if (isOwner && members[sid].role !== 'admin') { members[sid].role = 'admin'; dirty = true; }
              if (now - (members[sid].lastSeen || 0) > 5000) { members[sid].lastSeen = now; dirty = true; }
            }
            myRole = members[sid].role;
          } else {
            myRole = hasKey ? 'admin' : 'view';
          }

          if (dirty) {
            roomObj.members = members;
            await env.EDUBOARD_KV.put('room:' + roomId, JSON.stringify(roomObj));
          }
          const { editKey, ...safe } = roomObj;
          safe.members = Object.values(members);
          safe.myRole = myRole;
          return new Response(JSON.stringify({ ok: true, room: safe }), { status: 200, headers });
        }

        if (request.method === 'POST') {
          const body = await request.json();
          const roomId = String(body.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
          if (!roomId) return new Response(JSON.stringify({ ok: false, error: 'Нет id комнаты' }), { status: 400, headers });
          const prev = JSON.parse(await env.EDUBOARD_KV.get('room:' + roomId) || 'null');
          const reqKey = String(body.key || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
          const sid = String(body.sender || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
          const sname = String(body.name || '').trim().slice(0, 32);
          const members = (prev && prev.members) ? prev.members : {};

          const isNewRoom = !prev;
          const hasKey = Boolean(prev && (!prev.editKey || reqKey === prev.editKey));
          const ownerId = (prev && prev.ownerId) ? prev.ownerId : (isNewRoom ? sid : (hasKey ? sid : ''));
          const isOwner = Boolean(sid && ownerId && sid === ownerId);
          const member = sid ? members[sid] : null;
          const canWrite = isNewRoom || isOwner || (member ? member.role === 'admin' : hasKey);

          if (!canWrite) {
            return new Response(JSON.stringify({ ok: false, error: 'Только просмотр (нет прав)' }), { status: 403, headers });
          }

          if (body.action === 'set_role') {
            const targetId = String(body.targetId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
            const newRole = body.role === 'admin' ? 'admin' : 'view';
            if (!targetId || !members[targetId]) {
              return new Response(JSON.stringify({ ok: false, error: 'Участник не найден' }), { status: 404, headers });
            }
            if (targetId === ownerId) {
              return new Response(JSON.stringify({ ok: false, error: 'Нельзя менять роль создателя' }), { status: 403, headers });
            }
            members[targetId].role = newRole;
            members[targetId].isOwner = false;
            prev.ownerId = ownerId;
            prev.members = members;
            await env.EDUBOARD_KV.put('room:' + roomId, JSON.stringify(prev));
            return new Response(JSON.stringify({ ok: true, members: Object.values(members) }), { status: 200, headers });
          }

          if (sid) {
            members[sid] = {
              id: sid,
              name: sname || (members[sid] && members[sid].name) || ('Участник ' + sid.slice(-4)),
              role: 'admin',
              isOwner,
              lastSeen: now
            };
          }

          const payload = {
            rev: (prev && prev.rev ? prev.rev : 0) + 1,
            sender: sid,
            ownerId,
            editKey: (prev && prev.editKey) ? prev.editKey : reqKey,
            members,
            state: body.state || null,
            updatedAt: now
          };
          await env.EDUBOARD_KV.put('room:' + roomId, JSON.stringify(payload));
          return new Response(JSON.stringify({ ok: true, rev: payload.rev, members: Object.values(members) }), { status: 200, headers });
        }
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: err.message }), { status: 500, headers });
      }
    }

    // Облачные аккаунты
    if (url.pathname === '/api/sync') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ ok: false, error: 'Method Not Allowed' }), { status: 405, headers });
      }
      try {
        if (!env.EDUBOARD_KV) {
          return new Response(JSON.stringify({ ok: false, error: 'База EDUBOARD_KV не привязана в настройках Worker' }), { status: 500, headers });
        }
        const body = await request.json();
        const { action, login, passHash, data } = body || {};
        const cleanLogin = String(login || '').trim().toLowerCase();

        if (!cleanLogin || !passHash) {
          return new Response(JSON.stringify({ ok: false, error: 'Укажите логин и пароль' }), { status: 400, headers });
        }

        const key = 'user:' + cleanLogin;
        const existingRaw = await env.EDUBOARD_KV.get(key);
        const existing = existingRaw ? JSON.parse(existingRaw) : null;

        if (existing && existing.passHash !== passHash) {
          return new Response(JSON.stringify({ ok: false, error: 'Неверный пароль для этого логина' }), { status: 403, headers });
        }

        if (action === 'load') {
          return new Response(JSON.stringify({ ok: true, data: existing ? existing.data : null }), { status: 200, headers });
        }

        if (action === 'save') {
          await env.EDUBOARD_KV.put(key, JSON.stringify({ passHash, data, updatedAt: Date.now() }));
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
        }

        return new Response(JSON.stringify({ ok: false, error: 'Неизвестное действие' }), { status: 400, headers });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: 'Ошибка сервера: ' + err.message }), { status: 500, headers });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
