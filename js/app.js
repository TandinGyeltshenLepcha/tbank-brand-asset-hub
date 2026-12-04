const COVER_H=400, DUR=matchMedia('(prefers-reduced-motion:reduce)').matches?60:850;
const BOOKS=[
 {id:'identity',title:'Brand Identity',lines:['Brand Identity'],head:['Brand','Identity'],cx:263,d:61,hs:346,rot:0,sbg:'#3B1F6B',sfg:'#fff',lab:'up',cbg:'#3B1F6B',cfg:'#fff',ca:'#F7931E',
  desc:'Logo, colour, type and graphic elements.',sections:[
    {n:'Logo',keys:['logo','logos','brand mark','symbol']},
    {n:'Colour Palette',keys:['colors','colours','color','colour','color codes','colour codes','hex']},
    {n:'Typography',keys:['typography','typeface','font','fonts','text styles']},
    {n:'Graphic Elements',keys:['graphic','graphics','elements','motifs']}
  ]},
 {id:'guidelines',title:'Brand Guidelines',lines:['Brand','Guidelines'],head:['Brand','Guidelines'],cx:373,d:139,hs:230,rot:0,sbg:'#F58113',sfg:'#fff',lab:'mid',cbg:'#F58113',cfg:'#3B1F6B',ca:'#3B1F6B',
  desc:'The complete T Bank brand book.',sections:[
    {n:'Brand Book',keys:['brand book','brand guidelines','guidelines','overview','brand story','logo','logos','usage','colors','colours','color','colour','typography','typeface','font','fonts','layout','composition','applications','tone of voice','iconography','pattern','imagery']}
  ]},
 {id:'social',title:'Social Media Resources',lines:['Social Media Resources'],head:['Social Media','Resources'],cx:538,d:30,hs:322,rot:-18,sbg:'#FAD409',sfg:'#000',lab:'down',cbg:'#FAD409',cfg:'#1A1A1A',ca:'#3B1F6B',
  desc:'Ready-to-adapt social layouts.',sections:[
    {n:'Colour-Based Template System',keys:['colour','color','colours','colors','template system','orange','purple','charcoal','white']},
    {n:'Template Gallery',keys:['gallery','templates','template','post templates','story templates','story','instagram','posts','stories','campaign','recruitment','promotion']},
    {n:'Platform Adaptations',keys:['platform','platforms','instagram','facebook','square','story','stories','sizes','formats','ratio','safe margins','guidelines']}
  ]},
 {id:'business',title:'Business & Marketing Materials',lines:['Business','&','Marketing','Materials'],head:['Business &','Marketing Materials'],cx:631,d:139,hs:346,rot:0,sbg:'#F8A21F',sfg:'#000',lab:'top',cbg:'#F8A21F',cfg:'#1A1A1A',ca:'#3B1F6B',
  desc:'Decks, stationery and print.',sections:[
    {n:'Presentation Templates',keys:['presentation','deck','slides']},
    {n:'Business Cards & Stationery',keys:['business card','stationery']},
    {n:'Campaign Materials',keys:['campaign','banner','roll-up','backdrop','event','poster','posters','outdoor','advertising']},
    {n:'Marketing Collateral',keys:['marketing','collateral','brochure']}
  ]},
 {id:'downloads',title:'Downloads & Support',lines:['Downloads','&','Support'],head:['Downloads','& Support'],cx:835,d:105,hs:345,rot:-14,shelfLift:12.7,sbg:'#232125',sfg:'#F7931E',lab:'bot rot',cbg:'#1A1A1A',cfg:'#F7931E',ca:'#FAD409',
  desc:'Approved files and contacts.',sections:[
    {n:'Approved Assets',keys:['assets','files','download']},
    {n:'Usage Guide',keys:['usage','instructions','guide','how to use']},
    {n:'Location',keys:['location','address','head office','directions','map']},
    {n:'Contact & Support',keys:['contact','support']}
  ]}
];
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const lumOf=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const COVER_LOGO=b=>lumOf(b.cbg)<.2?'assets/logos/tbank-logo-cover.svg?v=restored':'assets/logos/tbank-logo-display.svg?v=restored';
const COVER_MOTIFS = ['03-circle-motif-main', '03-circle-motif-v02', '03-circle-motif-v03', '03-circle-motif-v04', '03-circle-motif-v05'];
const coverMotif = b => `assets/elements/svg/${COVER_MOTIFS[BOOKS.indexOf(b)]}.svg`;
BOOKS.forEach(b=>b.secs=b.sections.map((s,i)=>{
  const n=typeof s==='string'?s:s.n;
  const keys=typeof s==='string'?[]:(s.keys||[]);
  return {id:slug(n),n,num:String(i+1).padStart(2,'0'),keys};
}));
const logoSearchAssets = Object.entries(LOGO_CARDS).map(([key, makeLogo]) => {
  const logo = makeLogo();
  return {
    book: 'identity', section: 'logo', panel: key === 'primary' || key === 'symbol' ? 0 : 1,
    title: logo.label, keywords: ['logo', logo.desc], img: logo.src, background: logo.bg,
    detail: logo.download.filename.split('.').pop().toUpperCase()
  };
});
const socialBook = BOOKS.find(b => b.id === 'social');
const templateSection = socialBook.secs.find(section => section.id === 'template-gallery');
const templateSearchAssets = contentFor(socialBook, templateSection).panels.flatMap((gallery, panel) =>
  gallery.items.map((item, index) => ({
    book: socialBook.id, section: templateSection.id, panel, item: index,
    title: item.name + ' · ' + (gallery.ratio ? 'Story' : 'Square post'),
    keywords: [item.use, 'social media template', gallery.title], img: item.img,
    detail: gallery.spec.split(' · ')[0] + ' · AI template'
  }))
);
const searchableAssets = [...logoSearchAssets, ...templateSearchAssets, {
  book: 'guidelines', section: 'brand-book', panel: 0, title: 'T Bank Brand Book',
  keywords: ['brand guidelines', 'brand manual'], img: 'assets/brandbook/pages/p-01.jpg', detail: 'PDF'
}];
const $=s=>document.querySelector(s), st=$('#stage'), shelf=$('#shelf'), head=$('#head'), q=$('#q'), qclear=$('#qclear'), hitsBox=$('#hits');
const S={mode:'bookshelf',book:null,section:null}; let timer=null, lastHits=[];
const el={};
// build books once
BOOKS.forEach(b=>{
  const w=document.createElement('div');w.className='bk';
  w.style.cssText=`left:${b.cx}px;--cx:${b.cx};--d:${b.d};--hs:${b.hs};--tx:0;--rot:${b.rot};--shelf-lift:${b.shelfLift||0}px;--sbg:${b.sbg};--sfg:${b.sfg};--cbg:${b.cbg};--cfg:${b.cfg};--ca:${b.ca}`;
  if(/^#fff(fff)?$/i.test(b.cfg)) w.classList.add('light-mark');
  const lab=b.lab.split(' ')[0];
  w.innerHTML=`<div class="hold"><div class="body">
   <div class="f back"></div><div class="f right"></div>
   <div class="f front" inert><div class="cover${b.secs.length>4?' many':''}"><h2>${b.head.join('<br>')}</h2><hr>
    <ul>${b.secs.map(s=>`<li><button type="button" data-sec="${s.id}">${s.num}. ${s.n}</button></li>`).join('')}</ul>
    <img class="book-motif" src="${coverMotif(b)}" alt=""><img class="cover-logo" src="${COVER_LOGO(b)}" alt="T Bank"></div></div>
   <button type="button" class="f spine ${b.lab}" aria-label="Open ${b.title}"><span>${lab==='up'||lab==='down'?b.title:b.lines.join('<br>')}</span></button>
  </div></div>`;
  shelf.appendChild(w);
  el[b.id]={w,spine:w.querySelector('.spine'),front:w.querySelector('.front')};
  el[b.id].spine.addEventListener('click',()=>openBook(b.id));
  w.querySelectorAll('[data-sec]').forEach(btn=>btn.addEventListener('click',()=>openSection(btn.dataset.sec)));
});
const book=()=>BOOKS.find(b=>b.id===S.book);
function settle(next,cb){clearTimeout(timer);S.mode='transitioning';shelf.dataset.mode='transitioning';sync();
  timer=setTimeout(()=>{S.mode=next;shelf.dataset.mode=next;sync();cb&&cb()},DUR);}
function sync(){
  st.dataset.mode=S.mode;
  const showingBook=S.book!==null;
  head.setAttribute('aria-hidden',String(!showingBook));
  $('#library-title').setAttribute('aria-hidden',String(showingBook));
  document.getElementById('library-back').hidden=S.mode!=='book-cover';
  if(document.querySelector('.responsive-book-menu'))syncResponsiveSections();
  const idx=BOOKS.findIndex(b=>b.id===S.book);
  BOOKS.forEach((b,i)=>{
    const e=el[b.id],sel=b.id===S.book,open=S.book!==null;
    e.w.classList.toggle('sel',sel);
    e.w.classList.toggle('covered',sel&&(S.mode==='book-cover'||S.mode==='section'||(S.mode==='transitioning'&&S.book)));
    e.w.classList.toggle('away',open&&!sel);
    e.w.style.setProperty('--tx',!open?0:sel?550-190-b.cx:(i<idx?-460:460));
    e.w.style.setProperty('--rot',sel?0:b.rot);
    e.w.inert=open&&!sel;
    e.front.inert=!(sel&&S.mode==='book-cover');
  });
  shelf.toggleAttribute('data-hidden',S.mode==='section');
  shelf.inert=S.mode==='section';
  $('#search').toggleAttribute('data-hidden',showingBook);
  $('#search').inert=S.mode!=='bookshelf';
  q.disabled=S.mode!=='bookshelf';
  applySearch();
}
function openBook(id, sectionId, asset){
  if(S.mode!=='bookshelf')return;
  S.book=id;const b=book();
  setBookHeading(b);
  settle('book-cover',()=>{
    const front=el[id].front;
    if(sectionId){
      openSection(sectionId,asset);
      return;
    }
    const focusBtn=innerWidth<=900?document.querySelector('.responsive-book-menu button'):(front.querySelector('button.hit')||front.querySelector('button'));
    focusBtn&&focusBtn.focus({preventScroll:true});
  });
}
function setBookHeading(b){
  head.children[0].textContent=b.head[0];
  head.children[1].textContent=b.head[1];
}
function closeBook(){
  if(S.mode!=='book-cover')return;
  const id=S.book;S.book=null;
  settle('bookshelf',()=>{
    const target = innerWidth <= 900 ? libraryLinks.get(id) : el[id].spine;
    target.focus({preventScroll:true});
  });
}
function openSection(sid,asset){
  if(S.mode!=='book-cover')return;
  const b=book(),sec=b.secs.find(x=>x.id===sid);if(!sec)return;
  S.section=sec.id;
  S.mode='transitioning';sync();                       // locks clicks, Escape and search until the book has opened
  const e=el[b.id];
  openReader(b,sec,{
      button:e.front.querySelector(`[data-sec="${sid}"]`),cover:e.front,
      onMotion:()=>{e.w.classList.add('lifted');st.classList.add('opening');},
      onDone:()=>{
        S.mode='section';sync();st.inert=true;
        if(asset)ContentPage.openAsset(asset.panel,asset.item);
      }
  });
}
function openReader(b,section,intro){
  ContentPage.open({book:b,section,intro,onShelf:()=>closeSection(true),onSelect:switchSection,onBook:switchReaderBook,onRead:sid=>{S.section=sid;}});
}
function switchReaderBook(id){
  if(S.mode!=='section'||id===S.book)return;
  const next=BOOKS.find(b=>b.id===id);
  if(!next?.secs.length)return;
  ContentPage.close();
  el[S.book].w.classList.remove('lifted');
  S.book=next.id;
  const section=next.secs[0];
  S.section=section.id;
  setBookHeading(next);
  sync();
  openReader(next,section);
}
function switchSection(sid,atEnd=false){
  if(S.mode!=='section'||sid===S.section)return;
  const sec=book().secs.find(x=>x.id===sid);if(!sec)return;
  S.section=sid;ContentPage.show(sec,{atEnd});
}
function closeSection(toShelf){
  if(S.mode!=='section')return;
  S.section=null;S.mode='book-cover';ContentPage.close();st.inert=false;st.classList.remove('opening');if(el[S.book])el[S.book].w.classList.remove('lifted');sync();
  if(toShelf)closeBook();else setTimeout(()=>{const target=innerWidth<=900?document.querySelector('.responsive-book-menu button'):el[S.book]?.front.querySelector('button');target?.focus({preventScroll:true});},50);
}
function markCoverHits(hits){
  const map={};
  hits.forEach(h=>{map[h.id]=new Set(h.sections.map(s=>s.id))});
  BOOKS.forEach(b=>{
    const set=map[b.id];
    el[b.id].front.querySelectorAll('[data-sec]').forEach(btn=>{
      btn.classList.toggle('hit',!!(set&&set.has(btn.dataset.sec)));
    });
  });
}
function renderHits(hits, assets, searching){
  const empty=$('#empty'), live=$('#sr-search');
  qclear.hidden=!q.value.trim();
  if(!searching){
    hitsBox.innerHTML='';hitsBox.hidden=true;
    empty.textContent='';empty.classList.remove('on');
    live.textContent='';
    return;
  }
  if(!hits.length&&!assets.length){
    hitsBox.innerHTML='';hitsBox.hidden=true;
    empty.textContent='No matches found';
    empty.classList.add('on');
    live.textContent='No matches found';
    return;
  }
  empty.textContent='';empty.classList.remove('on');
  live.textContent=`${assets.length} ${assets.length===1?'asset':'assets'} and ${hits.length} ${hits.length===1?'book':'books'} match`;
  hitsBox.hidden=false;
  hitsBox.innerHTML=hits.map(h=>`<div class="hit">
    <button type="button" class="hit-book" data-open-book="${h.id}">${h.title}</button>
    ${h.sections.length?`<span class="hit-secs">${h.sections.map(s=>`<button type="button" data-open-book="${h.id}" data-open-sec="${s.id}"><span>${s.n}</span><small>${s.keyword ? 'Matches “'+s.keyword+'”' : 'Section title'}</small></button>`).join('')}</span>`:
      `<small class="hit-reason">${h.why.includes('title')?'Book title':'Book description'}</small>`}
  </div>`).join('');
  if(assets.length){
    const group=document.createElement('div');
    group.className='asset-search-hits';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Matching assets');
    for(const asset of assets){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.openBook=asset.book;
      button.dataset.openSec=asset.section;
      button.dataset.assetPanel=asset.panel;
      if(asset.item!==undefined)button.dataset.assetItem=asset.item;
      const thumb=document.createElement('img');
      thumb.src=asset.img;thumb.alt='';thumb.loading='lazy';
      if(asset.background)thumb.style.backgroundColor=asset.background;
      const label=document.createElement('span');
      const title=document.createElement('strong');title.textContent=asset.title;
      const detail=document.createElement('small');detail.textContent=asset.detail;
      label.append(title,detail);button.append(thumb,label);group.append(button);
    }
    hitsBox.prepend(group);
  }
}
function applySearch(){
  const searching=!!q.value.trim();
  const onShelf=S.mode==='bookshelf';
  const hits=searching?searchLibrary(BOOKS, q.value):[];
  const query=normalizeSearchText(q.value);
  const assets=query ? searchableAssets.filter(asset =>
    [asset.title,...asset.keywords].some(value=>textMatchesQuery(value,query))
  ).slice(0,6) : [];
  lastHits=hits;
  BOOKS.forEach(b=>{
    const hit=!searching||hits.some(h=>h.id===b.id)||assets.some(asset=>asset.book===b.id);
    el[b.id].w.classList.toggle('dim',onShelf&&searching&&!hit);
    const live=onShelf&&!el[b.id].w.classList.contains('dim');
    el[b.id].spine.tabIndex=live?0:-1;
  });
  markCoverHits(onShelf?hits:[]);
  renderHits(onShelf?hits:[],onShelf?assets:[],onShelf&&searching);
}
function openLibraryResult(e){
  const btn=e.target.closest('[data-open-book]');
  if(!btn||S.mode!=='bookshelf')return;
  const { openBook:bookId, openSec, assetPanel, assetItem }=btn.dataset;
  const asset=assetPanel===undefined ? undefined : {
    panel:+assetPanel,item:assetItem===undefined ? undefined : +assetItem
  };
  openBook(bookId,openSec||undefined,asset);
}
hitsBox.addEventListener('click',openLibraryResult);
q.addEventListener('input',()=>{if(S.mode==='transitioning')return;applySearch();});
qclear.addEventListener('click',()=>{q.value='';q.dispatchEvent(new Event('input'));q.focus();});
q.addEventListener('keydown',e=>{if(e.key==='Escape'&&q.value){q.value='';q.dispatchEvent(new Event('input'));e.stopPropagation();}});
q.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!hitsBox.hidden){
    const result=hitsBox.querySelector('[data-open-sec]')||hitsBox.querySelector('[data-open-book]');
    if(result){e.preventDefault();result.click();}
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('#brand-tools').open)return;
  if(S.mode==='section')closeSection(false);else if(S.mode==='book-cover')closeBook();
});
function fit(){
  if(innerWidth<=900){
    st.style.setProperty('--stage-scale','1');
    st.style.transform='none';
    st.style.top='0px';
    return;
  }
  const scale=Math.min(innerWidth/1100,innerHeight/960);
  st.style.setProperty('--stage-scale',String(scale));
  st.style.transform=`translateX(-50%) scale(${scale})`;
  st.style.top=Math.max(0,(innerHeight-960*scale)/2)+'px';
}
document.getElementById('library-back').addEventListener('click',closeBook);
addEventListener('resize',fit);fit();sync();

const responsiveLibrary=document.createElement('nav');responsiveLibrary.className='responsive-library';responsiveLibrary.setAttribute('aria-label','Brand library');
const libraryLinks = new Map();
BOOKS.forEach(b => {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.setProperty('--book-accent', b.sbg);
  const title = document.createElement('b');
  title.textContent = b.title;
  const description = document.createElement('span');
  description.textContent = b.desc;
  button.append(title, description);
  button.onclick = () => openBook(b.id);
  responsiveLibrary.appendChild(button);
  libraryLinks.set(b.id, button);
});
st.appendChild(responsiveLibrary);
const responsiveSections=document.createElement('nav');responsiveSections.className='responsive-book-menu';responsiveSections.setAttribute('aria-label','Book sections');st.appendChild(responsiveSections);
function syncResponsiveSections(){responsiveSections.replaceChildren();const b=book();if(!b)return;b.secs.forEach(sec=>{const btn=document.createElement('button');btn.type='button';btn.textContent=sec.num+'. '+sec.n;btn.onclick=()=>openSection(sec.id);responsiveSections.appendChild(btn);});}
