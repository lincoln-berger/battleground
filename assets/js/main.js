(() => {
  const MEDIA = 'assets/media';

  // [id, imagine overview | null, imagine harta | null]
  // Ordinea conteaza: indexul + 1 = valoarea din gridul de hotspot-uri (hotspots.js)
  const ELEMENTS = [
    ['adventurers_tower', 'adventurers_tower', 'adventurers_tower'],
    ['duellers_tower',    'duellers_tower',    'duellers_tower'],
    ['soldiers_tower',    'soldiers_tower',    'soldiers_tower'],
    ['workers_tower',     'workers_tower',     'workers_tower'],
    ['gate',              'gate',              'gate'],
    ['flag',              'flag',              'flag'],
    ['buildings',         'buildings',         'buildings'],
    ['walls_south',       'walls',             'walls_south'],
    ['walls_north',       null,                'walls_north'],
    ['walls_east',        null,                'walls_east'],
    ['walls_west',        null,                'walls_west'],
    ['inner',             null,                'inner'],
    ['outer_west',        null,                'outer_west'],
    ['outer_south',       null,                'outer_south'],
    ['outer_east',        null,                'outer_east'],
  ];
  const IDS = ELEMENTS.map(e => e[0]);

  // Textul din eticheta: titlu + randuri
  const SECTOR = ['Starting point for attackers.', 'Good visibility.', 'No changes to attack and defend values.'];
  const WALL   = ['Good visibility.', 'Bonus to attack and defend values.'];
  const TOWER  = who => ['Good visibility.', `Additional bonus to attack and defend values for ${who}.`];
  const INFO = {
    outer_west:  {title: 'Ground',  lines: SECTOR},
    outer_south: {title: 'Ground', lines: SECTOR},
    outer_east:  {title: 'Ground',  lines: SECTOR},
    ground:      {title: 'Ground', lines: ['Good visibility.', 'No changes to attack and defend values.']},  // exteriorul necolorat
    inner:       {title: 'Ground', lines: ['Reduced visibility.', 'No changes to attack and defend values.']}, // interiorul albastru
    walls_west:  {title: 'Walls',  lines: WALL},
    walls_south: {title: 'Walls', lines: WALL},
    walls_east:  {title: 'Walls',  lines: WALL},
    walls_north: {title: 'Walls', lines: WALL},
    adventurers_tower: {title: "Adventurer's Tower", lines: TOWER('adventurers')},
    duellers_tower:    {title: "Dueller's Tower",    lines: TOWER('duellers')},
    workers_tower:     {title: "Worker's Tower",     lines: TOWER('workers')},
    soldiers_tower:    {title: "Soldier's Tower",    lines: TOWER('soldiers')},
    gate:      {title: 'Gate',      lines: WALL},
    flag:      {title: 'Flag',      lines: ['Reduced visibility.', 'Penalty to attack and defend values.']},
    buildings: {title: 'Buildings', lines: ['Reduced visibility.', 'Bonus to attack and defend values.']},
  };

  // directia afisata in eticheta: doar pe harta, din zonele North/East/South/West (overview nu are puncte cardinale)
  const DIRS = ['North', 'East', 'South', 'West'];

  const kinds = ['overview', 'map'];
  const stage = {}, layer = {}, grid = {};
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  for (const k of kinds) {
    stage[k] = document.getElementById(k);
    layer[k] = {};
    const files = [['empty', 'empty']];
    if (k === 'map') files.push(['walls_all', 'walls']);   // toate zidurile (la hover pe zidul din overview)
    for (const [id, ov, mp] of ELEMENTS) {
      const f = k === 'overview' ? ov : mp;
      if (f) files.push([id, f]);
    }
    for (const [id, f] of files) {
      const im = new Image();
      im.src = `${MEDIA}/${k}/${f}.webp`; im.alt = ''; im.decoding = 'async';
      if (id === 'empty') im.className = 'base';
      stage[k].appendChild(im);
      layer[k][id] = im;
    }
    const H = window.HOTSPOTS[k];
    grid[k] = {w: H.w, h: H.h, a: decode(H.grid), z: H.zones ? decode(H.zones) : null};
  }

  let current = null, currentFrom = null, pinned = null;
  // Zidul din overview e doar cel de sud, dar pe harta se evidentiaza toate zidurile
  const keyFor = (k, id, from) => (k === 'map' && id === 'walls_south' && from === 'overview') ? 'walls_all' : id;
  function show(id, from = null) {
    if (id === current && from === currentFrom) return;
    for (const k of kinds) {
      const old = current && keyFor(k, current, currentFrom);
      if (old && layer[k][old]) layer[k][old].classList.remove('show');
      const nw = id && keyFor(k, id, from);
      if (nw && layer[k][nw]) layer[k][nw].classList.add('show');
    }
    current = id; currentFrom = from;
  }
  // element sub cursor; pe harta, zona fara nimic = 'ground' (exteriorul necolorat)
  function hit(k, e) {
    const r = stage[k].getBoundingClientRect(), g = grid[k];
    const x = Math.floor((e.clientX - r.left) / r.width * g.w);
    const y = Math.floor((e.clientY - r.top) / r.height * g.h);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
    const v = g.a[y * g.w + x];
    if (v) return IDS[v - 1];
    return k === 'map' ? 'ground' : null;
  }

  function dirAt(k, e, id) {
    if (k !== 'map') return null;
    const r = stage[k].getBoundingClientRect(), g = grid[k];
    const x = Math.floor((e.clientX - r.left) / r.width * g.w);
    const y = Math.floor((e.clientY - r.top) / r.height * g.h);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
    const v = g.z[y * g.w + x];
    return v ? DIRS[v - 1] : null;
  }

  // mini-busola: varful directiei active e aprins, restul estompate
  const ARROWS = {North: '10,1 13.5,8.5 6.5,8.5', East: '19,10 11.5,13.5 11.5,6.5',
                  South: '10,19 6.5,11.5 13.5,11.5', West: '1,10 8.5,6.5 8.5,13.5'};
  function compass(dir) {
    const NS = 'http://www.w3.org/2000/svg';
    const wrap = document.createElement('span'); wrap.className = 'tip-dir';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('aria-hidden', 'true');
    for (const [name, pts] of Object.entries(ARROWS)) {
      const poly = document.createElementNS(NS, 'polygon');
      poly.setAttribute('points', pts);
      poly.setAttribute('class', name === dir ? 'on' : '');
      svg.appendChild(poly);
    }
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('cx', 10); dot.setAttribute('cy', 10); dot.setAttribute('r', 1.6);
    svg.appendChild(dot);
    const label = document.createElement('span'); label.textContent = dir;
    wrap.append(svg, label);
    return wrap;
  }

  const tip = document.getElementById('tip');
  // coloreaza cuvintele-cheie: verde = avantaj, rosu = dezavantaj
  const GOOD = /^(good|bonus)$/i, BAD = /^(reduced|penalty)$/i;
  function fill(el, text) {
    for (const part of text.split(/\b(good|bonus|reduced|penalty)\b/i)) {
      if (GOOD.test(part) || BAD.test(part)) {
        const sp = document.createElement('span');
        sp.className = GOOD.test(part) ? 'pos' : 'neg';
        sp.textContent = part; el.appendChild(sp);
      } else if (part) el.appendChild(document.createTextNode(part));
    }
  }
  function tipShow(id, dir, x, y) {
    const info = id && INFO[id];
    if (!info) { tip.classList.remove('on'); return; }
    tip.replaceChildren();
    const head = document.createElement('div'); head.className = 'tip-head';
    const t = document.createElement('span'); t.className = 'tip-title'; t.textContent = info.title;
    head.appendChild(t);
    if (dir) head.appendChild(compass(dir));
    tip.appendChild(head);
    for (const l of info.lines) { const d = document.createElement('div'); fill(d, l); tip.appendChild(d); }
    const w = tip.offsetWidth, h = tip.offsetHeight, m = 6;
    let left = x + 14, top = y + 20;
    if (left + w > innerWidth - m) left = x - w - 14;   // nu iese pe dreapta
    if (top + h > innerHeight - m) top = y - h - 14;    // nu iese jos
    tip.style.transform = `translate(${Math.max(m, left)}px, ${Math.max(m, top)}px)`;
    tip.classList.add('on');
  }

  // Buton "Show / Hide sector labels": afiseaza overlay-ul cu etichetele sectoarelor peste harta
  const labels = document.getElementById('sector-labels');
  const toggle = document.getElementById('sector-toggle');
  toggle.addEventListener('click', () => {
    const on = labels.classList.toggle('on');
    toggle.setAttribute('aria-pressed', on);
    toggle.textContent = on ? 'Hide sector labels' : 'Show sector labels';
  });

  for (const k of kinds) {
    const el = stage[k];
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const id = hit(k, e);
      el.classList.toggle('hot', !!id && id !== 'ground');
      show(id, k); tipShow(id, dirAt(k, e, id), e.clientX, e.clientY);
    });
    el.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') { show(null); tipShow(null); }
    });
    // tap pe ecran tactil: selecteaza; tap pe acelasi element sau pe gol deselecteaza
    el.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') return;
      const id = hit(k, e);
      pinned = (id && id !== pinned) ? id : null;
      show(pinned, k); tipShow(pinned, pinned && dirAt(k, e, pinned), e.clientX, e.clientY - 28);
    });
  }
})();
