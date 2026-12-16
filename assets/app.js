// ============================================================
// KUMMENTO · motor de cuestionarios interactivos
// Flujo: preguntas → datos de contacto (nombre, correo, WhatsApp) → resultado.
// ============================================================
(function () {
  const CFG = window.KM_CONFIG || {};
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d = 0) => Number(n).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });

  function header(mount) {
    mount.innerHTML = `
      <header class="top">
        <a class="marca" href="./"><img src="assets/icono.png" alt=""><span>KUMMENTO</span></a>
        <span class="spacer"></span>
        <a class="volver" href="./">← Herramientas</a>
      </header>`;
  }

  // ---------- validación ----------
  const okEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const cleanPhone = (v) => { let d = v.replace(/\D/g, ''); if (d.length > 10 && d.startsWith('52')) d = d.slice(2); if (d.length > 10 && d.startsWith('1')) d = d.slice(1); return d; };

  // ---------- envío del contacto ----------
  function saveLead(lead) {
    try {
      const all = JSON.parse(localStorage.getItem('km.leads') || '[]');
      all.push(lead); localStorage.setItem('km.leads', JSON.stringify(all.slice(-50)));
    } catch { /* almacenamiento bloqueado */ }
    if (CFG.SHEET_URL) {
      // text/plain evita la verificación previa (CORS) de Google Apps Script
      fetch(CFG.SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(lead) }).catch(() => {});
    }
  }

  function waLink(text) {
    if (!CFG.WHATSAPP) return '';
    return `https://wa.me/${CFG.WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  }

  /**
   * Crea un asistente paso a paso.
   * @param {object} o
   * @param {string} o.tool       Clave de la herramienta (va en el contacto)
   * @param {string} o.toolName   Nombre visible
   * @param {Array}  o.steps      Preguntas: {id, title, help, type:'single'|'multi'|'fields', options|fields, when?}
   * @param {Function} o.result   (answers) => {title, subtitle, html, summary:[...], promo:{title,text,cta}, priority}
   */
  function wizard(o) {
    header(document.getElementById('header'));
    const root = document.getElementById('app');
    const answers = {};
    let i = 0;
    const visible = () => o.steps.filter((s) => !s.when || s.when(answers));
    const alInicio = () => { const y = root.getBoundingClientRect().top + window.scrollY - 80; if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); };

    function render() {
      const steps = visible();
      if (i >= steps.length) return renderGate();
      const s = steps[i];
      const total = steps.length + 1;
      let body = '';
      if (s.type === 'single' || s.type === 'multi') {
        const val = answers[s.id];
        const conImg = s.options.some((op) => op.img);
        body = `<div class="options${conImg ? ' imgs' : ''}" role="${s.type === 'single' ? 'radiogroup' : 'group'}">${s.options.map((op) => {
          const on = s.type === 'multi' ? (val || []).includes(op.value) : val === op.value;
          if (op.img) return `<button type="button" class="opt img" data-v="${esc(op.value)}" aria-pressed="${on}"><img src="${esc(op.img)}" alt="" loading="lazy"><span class="cap"><b>${esc(op.label)}</b>${op.desc ? `<small>${esc(op.desc)}</small>` : ''}</span></button>`;
          return `<button type="button" class="opt" data-v="${esc(op.value)}" aria-pressed="${on}">${op.icon ? `<span class="ico" aria-hidden="true">${op.icon}</span>` : ''}<span><b>${esc(op.label)}</b>${op.desc ? `<small>${esc(op.desc)}</small>` : ''}</span></button>`;
        }).join('')}</div>`;
      } else if (s.type === 'fields') {
        const fields = typeof s.fields === 'function' ? s.fields(answers) : s.fields;
        const val = answers[s.id] || {};
        body = `<div class="fields">${fields.map((f) => `
          <div class="field"><label for="f-${f.id}">${esc(f.label)}</label>
            ${f.type === 'select'
              ? `<select id="f-${f.id}" data-f="${f.id}">${f.options.map((op) => `<option value="${esc(op.value)}" ${val[f.id] === op.value ? 'selected' : ''}>${esc(op.label)}</option>`).join('')}</select>`
              : `<div class="unit" data-unit="${esc(f.unit || '')}"><input id="f-${f.id}" data-f="${f.id}" type="number" inputmode="decimal" min="0" step="any" placeholder="${esc(f.placeholder || '0')}" value="${val[f.id] ?? ''}"></div>`}
            ${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div>`).join('')}</div>`;
      }
      root.innerHTML = `
        <section class="question fade">
          <div class="step-count">PASO ${i + 1} DE ${total}</div>
          <div class="progress"><i style="width:${(i / total) * 100}%"></i></div>
          <h2>${esc(s.title)}</h2>
          ${s.help ? `<p class="help">${esc(s.help)}</p>` : ''}
          ${body}
          <div class="error" id="err" role="alert"></div>
          <div class="nav">
            ${i > 0 ? '<button type="button" class="btn ghost" id="back">← Atrás</button>' : ''}
            <span class="spacer"></span>
            <button type="button" class="btn" id="next">${s.type === 'single' ? 'Siguiente' : 'Continuar'} →</button>
          </div>
        </section>`;

      root.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
        const v = b.dataset.v;
        if (s.type === 'single') {
          answers[s.id] = v;
          root.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          setTimeout(next, 180);
        } else {
          const set = new Set(answers[s.id] || []);
          set.has(v) ? set.delete(v) : set.add(v);
          answers[s.id] = [...set];
          b.setAttribute('aria-pressed', String(set.has(v)));
        }
      }));
      root.querySelector('#back')?.addEventListener('click', () => { i--; render(); });
      root.querySelector('#next').addEventListener('click', next);
      root.querySelector('.opt, input, select')?.focus({ preventScroll: true });

      function next() {
        const err = root.querySelector('#err');
        if (s.type === 'fields') {
          const v = {};
          root.querySelectorAll('[data-f]').forEach((el) => { v[el.dataset.f] = el.tagName === 'SELECT' ? el.value : (el.value === '' ? '' : Number(el.value)); });
          answers[s.id] = v;
          const msg = s.validate ? s.validate(v, answers) : '';
          if (msg) { err.textContent = msg; return; }
        } else if (s.type === 'single' && !answers[s.id]) { err.textContent = 'Elige una opción para seguir.'; return; }
        else if (s.type === 'multi' && !(answers[s.id] || []).length) { err.textContent = 'Elige al menos una opción.'; return; }
        i++; render(); alInicio();
      }
    }

    function renderGate() {
      const total = visible().length + 1;
      root.innerHTML = `
        <section class="fade">
          <div class="step-count">PASO ${total} DE ${total}</div>
          <div class="progress"><i style="width:96%"></i></div>
          <form class="gate" id="gate" novalidate>
            <div class="ready"><span aria-hidden="true">✓</span><span><b>Tu resultado está listo.</b> ¿A dónde te lo mandamos? Así un asesor puede darle seguimiento a tu proyecto.</span></div>
            <div class="fields">
              <div class="field"><label for="nombre">Nombre</label><input id="nombre" type="text" autocomplete="name" required></div>
              <div class="grid-2">
                <div class="field"><label for="email">Correo electrónico</label><input id="email" type="email" autocomplete="email" inputmode="email" required></div>
                <div class="field"><label for="tel">WhatsApp (10 dígitos)</label><input id="tel" type="tel" autocomplete="tel" inputmode="tel" placeholder="442 000 0000" required></div>
              </div>
              <div class="field"><label for="ciudad">Ciudad <span class="small">(opcional)</span></label><input id="ciudad" type="text" autocomplete="address-level2"></div>
              <label class="check"><input type="checkbox" id="acepto"> <span>Acepto el <a href="privacidad.html" target="_blank" rel="noopener">aviso de privacidad</a> y que KUMMENTO me contacte por correo o WhatsApp sobre este proyecto.</span></label>
            </div>
            <div class="error" id="err" role="alert"></div>
            <div class="nav">
              <button type="button" class="btn ghost" id="back">← Atrás</button>
              <span class="spacer"></span>
              <button type="submit" class="btn">Ver mi resultado →</button>
            </div>
          </form>
        </section>`;
      root.querySelector('#back').addEventListener('click', () => { i = visible().length - 1; render(); });
      root.querySelector('#nombre').focus();
      root.querySelector('#gate').addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = root.querySelector('#nombre').value.trim();
        const email = root.querySelector('#email').value.trim();
        const tel = cleanPhone(root.querySelector('#tel').value);
        const ciudad = root.querySelector('#ciudad').value.trim();
        const err = root.querySelector('#err');
        if (nombre.length < 2) return (err.textContent = 'Escribe tu nombre.');
        if (!okEmail(email)) return (err.textContent = 'Revisa tu correo electrónico.');
        if (tel.length !== 10) return (err.textContent = 'Tu WhatsApp debe tener 10 dígitos.');
        if (!root.querySelector('#acepto').checked) return (err.textContent = 'Para continuar, acepta el aviso de privacidad.');
        const r = o.result(answers);
        const lead = {
          fecha: new Date().toISOString(), herramienta: o.toolName, nombre, email, telefono: tel, ciudad,
          prioridad: r.priority || '', resultado: r.title, resumen: (r.summary || []).join(' | '),
          respuestas: JSON.stringify(answers), pagina: location.href,
        };
        saveLead(lead);
        renderResult(r, lead);
      });
    }

    function renderResult(r, lead) {
      const msg = (interes) => [`Hola KUMMENTO, soy ${lead.nombre}. Usé la herramienta "${o.toolName}".`, `Resultado: ${r.title}`, ...(r.summary || []).map((s) => `• ${s}`), interes ? `Me interesa: ${interes}` : ''].filter(Boolean).join('\n');
      // Varios botones de WhatsApp (ej. "aplicación" o "solo material"); si no, uno con la promoción
      const ctas = r.ctas || [{ label: r.promo?.cta || 'Enviar a WhatsApp', interes: r.promo?.title }];
      const wa = CFG.WHATSAPP ? ctas.map((c) => `<a class="btn wa" href="${waLink(msg(c.interes))}" target="_blank" rel="noopener">${esc(c.label)} →</a>`).join('') : '';
      root.innerHTML = `
        <section class="fade">
          <div class="print-only"><img src="assets/logo.png" alt="KUMMENTO" style="width:120px;margin-bottom:12px"></div>
          <div class="result-head">
            <div class="eyebrow">Tu resultado · ${esc(o.toolName)}</div>
            <h2>${esc(r.title)}</h2>
            ${r.subtitle ? `<p class="lead" style="margin:0">${r.subtitle}</p>` : ''}
          </div>
          ${r.html}
          ${r.promo ? `
          <div class="promo">
            <div class="eyebrow">Promoción para ti</div>
            <h3>${esc(r.promo.title)}</h3>
            <p style="margin:.2em 0 .6em">${r.promo.text}</p>
            <p class="small" style="margin:0">${esc(CFG.VIGENCIA || '')}</p>
          </div>` : ''}
          <div class="actions">
            ${wa}
            <button type="button" class="btn ghost" id="pdf">Descargar en PDF</button>
            <button type="button" class="btn ghost" id="otra">Empezar de nuevo</button>
          </div>
          <p class="small" style="margin-top:16px">Resultado orientativo: no sustituye la visita técnica. Preparado para ${esc(lead.nombre)} el ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
        </section>`;
      root.querySelector('#pdf').addEventListener('click', () => window.print());
      root.querySelector('#otra').addEventListener('click', () => { Object.keys(answers).forEach((k) => delete answers[k]); i = 0; render(); });
      alInicio();
    }

    render();
  }

  window.KM = { wizard, esc, fmt, header };
})();
