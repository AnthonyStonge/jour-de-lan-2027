(function () {
  const CATEGORIES = [
    { name: 'Entrée', emoji: '🥗' },
    { name: 'Plat principal', emoji: '🍲' },
    { name: 'Breuvages', emoji: '🥂' },
    { name: 'Dessert', emoji: '🍰' },
    { name: 'Grignotines, autres', emoji: '🥨' },
    { name: 'Autres', emoji: '🍽️' },
  ];
  const catEmoji = (c) => (CATEGORIES.find((x) => x.name === c) || { emoji: '🍽️' }).emoji;

  const $ = (s) => document.querySelector(s);
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'invite';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let entries = [];
  let filter = 'all';
  let editingId = null;
  let isNewPerson = false; // confirmed: not one of the guests who already have this name
  let status = 'yes';
  let count = 2;

  // ---------- Countdown ----------
  const target = new Date(2027, 0, 1, 0, 0, 0);
  function tick() {
    let d = Math.max(0, target - new Date());
    const days = Math.floor(d / 864e5); d -= days * 864e5;
    const h = Math.floor(d / 36e5); d -= h * 36e5;
    const m = Math.floor(d / 6e4); d -= m * 6e4;
    const s = Math.floor(d / 1e3);
    $('#cd-d').textContent = days; $('#cd-h').textContent = h; $('#cd-m').textContent = m; $('#cd-s').textContent = s;
    if (target - new Date() <= 0) $('#countdown').innerHTML = '<div class="happy">🎆 Bonne année 2027! 🎆</div>';
  }
  tick(); setInterval(tick, 1000);

  // ---------- Render ----------
  function render() {
    const yes = entries.filter((e) => e.status === 'yes');
    const dishes = entries.flatMap((e) => (e.dishes || []).filter((d) => d.item || d.category).map((d) => ({ ...d, who: e.name })));
    $('#st-people').textContent = yes.reduce((n, e) => n + (Number(e.count) || 0), 0);
    $('#st-yes').textContent = yes.length;
    $('#st-pending').textContent = entries.filter((e) => e.status === 'pending').length;
    $('#st-dishes').textContent = dishes.length;

    const max = Math.max(1, ...CATEGORIES.map((c) => dishes.filter((d) => d.category === c.name).length));
    $('#menu').innerHTML = CATEGORIES.map((c) => {
      const list = dishes.filter((d) => d.category === c.name);
      return `<div class="menu-col">
        <div class="menu-head"><span class="menu-emoji">${c.emoji}</span><h3>${esc(c.name)}</h3><span class="badge ${list.length ? '' : 'badge-empty'}">${list.length}</span></div>
        <div class="bar"><i style="width:${(list.length / max) * 100}%"></i></div>
        <ul>${list.length ? list.map((d) => `<li><b>${esc(d.item || '(à préciser)')}</b><span>${esc(d.who)}${d.portions ? ' · ' + esc(d.portions) : ''}</span></li>`).join('') : '<li class="empty">Personne encore… à vous de jouer!</li>'}</ul>
      </div>`;
    }).join('');

    const q = norm($('#search').value);
    const order = { yes: 0, pending: 1, no: 2 };
    const shown = entries
      .filter((e) => filter === 'all' || e.status === filter)
      .filter((e) => !q || norm(e.name).includes(q))
      .sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name, 'fr'));

    const label = { yes: 'Présent', no: 'Absent', pending: 'En attente' };
    $('#guests').innerHTML = shown.length ? shown.map((e) => `
      <article class="guest g-${e.status}">
        <div class="avatar">${esc(e.name.charAt(0).toUpperCase())}</div>
        <div class="g-body">
          <div class="g-top"><h3>${esc(e.name)}</h3><span class="pill p-${e.status}">${label[e.status]}${e.status === 'yes' ? ' · ' + e.count + ' pers.' : ''}</span></div>
          ${(e.dishes || []).length ? `<div class="chips">${e.dishes.map((d) => `<span class="chip">${catEmoji(d.category)} ${esc(d.item || d.category)}</span>`).join('')}</div>` : ''}
          ${e.note ? `<p class="g-note">“${esc(e.note)}”</p>` : ''}
        </div>
        <button class="btn btn-small ${e.status === 'pending' ? 'btn-gold' : ''}" data-edit="${esc(e.id)}">${e.status === 'pending' ? 'Répondre' : 'Modifier'}</button>
      </article>`).join('') : '<p class="muted center">Aucun invité ne correspond.</p>';

    $('#names').innerHTML = [...new Set(entries.map((e) => e.name))].map((n) => `<option value="${esc(n)}">`).join('');
  }

  // ---------- Form ----------
  const dlg = $('#dlg');

  function setStatus(v) {
    status = v;
    document.querySelectorAll('#f-status button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    $('#count-wrap').hidden = v !== 'yes';
    $('#dishes-wrap').hidden = v !== 'yes';
  }
  function setCount(n) { count = Math.min(30, Math.max(1, n)); $('#f-count').textContent = count; }

  function addDish(d = {}) {
    const row = $('#dish-tpl').content.firstElementChild.cloneNode(true);
    const sel = row.querySelector('.d-cat');
    sel.innerHTML = '<option value="">Catégorie…</option>' + CATEGORIES.map((c) => `<option>${esc(c.name)}</option>`).join('');
    sel.value = d.category || '';
    row.querySelector('.d-item').value = d.item || '';
    row.querySelector('.d-portions').value = d.portions || '';
    row.querySelector('.d-remove').onclick = () => row.remove();
    $('#dishes').appendChild(row);
  }

  function fill(e) {
    editingId = e ? e.id : null;
    isNewPerson = false;
    $('#same-name').hidden = true;
    $('#form-title').textContent = e && e.status !== 'pending' ? 'Modifier la réponse' : 'Ma réponse';
    $('#f-name').value = e ? e.name : '';
    $('#f-note').value = e ? e.note || '' : '';
    setStatus(e && e.status === 'no' ? 'no' : 'yes');
    setCount(e && e.count ? e.count : 2);
    $('#dishes').innerHTML = '';
    (e && e.dishes && e.dishes.length ? e.dishes : [{}]).forEach(addDish);
    $('#delete').hidden = !e;
    $('#form-error').textContent = '';
    $('#name-hint').textContent = e ? 'Vous modifiez la réponse de ' + e.name + '.' : '';
  }

  function open(e) { fill(e || null); dlg.showModal(); if (!e) $('#f-name').focus(); }

  // Two guests can share a name, so a typed name never switches entries by itself: the person picks.
  const sameName = (list, name) => list.filter((x) => x.id !== editingId && norm(x.name) === norm(name));
  const describe = (e) => [e.name, e.status === 'yes' ? e.count + ' pers.' : e.status === 'no' ? 'absent' : 'en attente', ...(e.dishes || []).map((d) => d.item).filter(Boolean)].join(' · ');

  function showSameName(matches) {
    $('#same-name').hidden = !matches.length;
    $('#same-name-list').innerHTML = matches.map((e) => `<button type="button" class="btn btn-small" data-pick="${esc(e.id)}">C'est moi : ${esc(describe(e))}</button>`).join('')
      + '<button type="button" class="btn btn-small" data-pick="">Non, je suis une autre personne</button>';
  }

  $('#f-name').addEventListener('change', () => {
    const name = $('#f-name').value.trim();
    const current = entries.find((x) => x.id === editingId);
    const matches = name ? sameName(entries, name) : [];
    isNewPerson = false;
    if (current) {
      const renamed = norm(current.name) !== norm(name);
      $('#name-hint').textContent = !name || !renamed ? 'Vous modifiez la réponse de ' + current.name + '.'
        : 'Le nom « ' + current.name + ' » sera changé pour « ' + name + ' ».' + (matches.length ? ' Une autre personne porte déjà ce nom; ajoutez une initiale si vous voulez les distinguer.' : '');
    } else {
      $('#name-hint').textContent = '';
      showSameName(matches);
    }
  });

  $('#same-name').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pick]');
    if (!b) return;
    $('#form-error').textContent = '';
    if (b.dataset.pick) return fill(entries.find((e) => e.id === b.dataset.pick));
    isNewPerson = true;
    $('#same-name').hidden = true;
    $('#name-hint').textContent = 'Une nouvelle réponse sera créée. Ajoutez une initiale à votre nom pour vous distinguer.';
  });

  document.querySelectorAll('#f-status button').forEach((b) => (b.onclick = () => setStatus(b.dataset.v)));
  $('#minus').onclick = () => setCount(count - 1);
  $('#plus').onclick = () => setCount(count + 1);
  $('#add-dish').onclick = () => addDish();
  $('#cta').onclick = $('#fab').onclick = () => open();
  new IntersectionObserver(([e]) => $('#fab').classList.toggle('show', !e.isIntersecting)).observe($('#cta'));
  $('#close').onclick = $('#cancel').onclick = () => dlg.close();
  $('#guests').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-edit]');
    if (b) open(entries.find((e) => e.id === b.dataset.edit));
  });

  function busy(on, text) {
    $('#submit').disabled = $('#delete').disabled = on;
    $('#submit').textContent = on ? text : 'Enregistrer';
  }

  $('#form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const name = $('#f-name').value.trim().replace(/\s+/g, ' ');
    if (!name) { $('#form-error').textContent = 'Inscrivez votre nom.'; return $('#f-name').focus(); }
    const dishes = status === 'yes'
      ? [...document.querySelectorAll('.dish-row')].map((r) => ({
          category: r.querySelector('.d-cat').value,
          item: r.querySelector('.d-item').value.trim(),
          portions: r.querySelector('.d-portions').value.trim(),
        })).filter((d) => d.item || d.category)
      : [];
    if (dishes.some((d) => d.item && !d.category)) { $('#form-error').textContent = 'Choisissez une catégorie pour chaque plat.'; return; }

    const entry = { name, status, count: status === 'yes' ? count : 0, note: $('#f-note').value.trim(), dishes, updatedAt: new Date().toISOString() };
    const prevId = editingId;
    const confirmedNew = isNewPerson;
    busy(true, 'Enregistrement…');
    try {
      const data = await Store.save((d) => {
        const idx = prevId ? d.entries.findIndex((x) => x.id === prevId) : -1;
        const matches = idx < 0 && !confirmedNew ? sameName(d.entries, name) : [];
        if (matches.length) {
          entries = d.entries;
          editingId = null;
          showSameName(matches);
          throw new Error('Ce nom est déjà inscrit. Dites-nous si c\'est vous (sous le nom), puis enregistrez.');
        }
        if (idx >= 0) d.entries[idx] = { ...d.entries[idx], ...entry };
        else {
          let id = slug(name), n = 2;
          while (d.entries.some((x) => x.id === id)) id = slug(name) + '-' + n++;
          d.entries.push({ id, ...entry });
        }
      }, `Réponse de ${name}`);
      entries = data.entries;
      render();
      dlg.close();
      toast(status === 'yes' ? `Merci ${name}! À bientôt 🎉` : `Merci ${name}, on va s'ennuyer de vous! 💛`);
      if (status === 'yes') confetti();
    } catch (err) {
      $('#form-error').textContent = err.message;
    } finally { busy(false); }
  });

  $('#delete').onclick = async () => {
    const e = entries.find((x) => x.id === editingId);
    if (!e || !confirm(`Supprimer complètement « ${e.name} » de la liste?`)) return;
    busy(true, 'Suppression…');
    try {
      const data = await Store.save((d) => { d.entries = d.entries.filter((x) => x.id !== e.id); }, `Retrait de ${e.name}`);
      entries = data.entries; render(); dlg.close(); toast(`${e.name} a été retiré de la liste.`);
    } catch (err) { $('#form-error').textContent = err.message; } finally { busy(false); }
  };

  // ---------- Filters ----------
  $('#tabs').addEventListener('click', (ev) => {
    const t = ev.target.closest('.tab'); if (!t) return;
    filter = t.dataset.filter;
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
    render();
  });
  $('#search').addEventListener('input', render);

  // ---------- Toast & confetti ----------
  let toastTimer;
  function toast(msg, isError) {
    const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!isError); t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 4000);
  }

  const cv = $('#sparkles'), ctx = cv.getContext('2d');
  let parts = [];
  const resize = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
  addEventListener('resize', resize); resize();
  const COLORS = ['#c9a45c', '#e6c98a', '#a8843f', '#f3e3bd'];
  function confetti() {
    for (let i = 0; i < 90; i++) parts.push({ x: 0.5 + (Math.random() - 0.5) * 0.3, y: 0.35, vx: (Math.random() - 0.5) * 0.02, vy: -Math.random() * 0.02 - 0.005, r: Math.random() * 4 + 2, c: COLORS[i % COLORS.length], rot: Math.random() * 6, life: 1, kind: 'conf' });
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const W = cv.width, H = cv.height;
    parts = parts.filter((p) => {
      if (p.kind === 'star') {
        if (!reduce) { p.y -= p.s; if (p.y < 0) p.y = 1; }
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 700 + p.tw);
        ctx.fillStyle = '#ffe7a8';
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * devicePixelRatio, 0, 7); ctx.fill();
        return true;
      }
      p.x += p.vx; p.y += p.vy; p.vy += 0.0006; p.rot += 0.1; p.life -= 0.006;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.save(); ctx.translate(p.x * W, p.y * H); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      ctx.fillRect(-p.r * devicePixelRatio, -p.r * devicePixelRatio / 2, p.r * 2 * devicePixelRatio, p.r * devicePixelRatio); ctx.restore();
      return p.life > 0 && p.y < 1.1;
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- Load ----------
  async function load() {
    try { entries = (await Store.load()).entries || []; render(); }
    catch (err) { $('#guests').innerHTML = `<p class="error">${esc(err.message)}</p>`; }
  }
  load();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !dlg.open) load(); });
  if (!Store.canSave()) console.warn("Mode lecture seule : aucun jeton configuré (voir set-token.ps1).");
})();
