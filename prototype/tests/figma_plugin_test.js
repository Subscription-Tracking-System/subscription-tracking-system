// Runs plugin/code.js against a minimal fake Figma API and checks frames, hotspots and links.
// Usage: node prototype/tests/figma_plugin_test.js   (needs prototype/screens and figma/plugin/code.js)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let id = 0, messages = [], handler, failures = 0;
const nodes = {};
function node(type) {
  const n = { id: `${++id}:1`, type, children: [], x: 0, y: 0, width: 100, height: 100, name: '', fills: [], reactions: [],
    resize(w, h) { if (!(w > 0 && h > 0)) throw new Error('bad size ' + w + 'x' + h); this.width = w; this.height = h; },
    resizeWithoutConstraints(w, h) { this.resize(w, h); },
    appendChild(c) { this.children.push(c); c.parent = this; },
    async setReactionsAsync(r) { this.reactions = r; } };
  nodes[n.id] = n; return n;
}
const page = { name: 'Page 1', flowStartingPoints: [], async setFlowStartingPointsAsync(f) { this.flowStartingPoints = f; } };
const figma = {
  showUI() {}, notify() {}, currentPage: page, viewport: { scrollAndZoomIntoView() {} },
  ui: { postMessage(m) { messages.push(m); }, set onmessage(f) { handler = f; } },
  createFrame: () => node('FRAME'), createRectangle: () => node('RECTANGLE'), createSection: () => node('SECTION'),
  createImage(bytes) { const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20); return { hash: 'h' + id, getSizeAsync: async () => ({ width: w, height: h }) }; },
};
vm.runInNewContext(fs.readFileSync(path.join(root, 'figma/plugin/code.js'), 'utf8'), { figma, __html__: '', console });
const files = [];
for (const lang of ['en', 'tr']) for (const vp of ['desktop', 'tablet', 'mobile'])
  for (const f of fs.readdirSync(path.join(root, 'screens', lang, vp)))
    files.push({ path: `screens/${lang}/${vp}/${f}`, bytes: fs.readFileSync(path.join(root, 'screens', lang, vp, f)) });
function check(name, ok, extra = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); if (!ok) failures++; }
(async () => {
  await handler({ type: 'import', files });
  const all = Object.values(nodes);
  const frames = all.filter(n => n.type === 'FRAME'), spots = all.filter(n => n.type === 'RECTANGLE' && n.name.startsWith('→'));
  const hot = JSON.parse(fs.readFileSync(path.join(root, 'figma/hotspots.json'), 'utf8'));
  const expected = Object.values(hot).flatMap(v => Object.values(v)).flatMap(s => Object.values(s)).reduce((a, s) => a + s.length, 0);
  check('72 frames', frames.length === 72, String(frames.length));
  check('6 sections', all.filter(n => n.type === 'SECTION').length === 6);
  check('every hotspot created', spots.length === expected, `${spots.length}/${expected}`);
  const linked = spots.filter(s => s.reactions.length && nodes[s.reactions[0].actions[0].destinationId]?.type === 'FRAME');
  check('every hotspot links to a frame', linked.length === spots.length, `${linked.length}/${spots.length}`);
  check('hotspots inside their frame', spots.every(s => s.x >= 0 && s.y >= 0 && s.x + s.width <= s.parent.width + 1 && s.y + s.height <= s.parent.height + 1));
  check('6 flow starting points (dashboards)', page.flowStartingPoints.length === 6);
  const lang = spots.find(s => s.parent.name === 'EN / mobile / dashboard' && s.name.includes(': TR'));
  check('TR button on EN dashboard goes to TR dashboard', lang && nodes[lang.reactions[0].actions[0].destinationId].name === 'TR / mobile / dashboard');
  check('no error message', !messages.some(m => m.type === 'error'), JSON.stringify(messages.filter(m => m.type === 'error')));
  console.log(messages.filter(m => m.type === 'log').pop().text);
  process.exit(failures ? 1 : 0);
})();
