/**
 * Content page for a selected section. Presentation only: it never owns
 * navigation state. app.js (S.mode/S.book/S.section) decides when it opens and
 * closes, and passes callbacks for the two back actions.
 *
 * Horizontal model: a native overflow-x scroller (so touch swiping, trackpad
 * swipes and scroll-snap work for free). Vertical wheel input is translated
 * into one-panel steps, only while the pointer is over this page and only while
 * there is a panel to move to. At either end the event is left alone.
 */
const ContentPage = (() => {
  const root = document.getElementById('content');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const PITCH = 7;
  /** @type {null|object} */ let st = null;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M4 16v3.2c0 .5.3.8.8.8h14.4c.5 0 .8-.3.8-.8V16"/></svg>';

  /* ---------- rendering ---------- */
  function card(it, panelTitle) {
    const name = it.label || panelTitle || 'T Bank logo';
    const dl = it.download
      ? `<a class="cp-dl" href="${esc(it.download.href)}" download="${esc(it.download.filename)}" aria-label="${esc(it.download.label)}">${DL}</a>` : '';
    return `<figure class="cp-fig"><div class="cp-card" style="--bg:${it.bg};--fg:${it.fg}">
      <img src="${esc(it.src)}" alt="${esc(name)}"${it.filter ? ` style="filter:${it.filter}"` : ''}></div>
      ${it.label ? `<figcaption><b>${esc(it.label)}</b>${it.desc ? `<span>${esc(it.desc)}</span>` : ''}</figcaption>` : ''}${dl}</figure>`;
  }

  function logoFeature({ primary, symbol }) {
    return `<div class="cp-logo-feature">
      <figure class="cp-logo-hero">
        <div class="cp-logo-art"><img src="${esc(primary.src)}" alt="T Bank primary logo"></div>
        <figcaption>
          <div><h2>Primary logo</h2><p>${esc(primary.desc)}</p></div>
          <div class="cp-logo-actions">
            <button type="button" class="cp-tool-launch" data-open-brand-tool="preview">Preview logo</button>
            <a href="${esc(primary.download.href)}" download="${esc(primary.download.filename)}">Download SVG</a>
          </div>
        </figcaption>
      </figure>
      <div class="cp-symbol-row">
        <div class="cp-symbol-art"><img src="${esc(symbol.src)}" alt="T Bank symbol"></div>
        <div><h2>Symbol</h2><p>${esc(symbol.desc)}</p></div>
        <a href="${esc(symbol.download.href)}" download="${esc(symbol.download.filename)}">Download PNG</a>
      </div>
    </div>`;
  }

  /* ---------- colour palette helpers ---------- */
  const CREAM = '#FFF7E9', DEEP = '#1A1A1A', PURPLE = '#3B1F6B';
  const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // Generic RGB-to-CMYK estimate, without a printer ICC profile.
  const hexCMYK = h => { const rgb = hexRGB(h).map(v => v / 255), max = Math.max(...rgb); return (max === 0 ? [0, 0, 0, 100] : [...rgb.map(v => Math.round((max - v) / max * 100)), Math.round((1 - max) * 100)]).map(v => v + '%').join(' / '); };
  const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return toHex(A.map((v, i) => v * t + B[i] * (1 - t))); };   // t = share of a
  const lum = h => { const [r, g, b] = hexRGB(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  /** Readable text colour on a wash (also checked against the wash slightly faded toward cream, where the rows sit). */
  function inkFor(hex) {
    const probe = [hex, mixHex(hex, CREAM, .8)]; let best = '#FFFFFF', bc = 0;
    for (const o of ['#FFFFFF', PURPLE, DEEP]) {
      const c = Math.min(...probe.map(p => contrast(o, p)));
      if (c >= 4.5) return o;
      if (c > bc) { bc = c; best = o; }
    }
    return best;
  }
  /** Three stops per base colour: dark/mid colours step toward white, very light ones step toward charcoal. */
  function shades(it) {
    const light = lum(it.hex) > .8, to = light ? DEEP : '#FFFFFF', steps = light ? [100, 88, 72] : [100, 60, 30];
    return steps.map(n => {
      const hex = n === 100 ? it.hex.toUpperCase() : mixHex(it.hex, to, n / 100);
      return { name: n === 100 ? it.name : `${it.name} \u00b7 ${n}%`, hex, rgb: hexRGB(hex).join(', '), ink: inkFor(hex) };
    });
  }
  /** Paint-chip cards: a big colour field, its three tints as a strip, and click-to-copy values. */
  const COPY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';
  function palette(p) {
    return `<div class="cp-chips">${p.items.map((it, n) => {
      const sh = shades(it), b = sh[0];
      const c = contrast(b.ink, b.hex);
      return `<article class="cp-chip" style="--c:${b.hex};--ink:${b.ink};--n:${n}" data-hex="${b.hex}">
        <div class="cp-chip-card">
          <div class="cp-field"><span class="cp-aa2" aria-hidden="true">Aa</span><span class="cp-ratio"><b>${c.toFixed(1)}</b>:1 text contrast</span></div>
          <div class="cp-tints" role="group" aria-label="${esc(it.name)} tints">${sh.map((s, i) => `<button type="button" class="cp-tint${i === 0 ? ' on' : ''}" style="--t:${s.hex};--ti:${s.ink}" data-name="${esc(s.name)}" data-hex="${s.hex}" data-rgb="${s.rgb}" data-ink="${s.ink}" aria-pressed="${i === 0}" aria-label="${esc(s.name)}, hex ${s.hex}"><span>${i === 0 ? 'Base' : (i === 1 ? '60%' : '30%')}</span></button>`).join('')}</div>
          <h3 class="cp-cname">${esc(b.name)}</h3>
          <dl class="cp-vals">
            <div><dt>HEX</dt><dd><button type="button" class="cp-copy" data-k="hex" data-v="${b.hex}" aria-label="Copy hex ${b.hex}"><span>${b.hex}</span>${COPY}</button></dd></div>
            <div><dt>RGB</dt><dd><button type="button" class="cp-copy" data-k="rgb" data-v="${b.rgb}" aria-label="Copy RGB ${b.rgb}"><span>${b.rgb}</span>${COPY}</button></dd></div>
            <div><dt>CMYK</dt><dd><button type="button" class="cp-copy" data-k="cmyk" data-v="${hexCMYK(b.hex)}" aria-label="Copy CMYK ${hexCMYK(b.hex)}"><span>${hexCMYK(b.hex)}</span>${COPY}</button></dd></div>
          </dl>

        </div></article>`;
    }).join('')}</div>`;
  }

  /** Pattern files: a white card with the artwork, then label + SVG / PNG downloads. */
  function elements(p) {
    return `<div class="cp-el-grid${p.size === 'main' ? ' main' : ''}" style="--cols:${p.cols || 1}">${p.items.map(it => {
      const alt = `${p.title}${it.label ? ' \u2014 ' + it.label : ''}`;
      return `<figure class="cp-el"><div class="cp-el-card"><img src="${esc(it.svg)}" alt="${esc(alt)}"></div>
        <figcaption><span>${esc(it.label)}</span><span class="cp-el-dl"><a href="${esc(it.svg)}" download="${esc(it.id)}.svg" aria-label="Download ${esc(alt)} as SVG">SVG</a><a href="${esc(it.png)}" download="${esc(it.id)}.png" aria-label="Download ${esc(alt)} as PNG">PNG</a></span></figcaption></figure>`;
    }).join('')}</div>`;
  }

  /** Typeface specimen: big Aa card + full glyph set. */
  function typeface(p) {
    return `<div class="cp-type">${p.items.map(t => `<div class="cp-tf" style="--f:${t.font}">
      <div class="cp-tf-hero"><span class="cp-tf-aa" aria-hidden="true">Aa</span><b>${esc(t.name)}</b><span class="cp-tf-role">${esc(t.role)}</span>${t.files ? `<span class="cp-tf-dl">${t.files.map(f => `<a href="${esc(f.href)}" download="${esc(f.filename)}" aria-label="Download ${esc(t.name)} ${esc(f.label)}">${f.label === 'License' ? '' : DL.replace(/width="22" height="22"/, 'width="14" height="14"')}${esc(f.label)}</a>`).join('')}</span>` : ''}</div>
      <div class="cp-tf-glyphs" aria-label="${esc(t.name)} character set">
        <p class="cp-g-pairs">${t.pairs.map(x => `<span>${esc(x)}</span>`).join('')}</p>
        <p class="cp-g-line">${t.nums.map(x => `<span>${esc(x)}</span>`).join('')}</p>
        <p class="cp-g-line">${t.syms.map(x => `<span>${esc(x)}</span>`).join('')}</p></div></div>`).join('')}</div>`;
  }

  /** Brand book viewer: one page image at a time, prev/next, chapter jumps, PDF download. */
  const ARW = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function pdfViewer(p) {
    const f = p.pdf, ch = f.chapters;
    return `<div class="cp-pdf" data-page="1" data-pages="${f.pages}">
      <div class="cp-pdf-stage" tabindex="0" role="group" aria-roledescription="page viewer" aria-label="Brand book, use left and right arrow keys to turn pages">
        <img class="cp-pdf-img" src="${esc(f.page(1))}" alt="Brand book page 1 of ${f.pages}" draggable="false">
        <button type="button" class="cp-pdf-side prev" data-pdf="prev" aria-label="Previous page" disabled>${ARW('m15 5-7 7 7 7')}</button>
        <button type="button" class="cp-pdf-side next" data-pdf="next" aria-label="Next page">${ARW('m9 5 7 7-7 7')}</button>
      </div>
      <div class="cp-pdf-bar">
        <div class="cp-pdf-pg"><button type="button" data-pdf="prev" aria-label="Previous page">${ARW('m15 5-7 7 7 7')}</button><span class="cp-pdf-count" aria-live="polite">Page <b>1</b> / ${f.pages}</span><button type="button" data-pdf="next" aria-label="Next page">${ARW('m9 5 7 7-7 7')}</button></div>
        <div class="cp-pdf-ch" role="group" aria-label="Jump to chapter">${ch.map(c => `<button type="button" data-pdf-go="${c[1]}" data-from="${c[1]}">${esc(c[0])}</button>`).join('')}</div>
        <div class="cp-pdf-dl"><a href="${esc(f.file)}" download="${esc(f.filename)}">${DL.replace(/width="22" height="22"/, 'width="16" height="16"')}Download PDF <small>${esc(f.size)}</small></a><a href="${esc(f.file)}" target="_blank" rel="noopener">Open full PDF</a></div>
      </div></div>`;
  }
  function pdfGo(v, n) {
    const tot = +v.dataset.pages; n = Math.max(1, Math.min(tot, n));
    const img = v.querySelector('.cp-pdf-img');
    const f = pdfCfg(v); v.dataset.page = n;
    img.src = f.page(n); img.alt = `Brand book page ${n} of ${tot}`;
    v.querySelector('.cp-pdf-count b').textContent = n;
    v.querySelectorAll('[data-pdf="prev"]').forEach(b => b.disabled = n <= 1);
    v.querySelectorAll('[data-pdf="next"]').forEach(b => b.disabled = n >= tot);
    let cur = null; v.querySelectorAll('[data-from]').forEach(b => { if (+b.dataset.from <= n) cur = b; });
    v.querySelectorAll('[data-from]').forEach(b => { b.classList.toggle('on', b === cur); b === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
    [n - 1, n + 1].forEach(k => { if (k >= 1 && k <= tot) new Image().src = f.page(k); });
  }
  const pdfCfg = v => { const { panels } = contentFor(st.book, st.section); return panels.find(x => x.kind === 'pdf').pdf; };

  /** Editorial spread: a short intro beside full-height colour blocks with light specs. */
  const cpy = (k, v) => `<button type="button" class="cp-copy" data-k="${k}" data-v="${esc(v)}" aria-label="Copy ${k.toUpperCase()} ${esc(v)}"><span>${esc(v)}</span>${COPY}</button>`;
  function spread(p) {
    return `<div class="cp-spread">
      <div class="cp-sp-intro"><span class="cp-sp-eye">${esc(p.eyebrow)}</span>
        <h2>${p.heading.map(esc).join('<br>')}</h2>${p.body.map(t => `<p>${esc(t)}</p>`).join('')}</div>
      <div class="cp-sp-cols">${p.items.map(it => `<article class="cp-sp-c${it.hex === '#FFFFFF' ? ' light' : ''}" style="--c:${it.hex};--ink:${it.ink}">
        <span class="cp-sp-n">${esc(it.num)}</span>
        <div class="cp-sp-b"><h3>${esc(it.name)}</h3><p class="cp-sp-role">${esc(it.role)}</p>
          <dl class="cp-sp-v"><div><dt>HEX</dt><dd>${cpy('hex', it.hex)}</dd></div><div><dt>RGB</dt><dd>${hexRGB(it.hex).join(' ')}</dd></div><div><dt>CMYK</dt><dd>${esc(it.cmyk)}</dd></div></dl></div>
      </article>`).join('')}</div></div>`;
  }

  /** Template gallery: pick from a short list, see a large square preview, download the editable file. */
  function galDetail(p, it) {
    return `<div class="cp-gal-meta"><div class="cp-gal-name"><h3>${esc(it.name)}</h3><p>${esc(it.use)}</p></div>
      <p class="cp-gal-spec">${esc(p.spec)} &middot; Artboard ${it.artboard} of ${p.items.length} in the master file</p>
      <div class="cp-gal-dl"><a class="pri" href="${esc(p.file.href)}" download="${esc(p.file.filename)}">${DL.replace(/width="22" height="22"/, 'width="16" height="16"')}Download editable AI pack <small>${esc(p.file.size)}</small></a>
      <a href="${esc(it.img)}" download="${esc(it.img.split('/').pop())}">Download preview JPG</a></div></div>`;
  }
  function gallery(p, idx) {
    return `<div class="cp-gal${p.ratio ? ' tall' : ''}" data-i="0" data-p="${idx}">
      <ul class="cp-gal-list" aria-label="Templates">${p.items.map((it, i) => `<li><button type="button" data-gal="${i}" class="${i === 0 ? 'on' : ''}" aria-pressed="${i === 0}">
        <span class="n">${esc(it.num)}</span><span class="t">${esc(it.name)}</span>
        <span class="r"><i style="background:${it.hex}" aria-hidden="true"></i>${esc(it.colour)} &middot; ${esc(it.role)}</span></button></li>`).join('')}</ul>
      <div class="cp-gal-view"><div class="cp-gal-img"><img src="${esc(p.items[0].img)}" alt="${esc(p.items[0].name)} template preview" draggable="false"></div>
        <div class="cp-gal-detail">${galDetail(p, p.items[0])}</div>
        <p class="cp-gal-fonts">Install before editing: ${p.fonts.map(f => `<a href="${esc(f.href)}" download="${esc(f.filename)}">${esc(f.label)}</a>`).join(' &middot; ')}</p></div></div>`;
  }
  const galCfg = g => { const sid = g.closest('.cp-panel').dataset.section; const section = st.book.secs.find(s => s.id === sid) || st.section; return contentFor(st.book, section).panels[+g.dataset.p]; };
  function galPick(g, i) {
    const p = galCfg(g), it = p.items[i]; g.dataset.i = i;
    g.querySelectorAll('[data-gal]').forEach(b => { const on = +b.dataset.gal === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const img = g.querySelector('.cp-gal-img img'); img.src = it.img; img.alt = `${it.name} template preview`;
    g.querySelector('.cp-gal-detail').innerHTML = galDetail(p, it);
    if (st) { st.live.textContent = `${it.name}, ${it.colour}`; decorateDownloads(g); refreshSectionDownloads(); }
  }

  /** Platform adaptations: one column per format, a to-scale preview beside its size, ratio and design guidelines. */
  function platforms(p) {
    return `<div class="cp-plat${p.items.length === 1 ? ' one' : ''}">${p.items.map(it => `<article class="cp-pl">
      <header class="cp-pl-head"><span class="cp-pl-n">${esc(it.num)}</span><h3>${esc(it.name)}</h3>
        <p class="cp-pl-spec">${esc(it.size)} &middot; ${esc(it.ratio)}</p><p class="cp-pl-desc">${esc(it.desc)}</p></header>
      <div class="cp-pl-img" style="--ar:${it.ar}"><img src="${esc(it.img)}" alt="${esc(it.name)} example, ${esc(it.size)}" draggable="false"></div>
      <div class="cp-pl-txt"><h4>Design guidelines</h4><ul>${it.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div></article>`).join('')}</div>`;
  }

  function iconItems(colour, query='') {
    const set=ICON_PANELS.find(p=>p.label.toLowerCase()===colour)||ICON_PANELS[0];
    const items=set.items.filter(it=>it.name.toLowerCase().includes(query.toLowerCase()));
    return {count:items.length,html:items.map(it=>'<figure><img loading="lazy" src="'+esc(it.svg)+'" alt="'+esc(it.name)+'"><figcaption>'+esc(it.name)+'</figcaption><a href="'+esc(it.svg)+'" download>SVG</a> <a href="'+esc(it.png)+'" download>PNG</a></figure>').join('')};
  }
  function iconLibrary(){const first=iconItems('black');return '<div class="cp-icon-library"><div class="cp-icon-tools"><label>Find an icon<input type="search" data-icon-search placeholder="Search wallet, arrow, user…"></label><label>Colour<select data-icon-colour>'+ICON_PANELS.map(p=>'<option value="'+esc(p.label.toLowerCase())+'">'+esc(p.label)+'</option>').join('')+'</select></label></div><p class="cp-icon-count" role="status">'+first.count+' icons</p><div class="cp-icon-grid">'+first.html+'</div><a class="cp-pack" href="assets/icons/iconography.zip" download>Download all colours · ZIP</a></div>';}
  function refreshIcons(target){const library=target.closest('.cp-icon-library');if(!library)return;const result=iconItems(library.querySelector('[data-icon-colour]').value,library.querySelector('[data-icon-search]').value);const grid=library.querySelector('.cp-icon-grid');grid.innerHTML=result.html||'<p>No icons match your search.</p>';grid.scrollTop=0;library.querySelector('.cp-icon-count').textContent=result.count+' icons';decorateDownloads(library);}
  function decorateDownloads(scope=root){scope.querySelectorAll('a[download]').forEach(a=>{if(a.dataset.sized)return;const href=a.getAttribute('href').split('?')[0];const size=ASSET_SIZES[href];if(!size)return;const bytes=size>=1048576?(size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(size/1024))+' KB';a.title=(a.getAttribute('aria-label')||a.textContent.trim()||'Download')+' · '+bytes;a.dataset.sized='true';if(a.classList.contains('cp-dl')){a.textContent='Download '+href.split('.').pop().toUpperCase();} if(a.querySelector('small'))return;if(!a.closest('.cp-resource')&&!a.classList.contains('cp-pack')){const meta=document.createElement('small');meta.className='file-size';meta.textContent=bytes;a.appendChild(meta);}else a.append(' · '+bytes);});}
  root.addEventListener('input',e=>{if(e.target.matches('[data-icon-search]'))refreshIcons(e.target);});
  root.addEventListener('change',e=>{if(e.target.matches('[data-icon-colour]'))refreshIcons(e.target);if(e.target.matches('#cp-section-select')&&st)st.o.onSelect(e.target.value);});

  function body(p, i) {
    if(p.kind==='contact')return '<dl class="cp-contact-list">'+p.items.map(it=>'<div><dt>'+esc(it.label)+'</dt><dd>'+(it.href?'<a href="'+esc(it.href)+'"'+(it.href.startsWith('https:')?' target="_blank" rel="noopener"':'')+'>'+esc(it.value)+'</a>':esc(it.value))+'</dd></div>').join('')+'</dl>';

    if(p.kind==='icon-library')return iconLibrary();
    if(p.kind==='slide-library')return '<div class="cp-slide-library"><a class="cp-pack" href="assets/business/presentation-template.pptx" download>Download PowerPoint · PPTX</a><div class="cp-slide-grid">'+p.slides.map((src,i)=>'<a href="'+esc(src)+'" target="_blank" rel="noopener" aria-label="Open slide '+(i+1)+' preview"><img loading="lazy" src="'+esc(src)+'" alt="Slide '+(i+1)+'"><span>Slide '+(i+1)+'</span></a>').join('')+'</div></div>';

    if(p.kind==='resources') return '<div class="cp-res-grid">'+p.items.map(it=>'<article class="cp-resource">'+(it.img?'<a class="cp-preview" href="'+esc(it.img)+'" target="_blank" rel="noopener" aria-label="Open '+esc(it.name)+' preview"><img src="'+esc(it.img)+'" alt="'+esc(it.name)+'"><span>Open preview</span></a>':'')+'<h3>'+esc(it.name)+'</h3><p>'+esc(it.description)+'</p>'+(it.href?'<a href="'+esc(it.href)+'" download>Download '+esc(it.format)+'</a>':'')+'</article>').join('')+'</div>';
    if(p.kind==='icons') return '<div class="cp-icon-grid">'+p.items.map(it=>'<figure><img loading="lazy" src="'+esc(it.svg)+'" alt="'+esc(it.name)+'"><figcaption>'+esc(it.name)+'</figcaption><a href="'+esc(it.svg)+'" download>SVG</a> <a href="'+esc(it.png)+'" download>PNG</a></figure>').join('')+'</div>';


    if (p.kind === 'platforms') return platforms(p);
    if (p.kind === 'gallery') return gallery(p, i);
    if (p.kind === 'spread') return spread(p);
    if (p.kind === 'pdf') return pdfViewer(p);
    if (p.kind === 'typeface') return typeface(p);
    if (p.kind === 'palette') return palette(p);
    if (p.kind === 'elements') return elements(p);
    if (p.kind === 'logo-feature') return logoFeature(p);
    if (p.kind === 'cards') return `<div class="cp-cards" style="--n:${p.items.length}">${p.items.map(i => card(i, p.title)).join('')}</div>`;
    if (p.kind === 'swatches') {
      return `<div class="cp-sw-grid">${p.items.map(c => `<div class="cp-sw" style="background:${c.hex};color:${c.ink}"><b>${esc(c.name)}</b>HEX ${c.hex}<br>RGB ${c.rgb}<br>CMYK to be supplied</div>`).join('')}</div>`;
    }
    if (p.kind === 'specimens') {
      return `<div class="cp-spec-grid">${p.items.map(t => t.empty
        ? `<div class="cp-spec empty"><b>${esc(t.name)}</b><span>${esc(t.use)}</span></div>`
        : `<div class="cp-spec"><div class="cp-aa" style="font-family:${t.font}">${esc(t.sample)}</div><b>${esc(t.name)}</b><span>${esc(t.use)}</span></div>`).join('')}</div>`;
    }
    return '<div class="cp-empty">Approved T Bank assets for this section are not available yet. They will appear here once added.</div>';
  }

  function cover(b, sid) {
    return `<aside class="cp-cover${b.secs.length > 4 ? ' many' : ''}" style="--cbg:${b.cbg};--cfg:${b.cfg};--ca:${b.ca}"><div class="cp-c-in">
      <div class="cp-c-title" aria-hidden="true">${b.head.map(esc).join('<br>')}</div><hr aria-hidden="true">
      <nav aria-label="Sections in ${esc(b.title)}"><ul>${b.secs.map(s => `<li><button type="button" class="cp-cs${s.id === sid ? ' cur' : ''}" data-sec="${s.id}"${s.id === sid ? ' aria-current="page"' : ''}>${s.num}. ${esc(s.n)}</button></li>`).join('')}</ul></nav>
      <img class="book-motif" src="${coverMotif(b)}" alt="">
      <img src="${COVER_LOGO(b)}" alt="" aria-hidden="true"></div></aside>`;
  }

  function refreshSectionDownloads() {
    if (!st) return;
    let count = 0;
    st.panels.forEach(panel => {
      const toolbar = panel.querySelector('.cp-panel-downloads');
      if (!toolbar) return;
      const links = new Map();
      panel.querySelectorAll('a[download]').forEach(a => {
        if (a.closest('.cp-panel-downloads')) return;
        const href = a.getAttribute('href');
        if (!href || links.has(href)) return;
        const copy = a.cloneNode(true);
        copy.className = ''; copy.removeAttribute('style');
        copy.textContent = a.getAttribute('download') || a.closest('.cp-resource')?.querySelector('h3')?.textContent || a.getAttribute('aria-label') || a.textContent.trim() || href.split('/').pop();
        links.set(href,copy);
      });
      toolbar.replaceChildren();
      toolbar.hidden = !links.size;
      if (links.size) {
        const menu = document.createElement('details'); menu.className = 'cp-panel-download-menu';
        const summary = document.createElement('summary'); summary.textContent = 'Download';
        const list = document.createElement('div'); list.className = 'cp-panel-download-list';
        list.append(...links.values()); menu.append(summary,list); toolbar.append(menu);
        count += links.size;
      }
    });
    root.classList.toggle('has-section-downloads', count > 0);
  }

  /** Panels, ruler buttons and labels for one section (everything that changes on a page turn). */
  function sectionParts(book, section) {
    const { desc, panels } = contentFor(book, section);
    const tool = book.id === 'identity' ? {
      typography: ['type', 'Preview text']
    }[section.id] : null;
    const labels = panels.map(p => p.label || p.title || section.n);
    const panelsHTML = panels.map((p, i) => { return `<section class="cp-panel${i === 0 ? ' is-first' : ''}" data-section="${esc(section.id)}" aria-label="${esc(p.title || labels[i])}">
            <div class="cp-top">
              <div class="cp-panel-downloads" hidden></div>
              ${i === 0 ? `<h1 class="cp-stitle">${esc(section.n)}</h1><p class="cp-sdesc">${esc(desc)}</p>`
                : `<div class="cp-stitle" aria-hidden="true">${esc(section.n)}</div><p class="cp-sdesc" aria-hidden="true">${esc(desc)}</p>`}
            </div>
            ${i === 0 && tool ? `<button type="button" class="cp-tool-launch" data-open-brand-tool="${tool[0]}">${tool[1]}</button>` : ''}
            ${p.title ? `<h2 class="cp-ptitle">${esc(p.title)}</h2>` : '<div class="cp-gap"></div>'}
            ${p.text ? `<p class="cp-ptext">${esc(p.text)}</p>` : ''}
            ${body(p, i)}
            ${p.note ? `<p class="cp-note">${esc(p.note)}</p>` : ''}
          </section>`; }).join('');
    const rulerHTML = labels.map((l, i) => `<button type="button" class="cp-rb" data-i="${i}"><span class="cp-mark"></span><span class="cp-lab">${esc(l)}</span></button>`).join('');
    return { n: panels.length, labels, panelsHTML, rulerHTML };
  }

  /** @param {{book:object, section:object, onShelf:()=>void, onSelect:(sid:string)=>void, onBook:(id:string)=>void}} o */
  function open(o) {
    const { book, section } = o;
    root.dataset.book = book.id;
    root.innerHTML = `
      <header class="cp-head">
        <div class="cp-head-inner">
          <button type="button" id="cp-shelf" class="library-return"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3m4-4L3 8l4 4"/></svg>Back to library</button>
          <img class="cp-logo" src="assets/logos/tbank-logo-display.svg?v=restored" alt="T Bank">
          <div class="cp-book-control">
            <span class="cp-book-name" aria-hidden="true">${esc(book.title)}</span>
            <select id="cp-book-switch" aria-label="Switch book">${BOOKS.map(item=>`<option value="${esc(item.id)}"${item.id === book.id ? ' selected' : ''}>${esc(item.title)}</option>`).join('')}</select>
          </div>
        </div>
      </header>
      <div class="cp-track" tabindex="0" role="region">
        <div class="cp-in">
          <div class="cp-snap0"></div><div class="cp-sheet"></div>
          ${cover(book, section.id)}
        </div>
      </div>
      <nav class="cp-ruler"><div class="cp-ruler-in"><div class="cp-ticks"></div></div></nav>
      <div class="sr-only" role="status" aria-live="polite" id="cp-live"></div>`;

    const q = s => root.querySelector(s);
    st = {
      o, book, section, track: q('.cp-track'), inner: q('.cp-in'), ruler: q('.cp-ruler'), rin: q('.cp-ruler-in'), cover: q('.cp-cover'),
      live: q('#cp-live'), panels: [], rbs: [], labels: [], n: 0,
      stops: [0], gap: 0, L: 0, p0: 0, wide: true, active: -1, raf: 0,
      acc: 0, lastT: 0, lastAbs: 0, consumed: false, lock: 0, turn: null
    };
    q('#cp-shelf').onclick = o.onShelf;
    q('#cp-book-switch').onchange = event => o.onBook(event.target.value);
    st.cover.querySelectorAll('.cp-cs').forEach(b => b.onclick = () => o.onSelect && o.onSelect(b.dataset.sec));
    st.track.addEventListener('scroll', schedule, { passive: true });
    mount(section);
    root.removeAttribute('aria-hidden'); root.inert = false;
    if (o.intro && !reduce.matches && innerWidth>900) { playIntro(o.intro); return; }   // cinematic book-opening
    root.classList.add('on');
    if (o.intro) { o.intro.onMotion && o.intro.onMotion(); o.intro.onDone && o.intro.onDone(); }   // reduced motion: instant
    const focusTarget = o.intro ? st.track : q('#cp-book-switch');
    setTimeout(() => focusTarget.focus({ preventScroll: true }), 50);
  }

  /** Replace the section-specific DOM (panels + ruler). Header, cover and ruler shell are never rebuilt. */
  function mount(section) {
    root.dataset.section = section.id;
    const sections = st.book.id === 'social' ? st.book.secs : [section];
    const allParts = sections.map(sec => sectionParts(st.book, sec));
    const parts = {panelsHTML: allParts.map(p=>p.panelsHTML).join(''), rulerHTML: allParts.map(p=>p.rulerHTML).join(''), labels: allParts.flatMap(p=>p.labels), n: allParts.reduce((n,p)=>n+p.n,0)};
    st.panels.forEach(p => p.remove());
    st.cover.insertAdjacentHTML('afterend', parts.panelsHTML);
    st.rin.querySelectorAll('.cp-rb').forEach(button => button.remove());
    st.rin.insertAdjacentHTML('beforeend', parts.rulerHTML);
    st.section = section; st.n = parts.n; st.labels = parts.labels;
    st.panels = [...st.inner.querySelectorAll('.cp-panel')];
    st.rbs = [...st.rin.querySelectorAll('.cp-rb')];
    st.rbs.forEach(b => b.onclick = () => goTo(+b.dataset.i));
    st.active = -1;
    root.classList.toggle('cp-single', parts.n === 1);
    st.inner.querySelectorAll('.cp-pdf').forEach(v => pdfGo(v, 1));
    st.inner.querySelectorAll('.cp-gal').forEach(g => galCfg(g).items.forEach(it => { new Image().src = it.img; }));
    st.track.setAttribute('aria-label', section.n);
    root.querySelector('.cp-ruler').setAttribute('aria-label', `Panels in ${section.n}`);
    decorateDownloads(st.inner);
    refreshSectionDownloads();
    layout();
    if (st.book.id === 'social') {
      const first = st.panels.find(p => p.dataset.section === section.id);
      if(first) st.track.scrollTo({top:first.offsetTop,behavior:'instant'});
      update();
    }
  }

  function close() {
    if (!st) return;
    if (st.intro) { clearTimeout(st.intro.timer); clearTimeout(st.intro.guard); st.intro.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); st.intro.ov && st.intro.ov.remove(); st.intro.it.button && st.intro.it.button.classList.remove('gold'); root.classList.remove('intro'); st.intro = null; }
    endTurn();
    st.track.removeEventListener('scroll', schedule);
    cancelAnimationFrame(st.raf);
    st = null;
    root.classList.remove('on');
    root.setAttribute('aria-hidden', 'true'); root.inert = true;
  }

  /* ---------- geometry + sync ---------- */
  function layout() {
    if (!st) return;
    const { track, inner, panels } = st;
    const inset = parseFloat(getComputedStyle(inner).paddingRight) || 0;
    st.wide = innerWidth > 760 && !['social','guidelines','downloads'].includes(st.book.id);
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    st.stops = st.wide
      ? panels.map((p, i) => i === 0 ? 0 : Math.min(max, Math.max(0, p.offsetLeft - inset)))
      : panels.map(p => p.offsetTop);
    if (st.wide) {
      st.p0 = panels[0].offsetLeft;
      const spacing = Math.min(210, Math.max(98, (innerWidth * .42) / Math.max(1, st.n - 1)));
      st.gap = Math.ceil(Math.max(spacing, 140, ...st.rbs.map(b => b.querySelector('.cp-lab').scrollWidth + 24)) / PITCH) * PITCH;
      st.L = PITCH * Math.ceil(innerWidth / PITCH);
      st.rin.style.width = (st.L * 2 + st.gap * (st.n - 1) + PITCH) + 'px';
      st.rbs.forEach((button, i) => { button.style.left = (st.L + i * st.gap - 70) + 'px'; });
    }
    update();
  }

  /** Fractional panel index from the scroll position (drives the ruler smoothly). */
  function progress() {
    if (!st.wide) {
      const { track, stops } = st;
      const atBottom = track.scrollTop > 0 && track.scrollTop + track.clientHeight >= track.scrollHeight - 2;
      return atBottom ? stops.length - 1 : Math.max(0, stops.findLastIndex(stop => stop <= track.scrollTop + 32));
    }
    const s = st.track.scrollLeft, a = st.stops;
    if (a.length < 2 || s <= a[0]) return 0;
    for (let i = 0; i < a.length - 1; i++) {
      if (s <= a[i + 1]) return a[i + 1] === a[i] ? i + 1 : i + (s - a[i]) / (a[i + 1] - a[i]);
    }
    return a.length - 1;
  }
  const nearest = () => Math.max(0, Math.min(st.n - 1, Math.round(progress())));
  function schedule() { if (st && !st.raf) st.raf = requestAnimationFrame(() => { if (st) { st.raf = 0; update(); } }); }

  function update() {
    if (!st) return;
    const position = progress();
    if (st.wide) {
      const left = Math.max(8, st.p0 - st.track.scrollLeft);
      const anchor = innerWidth * (.5 - .23 * Math.min(position, 1));
      st.ruler.style.left = left + 'px';
      st.rin.style.transform = `translate3d(${(anchor - left - st.L - position * st.gap).toFixed(2)}px,0,0)`;
    }
    const a = Math.round(position);
    if(st.book.id === 'social') {
      const sid = st.panels[a]?.dataset.section;
      if(sid && sid !== st.section.id) {
        st.section = st.book.secs.find(s=>s.id===sid);
        root.dataset.section=sid;setCurrent(sid);st.o.onRead?.(sid);
      }
    }

    if (a !== st.active) {
      st.rbs.forEach((b, i) => { b.classList.toggle('on', i === a); i === a ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
      if (st.active !== -1 && st.n > 1) st.live.textContent = `Panel ${a + 1} of ${st.n}: ${st.labels[a]}`;
      st.active = a;
    }
  }

  function goTo(i) {
    if (!st || turning()) return;
    i = Math.max(0, Math.min(st.n - 1, i));
    scrollToPanel(i, reduce.matches ? 'auto' : 'smooth');
  }

  function scrollToPanel(i, behavior) {
    const position=st.stops[i];
    st.track.scrollTo(st.wide?{left:position,behavior}:{top:position,behavior});
  }



  /* ---------- book opening: front cover -> content page ---------- */
  const INTRO = { hl: 90, move: 730, maxDeg: 22, persp: 2400, stagger: 285 };
  const easeMove = bezier(.42, 0, .22, 1);
  const lerp = (a, b, t) => a + (b - a) * t;

  /**
   * Highlight the selected section, then reveal the spread as the cover moves into the reader.
   * The shelf's real cover is cloned into an overlay (so the 3D bookshelf code is untouched); the overlay flies to the
   * content page's own sidebar card and cross-fades into it. Everything animated is transform/opacity (compositor only).
   * @param {{button:Element|null, cover:Element, onMotion:()=>void, onDone:()=>void}} it
   */
  function playIntro(it) {
    const s = st, I = { anims: [], timer: 0, ov: null, moved: false, done: false, it };
    s.intro = I;
    root.classList.add('intro');                        // blocks pointer input + keeps the page transparent until the end
    if (it.button) it.button.classList.add('gold');     // 1. chosen chapter lights up gold
    I.timer = setTimeout(() => start(s, I), INTRO.hl);
    I.guard = setTimeout(() => { if (st === s && s.intro === I) finishIntro(); }, INTRO.hl + INTRO.move + 800);   // safety net: the UI can never stay locked
  }

  function start(s, I) {
    if (st !== s || s.intro !== I) return;
    const it = I.it, book = s.book, vw = root.clientWidth;
    const S = it.cover.getBoundingClientRect();         // where the shelf cover is right now
    const T = s.cover.getBoundingClientRect();          // where the sidebar card will rest (page is at rest, hidden)
    const card = T.width > 0;                           // phones have no sidebar card: the cover swings away left instead
    const from = { x: S.left, cy: S.top + S.height / 2, s: S.width / 380 };
    const to = card ? { x: T.left, cy: T.top + T.height / 2, s: T.width / 380 } : { x: -S.width * .75, cy: from.cy, s: from.s * .9 };
    const fadeAt = card ? .86 : .35;

    // --- overlay: perspective stage > cast shadow + cover leaf (hinged on its left/spine edge)
    const ov = document.createElement('div');
    ov.className = 'cp-flip'; ov.setAttribute('aria-hidden', 'true'); ov.inert = true;
    ov.style.perspective = INTRO.persp + 'px';
    const cast = document.createElement('div'); cast.className = 'cp-flip-cast';
    const leaf = document.createElement('div');
    leaf.className = 'cp-flip-leaf';
    leaf.style.cssText = `--cbg:${book.cbg};--cfg:${book.cfg};--ca:${book.ca};--sbg:${book.sbg || book.cbg}`;
    const sh = document.createElement('div'); sh.className = 'cp-flip-sh';
    const clone = it.cover.querySelector('.cover').cloneNode(true);
    clone.style.cssText = 'opacity:1;transition:none;position:absolute;left:0;top:0';
    clone.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
    leaf.append(sh, clone);
    ov.append(cast, leaf);
    root.appendChild(ov); I.ov = ov;

    I.moved = true; it.onMotion && it.onMotion();       // app hides the real cover + fades the shelf headline/logo
    root.classList.add('on');

    // --- sample one eased timeline into keyframes
    const N = 32, lk = [], sk = [], ck = [], ox = vw / 2, H = 400, W = 380;
    for (let k = 0; k <= N; k++) {
      const t = k / N, p = easeMove(t);
      const x = lerp(from.x, to.x, p), cy = lerp(from.cy, to.cy, p), sc = lerp(from.s, to.s, p);
      const th = INTRO.maxDeg * Math.sin(Math.PI * Math.pow(p, .9));            // swing out, then settle flat
      const rad = th * Math.PI / 180, wl = W * sc;
      const xr = x + wl * Math.cos(rad), z = wl * Math.sin(rad);
      const edge = ox + (xr - ox) * INTRO.persp / (INTRO.persp - z);              // projected free edge, for the cast shadow
      const y = cy - H / 2;
      lk.push({ offset: t, transform: `translate3d(${x}px,${y}px,0) rotateY(${-th}deg) scale(${sc})`, opacity: t < fadeAt ? 1 : Math.max(0, 1 - (t - fadeAt) / (1 - fadeAt)) });
      sk.push({ offset: t, opacity: .3 + .7 * Math.sin(Math.PI * p) });
      ck.push({ offset: t, transform: `translate3d(${edge}px,${y}px,0) scale(${sc})`, opacity: (t < fadeAt ? 1 : Math.max(0, 1 - (t - fadeAt) / (1 - fadeAt))) * .9 * Math.pow(Math.sin(Math.PI * p), 1.1) });
    }
    const A = (el, kf, o) => { const a = el.animate(kf, o); I.anims.push(a); return a; };
    const lin = { duration: INTRO.move, easing: 'linear', fill: 'both' };
    A(leaf, lk, lin); A(sh, sk, lin); A(cast, ck, lin);

    // --- the destination page, revealed from behind the moving cover
    const B = { fill: 'backwards' };
    root.querySelectorAll('.cp-head').forEach(element => {
      A(element, [{ opacity: 0 }, { opacity: 1 }], { ...B, duration: 300, delay: 40, easing: 'linear' });
    });
    s.track.style.transformOrigin = '62% 42%';
    A(s.track, [{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'translateX(0)' }],
      { ...B, duration: INTRO.move - 150, delay: 150, easing: 'cubic-bezier(.22,.61,.2,1)' });
    A(s.cover, [{ opacity: 0 }, { opacity: 0, offset: fadeAt }, { opacity: 1 }], { ...B, duration: INTRO.move, easing: 'linear' }); // real card takes over as the overlay lands
    A(s.ruler, [{ opacity: 0 }, { opacity: 1 }], { ...B, duration: 260, delay: 450 });

    // --- content: heading first, then description, section title, cards/swatches, note
    const p0 = s.panels[0], items = [p0.querySelector('.cp-stitle'), p0.querySelector('.cp-sdesc'), p0.querySelector('.cp-ptitle,.cp-gap')];
    const bodyEl = p0.querySelector('.cp-logo-feature,.cp-cards,.cp-sw-grid,.cp-spec-grid,.cp-chips,.cp-type,.cp-el-grid,.cp-plat,.cp-empty');
    const kids = bodyEl ? (bodyEl.classList.contains('cp-empty') ? [bodyEl] : [...bodyEl.children]) : [];
    const step = Math.min(55, 140 / Math.max(1, kids.length - 1));
    const delays = [0, 60, 110];
    kids.forEach((k, i) => { items.push(k); delays.push(160 + i * step); });
    const note = p0.querySelector('.cp-note'); if (note) { items.push(note); delays.push(160 + kids.length * step); }
    items.forEach((el, i) => el && A(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { ...B, duration: 310, delay: INTRO.stagger + delays[i], easing: 'cubic-bezier(.22,.7,.2,1)' }));

    Promise.all(I.anims.map(a => a.finished)).then(() => finishIntro()).catch(() => {});
  }

  /** Land in the stable reading position (also used to snap there if the window is resized mid-animation). */
  function finishIntro() {
    const I = st && st.intro;
    if (!I || I.done) return;
    I.done = true; clearTimeout(I.timer); clearTimeout(I.guard);
    I.anims.forEach(a => { try { a.cancel(); } catch (e) { /* finished */ } });
    I.ov && I.ov.remove();
    if (!I.moved) I.it.onMotion && I.it.onMotion();
    root.classList.add('on'); root.classList.remove('intro');
    st.track.style.transformOrigin = '';
    I.it.button && I.it.button.classList.remove('gold');
    st.intro = null;
    I.it.onDone && I.it.onDone();
    setTimeout(() => st && st.track.focus({ preventScroll: true }), 50);
  }

  /* ---------- page turn between sections ---------- */
  const TURN_MS = 840, MAX_DEG = 88, PERSP = 5200;

  /** CSS cubic-bezier as a function, so JS-sampled keyframes follow the project's own --ease curve. */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x; if (Math.abs(e) < 1e-5) break; const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      return Y(Math.min(1, Math.max(0, t)));
    };
  }
  const ease = bezier(.65, 0, .35, 1);

  function endTurn() {
    const t = st && st.turn;
    if (!t) return;
    clearTimeout(t.guard);
    t.anims.forEach(a => { try { a.cancel(); } catch (e) { /* already finished */ } });
    t.stage && t.stage.remove();
    st.turn = null;
  }
  const turning = () => !!(st && st.turn && st.turn.stage && st.turn.stage.isConnected);

  /** A static copy of the page panels used in the page turn. */
  function pageEl(hinge, W, scroll, single) {
    const el = document.createElement('div');
    el.className = `cp-leaf ${single ? 'one' : 'multi'}`;
    el.style.cssText = `left:${hinge}px;width:${W}px`;
    const clone = st.inner.cloneNode(true);
    clone.querySelectorAll('.cp-cover,.cp-snap0,.cp-sheet').forEach(n => n.remove());
    clone.style.cssText = `position:absolute;left:0;top:0;width:${st.inner.scrollWidth}px;min-width:0;height:100%;transform:translateX(${-(scroll + hinge)}px)`;
    el.appendChild(clone);
    return el;
  }

  function setCurrent(id) {
    st.cover.querySelectorAll('.cp-cs').forEach(b => {
      const on = b.dataset.sec === id;
      b.classList.toggle('cur', on);
      on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    });
  }

  /** Fade + rise for the content of a page, staggered top to bottom. */
  function enter(panels, base) {
    const out = [];
    panels.forEach(p => [...p.children].forEach((c, j) => out.push(c.animate(
      [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 560, delay: base + j * 60, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'backwards' }))));
    return out;
  }

  /** Switch to another section of the same book with a book-page turn. Later sections turn forward, earlier ones turn back. */
  function show(section, options={}) {
    if(!st||st.intro||section.id===st.section.id)return;
    endTurn();
    if(st.book.id === 'social') {
      st.section=section;root.dataset.section=section.id;setCurrent(section.id);
      const panel=st.panels.find(p=>p.dataset.section===section.id);
      if(panel)st.track.scrollTo({top:panel.offsetTop,behavior:'instant'});
      st.acc=0;update();return;
    }
    const state=st;
    const index=st.book.secs.findIndex(s=>s.id===st.section.id);
    const dir=st.book.secs.findIndex(s=>s.id===section.id)<index?-1:1;
    const animate=st.wide&&!reduce.matches&&root.classList.contains('on');
    const rect=st.track.getBoundingClientRect();
    let stage=null;
    if(animate){
      stage=document.createElement('div');stage.inert=true;stage.setAttribute('aria-hidden','true');
      stage.style.cssText='position:fixed;z-index:4;overflow:hidden;pointer-events:none;left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px;background:var(--cream)';
      const clone=st.track.cloneNode(true);clone.removeAttribute('tabindex');clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
      clone.style.cssText='width:100%;height:100%;overflow:hidden;flex:none';stage.appendChild(clone);root.appendChild(stage);clone.scrollLeft=st.track.scrollLeft;
      const original=st.track.querySelectorAll('*'),copy=clone.querySelectorAll('*');original.forEach((n,i)=>{if(n.scrollTop)copy[i].scrollTop=n.scrollTop;});
    }
    setCurrent(section.id);mount(section);
    st.track.scrollTo({left:0,top:0,behavior:'instant'});
    if(options.atEnd){
      if(st.wide){scrollToPanel(st.n-1,'instant');const last=st.panels[st.n-1];last.scrollTop=last.scrollHeight;}
      else st.track.scrollTo({top:st.track.scrollHeight,behavior:'instant'});
    }
    update();
    st.live.textContent='Now showing '+section.n;st.acc=0;st.lock=performance.now()+520;
    if(!animate)return;
    const offset = Math.min(48, rect.width * .08) * dir;
    const motion = { duration: 360, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' };
    const anims = [
      stage.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${-offset}px)`, opacity: 0 }], motion),
      st.track.animate([{ transform: `translateX(${offset}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], motion)
    ];
    const turn={stage,anims};st.turn=turn;
    const cleanup = () => { if(st===state && st.turn===turn) endTurn(); else stage.remove(); };
    turn.guard = setTimeout(cleanup, 900);
    Promise.allSettled(anims.map(a=>a.finished)).then(cleanup);
  }

  /* ---------- input ---------- */
  function advanceReading(dir){
    if(!st||st.intro||turning())return;
    const panel=nearest()+dir;
    if(panel>=0&&panel<st.n){goTo(panel);return;}
    const index=st.book.secs.findIndex(sec=>sec.id===st.section.id);
    const section=st.book.secs[index+dir];
    if(section){
      st.o.onSelect(section.id,dir<0);
    }
  }
  function verticalContainers(target) {
    const containers=[];
    for(let node=target instanceof Element?target:null;node&&node!==root;node=node.parentElement){
      if(/auto|scroll/.test(getComputedStyle(node).overflowY)&&node.scrollHeight>node.clientHeight+1)containers.push(node);
    }
    return containers;
  }
  function canScrollV(target,dir){return verticalContainers(target).some(p=>dir>0?p.scrollTop<p.scrollHeight-p.clientHeight-1:p.scrollTop>1);}
  root.addEventListener('wheel', e => {
    if(!st||!st.wide||e.ctrlKey||!st.track.contains(e.target))return;
    // Let template galleries and PDF panels use native vertical scrolling.
    // Reaching the bottom must not turn the page or change sections.
    if(st.panels[nearest()]?.querySelector('.cp-pdf'))return;
    if(turning()||st.intro){e.preventDefault();return;}
    let dx=e.deltaX,dy=e.deltaY;
    if(e.deltaMode===1){dx*=16;dy*=16;}else if(e.deltaMode===2){dx*=innerWidth;dy*=innerHeight;}
    if(!dy||Math.abs(dx)>Math.abs(dy))return;
    e.preventDefault();
    let remaining=dy;
    // Scroll the current panel before considering horizontal navigation.
    const containers = verticalContainers(e.target);
    const activePanel = st.panels[nearest()];
    if (!containers.length && activePanel && activePanel.scrollHeight > activePanel.clientHeight + 1) containers.push(activePanel);
    let moved = false;
    for(const node of containers){
      const before=node.scrollTop;
      node.scrollTop=Math.max(0,Math.min(node.scrollHeight-node.clientHeight,before+remaining));
      moved = moved || Math.abs(node.scrollTop-before) > 0;
      remaining-=node.scrollTop-before;
      if(Math.abs(remaining)<1){st.acc=0;st.lock=performance.now()+180;return;}
    }
    if (moved) { st.acc=0; st.lock=performance.now()+180; return; }
    const now=performance.now(),dir=Math.sign(remaining),target=nearest()+dir;
    if(now<st.lock)return;
    if(now-st.lastT>180||Math.sign(st.acc)!==dir)st.acc=0;
    st.lastT=now;st.acc+=remaining;
    if(Math.abs(st.acc)>=30){st.acc=0;st.lock=now+500;advanceReading(dir);}
  },{passive:false});

  root.addEventListener('keydown', e => {
    if (!st || st.intro || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target, cur = nearest();
    if(!st.wide||!st.track.contains(t))return;
    if(t.closest('input,select,textarea,[contenteditable="true"]'))return;
    if (t.closest && (t.closest('.cp-cover') || t.closest('.cp-pdf') || t.closest('.cp-gal'))) return;
    let to = null;
    switch (e.key) {
      case 'ArrowRight': to = cur + 1; break;
      case 'ArrowLeft': to = cur - 1; break;
      case 'ArrowDown': case 'PageDown': if (!canScrollV(t, 1)) to = cur + 1; break;
      case 'ArrowUp': case 'PageUp': if (!canScrollV(t, -1)) to = cur - 1; break;
      case 'Home': to = 0; break;
      case 'End': to = st.n - 1; break;
      default: return;
    }
    if (to === null) return;
    e.preventDefault();
    if(to<0||to>=st.n)advanceReading(to<0?-1:1);else goTo(to);
  });


  let rz = 0;
  addEventListener('resize', () => {
    if (!st) return;
    endTurn(); finishIntro();
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => {
      if (!st) return;
      const i = nearest(), wasWide = st.wide;
      const offset = wasWide ? 0 : st.track.scrollTop - (st.stops[i] || 0);
      layout();
      if (!wasWide && !st.wide) st.track.scrollTo({top: (st.stops[i] || 0) + offset, behavior: 'instant'});
      else scrollToPanel(i, 'instant');
      update();
    });
  });

  root.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gal]');
    if (b && st) galPick(b.closest('.cp-gal'), +b.dataset.gal);
  });
  /* ---------- brand book viewer events ---------- */
  root.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pdf],[data-pdf-go]');
    if (!b || !st) return;
    const v = b.closest('.cp-pdf'), cur = +v.dataset.page;
    pdfGo(v, b.dataset.pdfGo ? +b.dataset.pdfGo : cur + (b.dataset.pdf === 'next' ? 1 : -1));
  });
  root.addEventListener('keydown', e => {
    const v = e.target.closest && e.target.closest('.cp-pdf');
    if (!v || !st || e.altKey || e.ctrlKey || e.metaKey) return;
    const cur = +v.dataset.page, tot = +v.dataset.pages;
    const to = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 1, End: tot }[e.key];
    if (to === undefined || (e.target.tagName === 'BUTTON' && (e.key === 'Home' || e.key === 'End'))) return;
    e.preventDefault(); pdfGo(v, to);
  });
  let tx = null;
  root.addEventListener('touchstart', e => { tx = e.target.closest && e.target.closest('.cp-pdf-stage') ? e.touches[0].clientX : null; }, { passive: true });
  root.addEventListener('touchend', e => {
    if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    const v = e.target.closest && e.target.closest('.cp-pdf'); if (v && Math.abs(dx) > 50) pdfGo(v, +v.dataset.page + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- colour palette: hover / focus previews a tint, click or tap pins it; values copy on click ---------- */
  function chipShow(chip, t) {
    chip.style.setProperty('--c', t.dataset.hex); chip.style.setProperty('--ink', t.dataset.ink);
    chip.querySelector('.cp-cname').textContent = t.dataset.name;
    const [hx, rg, ck] = chip.querySelectorAll('.cp-copy');
    hx.dataset.v = t.dataset.hex; hx.firstChild.textContent = t.dataset.hex; hx.setAttribute('aria-label', 'Copy hex ' + t.dataset.hex);
    rg.dataset.v = t.dataset.rgb; rg.firstChild.textContent = t.dataset.rgb; rg.setAttribute('aria-label', 'Copy RGB ' + t.dataset.rgb);
    if (ck) { const value = hexCMYK(t.dataset.hex); ck.dataset.v = value; ck.firstChild.textContent = value; ck.setAttribute('aria-label', 'Copy CMYK ' + value); }
    chip.querySelector('.cp-ratio b').textContent = contrast(t.dataset.ink, t.dataset.hex).toFixed(1);
  }
  const chipSettle = chip => { const t = chip.querySelector('.cp-tint.on'); if (t) chipShow(chip, t); };
  const tintOf = e => e.target.closest && e.target.closest('.cp-tint');
  root.addEventListener('pointerover', e => { const t = tintOf(e); if (t && st && !st.intro) chipShow(t.closest('.cp-chip'), t); });
  root.addEventListener('focusin', e => { const t = tintOf(e); if (t && st && !st.intro) chipShow(t.closest('.cp-chip'), t); });
  root.addEventListener('pointerout', e => { const t = tintOf(e); if (t && !t.contains(e.relatedTarget) && st) chipSettle(t.closest('.cp-chip')); });
  root.addEventListener('focusout', e => { const t = tintOf(e); if (t && !t.contains(e.relatedTarget) && st) chipSettle(t.closest('.cp-chip')); });
  let copyTimer = 0;
  root.addEventListener('click', e => {
    const t = tintOf(e);
    if (t && st && !st.intro) {
      const chip = t.closest('.cp-chip');
      chip.querySelectorAll('.cp-tint.on').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      t.classList.add('on'); t.setAttribute('aria-pressed', 'true'); chipShow(chip, t); return;
    }
    const c = e.target.closest && e.target.closest('.cp-copy');
    if (c && st) {
      const v = c.dataset.v, done = () => {
        c.classList.add('ok'); const lab = c.firstChild; const was = lab.textContent; lab.textContent = 'Copied';
        st.live.textContent = `Copied ${v}`; clearTimeout(copyTimer);
        copyTimer = setTimeout(() => { c.classList.remove('ok'); if (lab.textContent === 'Copied') lab.textContent = was === 'Copied' ? v : was; }, 1100);
      };
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(done, done);
    }
  });

  function openAsset(panel, item) {
    if (!st?.panels[panel]) return;
    const gallery = st.panels[panel].querySelector('.cp-gal');
    if (gallery && galCfg(gallery).items[item]) galPick(gallery,item);
    scrollToPanel(panel,'instant');
    update();
  }

  return { open, close, show, openAsset };
})();










