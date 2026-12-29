/* 0.23: the course overview, for planning changes. Open the game with ?overview on the end of its address
   (index.html?overview). It shows the whole course from above, then every hole on its own card with its
   name, par, yardage and layout. Click anywhere on the map or a card to pin a note there; notes are kept in
   this browser. "Copy all notes" puts every note on the clipboard as one list, with the hole and the exact
   spot, ready to paste back to Claude as a single batch of edits. */
// 0.24: index.html?playhole=N drops you straight onto that Willow Brook hole (the hole editor's "Play it")
(function () {
  const m = location.search.match(/[?&]playhole=(\d+)/); if (!m) return;
  addEventListener('load', () => setTimeout(() => { try { save.tutorialDone = true; splashReady = true; try { splashStart(); } catch (e) {} hideAll(); setScreen('game'); $('controls').hidden = false; startRound('meadow'); startHole(+m[1]); } catch (e) { console.error(e); } }, 400));
})();
(function () {
  if (!/[?&]overview\b/.test(location.search) || /[?&]edit=\d/.test(location.search)) return;
  const KEY = 'tt_overview_notes';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  let notes = load();
  const store = () => localStorage.setItem(KEY, JSON.stringify(notes));
  let ckey = (location.search.match(/[?&]course=(\w+)/) || [])[1] || 'meadow';
  if (!COURSES[ckey]) ckey = 'meadow';
  readyCourse(COURSES[ckey]);

  const css = document.createElement('style');
  css.textContent = `
  #ov{position:fixed;inset:0;z-index:9999;overflow:auto;background:#1b241c;color:#f3ead8;font:14px ui-rounded,system-ui,sans-serif;padding:18px 22px 60px}
  #ov h1{font:600 24px ui-rounded,system-ui;margin:0 0 4px}
  #ov .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 14px}
  #ov button,#ov select{font:600 13px ui-rounded,system-ui;padding:7px 12px;border-radius:8px;border:1px solid #b89458;background:#f4ecd9;color:#1f3a2a;cursor:pointer}
  #ov .hint{opacity:.7;font-size:12px}
  #ov .map{position:relative;display:inline-block;border:2px solid #b89458;border-radius:6px;margin-bottom:16px}
  #ov .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  #ov .card{background:#f4ecd9;color:#1f3a2a;border-radius:8px;padding:8px;box-shadow:0 4px 14px #0006}
  #ov .card h3{margin:0 0 2px;font:700 14px ui-rounded,system-ui}
  #ov .card small{display:block;opacity:.7;font-size:11px;margin-bottom:6px}
  #ov canvas{display:block;cursor:crosshair;max-width:100%;margin:0 auto;border-radius:4px}
  #ov .card .row{display:flex;gap:6px;margin-top:6px}
  #ov .card .row button{padding:4px 8px;font-size:11px}
  #ov ol{margin:4px 0 0;padding-left:20px;font-size:12px}
  #ov ol li{margin:2px 0}
  #ov ol li a{color:#a2453a;cursor:pointer;margin-left:4px}
  #ov textarea{width:100%;min-height:140px;margin-top:14px;font:12px ui-monospace,Menlo,monospace;border-radius:8px;padding:8px}`;
  document.head.appendChild(css);

  const root = document.createElement('div'); root.id = 'ov';
  document.body.appendChild(root);

  const C = () => COURSES[ckey], holes = () => C().holes;
  const fmt = n => Math.round(n);
  function noteText() {
    const hs = holes();
    return notes.filter(n => n.course === ckey).map(n => {
      const h = n.hole != null ? hs[n.hole] : null;
      const where = n.hole == null ? `course map at world (${fmt(n.x)}, ${fmt(n.y)})` : `hole ${n.hole + 1} "${h.name}" at (${fmt(n.x)}, ${fmt(n.y)})${n.hole != null && h.pin ? `, ${fmt(Math.hypot(h.pin.x - n.x, h.pin.y - n.y))} yds from the pin, ${fmt(Math.hypot(h.tee.x - n.x, h.tee.y - n.y))} from the tee` : ''}`;
      return `- ${C().name}, ${where}: ${n.text}`;
    }).join('\n');
  }
  function addNote(hole, x, y) {
    const text = prompt(hole == null ? 'Note for this spot on the course:' : `Note for hole ${hole + 1} at this spot:`);
    if (!text) return;
    notes.push({ course: ckey, hole, x, y, text }); store(); render();
  }

  // a top-down picture of a hole: its turf (the same one the game paints), its trees as dots, tee and flag;
  // drawn with the tee at the bottom and the green at the top
  function drawHole(cv, d, k) {
    const b = d.bounds, W = (b.x1 - b.x0) * k, H = (b.y1 - b.y0) * k;
    cv.width = Math.ceil(W); cv.height = Math.ceil(H);
    const g = cv.getContext('2d'), X = x => (x - b.x0) * k, Y = y => (b.y1 - y) * k;
    g.fillStyle = '#a0976a'; g.fillRect(0, 0, W, H);
    const t = turfFor(d).all, a = t.area;
    g.save(); g.translate(0, H); g.scale(1, -1);                      // the turf canvas has y down; flip it so the green is up
    g.drawImage(t.cv, (a.x0 - b.x0) * k, (a.y0 - b.y0) * k, a.w * k, a.h * k); g.restore();
    (d.trees || []).concat(d.forest || []).forEach(tr => { g.fillStyle = tr.kind === 'aspen' ? '#6f9a44cc' : '#1f3d2bcc'; g.beginPath(); g.arc(X(tr.x), Y(tr.y), Math.max(1.2, (tr.r || 4) * k * 0.8), 0, 7); g.fill(); });
    (d.rocks || []).forEach(r => { g.fillStyle = '#8d8a84'; g.beginPath(); g.arc(X(r.x), Y(r.y), Math.max(1.2, (r.r || 2) * k), 0, 7); g.fill(); });
    (d.hills || []).forEach(h => { g.strokeStyle = '#5a4a2a88'; g.setLineDash([3, 3]); g.beginPath(); g.arc(X(h.x), Y(h.y), h.r * k, 0, 7); g.stroke(); g.setLineDash([]); });
    if (d.tee) { g.fillStyle = '#fff'; g.fillRect(X(d.tee.x) - 3, Y(d.tee.y) - 3, 6, 6); }
    if (d.pin) { g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(d.pin.x), Y(d.pin.y)); g.lineTo(X(d.pin.x), Y(d.pin.y) - 12); g.stroke(); g.fillStyle = '#d24a2a'; g.fillRect(X(d.pin.x), Y(d.pin.y) - 12, 7, 5); }
    notes.forEach((n, i) => { if (n.course !== ckey || n.hole !== d._ovI) return; const nx = X(n.x), ny = Y(n.y);
      g.fillStyle = '#d4202a'; g.beginPath(); g.arc(nx, ny, 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 9px system-ui'; g.textAlign = 'center'; g.fillText(i + 1, nx, ny + 3); });
    cv.onclick = e => { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * cv.width / r.width, sy = (e.clientY - r.top) * cv.height / r.height;
      addNote(d._ovI, sx / k + b.x0, b.y1 - sy / k); };
  }
  // the whole course: every hole's ground at once, numbered at its tee
  function drawCourse(cv) {
    const W0 = holes()[0].world; if (!W0) { cv.remove(); return; }
    // the map shows the course itself and a margin of woods; streams that run on beyond it run off its edge
    const t = courseTurf(W0), T = t.area, B = W0.bounds, a = { x0: B.x0 - 90, y0: B.y0 - 90, w: B.x1 - B.x0 + 180, h: B.y1 - B.y0 + 180 }, K = t.cv.width / T.w;
    const k = Math.min(1.6, (innerWidth - 60) / a.w);
    cv.width = Math.ceil(a.w * k); cv.height = Math.ceil(a.h * k);
    const g = cv.getContext('2d'), X = x => (x - a.x0) * k, Y = y => (a.y0 + a.h - y) * k;
    g.fillStyle = '#a0976a'; g.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.translate(0, cv.height); g.scale(1, -1); g.drawImage(t.cv, (a.x0 - T.x0) * K, (a.y0 - T.y0) * K, a.w * K, a.h * K, 0, 0, cv.width, cv.height); g.restore();
    g.strokeStyle = '#e9e2cc'; g.lineWidth = 2; g.lineJoin = 'round';
    (W0.paths || []).forEach(L => { g.beginPath(); L.forEach((q, i) => i ? g.lineTo(X(q.x), Y(q.y)) : g.moveTo(X(q.x), Y(q.y))); g.stroke(); });
    W0.forest.concat(W0.trees, W0.outer || []).forEach(tr => { g.fillStyle = '#1f3d2b99'; g.beginPath(); g.arc(X(tr.x), Y(tr.y), Math.max(1, (tr.r || 4) * k * 0.7), 0, 7); g.fill(); });
    W0.groups.forEach((G, i) => { if (!G.tee) return; const x = X(G.tee.x), y = Y(G.tee.y);
      g.fillStyle = '#1f3a2a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#f4ecd9'; g.font = '800 11px system-ui'; g.textAlign = 'center'; g.fillText(i + 1, x, y + 4);
      if (G.pin) { g.fillStyle = '#d24a2a'; g.beginPath(); g.arc(X(G.pin.x), Y(G.pin.y), 3, 0, 7); g.fill(); } });
    notes.forEach((n, i) => { if (n.course !== ckey || n.hole != null) return; g.fillStyle = '#d4202a'; g.beginPath(); g.arc(X(n.x), Y(n.y), 7, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '700 9px system-ui'; g.textAlign = 'center'; g.fillText(i + 1, X(n.x), Y(n.y) + 3); });
    cv.onclick = e => { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * cv.width / r.width, sy = (e.clientY - r.top) * cv.height / r.height;
      addNote(null, sx / k + a.x0, a.y0 + a.h - sy / k); };
  }

  function render() {
    const c = C();
    root.innerHTML = `<h1>${c.name} · course overview</h1>
      <div class="hint">Click the map or any hole to pin a note there, then Copy all notes and paste them to Claude as one batch. Or press Edit on a hole to reshape it yourself.</div>
      <div class="bar"><select id="ovCourse">${Object.keys(COURSES).filter(k => COURSES[k].holes && COURSES[k].holes.length).map(k => `<option value="${k}"${k === ckey ? ' selected' : ''}>${COURSES[k].name}</option>`).join('')}</select>
        <button id="ovCopy">Copy all notes (${notes.filter(n => n.course === ckey).length})</button><button id="ovClear">Clear notes</button><button id="ovBack">Back to the game</button></div>
      <div class="map"><canvas id="ovMap"></canvas></div>
      <div class="grid">${c.holes.map((h, i) => `<div class="card"><h3>${i + 1} · ${h.name}</h3><small>Par ${h.par} · ${h.yards} yds${h.theme ? ` · ${h.theme}` : ''}</small><canvas data-i="${i}"></canvas>
        <ol>${notes.map((n, j) => n.course === ckey && n.hole === i ? `<li value="${j + 1}">${n.text.replace(/</g, '&lt;')}<a data-del="${j}">remove</a></li>` : '').join('')}</ol>
        <div class="row">${ckey === 'meadow' ? `<button data-edit="${i}">Edit</button>` : ''}<button data-play="${i}">Play this hole</button></div></div>`).join('')}</div>
      <textarea id="ovText" readonly placeholder="Your notes appear here."></textarea>`;
    root.querySelector('#ovText').value = noteText();
    root.querySelector('#ovCourse').onchange = e => { ckey = e.target.value; readyCourse(COURSES[ckey]); render(); };
    root.querySelector('#ovCopy').onclick = () => { const t = noteText(); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => alert('Copied.'), () => alert(t)) : alert(t); };
    root.querySelector('#ovClear').onclick = () => { if (confirm(`Remove every note for ${c.name}?`)) { notes = notes.filter(n => n.course !== ckey); store(); render(); } };
    root.querySelector('#ovBack').onclick = () => { location.href = location.pathname; };
    root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { location.href = `${location.pathname}?overview&edit=${b.dataset.edit}`; });
    root.querySelectorAll('[data-del]').forEach(a => a.onclick = () => { notes.splice(+a.dataset.del, 1); store(); render(); });
    root.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { root.remove(); css.remove();
      save.tutorialDone = true; try { hideAll(); setScreen('game'); $('controls').hidden = false; startRound(ckey); startHole(+b.dataset.play); } catch (e) { console.error(e); } });
    // the cards are painted one at a time, so the page comes up at once and fills in
    const cvs = [...root.querySelectorAll('canvas[data-i]')];
    let i = 0; const next = () => { if (i >= cvs.length || !root.isConnected) return; const cv = cvs[i++], d = c.holes[+cv.dataset.i]; d._ovI = +cv.dataset.i;
      try { drawHole(cv, d, Math.min(1.1, 230 / (d.bounds.x1 - d.bounds.x0), 300 / (d.bounds.y1 - d.bounds.y0))); } catch (e) { console.error(e); } setTimeout(next, 0); };
    setTimeout(() => { try { drawCourse(root.querySelector('#ovMap')); } catch (e) { console.error(e); } next(); }, 0);
  }
  addEventListener('load', () => setTimeout(render, 300));
})();
