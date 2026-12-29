/* 0.24: the hole editor. Open the course overview (index.html?overview) and press Edit on a hole, or go straight
   to index.html?overview&edit=4 (hole 5). The hole is shown from above, tee at the bottom, green at the top,
   with every part of its plan drawn over it as something you can grab:
     drag a shape's middle to move it; drag its small square to stretch it; drag the round knob to turn it;
     drag a fairway node's ring to make the fairway wider or narrower there.
   Pick a tool to add a fairway node, bunker, pond, hill, stand of trees or creek point, then click on the hole.
   Delete removes what's selected, Cmd/Ctrl+Z undoes. Every change is saved in this browser as you go, so
   "Play it" plays your version at once. "Copy designs" puts every hole you've changed on the clipboard as
   JSON: paste that to Claude and it goes into the game for everyone. */
(function () {
  const qs = location.search, m = qs.match(/[?&]edit=(\d+)/);
  if (!/[?&]overview\b/.test(qs) || !m) return;
  const CK = 'meadow', HI = +m[1], C = readyCourse(COURSES[CK]);
  if (!C.holes[HI]) return;
  const SEED = 40 + HI, clone = o => JSON.parse(JSON.stringify(o));
  let spec = clone(C.holes[HI]._spec), hist = [];
  (spec.hills || []).forEach(k => { k.x = Math.round(k.x); k.y = Math.round(k.y); k.r = Math.round(k.r); k.a = +k.a.toFixed(1); });
  let sel = null, tool = 'select', drag = null, preview = null, dirty = false;

  const css = document.createElement('style');
  css.textContent = `
  #ed{position:fixed;inset:0;z-index:9999;display:flex;background:#1b241c;color:#f3ead8;font:13px ui-rounded,system-ui,sans-serif}
  #ed .stage{flex:1;position:relative;overflow:hidden}
  #ed canvas{position:absolute;inset:0;width:100%;height:100%;cursor:default}
  #ed .side{width:290px;padding:14px;overflow:auto;background:#141b15;border-left:1px solid #b8945844}
  #ed h1{font:600 18px ui-rounded,system-ui;margin:0 0 2px}
  #ed .sub{opacity:.65;font-size:11px;margin-bottom:10px}
  #ed .tools{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:8px 0}
  #ed button{font:600 12px ui-rounded,system-ui;padding:6px 8px;border-radius:7px;border:1px solid #b8945888;background:#f4ecd9;color:#1f3a2a;cursor:pointer}
  #ed button.on{background:#b89458;color:#14201a}
  #ed button.dk{background:#24302a;color:#f3ead8}
  #ed .row{display:flex;gap:6px;margin:6px 0;flex-wrap:wrap}
  #ed label{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 0;font-size:12px}
  #ed input{width:90px;font:12px ui-monospace,Menlo,monospace;padding:3px 5px;border-radius:5px;border:1px solid #b8945866;background:#f4ecd9;color:#1f3a2a}
  #ed input.wide{width:150px}
  #ed h2{font:700 10px ui-rounded,system-ui;letter-spacing:.14em;text-transform:uppercase;color:#b89458;margin:14px 0 4px}
  #ed .hint{font-size:11px;opacity:.6;line-height:1.45}
  #ed .msg{position:absolute;left:12px;bottom:12px;background:#000a;padding:6px 10px;border-radius:7px;font-size:12px;pointer-events:none}`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'ed';
  root.innerHTML = `<div class="stage"><canvas id="edCv"></canvas><div class="msg" id="edMsg"></div></div><div class="side" id="edSide"></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('#edCv'), g = cv.getContext('2d'), side = root.querySelector('#edSide'), msg = root.querySelector('#edMsg');

  // ---- the plan's pieces, as things you can grab ----
  // every item: { kind, ref (the object or array in spec), list (the array it lives in, to delete from), label }
  function items() {
    const out = [];
    (spec.ribbons || []).forEach((rb, r) => rb.forEach((n, k) => out.push({ kind: 'node', ref: n, list: rb, r, k, label: `Fairway node ${r + 1}.${k + 1}` })));
    out.push({ kind: 'ell', ref: spec.green, label: 'Green', col: '#3f8f3a' });
    (spec.bunkers || []).forEach((e, k) => out.push({ kind: 'ell', ref: e, list: spec.bunkers, label: `Bunker ${k + 1}`, col: '#c9a86a' }));
    (spec.water || []).forEach((e, k) => out.push({ kind: 'ell', ref: e, list: spec.water, label: `Pond ${k + 1}`, col: '#2f6f9a' }));
    (spec.groves || []).forEach((e, k) => out.push({ kind: 'ell', ref: e, list: spec.groves, label: `Trees ${k + 1}`, col: '#14361f', dash: true }));
    (spec.hills || []).forEach((e, k) => out.push({ kind: 'hill', ref: e, list: spec.hills, label: `${e.a < 0 ? 'Hollow' : 'Hill'} ${k + 1}` }));
    (spec.creeks || []).forEach((cr, r) => cr.forEach((n, k) => out.push({ kind: 'creek', ref: n, list: cr, r, k, label: `Creek ${r + 1} point ${k + 1}` })));
    out.push({ kind: 'pt', ref: spec.tee, label: 'Tee' }, { kind: 'pt', ref: spec.pin, label: 'Pin' });
    return out;
  }
  const P = (o, k) => Array.isArray(o) ? o[k] : o[['x', 'y', 'w'][k]];        // a node is [x, y, w]; the rest are {x, y}
  const setXY = (o, x, y) => { if (Array.isArray(o)) { o[0] = Math.round(x); o[1] = Math.round(y); } else { o.x = Math.round(x); o.y = Math.round(y); } };

  // ---- the view: tee at the bottom, green at the top ----
  let V = { k: 1, x0: 0, y1: 0 };
  function fitView() {
    const b = boundsOf(spec, 30), W = cv.clientWidth, H = cv.clientHeight;
    V.k = Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0)); V.x0 = b.x0 - (W / V.k - (b.x1 - b.x0)) / 2; V.y1 = b.y1 + (H / V.k - (b.y1 - b.y0)) / 2;
  }
  const SX = x => (x - V.x0) * V.k, SY = y => (V.y1 - y) * V.k, WX = sx => sx / V.k + V.x0, WY = sy => V.y1 - sy / V.k;
  function boundsOf(s, pad) {
    const xs = [s.tee.x, s.pin.x], ys = [s.tee.y, s.pin.y];
    const add = (x, y, r) => { xs.push(x - r, x + r); ys.push(y - r, y + r); };
    (s.ribbons || []).flat().forEach(n => add(n[0], n[1], n[2]));
    [s.green, ...(s.bunkers || []), ...(s.water || [])].forEach(e => add(e.x, e.y, Math.max(e.rx, e.ry)));
    return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
  }

  // ---- rebuild the hole from the plan, the way the game does, and paint its turf ----
  function rebuild() {
    // the hole's ground grows to take in anything moved past its edge (never shrinks: the course's routing leans on it)
    const b = boundsOf(spec, 45), B = spec.bounds;
    spec.bounds = { x0: Math.round(Math.min(B.x0, b.x0)), x1: Math.round(Math.max(B.x1, b.x1)), y0: Math.min(B.y0, -25), y1: Math.round(Math.max(B.y1, b.y1 - 5)) };
    const h = clone(spec); h.fair = []; h.creeks = h.creeks || []; h.groves = h.groves || [];
    try { buildHole(h, SEED); h.pal = C.holes[HI].pal; const t = turfFor(h).all;
      if (preview && typeof turfKept !== 'undefined') { const i = turfKept.indexOf(preview.h); if (i >= 0) turfKept.splice(i, 1); }     // let the old picture go
      preview = { h, t }; }
    catch (e) { console.error(e); msg.textContent = 'Could not build that: ' + e.message; }
    draw();
  }

  // ---- drawing ----
  function draw() {
    const W = cv.width = cv.clientWidth * devicePixelRatio, H = cv.height = cv.clientHeight * devicePixelRatio;
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = '#a0976a'; g.fillRect(0, 0, W, H);
    if (preview) {
      const a = preview.t.area;
      g.save(); g.translate(SX(a.x0), SY(a.y0)); g.scale(1, -1); g.drawImage(preview.t.cv, 0, 0, a.w * V.k, a.h * V.k); g.restore();
      preview.h.trees.forEach(t => { g.fillStyle = t.kind === 'aspen' ? '#6f9a44dd' : '#1f3d2bdd'; g.beginPath(); g.arc(SX(t.x), SY(t.y), Math.max(2, t.r * V.k * 0.8), 0, 7); g.fill(); });
    }
    const its = items();
    // the fairway ribbons: a line through the nodes, a ring for each node's width
    (spec.ribbons || []).forEach(rb => { g.strokeStyle = '#ffffffaa'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); rb.forEach((n, k) => k ? g.lineTo(SX(n[0]), SY(n[1])) : g.moveTo(SX(n[0]), SY(n[1]))); g.stroke(); g.setLineDash([]); });
    (spec.creeks || []).forEach(cr => { g.strokeStyle = '#2f6f9a'; g.lineWidth = 2; g.beginPath(); cr.forEach((n, k) => k ? g.lineTo(SX(n[0]), SY(n[1])) : g.moveTo(SX(n[0]), SY(n[1]))); g.stroke(); });
    its.forEach(it => {
      const on = sel && sel.ref === it.ref, o = it.ref;
      g.lineWidth = on ? 2.5 : 1.3;
      if (it.kind === 'node') { g.strokeStyle = on ? '#fff' : '#ffffffaa'; ring(o[0], o[1], o[2]); dot(o[0], o[1], on ? '#fff' : '#ffffffcc', 3.5); }
      else if (it.kind === 'creek') dot(o[0], o[1], on ? '#fff' : '#2f6f9a', 3.5);
      else if (it.kind === 'ell') { g.strokeStyle = on ? '#fff' : it.col; if (it.dash) g.setLineDash([4, 3]); ellPath(o); g.stroke(); g.setLineDash([]); dot(o.x, o.y, on ? '#fff' : it.col, 3); }
      else if (it.kind === 'hill') { g.strokeStyle = on ? '#fff' : o.a < 0 ? '#3a5a8a' : '#7a5a2a'; g.setLineDash([2, 3]); ring(o.x, o.y, o.r); g.setLineDash([]); dot(o.x, o.y, g.strokeStyle, 3);
        g.fillStyle = '#fff'; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.fillText(`${o.a > 0 ? '+' : ''}${(+o.a).toFixed(1)}`, SX(o.x), SY(o.y) - 6); }
      else if (it.kind === 'pt') { if (o === spec.tee) { g.fillStyle = on ? '#fff' : '#e8e2cf'; g.fillRect(SX(o.x) - 6, SY(o.y) - 4, 12, 8); g.strokeStyle = '#222'; g.lineWidth = 1; g.strokeRect(SX(o.x) - 6, SY(o.y) - 4, 12, 8); }
        else { g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(SX(o.x), SY(o.y)); g.lineTo(SX(o.x), SY(o.y) - 18); g.stroke(); g.fillStyle = on ? '#fff' : '#d24a2a'; g.fillRect(SX(o.x), SY(o.y) - 18, 10, 7); } }
    });
    // the selected shape's handles: a square to stretch it, a knob to turn it
    handles().forEach(hd => { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1; if (hd.t === 'rot') { g.beginPath(); g.arc(hd.sx, hd.sy, 5, 0, 7); g.fill(); g.stroke(); } else { g.fillRect(hd.sx - 4, hd.sy - 4, 8, 8); g.strokeRect(hd.sx - 4, hd.sy - 4, 8, 8); } });
    // the line of play and its length
    g.strokeStyle = '#ffffff66'; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(SX(spec.tee.x), SY(spec.tee.y)); g.lineTo(SX(spec.pin.x), SY(spec.pin.y)); g.stroke(); g.setLineDash([]);
    if (!inEll(spec.green, spec.pin.x, spec.pin.y, -1)) { g.fillStyle = '#ffdddd'; g.font = '700 12px system-ui'; g.textAlign = 'left'; g.fillText('The pin is off the green', 12, 22); }
  }
  function dot(x, y, c, r) { g.fillStyle = c; g.beginPath(); g.arc(SX(x), SY(y), r, 0, 7); g.fill(); }
  function ring(x, y, r) { g.beginPath(); g.arc(SX(x), SY(y), r * V.k, 0, 7); g.stroke(); }
  function ellPath(e) { const r = e.rot || 0; g.beginPath(); for (let i = 0; i <= 48; i++) { const t = i / 48 * 6.283, lx = Math.cos(t) * e.rx, ly = Math.sin(t) * e.ry, x = e.x + lx * Math.cos(r) - ly * Math.sin(r), y = e.y + lx * Math.sin(r) + ly * Math.cos(r); i ? g.lineTo(SX(x), SY(y)) : g.moveTo(SX(x), SY(y)); } }
  function handles() {
    if (!sel) return [];
    const o = sel.ref;
    if (sel.kind === 'ell') { const r = o.rot || 0, c = Math.cos(r), s = Math.sin(r);
      return [{ t: 'rx', sx: SX(o.x + o.rx * c), sy: SY(o.y + o.rx * s) }, { t: 'ry', sx: SX(o.x - o.ry * s), sy: SY(o.y + o.ry * c) }, { t: 'rot', sx: SX(o.x + (o.rx + 6) * c * -1), sy: SY(o.y - (o.rx + 6) * s) }]; }
    if (sel.kind === 'node') return [{ t: 'w', sx: SX(o[0] + o[2]), sy: SY(o[1]) }];
    if (sel.kind === 'hill') return [{ t: 'r', sx: SX(o.x + o.r), sy: SY(o.y) }];
    return [];
  }

  // ---- picking things up ----
  function hit(sx, sy) {
    const hd = handles().find(h => Math.hypot(h.sx - sx, h.sy - sy) < 8); if (hd) return { handle: hd.t, it: sel };
    const x = WX(sx), y = WY(sy), its = items().reverse();
    // small things first: points and centres, then whatever shape you clicked inside
    let best = its.find(it => { const o = it.ref; return Math.hypot(SX(P(o, 0)) - sx, SY(P(o, 1)) - sy) < 8; });
    if (!best) best = its.find(it => it.kind === 'ell' && it.ref !== spec.green && inEll(it.ref, x, y)) || its.find(it => it.kind === 'node' && Math.hypot(it.ref[0] - x, it.ref[1] - y) < it.ref[2]) ||
      (inEll(spec.green, x, y) ? its.find(it => it.ref === spec.green) : null) || its.find(it => it.kind === 'hill' && Math.hypot(it.ref.x - x, it.ref.y - y) < it.ref.r * 0.5);
    return best ? { it: best } : null;
  }
  function snap() { hist.push(JSON.stringify(spec)); if (hist.length > 80) hist.shift(); }
  function changed() { dirty = true; saveDraft(); }

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, x = WX(sx), y = WY(sy);
    if (tool !== 'select') { snap(); addAt(tool, x, y); changed(); rebuild(); panel(); return; }
    const h = hit(sx, sy);
    if (!h) { sel = null; draw(); panel(); return; }
    sel = h.it; snap();
    drag = { handle: h.handle, sx, sy, x0: P(sel.ref, 0), y0: P(sel.ref, 1), mx: x, my: y };
    cv.setPointerCapture(e.pointerId); draw(); panel();
  });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, x = WX(sx), y = WY(sy);
    if (!drag) { const h = tool === 'select' && hit(sx, sy); cv.style.cursor = tool !== 'select' ? 'crosshair' : h ? (h.handle ? 'nwse-resize' : 'move') : 'default';
      msg.textContent = `${Math.round(x)}, ${Math.round(y)} · ${Math.round(Math.hypot(x - spec.tee.x, y - spec.tee.y))} yds from the tee`; return; }
    const o = sel.ref;
    if (!drag.handle) setXY(o, drag.x0 + x - drag.mx, drag.y0 + y - drag.my);
    else if (drag.handle === 'w') o[2] = Math.max(4, Math.round(Math.hypot(x - o[0], y - o[1])));
    else if (drag.handle === 'r') o.r = Math.max(8, Math.round(Math.hypot(x - o.x, y - o.y)));
    else if (drag.handle === 'rot') o.rot = +(Math.atan2(o.y - y, o.x - x)).toFixed(2);
    else { const rr = o.rot || 0, dx = x - o.x, dy = y - o.y, lx = dx * Math.cos(rr) + dy * Math.sin(rr), ly = -dx * Math.sin(rr) + dy * Math.cos(rr);
      if (drag.handle === 'rx') o.rx = Math.max(2, Math.round(Math.abs(lx))); else o.ry = Math.max(2, Math.round(Math.abs(ly))); delete o.wob; }
    draw(); panel(true);
  });
  cv.addEventListener('pointerup', () => { if (!drag) return; drag = null; if (hist[hist.length - 1] === JSON.stringify(spec)) hist.pop(); else { changed(); rebuild(); } });

  function addAt(t, x, y) {
    x = Math.round(x); y = Math.round(y);
    if (t === 'node') {
      // into whichever fairway ribbon it fits best: where it adds the least length
      if (!spec.ribbons.length) spec.ribbons.push([]);
      let best = { cost: Infinity };
      spec.ribbons.forEach((rb, r) => { for (let k = 0; k <= rb.length; k++) { const a = rb[k - 1], b = rb[k], d = (p, q) => p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0, n = [x, y];
        const cost = !a && !b ? 0 : !a ? d(n, b) : !b ? d(a, n) : d(a, n) + d(n, b) - d(a, b); if (cost < best.cost) best = { cost, r, k }; } });
      const node = [x, y, 22]; spec.ribbons[best.r].splice(best.k, 0, node); sel = { kind: 'node', ref: node };
    } else if (t === 'bunker') { const e = { x, y, rx: 8, ry: 5, rot: 0 }; spec.bunkers.push(e); sel = { kind: 'ell', ref: e, list: spec.bunkers }; }
    else if (t === 'pond') { const e = { x, y, rx: 22, ry: 14, rot: 0 }; spec.water.push(e); sel = { kind: 'ell', ref: e, list: spec.water }; }
    else if (t === 'trees') { spec.groves = spec.groves || []; const e = { x, y, rx: 14, ry: 30, n: 8 }; spec.groves.push(e); sel = { kind: 'ell', ref: e, list: spec.groves }; }
    else if (t === 'hill') { spec.hills = spec.hills || []; const e = { x, y, r: 30, a: 4 }; spec.hills.push(e); sel = { kind: 'hill', ref: e, list: spec.hills }; }
    else if (t === 'creek') {
      spec.creeks = spec.creeks || [];
      // onto the nearer end of the nearest creek, or a new creek if there are none close
      let best = null; spec.creeks.forEach(cr => [0, cr.length - 1].forEach(k => { const d = Math.hypot(cr[k][0] - x, cr[k][1] - y); if (d < 60 && (!best || d < best.d)) best = { cr, k, d }; }));
      const n = [x, y, 4]; if (best) { best.k ? best.cr.push(n) : best.cr.unshift(n); } else spec.creeks.push([n]); sel = { kind: 'creek', ref: n };
    }
  }
  function removeSel() {
    if (!sel || !sel.list) { msg.textContent = sel ? `The ${sel.label.toLowerCase()} can be moved but not removed` : ''; return; }
    snap(); const i = sel.list.indexOf(sel.ref); if (i >= 0) sel.list.splice(i, 1);
    spec.ribbons = spec.ribbons.filter(rb => rb.length); spec.creeks = (spec.creeks || []).filter(c => c.length);
    sel = null; changed(); rebuild(); panel();
  }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); if (hist.length) { spec = JSON.parse(hist.pop()); sel = null; changed(); rebuild(); panel(); } return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); }
    if (e.key === 'Escape') { tool = 'select'; sel = null; draw(); panel(); }
    e.stopPropagation();
  }, true);

  // ---- saving: a draft in this browser, and JSON to send in ----
  function saveDraft() { const all = holeDrafts(); all[CK] = all[CK] || {}; all[CK][HI] = spec; localStorage.setItem(HOLE_DRAFTS_KEY, JSON.stringify(all)); }
  function designsJSON() { return JSON.stringify(holeDrafts(), null, 1); }

  // ---- the side panel: tools, the hole's facts, and the selected piece's numbers ----
  function panel(numbersOnly) {
    const o = sel && sel.ref, fields = !o ? [] : Array.isArray(o) ? [['x', 0], ['y', 1], [sel.kind === 'creek' ? 'width' : 'width', 2]] :
      Object.keys(o).filter(k => typeof o[k] === 'number').map(k => [k, k]);
    if (numbersOnly && sel) { fields.forEach(([n, k]) => { const el = side.querySelector(`[data-f="${k}"]`); if (el && document.activeElement !== el) el.value = o[k]; }); return; }
    const T = (k, n) => `<button data-tool="${k}" class="${tool === k ? 'on' : ''}">${n}</button>`;
    side.innerHTML = `<h1>Hole ${HI + 1} · ${spec.name}</h1><div class="sub">${C.name} · ${Math.round(Math.hypot(spec.pin.x - spec.tee.x, spec.pin.y - spec.tee.y))} yds${dirty || C.holes[HI]._designed ? ' · edited' : ''}</div>
      <div class="row"><button data-act="play">Play it</button><button data-act="copy" class="dk">Copy designs</button><button data-act="back" class="dk">All holes</button></div>
      <h2>Tools</h2><div class="tools">${T('select', 'Select / move')}${T('node', '+ Fairway')}${T('bunker', '+ Bunker')}${T('pond', '+ Pond')}${T('trees', '+ Trees')}${T('hill', '+ Hill')}${T('creek', '+ Creek')}<button data-act="del" class="dk">Delete</button></div>
      <h2>The hole</h2><label>Name <input class="wide" data-h="name" value="${spec.name.replace(/"/g, '&quot;')}"></label><label>Par <input type="number" min="3" max="5" data-h="par" value="${spec.par}"></label>
      <label>Green tilt across <input type="number" step="0.002" data-s="sx" value="${spec.slope ? spec.slope.sx : 0}"></label><label>Green tilt up <input type="number" step="0.002" data-s="sy" value="${spec.slope ? spec.slope.sy : 0}"></label>
      ${sel ? `<h2>${sel.label}</h2>${fields.map(([n, k]) => `<label>${n} <input type="number" step="${k === 'rot' || k === 'a' ? 0.1 : 1}" data-f="${k}" value="${o[k]}"></label>`).join('')}` : '<h2>Selected</h2><div class="hint">Nothing. Click a shape on the hole.</div>'}
      <h2>How to</h2><div class="hint">Drag a shape to move it, its square to stretch it, its round knob to turn it. A fairway is a chain of circles: drag a ring to widen it there. Hills: + is a mound, − a hollow (set "a"). Delete removes, Cmd/Ctrl+Z undoes, Esc drops the tool. Changes save in this browser as you go.</div>
      <div class="row" style="margin-top:12px"><button data-act="revert" class="dk">Undo all my changes to this hole</button></div>`;
    side.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; panel(); });
    side.querySelectorAll('[data-f]').forEach(inp => inp.onchange = () => { snap(); const k = inp.dataset.f, v = +inp.value; o[k] = v; if (k === 'rx' || k === 'ry') delete o.wob; changed(); rebuild(); });
    side.querySelectorAll('[data-h]').forEach(inp => inp.onchange = () => { snap(); spec[inp.dataset.h] = inp.dataset.h === 'par' ? +inp.value : inp.value; changed(); panel(); });
    side.querySelectorAll('[data-s]').forEach(inp => inp.onchange = () => { snap(); spec.slope = spec.slope || { sx: 0, sy: 0, bumps: [] }; spec.slope[inp.dataset.s] = +inp.value; changed(); });
    side.querySelector('[data-act="del"]').onclick = removeSel;
    side.querySelector('[data-act="play"]').onclick = () => { saveDraft(); location.href = `${location.pathname}?playhole=${HI}`; };
    side.querySelector('[data-act="back"]').onclick = () => { location.href = `${location.pathname}?overview`; };
    side.querySelector('[data-act="copy"]').onclick = () => { const t = designsJSON(); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => { msg.textContent = 'Copied every changed hole. Paste it to Claude.'; }, () => prompt('Copy this:', t)) : prompt('Copy this:', t); };
    side.querySelector('[data-act="revert"]').onclick = () => { if (!confirm(`Put hole ${HI + 1} back the way it was?`)) return;
      const all = holeDrafts(); if (all[CK]) delete all[CK][HI]; localStorage.setItem(HOLE_DRAFTS_KEY, JSON.stringify(all)); location.reload(); };
  }

  addEventListener('resize', () => { fitView(); draw(); });
  addEventListener('load', () => setTimeout(() => { fitView(); rebuild(); panel(); msg.textContent = 'Click a shape to select it, or pick a tool.'; }, 200));
})();
