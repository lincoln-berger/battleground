(() => {
  const MEDIA = 'assets/media';
  // ordinea conteaza: indexul + 1 = valoarea din gridul de hotspot-uri (hotspots.js)
  const IDS = ['headquarter','barracks','storage','wall','fronttower','tower1','tower2','tower3','tower4','flag',
               'inside','outside'];
  // imagini extra care exista doar pe harta
  const ONLY_MAP = ['inside','outside'];
  const NAMES = {
    headquarter:"Headquarters", flag:"Flag", barracks:"Barracks", storage:"Resource Stock",
    fronttower:"Gates", wall:"Walls", tower1:"Adventurer's Tower", tower2:"Dueller's Tower",
    tower3:"Worker's Tower", tower4:"Soldier's Tower"
  };
  const kinds = ['overview','map'];
  const stage = {}, layer = {}, grid = {};
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  for (const k of kinds) {
    stage[k] = document.getElementById(k);
    layer[k] = {};
    for (const id of ['empty', ...IDS]) {
      if (ONLY_MAP.includes(id) && k !== 'map') continue;
      const im = new Image();
      im.src = `${MEDIA}/${k}/${id}.webp`; im.alt = ''; im.decoding = 'async';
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
  function hit(k, e) {
    const r = stage[k].getBoundingClientRect(), g = grid[k];
    const x = Math.floor((e.clientX - r.left) / r.width * g.w);
    const y = Math.floor((e.clientY - r.top) / r.height * g.h);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
    const v = g.a[y * g.w + x];
    return v ? IDS[v - 1] : null;
  }

  const tip = document.getElementById('tip');
  function tipShow(id, x, y) {
    const name = id && NAMES[id];
    if (!name) { tip.classList.remove('on'); return; }
    tip.textContent = name;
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
      el.classList.toggle('hot', !!id);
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
