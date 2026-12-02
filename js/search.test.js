const {searchLibrary}=require('./search.js');

const BOOKS=[
 {id:'identity',title:'Brand Identity',desc:'Logo, colour, type and imagery.',secs:[
   {id:'logo',n:'Logo',keys:['logo','logos','brand mark','symbol']},
   {id:'colour-palette',n:'Colour Palette',keys:['colors','colours','color','colour','color codes','colour codes','hex']},
   {id:'typography',n:'Typography',keys:['typography','typeface','font','fonts','text styles']}
 ]},
 {id:'guidelines',title:'Brand Guidelines',desc:'How the brand is applied.',secs:[
   {id:'logo-usage',n:'Logo Usage',keys:['logo','logos','brand mark','usage']},
   {id:'typography-rules',n:'Typography Rules',keys:['typography','typeface','font','fonts','text styles']}
 ]},
 {id:'social',title:'Social Media Templates',desc:'Ready-to-adapt social layouts.',secs:[
   {id:'instagram-posts',n:'Instagram Posts',keys:['instagram','social post','post template']},
   {id:'instagram-stories',n:'Instagram Stories',keys:['instagram','stories','story']},
   {id:'campaign-announcements',n:'Campaign Announcements',keys:['campaign','announcement','announcements']}
 ]},
 {id:'business',title:'Business & Marketing Materials',desc:'Decks, stationery and print.',secs:[
   {id:'posters-flyers',n:'Posters & Flyers',keys:['poster','posters','flyer','flyers']},
   {id:'campaign-materials',n:'Campaign Materials',keys:['campaign']}
 ]},
 {id:'downloads',title:'Downloads & Support',desc:'Approved files and contacts.',secs:[
   {id:'official-logos',n:'Official Logos',keys:['logo','logos','logo files','logo download','brand logo']},
   {id:'brand-fonts',n:'Brand Fonts',keys:['fonts','font','typeface']}
 ]}
];

function titles(q){return searchLibrary(BOOKS,q).map(h=>h.title);}
function secs(q,id){return (searchLibrary(BOOKS,q).find(h=>h.id===id)||{sections:[]}).sections.map(s=>s.n);}

const cases=[
  ['logo', ['Brand Identity','Brand Guidelines','Downloads & Support']],
  ['typography', ['Brand Identity','Brand Guidelines']],
  ['instagram', ['Social Media Templates']],
  ['poster', ['Business & Marketing Materials']],
  ['fonts', ['Brand Identity','Brand Guidelines','Downloads & Support']],
  ['campaign', ['Social Media Templates','Business & Marketing Materials']],
  ['log', ['Brand Identity','Brand Guidelines','Downloads & Support']],
  ['typ', ['Brand Identity','Brand Guidelines']],
  ['insta', ['Social Media Templates']],
  ['Brand Identity', ['Brand Identity']],
  ['zzzz-no-match', []]
];

let failed=0;
for(const [q,exp] of cases){
  const got=titles(q);
  const ok=JSON.stringify(got)===JSON.stringify(exp);
  if(!ok){failed++;console.error('FAIL',q,'expected',exp,'got',got);}
  else console.log('OK',q,'->',got.join(', ')||'(none)');
}
if(searchLibrary(BOOKS,'logo').some(h=>h.title==='Brand Identity'&&!h.sections.some(s=>s.n==='Logo'))){
  failed++;console.error('FAIL logo should identify Logo section');
}
if(searchLibrary(BOOKS,'instagram').filter(h=>h.id==='social').length!==1){
  failed++;console.error('FAIL instagram should group under one book');
}
console.log('identity sections for logo:', secs('logo','identity').join(', '));
process.exit(failed?1:0);
