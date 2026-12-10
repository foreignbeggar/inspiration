/* Inspiration — a daily design library.
   Content lives in data/: libraries.json lists the libraries, data/<library>/index.json lists
   entries (oldest first, newest last), data/<library>/<id>.json holds one entry.
   Photos are loaded live from Wikimedia Commons with their credits. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const view = $('#view');
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';

  // ---------- small helpers ----------
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '#');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const getJSON = async (url) => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r.json();
  };
  const heart = (filled) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3.1 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.7 0 5.9 3.8 4.4 7.2C19.5 16.4 12 21 12 21z"/></svg>`;

  // ---------- state ----------
  let libraries = [];
  let lib = null;          // current library object
  let index = [];          // current library's entries (summaries)
  let picked = {};         // data/<library>/photos.json: hand-picked Commons files per entry, hero first
  const entryCache = new Map();
  const filters = { q: '', chip: 'All', sub: '' };
  const SORTS = { added_desc: 'Recently added', added_asc: 'Oldest added', year_desc: 'Year: newest first', year_asc: 'Year: oldest first' };

  const seenKey = () => `seen:${lib.id}`;
  const sortBy = () => { const s = store.get('sort', 'added_desc'); return SORTS[s] ? s : 'added_desc'; };
  const saved = () => store.get('saved', []);           // ["automotive/ferrari-512s-modulo", ...]
  const isSaved = (id) => saved().includes(`${lib.id}/${id}`);
  const toggleSaved = (id) => {
    const key = `${lib.id}/${id}`;
    const s = saved();
    const i = s.indexOf(key);
    if (i >= 0) s.splice(i, 1); else s.push(key);
    store.set('saved', s);
    return i < 0;
  };
  const markSeen = (id) => { const s = store.get(seenKey(), []); if (!s.includes(id)) { s.push(id); store.set(seenKey(), s); } };

  // ---------- Wikimedia Commons photos ----------
  const stripTags = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };

  async function commonsQuery(params, width, minWidth = 640) {
    const p = new URLSearchParams({
      action: 'query', format: 'json', origin: '*', prop: 'imageinfo',
      iiprop: 'url|extmetadata|mime|size', iiurlwidth: String(width), ...params,
    });
    const data = await getJSON(`${COMMONS}?${p}`);
    const pages = Object.values(data?.query?.pages || {});
    if (params.titles) {
      // keep the order the entry lists its files in, so its first file is the hero
      const norm = Object.fromEntries((data?.query?.normalized || []).map((n) => [n.from, n.to]));
      const order = params.titles.split('|').map((t) => norm[t] || t);
      const pos = (t) => { const i = order.indexOf(t); return i < 0 ? order.length : i; };
      pages.sort((a, b) => pos(a.title) - pos(b.title));
    } else {
      pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    }
    return pages.map((pg) => {
      const ii = pg.imageinfo && pg.imageinfo[0];
      if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime) || (ii.width || 0) < minWidth) return null;
      const m = ii.extmetadata || {};
      return {
        title: pg.title,
        src: ii.thumburl || ii.url,
        page: ii.descriptionurl,
        artist: stripTags(m.Artist && m.Artist.value) || 'Unknown author',
        license: stripTags(m.LicenseShortName && m.LicenseShortName.value) || 'see file page',
      };
    }).filter(Boolean);
  }

  const NOT_PHOTO = /(drawing|diagram|schem|svg|patent|blueprint|line[ _-]?art|icon|logo|render|illustration|silhouette|cartoon|sketch|map|zombie)/i;
  const photoScore = (p) => (NOT_PHOTO.test(p.title) ? 2 : 0) + (/\.png$/i.test(p.title) ? 1 : 0);

  async function openverseQuery(q) {
    const key = `ov:${q}`;
    try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < 7 * 864e5) return c.v; } catch { /* ignore */ }
    const p = new URLSearchParams({ q, page_size: '20', mature: 'false' });
    const data = await getJSON(`https://api.openverse.org/v1/images/?${p}`);
    const v = (data.results || []).filter((r) => (r.width || 0) >= 640 && r.url).map((r) => ({
      title: r.title || q,
      src: r.url,
      page: r.foreign_landing_url || r.url,
      artist: r.creator || 'Unknown author',
      license: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(),
      via: r.source ? r.source.charAt(0).toUpperCase() + r.source.slice(1) : 'Openverse',
      hay: `${r.title || ''} ${(r.tags || []).map((x) => x.name).join(' ')}`,
    }));
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch { /* ignore */ }
    return v;
  }

  async function photosFor(entry, width = 1200, max = 16) {
    const key = `ph4:${lib.id}:${entry.id}:${width}`;
    try { const c = sessionStorage.getItem(key); if (c) return JSON.parse(c); } catch { /* ignore */ }
    const spec = { ...(entry.photos || {}) };
    // hand-picked photos (data/<library>/photos.json) replace every automatic source: Commons file
    // names, or {src, page, artist, license, via} for photos hosted elsewhere, in display order
    const pick = Array.isArray(picked[entry.id]) ? picked[entry.id] : null;
    const fileName = (f) => (f.startsWith('File:') ? f : `File:${f}`);
    let list = [];
    try {
      if (pick) {
        const names = pick.filter((f) => typeof f === 'string').slice(0, max === 1 ? 3 : 40); // cards need only the hero
        const found = new Map();
        for (let i = 0; i < names.length; i += 20) {
          (await commonsQuery({ titles: names.slice(i, i + 20).map(fileName).join('|') }, width, 400)).forEach((p) => found.set(p.title, p));
        }
        list = pick.map((f) => (typeof f === 'string' ? found.get(fileName(f).replace(/_/g, ' ')) : (f && f.src ? f : null))).filter(Boolean);
      } else if (Array.isArray(spec.files) && spec.files.length) {
        list = await commonsQuery({ titles: spec.files.slice(0, 20).map(fileName).join('|') }, width);
      }
      if (!pick && list.length < 3 && spec.category) {
        const more = await commonsQuery({ generator: 'categorymembers', gcmtitle: `Category:${spec.category}`, gcmtype: 'file', gcmlimit: '30' }, width);
        list = list.concat(more);
      }
      if (!pick && list.length < 3 && (spec.search || entry.title)) {
        const more = await commonsQuery({ generator: 'search', gsrsearch: `${spec.search || entry.title} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '20' }, width);
        list = list.concat(more);
      }
    } catch (e) { console.warn('Photos unavailable', e); }
    if (!pick && max > 1 && list.length < 10) {
      try {
        // keep only results that name this object (model numbers like 059, G11, C96, or the key words)
        const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
        const words = entry.title.split(/[\s'"()]+/).filter((w) => /\d/.test(w) || w.length > 3).map(norm).filter(Boolean);
        // generic words ('rifle', 'pistol'...) would let unrelated photos through, so match on the distinctive ones
        const GENERIC = /^(rifle|rifles|pistol|pistols|revolver|carbine|shotgun|machine|submachine|automatic|special|purpose|individual|weapon|curved|barrel|volley|harmonica)$/;
        const distinct = words.filter((w) => !GENERIC.test(w));
        const numbered = words.filter((w) => /\d/.test(w) && /[a-z]/.test(w));
        const keys = numbered.length ? numbered : [distinct[distinct.length - 1] || words[words.length - 1]].filter(Boolean);
        const ok = (p) => { const h = norm(p.hay || p.title); return keys.some((w) => h.includes(w)); };
        list = list.concat((await openverseQuery(spec.search || entry.title)).filter(ok));
      } catch (e) { console.warn('Openverse unavailable', e); }
    }
    if (list.length < 3 && spec.related && Array.isArray(spec.related.files)) {
      // no free photos of the object itself: show clearly labelled related ones
      try {
        const rel = await commonsQuery({ titles: spec.related.files.slice(0, 20).map((f) => (f.startsWith('File:') ? f : `File:${f}`)).join('|') }, width);
        list = list.concat(rel.map((p) => ({ ...p, note: spec.related.label || 'Related' })));
      } catch (e) { console.warn('Related photos unavailable', e); }
    }
    const skip = new Set((spec.exclude || []).map((f) => (f.startsWith('File:') ? f : `File:${f}`)));
    const seen = new Set();
    list = list.filter((p) => !skip.has(p.title) && !seen.has(p.src) && seen.add(p.src));
    if (!pick) list = list.map((p, i) => ({ p, i })).sort((a, b) => photoScore(a.p) - photoScore(b.p) || a.i - b.i).map((x) => x.p);
    list = list.slice(0, max);
    if (list.length) { try { sessionStorage.setItem(key, JSON.stringify(list)); } catch { /* ignore */ } }
    return list;
  }

  const creditHtml = (p) => `${p.note ? `<b>${esc(p.note)}</b> · ` : ''}${esc(p.artist)} · ${esc(p.license)} · <a href="${esc(safeUrl(p.page))}" target="_blank" rel="noopener">${esc(p.via || 'Wikimedia Commons')}</a>`;

  function fillPhoto(slot, p, alt) {
    if (!slot) return;
    if (!p) { slot.closest('figure, .photo-block')?.setAttribute('hidden', ''); return; }
    slot.innerHTML = `<button type="button" aria-label="Open photo: ${esc(alt)}"><img alt="${esc(alt)}" loading="lazy" src="${esc(safeUrl(p.src))}"></button>`;
    const img = slot.querySelector('img');
    img.addEventListener('load', () => img.classList.add('on'));
    img.addEventListener('error', () => slot.closest('figure, .photo-block')?.setAttribute('hidden', ''));
    slot.querySelector('button').addEventListener('click', () => openLightbox(p, alt));
    const cap = slot.parentElement.querySelector('.credit');
    if (cap) cap.innerHTML = creditHtml(p);
  }

  function openLightbox(p, alt) {
    $('#lbImg').src = safeUrl(p.src); $('#lbImg').alt = alt;
    $('#lbCap').innerHTML = creditHtml(p);
    $('#lightbox').hidden = false; $('#lbClose').focus();
  }
  $('#lbClose').addEventListener('click', () => { $('#lightbox').hidden = true; });
  $('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') $('#lightbox').hidden = true; });

  // ---------- data ----------
  async function loadEntry(id) {
    const k = `${lib.id}/${id}`;
    if (!entryCache.has(k)) {
      const p = getJSON(`data/${encodeURIComponent(lib.id)}/${encodeURIComponent(id)}.json`);
      p.catch(() => entryCache.delete(k)); // don't remember failures: retry next time
      entryCache.set(k, p);
    }
    return entryCache.get(k);
  }

  async function useLibrary(id) {
    lib = libraries.find((l) => l.id === id && l.status === 'active') || libraries.find((l) => l.status === 'active');
    store.set('library', lib.id);
    $('#libName').textContent = lib.name;
    document.body.dataset.lib = lib.id;
    [index, picked] = await Promise.all([
      getJSON(`data/${encodeURIComponent(lib.id)}/index.json`),
      getJSON(`data/${encodeURIComponent(lib.id)}/photos.json`).catch(() => ({})),
    ]);
  }

  // ---------- views ----------
  function setTab(tab) {
    document.querySelectorAll('.tabs a').forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  async function renderEntry(id, { isToday = false } = {}) {
    setTab(isToday ? 'today' : '');
    let e;
    try { e = await loadEntry(id); } catch (err) {
      console.error(err);
      view.innerHTML = '<p class="empty">Could not load this entry. <a href="javascript:location.reload()">Try again</a></p>';
      return;
    }
    markSeen(e.id);
    const dayNo = index.findIndex((x) => x.id === e.id) + 1;
    const fields = lib.fields || {};
    const tags = [
      `<span class="tag hot">${esc(e.type)}</span>`,
      ...(e.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`),
      `<span class="tag plain">${isToday ? 'Today' : `No. ${dayNo}`} · ${esc(e.readMinutes || 5)} min read</span>`,
    ].join('');
    const on = isSaved(e.id);
    view.innerHTML = `
      <article>
        <div class="photo-block"><div class="ph hero" data-slot="0"></div><p class="credit hero-credit"></p></div>
        <div class="pad">
          <div class="tags">${tags}</div>
          <h1>${esc(e.title)}</h1>
          <p class="sub">${esc(e.subtitle)}</p>
          <div class="actions">
            <button class="btn save" id="saveBtn" aria-pressed="${on}">${heart(on)}<span>${on ? 'Saved' : 'Save'}</span></button>
            <a class="btn" href="#library" id="moreBtn">More from ${esc(e.studio)}</a>
          </div>
        </div>
        <section><h2>${esc(fields.story || 'The story')}</h2>${(e.story || []).map((p) => `<p>${esc(p)}</p>`).join('')}</section>
        <div class="strip">${[1, 2, 3, 4].map((i) => `<figure><div class="ph" data-slot="${i}"></div><figcaption class="credit"></figcaption></figure>`).join('')}</div>
        <section><h2>${esc(fields.design || 'The design')}</h2>
          <div class="moves">${(e.design || []).map((d) => `<div><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></div>`).join('')}</div>
        </section>
        <div class="pair">${[5, 6].map((i) => `<figure><div class="ph" data-slot="${i}"></div><figcaption class="credit"></figcaption></figure>`).join('')}</div>
        ${(e.videos || []).length ? `<section><h2>Watch</h2><div class="videos">${e.videos.map((v) => `<figure class="video"><button class="yt" data-yt="${esc(v.id)}" aria-label="Play video: ${esc(v.title)}"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg"><span class="play" aria-hidden="true">▶</span></button><figcaption class="credit">${esc(v.title)}${v.channel ? ` · ${esc(v.channel)}` : ''}</figcaption></figure>`).join('')}</div></section>` : ''}
        <section><h2>Specs</h2>
          <table><tbody>${(e.specs || []).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
        </section>
        ${e.why ? `<div class="why"><h2>Why it matters</h2><p>${esc(e.why)}</p></div>` : ''}
        <section id="moreSec" hidden><h2>More photos</h2><div class="more" id="more"></div></section>
        <section><h2>More photos &amp; video elsewhere</h2>
          <div class="links">${[
            ...(e.gallery || []).map((g) => [g.title, g.url]),
            ['Google Images', `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(e.photos?.search || e.title)}`],
            ['Yandex Images', `https://yandex.com/images/search?text=${encodeURIComponent(e.photos?.search || e.title)}`],
            ['YouTube', `https://www.youtube.com/results?search_query=${encodeURIComponent(e.title)}`],
          ].map(([t, u]) => `<a class="chip link" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</div>
          <p class="credit">These open other sites; their photos stay with their owners.</p>
        </section>
        <div class="sources">Sources: ${(e.sources || []).map((s) => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(' · ')}<br>Photos: Wikimedia Commons and Openverse, credited under each image.</div>
      </article>`;
    window.scrollTo(0, 0);

    $('#saveBtn').addEventListener('click', (ev) => {
      const now = toggleSaved(e.id);
      const b = ev.currentTarget;
      b.setAttribute('aria-pressed', String(now));
      b.innerHTML = `${heart(now)}<span>${now ? 'Saved' : 'Save'}</span>`;
    });
    $('#moreBtn').addEventListener('click', () => {
      if (lib.chips) { filters.chip = 'All'; filters.sub = ''; filters.q = e.studio; } // chip libraries filter by domain/role, so search the maker instead
      else { filters.chip = e.studio; filters.q = ''; }
    });
    view.querySelectorAll('.yt').forEach((b) => b.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&rel=0`;
      f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      b.replaceWith(f);
    }));

    const photos = await photosFor(e);
    if (!view.contains(document.querySelector('[data-slot="0"]'))) return;
    for (let i = 0; i <= 6; i++) fillPhoto(view.querySelector(`[data-slot="${i}"]`), photos[i], `${e.title}, photo ${i + 1}`);
    const rest = photos.slice(7);
    if (rest.length) {
      $('#more').innerHTML = rest.map((_, i) => `<figure><div class="ph" data-slot="${i + 7}"></div><figcaption class="credit"></figcaption></figure>`).join('');
      $('#moreSec').hidden = false;
      rest.forEach((p, i) => fillPhoto(view.querySelector(`[data-slot="${i + 7}"]`), p, `${e.title}, photo ${i + 8}`));
    }
  }

  function cardHtml(x) {
    return `<a class="card" href="#car/${encodeURIComponent(x.id)}">
      <div class="ph" data-thumb="${esc(x.id)}"></div>
      <b>${esc(x.title)}</b>
      <small>${esc(x.studio)} · ${esc(x.year)}${isSaved(x.id) ? ' · <span class="dot">♥</span>' : ''}</small></a>`;
  }

  async function fillThumbs() {
    for (const el of view.querySelectorAll('[data-thumb]')) {
      const id = el.dataset.thumb;
      loadEntry(id).then((e) => photosFor(e, 480, 1)).then((ps) => {
        if (!ps[0] || !document.body.contains(el)) return;
        // a related photo (not the weapon itself) gets a badge so the card doesn't pass it off as the real thing
        el.innerHTML = `<img alt="" loading="lazy" src="${esc(safeUrl(ps[0].src))}">${ps[0].note ? '<span style="position:absolute;left:6px;bottom:6px;padding:2px 7px;border-radius:9px;background:rgba(21,21,21,.8);color:#fff;font-size:11px;font-weight:600">Related photo</span>' : ''}`;
        const img = el.querySelector('img');
        img.addEventListener('load', () => img.classList.add('on'));
      }).catch(() => {});
    }
  }

  function renderLibrary() {
    setTab('library');
    const seen = store.get(seenKey(), []);
    // a library can name two index fields to filter by (libraries.json "chips", e.g. domain then role);
    // picking a first-level chip (Air) shows a second row with only its roles (Fighter, Helicopter...)
    const [f1, f2] = lib.chips || [];
    let chips, subs = [];
    if (f1) {
      chips = ['All', ...new Set(index.map((x) => x[f1]).filter(Boolean))].sort((a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)));
      if (!chips.includes(filters.chip)) filters.chip = 'All';
      if (f2 && filters.chip !== 'All') subs = [...new Set(index.filter((x) => x[f1] === filters.chip).map((x) => x[f2]).filter(Boolean))].sort();
      if (!subs.includes(filters.sub)) filters.sub = '';
    } else {
      const studios = [...new Set(index.map((x) => x.studio))].sort();
      const types = [...new Set(index.map((x) => x.type))].sort();
      chips = ['All', ...types, ...studios];
      if (!chips.includes(filters.chip)) filters.chip = 'All';
    }
    view.innerHTML = `
      <div class="page-head">
        <h1>Library</h1>
        <p class="count">${index.length} in the library · ${seen.length} seen · ${saved().filter((k) => k.startsWith(lib.id + '/')).length} saved</p>
        <label for="q" class="sr" hidden>Search</label>
        <div class="search-row">
          <input id="q" class="search" type="search" placeholder="Search names, designers, studios" value="${esc(filters.q)}" aria-label="Search the library">
          <label class="sort"><span class="sr">Sort</span>
            <select id="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${k === sortBy() ? ' selected' : ''}>${v}</option>`).join('')}</select>
          </label>
        </div>
      </div>
      <div class="chips" role="group" aria-label="Filter">${chips.map((c) => `<button class="chip" aria-pressed="${c === filters.chip}">${esc(c)}</button>`).join('')}</div>
      ${subs.length ? `<div class="chips sub" role="group" aria-label="Filter by role">${subs.map((c) => `<button class="chip" aria-pressed="${c === filters.sub}">${esc(c)}</button>`).join('')}</div>` : ''}
      <div class="grid" id="grid"></div>`;
    const draw = () => {
      const q = filters.q.toLowerCase();
      const s = sortBy();
      const ordered = index.map((x, i) => ({ x, i }));
      ordered.sort((a, b) => {
        if (s === 'added_asc') return a.i - b.i;
        if (s === 'year_desc') return (Number(b.x.year) || 0) - (Number(a.x.year) || 0) || b.i - a.i;
        if (s === 'year_asc') return (Number(a.x.year) || 0) - (Number(b.x.year) || 0) || b.i - a.i;
        return b.i - a.i;
      });
      const list = ordered.map((o) => o.x).filter((x) => {
        const chipOk = f1
          ? (filters.chip === 'All' || x[f1] === filters.chip) && (!filters.sub || x[f2] === filters.sub)
          : filters.chip === 'All' || x.type === filters.chip || x.studio === filters.chip;
        const hay = `${x.title} ${x.studio} ${x.designer || ''} ${x.year} ${f1 ? x[f1] : ''} ${f2 ? x[f2] : ''}`.toLowerCase();
        return chipOk && (!q || hay.includes(q));
      });
      $('#grid').innerHTML = list.length ? list.map(cardHtml).join('') : '<p class="empty">Nothing matches.</p>';
      fillThumbs();
    };
    $('#q').addEventListener('input', (e) => { filters.q = e.target.value; draw(); });
    $('#sort').addEventListener('change', (e) => { store.set('sort', e.target.value); draw(); });
    view.querySelectorAll('.chips:not(.sub) .chip').forEach((b) => b.addEventListener('click', () => {
      filters.chip = b.textContent;
      if (f1) { filters.sub = ''; renderLibrary(); return; } // redraw so the role row matches the new domain
      view.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      draw();
    }));
    view.querySelectorAll('.chips.sub .chip').forEach((b) => b.addEventListener('click', () => {
      filters.sub = filters.sub === b.textContent ? '' : b.textContent; // tap again to clear
      view.querySelectorAll('.chips.sub .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === filters.sub)));
      draw();
    }));
    draw();
  }

  function renderSaved() {
    setTab('saved');
    const ids = saved().filter((k) => k.startsWith(lib.id + '/')).map((k) => k.slice(lib.id.length + 1));
    const list = index.filter((x) => ids.includes(x.id)).reverse();
    view.innerHTML = `
      <div class="page-head"><h1>Saved</h1><p class="count">${list.length} saved in ${esc(lib.name)}</p></div>
      <div class="grid">${list.length ? list.map(cardHtml).join('') : '<p class="empty">Tap Save on any piece and it lands here.</p>'}</div>`;
    fillThumbs();
  }

  // ---------- library switcher ----------
  function openSheet() {
    $('#libList').innerHTML = libraries.map((l) => {
      const active = l.id === lib.id;
      const badge = active ? 'Active' : l.status === 'active' ? 'Open' : 'Coming later';
      return `<button class="lib${active ? ' active' : ''}" data-lib="${esc(l.id)}" ${l.status === 'active' ? '' : 'disabled'}>
        <span class="row"><span class="name">${esc(l.name)}</span><span class="badge">${badge}</span></span>
        <p>${esc(l.description)}</p></button>`;
    }).join('');
    $('#libList').querySelectorAll('button[data-lib]:not([disabled])').forEach((b) => b.addEventListener('click', async () => {
      await useLibrary(b.dataset.lib); closeSheet(); location.hash = ''; route();
    }));
    $('#sheet').hidden = false; $('#sheetClose').focus();
  }
  const closeSheet = () => { $('#sheet').hidden = true; };
  $('#libBtn').addEventListener('click', openSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); $('#lightbox').hidden = true; } });

  // ---------- surprise ----------
  $('#surpriseBtn').addEventListener('click', () => {
    const seen = store.get(seenKey(), []);
    const current = decodeURIComponent((location.hash.match(/^#car\/(.+)$/) || [])[1] || '');
    let pool = index.filter((x) => !seen.includes(x.id) && x.id !== current);
    if (!pool.length) pool = index.filter((x) => x.id !== current);
    if (!pool.length) return;
    location.hash = `car/${encodeURIComponent(pool[Math.floor(Math.random() * pool.length)].id)}`;
  });

  // ---------- routing ----------
  async function libraryOf(id) {
    if (index.some((x) => x.id === id)) return lib.id;
    for (const l of libraries.filter((x) => x.status === 'active' && x.id !== lib.id)) {
      try { if ((await getJSON(`data/${encodeURIComponent(l.id)}/index.json`)).some((x) => x.id === id)) return l.id; } catch { /* skip */ }
    }
    return lib.id;
  }

  async function route() {
    const h = location.hash.replace(/^#/, '');
    if (h === 'library') return renderLibrary();
    if (h === 'saved') return renderSaved();
    const asLib = libraries.find((l) => l.id === h && l.status === 'active');
    if (asLib) { if (asLib.id !== lib.id) await useLibrary(asLib.id); return renderEntry(index[index.length - 1].id, { isToday: true }); }
    const m = h.match(/^car\/(.+)$/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      const lid = await libraryOf(id);
      if (lid !== lib.id) await useLibrary(lid);
      return renderEntry(id);
    }
    if (!index.length) { view.innerHTML = '<p class="empty">No entries yet — the first one arrives tomorrow morning.</p>'; return; }
    return renderEntry(index[index.length - 1].id, { isToday: true });
  }
  window.addEventListener('hashchange', route);

  // ---------- start ----------
  (async () => {
    try {
      libraries = await getJSON('data/libraries.json');
      await useLibrary(store.get('library', 'automotive'));
      route();
    } catch (e) {
      console.error(e);
      view.innerHTML = '<p class="empty">Could not load the library. Try again in a moment.</p>';
    }
  })();
})();
