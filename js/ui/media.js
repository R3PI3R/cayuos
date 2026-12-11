// CayuOS · interface · Présentations, Visionneuse PDF, Musiques, Vidéos

import { D, hydrate, getBlob, importFiles } from './data.js';
import { $, $$, esc, ic, X, APPS, appIc, ficon, fdate, toast, actionSheet, defaultFolder } from './common.js';
import { RENDER, withStart } from './apps.js';
import { THEMES } from '../core/odf.js';

/* ======================= Présentations ======================= */
export function slideHTML(s, theme, edit = false) {
  const th = THEMES[theme] || THEMES.papier;
  const isTitle = s.layout === 'title';
  const lines = String(s.body || '').split('\n');
  const showLines = edit ? lines : lines.filter(l => l.trim());
  const img = s.img && !isTitle && D.state.N[s.img] && !D.state.N[s.img].trash;
  return `<div class="sl${isTitle ? ' is-title' : ''}${img ? ' has-img' : ''}" style="--sl-fond:${th.bg};--sl-encre:${th.ink};--sl-accent:${th.accent}">
<div class="sl-t"${edit ? ' contenteditable="plaintext-only" spellcheck="true" lang="fr" data-ph="Titre de la diapositive"' : ''}>${esc(s.title || '')}</div><i class="sl-bar"></i>
<div class="sl-b"${edit ? ` contenteditable="true" spellcheck="true" lang="fr" data-ph="${isTitle ? 'Sous-titre' : 'Un point par ligne'}"` : ''}><ul>${showLines.length ? showLines.map(l => `<li>${esc(l)}</li>`).join('') : '<li></li>'}</ul></div>
${img ? `<img class="sl-img" alt="" data-blob="${esc(s.img)}">` : ''}</div>`;
}

function present(n, start = 0) {
  let i = start;
  const ov = document.createElement('div');
  ov.className = 'present';
  ov.innerHTML = `<div class="pres-stage"></div><div class="pres-bar"><button data-p="prev" aria-label="Diapositive précédente">${ic('back', 22, 2.2)}</button><span></span><button data-p="next" aria-label="Diapositive suivante">${ic('fwd', 22, 2.2)}</button><button data-p="x">Quitter</button></div>`;
  document.body.append(ov);
  const draw = () => { $('.pres-stage', ov).innerHTML = slideHTML(n.slides[i], n.theme); hydrate(ov); $('.pres-bar span', ov).textContent = `${i + 1} / ${n.slides.length}`; };
  const go = d => { i = Math.max(0, Math.min(n.slides.length - 1, i + d)); draw(); };
  const close = () => { removeEventListener('keydown', key, true); ov.remove(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} };
  const key = e => {
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(-1); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  };
  addEventListener('keydown', key, true);
  ov.addEventListener('click', e => {
    const p = e.target.closest('[data-p]')?.dataset.p;
    if (p === 'x') return close();
    if (p === 'prev') return go(-1);
    if (p === 'next' || e.target.closest('.pres-stage')) return go(1);
  });
  try { ov.requestFullscreen?.().catch(() => {}); } catch (e) {}
  draw();
}

function pickImage(cb) {
  const imgs = D.fs.all('img').sort((a, c) => c.mtime - a.mtime);
  const d = document.createElement('div');
  d.className = 'dlg';
  d.innerHTML = `<form><h3>Choisir une image</h3><div class="imgpick">${imgs.map(n => `<button type="button" data-id="${esc(n.id)}" aria-label="${esc(n.name)}"><img alt="" data-blob="${esc(n.id)}"></button>`).join('') || '<p class="meta">Aucune image pour l’instant.</p>'}</div><div class="row"><label class="tbtn">${ic('up', 15)} Importer depuis le téléphone<input type="file" accept="image/*" hidden></label><span class="grow"></span><button type="button" class="tbtn" data-x>Annuler</button></div></form>`;
  document.body.append(d);
  hydrate(d);
  const close = () => d.remove();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) return close(); const b = e.target.closest('[data-id]'); if (b) { close(); cb(b.dataset.id); } });
  $('input', d).onchange = async e => { const f = e.target.files[0]; if (!f) return; const pid = D.state.N['f-images'] && !D.fs.inTrash('f-images') ? 'f-images' : 'telechargements'; const [id] = await importFiles([f], pid); close(); cb(id); };
  $('form', d).onsubmit = e => e.preventDefault();
}

RENDER.pres = withStart('pres', (w, b) => {
  const n = D.state.N[w.node];
  w.setTitle(n.name);
  if (!Array.isArray(n.slides) || !n.slides.length) n.slides = [{ layout: 'title', title: '', body: '' }];
  if (!n.theme) n.theme = 'papier';
  let cur = Math.min(w.cur || 0, n.slides.length - 1);
  b.innerHTML = `<div class="pz"><div class="ptool">
<button class="tbtn" data-a="add">${ic('plus', 15)} Diapositive</button><button class="tbtn" data-a="dup" aria-label="Dupliquer la diapositive">${ic('copy', 15)}</button><button class="tbtn" data-a="up" aria-label="Monter la diapositive">${ic('up', 15)}</button><button class="tbtn" data-a="down" aria-label="Descendre la diapositive">${ic('down', 15)}</button><button class="tbtn" data-a="del" aria-label="Supprimer la diapositive">${ic('trash', 15)}</button><span class="vs"></span>
<div class="seg" data-a="layout"><button data-v="title">Titre</button><button data-v="content">Contenu</button></div><button class="tbtn" data-a="img">${ic('photos', 15)} Image</button><span class="vs"></span>
<div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button data-theme="${k}" title="${t.name}" aria-label="Thème ${t.name}" style="--sl-fond:${t.bg};--sl-accent:${t.accent}"></button>`).join('')}</div><span class="grow"></span>
<button class="btnp" data-a="play">${ic('fwd', 15, 2.4)} Présenter</button></div>
<div class="pmain"><aside class="pthumbs"></aside><section class="pstage"></section></div><div class="wstat"><span class="sv">Enregistré</span><span class="pc"></span></div></div>`;
  const thumbs = $('.pthumbs', b), stage = $('.pstage', b), sv = $('.sv', b);
  let t, dirty = false;
  const save = () => { dirty = true; sv.textContent = 'Modification…'; clearTimeout(t); t = setTimeout(w.flush, 600); };
  w.flush = () => { if (!dirty || !D.state.N[w.node]) return; dirty = false; clearTimeout(t); D.fs.touch(w.node, { slides: n.slides, theme: n.theme }); sv.textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  const drawThumbs = () => {
    thumbs.innerHTML = n.slides.map((s, i) => `<button class="th${i === cur ? ' on' : ''}" data-i="${i}" aria-label="Diapositive ${i + 1}"><b>${i + 1}</b>${slideHTML(s, n.theme)}</button>`).join('');
    hydrate(thumbs);
    $('.pc', b).textContent = `Diapositive ${cur + 1} sur ${n.slides.length}`;
    $$('[data-theme]', b).forEach(x => x.classList.toggle('on', x.dataset.theme === n.theme));
    $$('[data-a="layout"] button', b).forEach(x => x.classList.toggle('on', (n.slides[cur].layout === 'title' ? 'title' : 'content') === x.dataset.v));
  };
  const readBody = el => { const lis = $$('li', el); return (lis.length ? lis.map(li => li.textContent.replace(/\n/g, ' ')) : (el.innerText || '').split('\n')).join('\n').replace(/\n+$/, ''); };
  const drawStage = () => {
    stage.innerHTML = slideHTML(n.slides[cur], n.theme, true);
    hydrate(stage);
    const ti = $('.sl-t', stage), bo = $('.sl-b', stage);
    ti.addEventListener('input', () => { n.slides[cur].title = ti.textContent.replace(/\n/g, ' '); save(); updThumb(); });
    ti.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bo.focus(); } });
    bo.addEventListener('input', () => { if (!$('ul', bo)) { const txt = bo.innerText; bo.innerHTML = `<ul>${txt.split('\n').map(l => `<li>${esc(l)}</li>`).join('')}</ul>`; } n.slides[cur].body = readBody(bo); save(); updThumb(); });
    [ti, bo].forEach(el => el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }));
    drawThumbs();
  };
  const updThumb = () => { const th = $(`.th[data-i="${cur}"]`, thumbs); if (th) { th.innerHTML = `<b>${cur + 1}</b>${slideHTML(n.slides[cur], n.theme)}`; hydrate(th); } };
  const select = i => { cur = Math.max(0, Math.min(n.slides.length - 1, i)); w.cur = cur; drawStage(); $(`.th[data-i="${cur}"]`, thumbs)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  b.addEventListener('click', e => {
    const th = e.target.closest('.th'); if (th) return select(+th.dataset.i);
    const tm = e.target.closest('[data-theme]'); if (tm) { n.theme = tm.dataset.theme; save(); return drawStage(); }
    const lv = e.target.closest('[data-a="layout"] [data-v]'); if (lv) { n.slides[cur].layout = lv.dataset.v === 'title' ? 'title' : 'content'; save(); return drawStage(); }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'add') {
      const add = layout => { n.slides.splice(cur + 1, 0, { layout, title: '', body: '' }); save(); select(cur + 1); setTimeout(() => $('.sl-t', stage)?.focus(), 30); };
      if (w.mobile) return actionSheet('Nouvelle diapositive', [{ label: 'Diapositive de contenu', icon: 'list', fn: () => add('content') }, { label: 'Diapositive de titre', icon: 'pres', fn: () => add('title') }]);
      const r = e.target.closest('button').getBoundingClientRect();
      return X.ctx ? X.ctx(r.left, r.bottom + 4, [['Diapositive de contenu', '', () => add('content')], ['Diapositive de titre', '', () => add('title')]]) : add('content');
    }
    if (a === 'dup') { n.slides.splice(cur + 1, 0, JSON.parse(JSON.stringify(n.slides[cur]))); save(); return select(cur + 1); }
    if (a === 'del') { if (n.slides.length === 1) { n.slides[0] = { layout: 'content', title: '', body: '' }; } else n.slides.splice(cur, 1); save(); return select(Math.min(cur, n.slides.length - 1)); }
    if (a === 'up' && cur > 0) { [n.slides[cur - 1], n.slides[cur]] = [n.slides[cur], n.slides[cur - 1]]; save(); return select(cur - 1); }
    if (a === 'down' && cur < n.slides.length - 1) { [n.slides[cur + 1], n.slides[cur]] = [n.slides[cur], n.slides[cur + 1]]; save(); return select(cur + 1); }
    if (a === 'img') {
      const s = n.slides[cur];
      const choose = () => pickImage(id => { s.img = id; if (s.layout === 'title') s.layout = 'content'; save(); drawStage(); });
      if (s.img) return actionSheet('Image de la diapositive', [{ label: 'Changer d’image', icon: 'photos', fn: choose }, { label: 'Retirer l’image', icon: 'trash', danger: true, fn: () => { delete s.img; save(); drawStage(); } }]);
      return choose();
    }
    if (a === 'play') { w.flush(); present(n, cur); }
  });
  b.addEventListener('keydown', e => {
    if (e.target.isContentEditable) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select(cur + 1); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select(cur - 1); }
  });
  w.refresh = () => { if (D.state.N[w.node] && D.state.N[w.node].name !== w.title) w.setTitle(D.state.N[w.node].name); };
  drawStage();
});

/* ======================= Visionneuse PDF (pdf.js, Apache 2.0) ======================= */
let pdfjs = null;
async function loadPdfjs() {
  if (pdfjs) return pdfjs;
  pdfjs = await import('../../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return pdfjs;
}
function library(w, b, type, emptyText, onPick) {
  const L = D.fs.all(type).sort((a, c) => a.name.localeCompare(c.name, 'fr'));
  b.innerHTML = `<div class="lib"><h3>${esc(APPS[w.app].t)}</h3>${L.length ? `<div class="rec">${L.map(n => `<button data-id="${esc(n.id)}"><span class="ico">${ficon(n, 28)}</span><span><b>${esc(n.name)}</b><small>${esc(D.fs.path(n.parent).filter(p => p.id !== 'root').map(p => p.name).join(' › '))}</small></span><time>${esc(fdate(n.mtime))}</time></button>`).join('')}</div>` : `<p class="empty">${esc(emptyText)}</p>`}</div>`;
  b.onclick = e => { const r = e.target.closest('[data-id]'); if (r) { b.onclick = null; onPick(r.dataset.id); } };
}
RENDER.pdf = (w, b) => {
  if (!w.node || !D.state.N[w.node]) { w.setTitle('Visionneuse PDF'); return library(w, b, 'pdf', 'Aucun PDF pour l’instant. Importez-en depuis Fichiers.', id => { w.node = id; RENDER.pdf(w, b); X.saveSession?.(); }); }
  const n = D.state.N[w.node];
  w.setTitle(n.name);
  let zoom = 1, doc = null, io = null;
  b.innerHTML = `<div class="pdfv"><div class="ftool"><span class="pg"><span class="chargeur" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span> Chargement…</span><span class="grow"></span><button class="tbtn" data-z="-" aria-label="Réduire">−</button><button class="tbtn" data-z="fit">Ajuster</button><button class="tbtn" data-z="+" aria-label="Agrandir">+</button></div><div class="pages" tabindex="0"></div></div>`;
  const pages = $('.pages', b), pg = $('.pg', b);
  const render = async () => {
    if (!doc) return;
    io && io.disconnect();
    pages.innerHTML = '';
    const width = pages.clientWidth - 24;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const scale = Math.max(0.3, (width / base.width) * zoom);
    for (let i = 1; i <= doc.numPages; i++) {
      const c = document.createElement('canvas');
      c.className = 'pdfpage'; c.dataset.p = i;
      c.style.width = Math.round(base.width * scale) + 'px'; c.style.height = Math.round(base.height * scale) + 'px';
      pages.append(c);
    }
    const drawn = new Set();
    io = new IntersectionObserver(async ents => {
      for (const en of ents) {
        if (!en.isIntersecting) continue;
        const c = en.target, i = +c.dataset.p;
        if (drawn.has(i)) continue;
        drawn.add(i);
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: scale * dpr });
        c.width = vp.width; c.height = vp.height;
        c.style.height = Math.round(vp.height / dpr) + 'px';
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise.catch(() => {});
      }
    }, { root: pages, rootMargin: '400px 0px' });
    $$('canvas', pages).forEach(c => io.observe(c));
  };
  pages.addEventListener('scroll', () => {
    const cs = $$('canvas', pages); const top = pages.scrollTop + pages.clientHeight / 3;
    let k = 1; for (const c of cs) if (c.offsetTop <= top) k = +c.dataset.p;
    if (doc) pg.textContent = `Page ${k} sur ${doc.numPages}`;
  });
  b.addEventListener('click', e => { const z = e.target.closest('[data-z]')?.dataset.z; if (!z) return; zoom = z === 'fit' ? 1 : Math.max(0.5, Math.min(3, zoom * (z === '+' ? 1.25 : 0.8))); render(); });
  (async () => {
    try {
      const lib = await loadPdfjs();
      const blob = await getBlob(w.node);
      if (!blob) throw new Error('Fichier introuvable');
      doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: new URL('../../vendor/pdfjs/standard_fonts/', import.meta.url).href, isEvalSupported: false }).promise;
      pg.textContent = `Page 1 sur ${doc.numPages}`;
      await render();
    } catch (err) {
      console.error(err);
      pages.innerHTML = `<div class="soon"><div><h3>Ce PDF n’a pas pu s’ouvrir</h3><p>Il est peut-être protégé par un mot de passe ou abîmé. Vous pouvez l’exporter pour l’ouvrir ailleurs.</p></div></div>`;
      pg.textContent = '';
    }
  })();
  let rt;
  w.onresize = () => { clearTimeout(rt); rt = setTimeout(render, 200); };
  new ResizeObserver(() => w.onresize()).observe(pages);
  w.onclose = () => { io && io.disconnect(); doc && doc.destroy(); };
};

/* ======================= Musiques ======================= */
const tfmt = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
RENDER.audio = (w, b) => {
  w.setTitle('Musiques');
  const tracks = () => D.fs.all('audio').sort((a, c) => a.name.localeCompare(c.name, 'fr', { numeric: true }));
  b.innerHTML = `<div class="mus"><div class="mlist"></div><div class="mbar"><div class="mnow">${appIc('audio', 40)}<span><b>Aucun morceau</b><small>Choisissez un morceau dans la liste</small></span></div><div class="mctl"><button class="tbtn" data-m="prev" aria-label="Morceau précédent">${ic('back', 16, 2.2)}</button><button class="btnp mplay" data-m="play" aria-label="Lecture">▶</button><button class="tbtn" data-m="next" aria-label="Morceau suivant">${ic('fwd', 16, 2.2)}</button></div><div class="mseek"><span class="t0">0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Position"><span class="t1">0:00</span></div><input class="mvol" type="range" min="0" max="100" value="90" aria-label="Volume"></div><audio preload="metadata"></audio></div>`;
  const au = $('audio', b), list = $('.mlist', b), seek = $('.mseek input', b);
  let curId = null;
  const draw = () => {
    const L = tracks();
    list.innerHTML = L.length ? L.map((n, i) => `<button data-id="${esc(n.id)}" class="${n.id === curId ? 'on' : ''}"><span class="no">${n.id === curId && !au.paused ? '♪' : i + 1}</span><span><b>${esc(n.name.replace(/\.[^.]+$/, ''))}</b><small>${esc(D.fs.path(n.parent).filter(p => p.id !== 'root').map(p => p.name).join(' › '))}</small></span></button>`).join('') : `<p class="empty">Aucune musique pour l’instant. Importez des fichiers MP3 ou M4A depuis Fichiers : ils apparaîtront ici.</p>`;
  };
  const play = async id => {
    const n = D.state.N[id]; if (!n) return;
    const blob = await getBlob(id); if (!blob) return toast('Fichier introuvable.');
    if (au.dataset.url) URL.revokeObjectURL(au.dataset.url);
    au.dataset.url = URL.createObjectURL(blob); au.src = au.dataset.url; curId = id; w.node = id;
    $('.mnow b', b).textContent = n.name.replace(/\.[^.]+$/, '');
    $('.mnow small', b).textContent = D.fs.path(n.parent).filter(p => p.id !== 'root').map(p => p.name).join(' › ');
    au.play().catch(() => {});
    draw();
  };
  const step = d => { const L = tracks(); if (!L.length) return; const i = L.findIndex(n => n.id === curId); play(L[(i + d + L.length) % L.length].id); };
  au.addEventListener('play', () => { $('.mplay', b).textContent = '❚❚'; draw(); });
  au.addEventListener('pause', () => { $('.mplay', b).textContent = '▶'; draw(); });
  au.addEventListener('ended', () => step(1));
  au.addEventListener('timeupdate', () => { $('.t0', b).textContent = tfmt(au.currentTime); $('.t1', b).textContent = tfmt(au.duration); if (!seek.dataset.drag) seek.value = au.duration ? (au.currentTime / au.duration) * 1000 : 0; });
  seek.addEventListener('input', () => { seek.dataset.drag = '1'; if (au.duration) au.currentTime = (seek.value / 1000) * au.duration; });
  seek.addEventListener('change', () => delete seek.dataset.drag);
  $('.mvol', b).addEventListener('input', e => (au.volume = e.target.value / 100));
  b.addEventListener('click', e => {
    const r = e.target.closest('[data-id]'); if (r) return play(r.dataset.id);
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (m === 'play') { if (!curId) { const L = tracks(); if (L[0]) play(L[0].id); } else au.paused ? au.play() : au.pause(); }
    if (m === 'prev') step(-1);
    if (m === 'next') step(1);
  });
  w.refresh = draw;
  w.onopen = o => { if (o.node) play(o.node); };
  w.onclose = () => { au.pause(); if (au.dataset.url) URL.revokeObjectURL(au.dataset.url); };
  draw();
  if (w.node && D.state.N[w.node]) play(w.node);
};

/* ======================= Vidéos ======================= */
RENDER.video = (w, b) => {
  w.setTitle('Vidéos');
  const vids = () => D.fs.all('video').sort((a, c) => a.name.localeCompare(c.name, 'fr', { numeric: true }));
  b.innerHTML = `<div class="vid"><div class="vstage"><div class="soon"><div>${appIc('video', 56)}<h3>Vidéos</h3><p>Choisissez une vidéo.</p></div></div></div><div class="vlist"></div></div>`;
  const stage = $('.vstage', b), list = $('.vlist', b);
  let url = null;
  const draw = () => {
    const L = vids();
    list.innerHTML = L.length ? L.map(n => `<button data-id="${esc(n.id)}" class="${n.id === w.node ? 'on' : ''}"><span class="ico">${ficon(n, 28)}</span><b>${esc(n.name)}</b></button>`).join('') : '<p class="empty">Aucune vidéo. Importez des fichiers MP4 ou MOV depuis Fichiers.</p>';
  };
  const play = async id => {
    const n = D.state.N[id]; if (!n) return;
    const blob = await getBlob(id); if (!blob) return toast('Fichier introuvable.');
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    stage.innerHTML = '<video controls playsinline autoplay></video>';
    $('video', stage).src = url;
    w.node = id; w.setTitle(n.name); draw(); X.saveSession?.();
  };
  b.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) play(r.dataset.id); });
  w.refresh = draw;
  w.onopen = o => { if (o.node) play(o.node); };
  w.onclose = () => { $('video', stage)?.pause(); if (url) URL.revokeObjectURL(url); };
  draw();
  if (w.node && D.state.N[w.node]) play(w.node);
};
