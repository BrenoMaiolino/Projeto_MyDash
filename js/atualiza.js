/* MyDash — atualização pelo GitHub.
   Fonte: um repositório PÚBLICO do GitHub com os arquivos da extensão (manifest.json na raiz, ou numa subpasta).
   • A cada 1 h (e ao abrir a aba) lê só o manifest.json do repositório e compara a versão.
   • Se houver versão nova aparece o botão "⬆ Atualizar" no canto. Ao clicar, a extensão baixa os arquivos do GitHub,
     grava na PRÓPRIA pasta (você autoriza a pasta uma única vez) e se recarrega. As configurações, notas, fundos e chaves ficam
     no armazenamento do navegador e NÃO são tocados. Nada seu é enviado ao GitHub (só GET de arquivos públicos). */
const Upd = (() => {
  const cur = () => chrome.runtime?.getManifest?.().version || '0';
  const num = v => String(v).split('.').map(n => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
  const U = () => cfg.upd = { repo: 'BrenoMaiolino/Projeto_MyDash', branch: 'main', path: '', auto: true, ...(cfg.upd || {}) };
  const base = () => { const u = U(), p = (u.path || '').replace(/^\/+|\/+$/g, ''); return p ? p + '/' : ''; };
  const raw = f => `https://raw.githubusercontent.com/${U().repo}/${U().branch}/${base()}${f}`;
  const okRepo = () => /^[\w.-]+\/[\w.-]+$/.test((U().repo || '').trim());
  let btn;
  /* ---- botão discreto ---- */
  function show(v) {
    if (!btn) { btn = document.createElement('button'); btn.id = 'updbtn'; btn.onclick = () => install().then(r => r?.msg && note(r.msg)); document.body.appendChild(btn); }
    btn.innerHTML = '⬆ Atualizar<span>v' + esc(v) + '</span>'; btn.title = `Nova versão ${v} no GitHub (você está na ${cur()}). Clique para atualizar sem perder suas configurações.`; btn.hidden = false;
  }
  const hide = () => { if (btn) btn.hidden = true; };
  function note(t) { let n = $('#updnote'); if (!n) { n = document.createElement('div'); n.id = 'updnote'; document.body.appendChild(n); } n.textContent = t; n.classList.add('on'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 6000); }
  /* ---- verificar ---- */
  async function check(force) {
    const u = U(); hide();
    if (NET.offline) return { ok: false, msg: 'Modo offline ligado.' };
    if (!okRepo()) return { ok: false, msg: 'Informe o repositório no formato dono/nome.' };
    if (!force && u.auto === false) return { ok: true };
    if (!force && u.last && Date.now() - u.last < 36e5) { if (u.found && newer(u.found, cur())) show(u.found); return { ok: true }; }
    try {
      const r = await fetch(raw('manifest.json') + '?t=' + Date.now()); if (!r.ok) throw new Error('GitHub respondeu ' + r.status + ' (repositório público? caminho certo?)');
      const j = await r.json(); if (!j.version) throw new Error('manifest sem "version"');
      u.last = Date.now(); u.found = String(j.version); save();
      if (newer(u.found, cur())) { show(u.found); return { ok: true, newer: true, msg: `Nova versão ${u.found} disponível!` }; }
      return { ok: true, msg: `Você está na versão mais recente (${cur()}).` };
    } catch (e) { return { ok: false, msg: 'Não foi possível verificar: ' + e.message }; }
  }
  /* ---- pasta da extensão (autorizada uma vez; fica guardada no IndexedDB) ---- */
  const idb = () => new Promise((res, rej) => { const q = indexedDB.open('mydash-upd', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const idbGet = async k => { const d = await idb(); return new Promise(r => { const q = d.transaction('h').objectStore('h').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); };
  const idbSet = async (k, v) => { const d = await idb(); return new Promise(r => { const t = d.transaction('h', 'readwrite'); t.objectStore('h').put(v, k); t.oncomplete = r; }); };
  async function getDir(ask) {
    let h = await idbGet('dir');
    if (h) { let p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'readwrite' }); if (p === 'granted') return h; }
    if (!ask) return null;
    h = await showDirectoryPicker({ mode: 'readwrite', id: 'mydash' });
    const mf = await (await (await h.getFileHandle('manifest.json')).getFile()).text(), m = JSON.parse(mf);
    if (m.name !== chrome.runtime.getManifest().name) throw new Error('Essa não parece ser a pasta desta extensão (manifest.json diferente).');
    await idbSet('dir', h); return h;
  }
  async function writeFile(dir, rel, data) {
    const parts = rel.split('/'), name = parts.pop(); let d = dir;
    for (const p of parts) d = await d.getDirectoryHandle(p, { create: true });
    const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close();
  }
  /* ---- instalar ---- */
  async function install(opts = {}) {
    if (!okRepo()) return { ok: false, msg: 'Informe o repositório.' };
    try {
      const dir = opts.dir || await getDir(true);
      const t = await (await fetch(`https://api.github.com/repos/${U().repo}/git/trees/${encodeURIComponent(U().branch)}?recursive=1`)).json();
      if (!t.tree) throw new Error(t.message || 'árvore do repositório indisponível');
      const b = base(), files = t.tree.filter(x => x.type === 'blob' && x.path.startsWith(b)).map(x => x.path.slice(b.length)).filter(f => f && !/(^|\/)(\._|\.git|\.DS_Store)/.test(f) && !/^(README\.md|INSTALAR\.txt)$/i.test(f));
      if (!files.includes('manifest.json')) throw new Error('manifest.json não encontrado no repositório');
      const got = [];   // baixa tudo ANTES de gravar: se algo falhar, a instalação atual não é tocada
      for (const f of files) { const r = await fetch(raw(f).replace(/#/g, '%23') + '?t=' + Date.now()); if (!r.ok) throw new Error('falha ao baixar ' + f); got.push([f, await r.arrayBuffer()]); }
      const mf = JSON.parse(new TextDecoder().decode(got.find(x => x[0] === 'manifest.json')[1]));
      if (!newer(mf.version, cur()) && !opts.force) return { ok: true, msg: 'Já está na versão mais recente.' };
      await flush();   // garante que as configurações atuais estão salvas (elas ficam no navegador, fora da pasta)
      for (const [f, d] of got.filter(x => x[0] !== 'manifest.json')) await writeFile(dir, f, d);
      await writeFile(dir, 'manifest.json', got.find(x => x[0] === 'manifest.json')[1]);   // por último
      note('✓ Atualizado para ' + mf.version + '. Recarregando…'); setTimeout(() => { try { chrome.runtime.reload(); } catch { } setTimeout(() => location.reload(), 1200); }, 900);
      return { ok: true, msg: 'Atualizado para ' + mf.version };
    } catch (e) { return { ok: false, msg: e.name === 'AbortError' ? 'Cancelado.' : 'Não foi possível atualizar: ' + e.message }; }
  }
  setInterval(() => { if (cfg && !document.hidden) check(); }, 60e3);
  return { check, install, cur, getDir, newer };
})();
