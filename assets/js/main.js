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
  const SECTOR = ['Starting point for attackers.', 'Good visibility.', 'No changes to aiming or dodging.'];
  const WALL   = ['Good visibility.', 'Bonus to aiming and dodging.'];
  const TOWER  = who => ['Good visibility.', `Additional bonus to aiming and dodging for ${who}.`];
  const INFO = {
    outer_west:  {title: 'West Sectors',  lines: SECTOR},
    outer_south: {title: 'South Sectors', lines: SECTOR},
    outer_east:  {title: 'East Sectors',  lines: SECTOR},
    ground:      {title: 'Ground', lines: ['Good visibility.', 'No changes to aiming or dodging.']},  // exteriorul necolorat
    inner:       {title: 'Ground', lines: ['Reduced visibility.', 'No changes to aiming or dodging.']}, // interiorul albastru
    walls_west:  {title: 'West Walls',  lines: WALL},
    walls_south: {title: 'South Walls', lines: WALL},
    walls_east:  {title: 'East Walls',  lines: WALL},
    walls_north: {title: 'North Walls', lines: WALL},
    adventurers_tower: {title: "Adventurer's Tower", lines: TOWER('adventurers')},
    duellers_tower:    {title: "Dueller's Tower",    lines: TOWER('duellers')},
    workers_tower:     {title: "Worker's Tower",     lines: TOWER('workers')},
    soldiers_tower:    {title: "Soldier's Tower",    lines: TOWER('soldiers')},
    gate:      {title: 'Gate',      lines: WALL},
    flag:      {title: 'Flag',      lines: ['Reduced visibility.', 'Penalty to aiming and dodging.']},
    buildings: {title: 'Buildings', lines: ['Reduced visibility.', 'Bonus to aiming and dodging.']},
  };

  const kinds = ['overview', 'map'];
  const stage = {}, layer = {}, grid = {};
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  for (const k of kinds) {
    stage[k] = document.getElementById(k);
    layer[k] = {};
    const files = [['empty', 'empty']];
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
    grid[k] = {w: H.w, h: H.h, a: decode(H.grid)};
  }

  let current = null, pinned = null;
  function show(id) {
    if (id === current) return;
    for (const k of kinds) {
      if (current && layer[k][current]) layer[k][current].classList.remove('show');
      if (id && layer[k][id]) layer[k][id].classList.add('show');
    }
    current = id;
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
  function tipShow(id, x, y) {
    const info = id && INFO[id];
    if (!info) { tip.classList.remove('on'); return; }
    tip.replaceChildren();
    const t = document.createElement('div'); t.className = 'tip-title'; t.textContent = info.title;
    tip.appendChild(t);
    for (const l of info.lines) { const d = document.createElement('div'); fill(d, l); tip.appendChild(d); }
    const w = tip.offsetWidth, h = tip.offsetHeight, m = 6;
    let left = x + 14, top = y + 20;
    if (left + w > innerWidth - m) left = x - w - 14;   // nu iese pe dreapta
    if (top + h > innerHeight - m) top = y - h - 14;    // nu iese jos
    tip.style.transform = `translate(${Math.max(m, left)}px, ${Math.max(m, top)}px)`;
    tip.classList.add('on');
  }

  for (const k of kinds) {
    const el = stage[k];
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const id = hit(k, e);
      el.classList.toggle('hot', !!id && id !== 'ground');
      show(id); tipShow(id, e.clientX, e.clientY);
    });
    el.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') { show(null); tipShow(null); }
    });
    // tap pe ecran tactil: selecteaza; tap pe acelasi element sau pe gol deselecteaza
    el.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') return;
      const id = hit(k, e);
      pinned = (id && id !== pinned) ? id : null;
      show(pinned); tipShow(pinned, e.clientX, e.clientY - 28);
    });
  }
})();
