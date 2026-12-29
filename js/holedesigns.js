/* 0.24: hole designs made in the hole editor (index.html?overview, then Edit on a hole). Each one replaces that
   hole's generated layout: { course: { holeIndex: design } }, where a design is the hole's plan: name, par, tee,
   pin, green, fairway ribbons [[x, y, width], ...], bunkers, water, creeks, groves of trees, hills and the
   green's slope, in yards with the tee at 0,0 playing up the page. Designs saved in the editor but not yet sent
   in are kept in this browser (localStorage) and win over the ones here, so you can play them straight away */
const HOLE_DESIGNS = {
  meadow: {},
};
const HOLE_DRAFTS_KEY = 'tt_hole_drafts';
function holeDrafts() { try { return JSON.parse(localStorage.getItem(HOLE_DRAFTS_KEY)) || {}; } catch (e) { return {}; } }
function holeDesign(ck, i) { const d = holeDrafts()[ck]; return (d && d[i]) || (HOLE_DESIGNS[ck] || {})[i] || null; }
