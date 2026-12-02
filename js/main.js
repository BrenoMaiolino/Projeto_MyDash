/* =====================  INÍCIO  ===================== */
function defaultCfg() {
  const c = {
    v: 2, theme: { accent: '#7cf0c0', font: 'sys', anim: true }, widgets: [], bg: {
      source: 'commons', preset: 'carros', query: '', unsplashKey: '', freq: 'tab', current: null, fav: [],
      grad: 'oceano', color1: '#0f172a', color2: '#334155', angle: 135, blur: 0, brightness: 100, contrast: 100, saturate: 100, gray: 0, dim: 20,
    },
  };
  cfg = c; c.widgets = TEMPLATES[0].build();
  return c;
}
(async () => {
  cfg = await store.get('cfg', null); uploads = await store.get('uploads', []);
  if (!cfg) { cfg = await store.get('cfg_bak', null); if (!cfg) { try { cfg = JSON.parse(localStorage.getItem('cfg_mirror') || 'null'); } catch { } } }
  if (!cfg) {
    defaultCfg();
    const old = await new Promise(r => chrome.storage.local.get(['tasks', 'notes', 'links', 'refs', 'settings'], r)); // migra v1
    const g = (t) => cfg.widgets.find(w => w.type === t);
    if (old.tasks) g('tasks').data.items = old.tasks;
    if (old.links) g('links').data.items = old.links; if (old.settings?.name) g('greeting').opts.name = old.settings.name;
    store.set('cfg', cfg);
  }
  cfg.bg = { grad: 'custom', tema: 'mentalista', ...cfg.bg };
  cfg.theme = { accent: '#7cf0c0', font: 'sys', anim: true, ...(cfg.theme || {}) }; applyTheme();
  cfg.season = { mode: 'auto', snow: true, char: true, gifts: true, lights: true, scale: 100, notify: true, notifyDays: 10, noted: '', ...(cfg.season || {}) };
  cfg.live = { mode: 'auto', intensity: 100, v: 0, ...(cfg.live || {}) };
  cfg.accu = { on: false, key: '', min: 40, ...(cfg.accu || {}) };
  cfg.alert = { on: true, uf: '', ...(cfg.alert || {}) };
  cfg.priv = { offline: false, ...(cfg.priv || {}) }; NET.offline = !!cfg.priv.offline;
  if (!PERF[cfg.perf]) cfg.perf = (navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4) ? 'low' : 'mid'; setPerfClass();
  cfg.live.on ??= true; if (cfg.live.mode === 'snow') cfg.live.mode = 'auto';
  if (!cfg.live.v) { cfg.bg.blur = 30; cfg.live.v = 1; }   // wallpaper 30% desfocado
  cfg.daily = { on: true, news: true, last: '', ...(cfg.daily || {}) };
  migratePages(); bindPages();
  showPage(cfg.page, true); pickBg(); drawSide(); Season.apply(); setTimeout(() => Season.daily(), 1800); setTimeout(maybeGoodMorning, 900); setTimeout(() => Alerts.check(true), 3500); setTimeout(() => Upd.check(), 4500);
})();
