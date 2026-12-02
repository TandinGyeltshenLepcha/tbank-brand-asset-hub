/**
 * Content-aware book/section search. Reads titles, descriptions, section
 * names, and keywords from the library data — no query-to-book mapping.
 *
 * @typedef {{id:string, n:string, keys?:string[]}} SearchSection
 * @typedef {{id:string, title:string, desc?:string, keys?:string[], secs:SearchSection[]}} SearchBook
 * @typedef {{id:string, n:string, why:'section'|'keyword'}} SectionHit
 * @typedef {{id:string, title:string, sections:SectionHit[], why:Array<'title'|'description'|'section'|'keyword'>}} BookHit
 */

/** @param {string} value */
function normalizeSearchText(value){
  return String(value||'').toLowerCase().trim()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .replace(/&/g,' and ')
    .replace(/[^a-z0-9]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();
}

/** @param {string} token */
function searchTokenVariants(token){
  const t=token;
  const out=new Set([t]);
  if(t.endsWith('ies')&&t.length>4) out.add(t.slice(0,-3)+'y');
  else if(t.endsWith('es')&&t.length>3&&/(?:ch|sh|x|z|s)es$/.test(t)) out.add(t.slice(0,-2));
  else if(t.endsWith('s')&&!t.endsWith('ss')&&t.length>3) out.add(t.slice(0,-1));
  if(t.endsWith('y')&&t.length>2&&!/[aeiou]y$/.test(t)) out.add(t.slice(0,-1)+'ies');
  else if(/(?:ch|sh|s|x|z)$/.test(t)) out.add(t+'es');
  else if(!t.endsWith('s')) out.add(t+'s');
  return out;
}

/**
 * @param {string} haystack
 * @param {string} query normalized query
 */
function textMatchesQuery(haystack, query, minimumPrefix = 3){
  const hay=normalizeSearchText(haystack);
  if(!hay||!query) return false;
  const qTokens=query.split(' ');
  const hTokens=hay.split(' ');
  return qTokens.every(qt=>{
    const vars=searchTokenVariants(qt);
    return hTokens.some(ht=>{
      for(const v of vars){
        if(v===ht) return true;
        if(qt.length>=minimumPrefix&&ht.startsWith(v)) return true;
      }
      return false;
    });
  });
}

/**
 * @param {SearchBook[]} books
 * @param {string} rawQuery
 * @returns {BookHit[]}
 */
function searchLibrary(books, rawQuery){
  const query=normalizeSearchText(rawQuery);
  if(!query) return [];
  /** @type {BookHit[]} */
  const hits=[];
  for(const book of books){
    /** @type {Set<'title'|'description'|'section'|'keyword'>} */
    const why=new Set();
    /** @type {SectionHit[]} */
    const sections=[];
    if(textMatchesQuery(book.title, query)) why.add('title');
    if(book.desc&&textMatchesQuery(book.desc, query)) why.add('description');
    if((book.keys||[]).some(k=>textMatchesQuery(k, query, 4))) why.add('keyword');
    for(const sec of book.secs||[]){
      const titleMatch=textMatchesQuery(sec.n, query);
      const keyword=titleMatch ? undefined : (sec.keys||[]).find(k=>textMatchesQuery(k, query, 4));
      if(!titleMatch&&!keyword)continue;
      const reason=titleMatch?'section':'keyword';
      sections.push({id:sec.id,n:sec.n,why:reason,keyword});
      why.add(reason);
    }
    if(why.size) hits.push({id:book.id, title:book.title, sections, why:[...why]});
  }
  return hits;
}

if(typeof module!=='undefined'&&module.exports){
  module.exports={normalizeSearchText,searchLibrary,textMatchesQuery};
}
