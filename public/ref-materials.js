(() => {
  const css = `
  .ed-float{position:fixed;top:68px;right:20px;z-index:9999;background:#fff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 14px 36px rgba(15,23,42,.18);font-family:system-ui,-apple-system,sans-serif;color:#0f172a;display:none;max-width:95vw}
  .ed-head{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #e2e8f0;border-radius:14px 14px 0 0;cursor:grab;touch-action:none;user-select:none;font-weight:700;font-size:14px}
  .ed-close{border:none;background:transparent;font-size:20px;line-height:1;cursor:pointer;color:#64748b;padding:0 4px}
  .ed-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;border-bottom:1px solid #e2e8f0;background:#fff}
  .ed-tab{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;color:#334155}
  .ed-tab.active{background:#2563eb;color:#fff;border-color:#2563eb}
  .ed-body{padding:12px;max-height:68vh;overflow:auto;font-size:13px;line-height:1.45}
  .ed-tbl{width:100%;border-collapse:collapse;text-align:center;font-size:12px;margin-bottom:10px}
  .ed-tbl th,.ed-tbl td{border:1px solid #cbd5e1;padding:5px 6px}
  .ed-tbl th{background:#eff6ff;color:#1e3a8a;font-weight:700}
  .ed-sec{margin-bottom:10px;padding:10px 12px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0}
  .ed-sec b{display:block;margin-bottom:7px;color:#1d4ed8;font-size:12px;text-transform:uppercase;letter-spacing:.3px}
  .ed-list{display:flex;flex-direction:column;gap:5px}
  .ed-item{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:5px 8px;border-radius:7px;background:#fff;border:1px solid #e2e8f0;cursor:grab;touch-action:none;transition:border-color .15s,background .15s}
  .ed-item:hover{border-color:#93c5fd;background:#eff6ff}
  .ed-lbl{color:#64748b;font-size:12px;flex-shrink:0;max-width:48%}
  .ed-fml{font-size:13px;font-weight:600;color:#0f172a;text-align:right}
  @media(max-width:460px){.ed-item{flex-direction:column;gap:2px}.ed-lbl{max-width:100%}.ed-fml{text-align:left}}
  .ed-syms{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}
  .ed-sym{touch-action:none;border:1px solid #cbd5e1;background:#f8fafc;border-radius:7px;padding:7px 0;font-size:15px;cursor:pointer;text-align:center}
  .ed-sym:hover{background:#dbeafe;border-color:#2563eb}
  .ed-toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:6px 14px;border-radius:8px;font-size:12px;z-index:10000;opacity:0;transition:opacity .2s;pointer-events:none}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const toast = document.createElement('div');
  toast.className = 'ed-toast';
  document.body.appendChild(toast);
  let tt;
  function showToast(msg) {
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(tt);
    tt = setTimeout(() => { toast.style.opacity = '0'; }, 1400);
  }

  function makeDrag(box, head) {
    let dx = 0, dy = 0, drag = false;
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      drag = true;
      const r = box.getBoundingClientRect();
      dx = e.clientX - r.left;
      dy = e.clientY - r.top;
      box.style.right = 'auto';
      box.style.left = r.left + 'px';
      box.style.top = r.top + 'px';
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', e => {
      if (!drag) return;
      box.style.left = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - dx)) + 'px';
      box.style.top = Math.max(0, Math.min(window.innerHeight - 50, e.clientY - dy)) + 'px';
    });
    head.addEventListener('pointerup', () => { drag = false; });
  }

  const card = (title, rows) => `
    <div class="ed-sec">
      <b>${title}</b>
      <div class="ed-list">${rows.map(([name, fml]) => `
        <div class="ed-item">
          <span class="ed-lbl">${name}</span>
          <span class="ed-fml">${fml}</span>
        </div>`).join('')}
      </div>
    </div>`;

  const trigHTML = `
    <table class="ed-tbl">
      <tr><th>α</th><th>0°<br>0</th><th>30°<br>π/6</th><th>45°<br>π/4</th><th>60°<br>π/3</th><th>90°<br>π/2</th><th>120°<br>2π/3</th><th>135°<br>3π/4</th><th>150°<br>5π/6</th><th>180°<br>π</th><th>270°<br>3π/2</th><th>360°<br>2π</th></tr>
      <tr><th>sin α</th><td>0</td><td>1/2</td><td>√2/2</td><td>√3/2</td><td>1</td><td>√3/2</td><td>√2/2</td><td>1/2</td><td>0</td><td>−1</td><td>0</td></tr>
      <tr><th>cos α</th><td>1</td><td>√3/2</td><td>√2/2</td><td>1/2</td><td>0</td><td>−1/2</td><td>−√2/2</td><td>−√3/2</td><td>−1</td><td>0</td><td>1</td></tr>
      <tr><th>tg α</th><td>0</td><td>√3/3</td><td>1</td><td>√3</td><td>—</td><td>−√3</td><td>−1</td><td>−√3/3</td><td>0</td><td>—</td><td>0</td></tr>
      <tr><th>ctg α</th><td>—</td><td>√3</td><td>1</td><td>√3/3</td><td>0</td><td>−√3/3</td><td>−1</td><td>−√3</td><td>—</td><td>0</td><td>—</td></tr>
    </table>` +
    card('Основные тождества', [
      ['Основное тождество', 'sin²α + cos²α = 1'],
      ['Связь tg и ctg', 'tg α · ctg α = 1'],
      ['Тангенс и косинус', '1 + tg²α = 1 / cos²α'],
      ['Котангенс и синус', '1 + ctg²α = 1 / sin²α']
    ]);

  const algHTML =
    card('7 класс — Степени и ФСУ', [
      ['Умножение степеней', 'aᵐ · aⁿ = aᵐ⁺ⁿ'],
      ['Деление степеней', 'aᵐ : aⁿ = aᵐ⁻ⁿ'],
      ['Степень в степени', '(aᵐ)ⁿ = aᵐⁿ,  a⁰ = 1'],
      ['Квадрат суммы / разности', '(a ± b)² = a² ± 2ab + b²'],
      ['Разность квадратов', 'a² − b² = (a − b)(a + b)'],
      ['Сумма / разность кубов', 'a³ ± b³ = (a ± b)(a² ∓ ab + b²)'],
      ['Куб суммы / разности', '(a ± b)³ = a³ ± 3a²b + 3ab² ± b³']
    ]) +
    card('8 класс — Корни и квадратные уравнения', [
      ['Корень произведения', '√(ab) = √a · √b'],
      ['Корень дроби', '√(a / b) = √a / √b'],
      ['Квадрат под корнем', '√(a²) = |a|,  a⁻ⁿ = 1 / aⁿ'],
      ['Квадратное уравнение', 'ax² + bx + c = 0'],
      ['Дискриминант', 'D = b² − 4ac'],
      ['Корни уравнения', 'x₁,₂ = (−b ± √D) / (2a)'],
      ['Теорема Виета (a = 1)', 'x₁ + x₂ = −b,  x₁ · x₂ = c']
    ]) +
    card('9 класс — Прогрессии и функции', [
      ['n-й член арифм. прогрессии', 'aₙ = a₁ + d(n − 1)'],
      ['Сумма арифм. прогрессии', 'Sₙ = (a₁ + aₙ)·n / 2'],
      ['n-й член геом. прогрессии', 'bₙ = b₁ · qⁿ⁻¹'],
      ['Сумма геом. прогрессии', 'Sₙ = b₁(qⁿ − 1) / (q − 1)'],
      ['Бесконечная (|q| < 1)', 'S = b₁ / (1 − q)'],
      ['Вершина параболы', 'x₀ = −b / (2a)']
    ]) +
    card('10 класс — Тригонометрия и логарифмы', [
      ['Синус двойного угла', 'sin 2α = 2 sin α cos α'],
      ['Косинус двойного угла', 'cos 2α = cos²α − sin²α = 2cos²α − 1'],
      ['Синус суммы / разности', 'sin(α ± β) = sin α cos β ± cos α sin β'],
      ['Косинус суммы / разности', 'cos(α ± β) = cos α cos β ∓ sin α sin β'],
      ['Основное лог. тождество', 'a^(logₐb) = b'],
      ['Логарифм произведения', 'logₐ(xy) = logₐx + logₐy'],
      ['Логарифм частного', 'logₐ(x / y) = logₐx − logₐy'],
      ['Логарифм степени', 'logₐ(xᵏ) = k · logₐx'],
      ['Переход к новому основанию', 'logₐb = ln b / ln a']
    ]) +
    card('11 класс — Производная и первообразная', [
      ['Производная степени', '(xⁿ)′ = n · xⁿ⁻¹'],
      ['Производная показательной', '(eˣ)′ = eˣ,  (aˣ)′ = aˣ · ln a'],
      ['Производная логарифма', '(ln x)′ = 1 / x'],
      ['Производные sin и cos', '(sin x)′ = cos x,  (cos x)′ = −sin x'],
      ['Производная тангенса', '(tg x)′ = 1 / cos²x'],
      ['Производная произведения', '(u · v)′ = u′v + uv′'],
      ['Производная частного', '(u / v)′ = (u′v − uv′) / v²'],
      ['Сложная функция', 'f(g(x))′ = f′(g(x)) · g′(x)'],
      ['Уравнение касательной', 'y = f(x₀) + f′(x₀)(x − x₀)'],
      ['Формула Ньютона — Лейбница', '∫ₐᵇ f(x)dx = F(b) − F(a)']
    ]);

  const physHTML =
    card('7 класс — Механика и давление', [
      ['Скорость равномерного движения', 'v = S / t'],
      ['Плотность вещества', 'ρ = m / V'],
      ['Сила тяжести', 'F<sub>тяж</sub> = mg'],
      ['Сила упругости (закон Гука)', 'F<sub>упр</sub> = kx'],
      ['Давление твёрдого тела', 'p = F / S'],
      ['Гидростатическое давление', 'p = ρgh'],
      ['Сила Архимеда', 'F<sub>Арх</sub> = ρ<sub>ж</sub> · g · V<sub>погр</sub>'],
      ['Механическая работа', 'A = F · S'],
      ['Мощность', 'N = A / t = F · v'],
      ['Коэффициент полезного действия', 'η = (A<sub>пол</sub> / A<sub>затр</sub>) · 100%']
    ]) +
    card('8 класс — Теплота и электричество', [
      ['Количество теплоты (нагрев)', 'Q = cmΔT'],
      ['Теплота плавления', 'Q = λm'],
      ['Теплота парообразования', 'Q = Lm'],
      ['Теплота сгорания топлива', 'Q = qm'],
      ['Сила тока и напряжение', 'I = q / t,  U = A / q'],
      ['Закон Ома и сопротивление', 'I = U / R,  R = ρl / S'],
      ['Последовательное соединение', 'I = I₁ = I₂,  U = U₁ + U₂,  R = R₁ + R₂'],
      ['Параллельное соединение', 'U = U₁ = U₂,  I = I₁ + I₂,  1/R = 1/R₁ + 1/R₂'],
      ['Мощность тока', 'P = UI = I²R = U² / R'],
      ['Закон Джоуля — Ленца', 'Q = I²Rt']
    ]) +
    card('9 класс — Кинематика, динамика и волны', [
      ['Скорость при ускорении', 'v = v₀ + at'],
      ['Перемещение при ускорении', 'S = v₀t + at² / 2'],
      ['Перемещение без времени', 'v² − v₀² = 2aS'],
      ['Центростремительное ускорение', 'a<sub>ц</sub> = v² / R = ω²R'],
      ['Второй закон Ньютона', 'F = ma'],
      ['Сила трения скольжения', 'F<sub>тр</sub> = μN'],
      ['Закон всемирного тяготения', 'F = G · m₁m₂ / r²'],
      ['Импульс тела и силы', 'p = mv,  F · Δt = Δp'],
      ['Кинетическая энергия', 'E<sub>к</sub> = mv² / 2'],
      ['Потенциальная энергия', 'E<sub>п</sub> = mgh,  E<sub>п(упр)</sub> = kx² / 2'],
      ['Период маятников', 'T = 2π√(l / g) = 2π√(m / k)'],
      ['Длина волны', 'λ = v · T = v / ν']
    ]) +
    card('10 класс — МКТ, термодинамика и электростатика', [
      ['Уравнение Менделеева — Клапейрона', 'pV = νRT = (m / M)RT'],
      ['Основное уравнение МКТ', 'p = ⅓ m₀n⟨v²⟩ = nkT'],
      ['Энергия молекулы газа', 'E<sub>к</sub> = ³⁄₂ kT'],
      ['Внутренняя энергия газа', 'U = ³⁄₂ νRT'],
      ['Первый закон термодинамики', 'ΔU = Q − A'],
      ['Работа газа (изобарная)', 'A = pΔV'],
      ['КПД теплового двигателя', 'η = (Q₁ − Q₂) / Q₁ = 1 − T₂ / T₁'],
      ['Закон Кулона', 'F = k|q₁q₂| / (εr²)'],
      ['Напряжённость и потенциал', 'E = F / q,  φ = W<sub>п</sub> / q,  U = E · d'],
      ['Электроёмкость конденсатора', 'C = q / U = εε₀S / d'],
      ['Энергия конденсатора', 'W<sub>C</sub> = CU² / 2 = q² / (2C)'],
      ['Закон Ома для полной цепи', 'I = ε / (R + r)']
    ]) +
    card('11 класс — Магнетизм, оптика и кванты', [
      ['Сила Ампера', 'F<sub>А</sub> = IBl · sin α'],
      ['Сила Лоренца', 'F<sub>Л</sub> = qvB · sin α'],
      ['Магнитный поток', 'Φ = BS · cos α'],
      ['Закон электромагнитной индукции', 'ε<sub>i</sub> = −ΔΦ / Δt'],
      ['Энергия магнитного поля катушки', 'W<sub>L</sub> = LI² / 2'],
      ['Формула Томсона (период контура)', 'T = 2π√(LC)'],
      ['Закон преломления света', 'n₁ sin α = n₂ sin β'],
      ['Формула тонкой линзы', '1 / F = 1 / d + 1 / f'],
      ['Энергия фотона', 'E = hν = hc / λ'],
      ['Уравнение Эйнштейна (фотоэффект)', 'hν = A<sub>вых</sub> + mv² / 2'],
      ['Энергия покоя', 'E = mc²'],
      ['Закон радиоактивного распада', 'N = N₀ · 2<sup>−t/T</sup>']
    ]);

  const refBox = document.createElement('div');
  refBox.className = 'ed-float';
  refBox.style.width = '540px';
  refBox.innerHTML = `
    <div class="ed-head"><span>📚 Справочные материалы</span><button class="ed-close">×</button></div>
    <div class="ed-tabs">
      <button class="ed-tab active" data-t="trig">Тригонометрия</button>
      <button class="ed-tab" data-t="alg">Алгебра (7–11 кл.)</button>
      <button class="ed-tab" data-t="phys">Физика (7–11 кл.)</button>
    </div>
    <div class="ed-body">${trigHTML}</div>`;
  document.body.appendChild(refBox);
  makeDrag(refBox, refBox.querySelector('.ed-head'));
  refBox.querySelector('.ed-close').onclick = () => { refBox.style.display = 'none'; };

  const refBody = refBox.querySelector('.ed-body');
  const map = { trig: trigHTML, alg: algHTML, phys: physHTML };
  refBox.querySelectorAll('.ed-tab').forEach(b => {
    b.onclick = () => {
      refBox.querySelectorAll('.ed-tab').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      refBody.innerHTML = map[b.dataset.t];
    };
  });

  const syms = ['±','×','÷','≠','≈','≤','≥','∞','√','∛','π','°','∠','⊥','∥','△','∈','∉','⊂','∪','∩','∅','∑','∫','α','β','γ','δ','ε','θ','λ','μ','ρ','φ','ω','Ω','²','³','ⁿ','→','⇒','⇔','·','…'];
  const symBox = document.createElement('div');
  symBox.className = 'ed-float';
  symBox.style.width = '330px';
  symBox.style.top = '115px';
  symBox.innerHTML = `
    <div class="ed-head"><span>∑ Математические знаки</span><button class="ed-close">×</button></div>
    <div class="ed-body"><div class="ed-syms">${syms.map(s => `<button class="ed-sym">${s}</button>`).join('')}</div></div>`;
  document.body.appendChild(symBox);
  makeDrag(symBox, symBox.querySelector('.ed-head'));
  symBox.querySelector('.ed-close').onclick = () => { symBox.style.display = 'none'; };

  symBox.querySelectorAll('.ed-sym').forEach(b => {
    b.onclick = () => {
      const ch = b.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(ch).catch(() => {});
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
        const s = el.selectionStart || 0, e = el.selectionEnd || 0;
        el.value = el.value.slice(0, s) + ch + el.value.slice(e);
        el.selectionStart = el.selectionEnd = s + ch.length;
      }
      showToast('Скопировано: ' + ch);
    };
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const txt = (btn.textContent || '').trim();
    if (txt.includes('Справочник')) {
      refBox.style.display = refBox.style.display === 'block' ? 'none' : 'block';
    } else if (txt.includes('Знаки')) {
      symBox.style.display = symBox.style.display === 'block' ? 'none' : 'block';
    }
  });

  const ghost = document.createElement('div');
  ghost.style.cssText = 'position:fixed;z-index:10001;pointer-events:none;background:#2563eb;color:#fff;padding:6px 12px;border-radius:8px;font:600 13px system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px rgba(37,99,235,.35);display:none;white-space:nowrap;transform:translate(-50%,-50%)';
  document.body.appendChild(ghost);

  const dropFormulaToBoard = (text, clientX, clientY) => {
    const cv = document.querySelector('canvas');
    if (!cv) return false;
    const r = cv.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return false;

    const tab = typeof getActiveTab === 'function' ? getActiveTab() : (window.state && state.tabs && state.tabs[0]);
    if (!tab || !Array.isArray(tab.objects)) return false;

    const sx = clientX - r.left;
    const sy = clientY - r.top;
    const zoom = (tab.camera && tab.camera.zoom) || 1;
    const camX = (tab.camera && tab.camera.x) || 0;
    const camY = (tab.camera && tab.camera.y) || 0;

    const worldX = (sx - cv.width / 2) / zoom + camX;
    const worldY = (sy - cv.height / 2) / zoom + camY;

    if (typeof pushHistory === 'function') pushHistory(tab);
    const newId = typeof uid === 'function' ? uid('txt') : ('txt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
    tab.objects.push({
      id: newId,
      type: 'text',
      x: worldX,
      y: worldY,
      text: text,
      color: typeof currentColor !== 'undefined' ? currentColor : '#0f172a',
      fontSize: text.length <= 2 ? Math.round(Math.max(160, 120 / zoom)) : Math.round(Math.max(32, 36 / zoom))
    });
    if (typeof selectedId !== 'undefined') selectedId = newId;
    if (typeof render === 'function') render();
    if (typeof scheduleSave === 'function') scheduleSave();
    return true;
  };

  let activeItem = null, startX = 0, startY = 0, dragging = false, formulaText = '';

  document.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('.ed-item, .ed-sym');
    if (!item) return;
    activeItem = item;
    startX = e.clientX;
    startY = e.clientY;
    dragging = false;
    const fmlEl = item.querySelector('.ed-fml') || item;
    formulaText = fmlEl.textContent.replace(/\s+/g, ' ').trim();
  });

  document.addEventListener('pointermove', (e) => {
    if (!activeItem) return;
    if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) > 7) {
      dragging = true;
      ghost.textContent = formulaText;
      ghost.style.display = 'block';
      document.body.style.userSelect = 'none';
    }
    if (dragging) {
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
    }
  });

  const finishDrag = (e) => {
    if (!activeItem) return;
    const wasDragging = dragging;
    const txt = formulaText;
    activeItem = null;
    dragging = false;
    ghost.style.display = 'none';
    document.body.style.userSelect = '';

    if (wasDragging) {
      dropFormulaToBoard(txt, e.clientX, e.clientY);
    } else {
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
      showToast('Скопировано: ' + txt);
    }
  };

  document.addEventListener('pointerup', finishDrag);
  document.addEventListener('pointercancel', finishDrag);
})();
