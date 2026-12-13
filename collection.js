function createCollection($,notify,recall,snapshot,palettes,reduced,palette){
const stock=[
  ['Low orbit','Weightless, glacial',.35,.8,0,[[.1,.04],[1.2,.52],[2.1,.15],[3.16,.08],[3,.88],[2.2,.55],[.52,.86]]],
  ['Liquid garden','Lush, bioluminescent',.65,1.05,6,[[.28,1.36],[1.13,1],[2.5,1.32],[3.2,1.64],[4,1.03],[2,.7]]],
  ['After hours','Neon, driving',1.15,1.25,3,[[0,3],[1,3.2],[2.25,2.68],[4.95,3.1],[5,2.47],[3,3.12],[1.84,3.15]]],
  ['Solar plunge','Molten, psychedelic',.9,1.35,4,[[4,4],[3.5,3.88],[4.55,4.24],[5,4],[5,3.18],[4.1,3.55]]],
  ['Ghost machine','Monochrome, fluid',.55,.92,5,[[1,5],[2.4,4.76],[3,3.88],[4,2.3],[2.93,2],[1.25,2.73]]],
  ['Prismatic rush','Polychrome, restless',1.36,1.12,-1,[[5,.1],[3,1.37],[.15,2.42],[2.35,3.1],[3,4.12],[4.88,3.73],[4,1.93]]]
].map(([name,description,speed,gain,color,points])=>({name,description,speed,gain,color,points}));

const worlds=sceneOrder.map(family=>{
  const {point,name,flight}=scenes[family];
  return {name,family,flight,speed:1,gain:1,color:-1,points:[point],id:'w'+family};
});
const more=[
  ['Lensing','Cosmic drift',1,0,.53,[2,1],[[0,.2],[1,.8],[2,.16],[5,.4],[3,.86]]],
  ['Stained infinity','Kaleidoscopic cathedral',2,7,.87,[1.5,2],[[1,2],[2,3],[0,1],[3,2.8],[4,4]]],
  ['Night migration','Translucent life',3,6,.47,[.94,2],[[3,0],[1,.92],[.2,3.77],[4,.32],[5,1]]],
  ['Electric citadel','Resonant architecture',4,3,.85,[1.26,1.76],[[0,3],[1,2],[2,2.7],[3,3],[4,1.45]]],
  ['Cloud islands','Dreamlike, luminous',5,1,.47,[1.12,1.2],[[0,1],[2,.64],[3,0],[1,1]]],
  ['Fourth dimension','Folding mathematical space',6,8,.61,[2.48,1.38],[[1,1],[2,3],[5,2],[4,4],[0,1]]],
  ['Organ of the deep','Whale song and thermal vents',7,9,.57,[1.53,1.4],[[1,4],[2,1],[3,.4],[3,2],[5,1.2]]],
  ['Glacier cathedral','Alpine echoes',8,10,.58,[1.18,1.32],[[2,2],[0,.25],[3,1.75],[4,2],[1,4.1]]],
  ['Dream in assembly','Signal paths and memory banks',9,11,1.05,[1.7,1.65],[[0,3],[1,2.42],[3,3],[4,.4],[5,2.67]]],
  ['Which way?','Interference into spin',10,12,.77,[2.64,1.49],[[0,2.86],[1,.57],[2,1.17],[4,3],[5,1.4]]],
  ['The brass kraken','Gear train to mechanical life',11,13,.71,[1.13,1.8],[[0,2],[1,2.28],[4,3.1],[5,1.4],[2,2.18]]],
  ['Tectonic engine','Sea · mountain · chip · gear · wave',7,-1,.75,[1.2,1.6],[[0,1],[3,.7],[5,2.6],[2,3.2],[0,3],[2,4]], [7,8,9,11,10]],
  ['Ghost in the machine','Jellyfish · circuitry · quantum echoes',3,-1,.52,[1.8,1.4],[[1,1],[4,0],[2,3],[3,1.3],[1,2]],[3,9,10]],
  ['Tidal clock','A whirlpool drives the turbine',7,13,.78,[1.13,2.2],[[5,1],[2,2.3],[4,2],[0,3.4],[5,4.1]],[7,11]]
].map(([name,description,family,color,speed,flight,points,tour])=>({name,description,family,color,speed,flight,points,tour,gain:1.05}));
const starters=stock.concat(more).map((entry,i)=>({family:0,...entry,id:'j'+i}));
// One list for starter mixes, starter loops and personal presets. Only the
// coordinate system of the worlds is built in. All rows use the same recall.
const dustMix={id:'g0',name:'Velvet orbit',family:0,points:[[3,-1]],color:6,sky:0,
  flight:[1.4,2.25],speed:.68,gain:1.1};
const mixes=[worlds[0],worlds[1],dustMix,...worlds.slice(2)];
const seeds=new Map([...mixes,...starters].map(o=>[o.id,o]));
const storeKey='refrain.collection.v1',filterKey='refrain.review.v1';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const ok=(v,m=5)=>Number.isFinite(v)&&v>=0&&v<=m;
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(v=>ok(v));
const realm=i=>Number.isInteger(i)&&i>=0&&i<atlas.length;
function valid(o){
  return o&&typeof o.name==='string'&&o.name.length<=90&&ok(o.speed,2)&&ok(o.gain,2)&&
    (o.skyOpacity==null||ok(o.skyOpacity,1))&&
    (o.sky==null||Number.isInteger(o.sky)&&o.sky>=-1&&o.sky<skies.length)&&
    Number.isInteger(o.color)&&o.color>=-1&&o.color<palettes.length&&
    (o.customPalette==null||validPalette(o.customPalette))&&
    (o.paletteId==null||typeof o.paletteId==='string'&&/^[pc][a-z0-9]{1,40}$/.test(o.paletteId))&&
    Array.isArray(o.points)&&o.points.length>0&&o.points.length<=100000&&o.points.every(p=>Array.isArray(p)&&p.length===2&&ok(p[0])&&ok(p[1]+1,6)&&Number.isFinite(p[1]))&&
    (o.family==null||realm(o.family))&&(!o.tour||Array.isArray(o.tour)&&o.tour.length&&o.tour.every(realm))&&
    (!o.flight||pair(o.flight))&&(!o.mood||pair(o.mood)&&o.mood.every(v=>v<=1))&&
    (o.camSpeed==null||ok(o.camSpeed,2))&&(o.adventure==null||ok(o.adventure,1))&&
    (o.sensitivity==null||ok(o.sensitivity,1))&&(o.driftSpeed==null||ok(o.driftSpeed,3))&&
    (o.follow==null||typeof o.follow==='boolean')&&(o.drift==null||typeof o.drift==='boolean')&&
    (o.tracks==null||Array.isArray(o.tracks)&&o.tracks.every(k=>['Shape','Flight','Mood','Scene'].includes(k)));
}
let saved=[],flags={},only=false,filter='all';
function fresh(o){
  const keepId=seeds.has(o.id)||(typeof o.id==='string'&&/^s[a-z0-9]+$/.test(o.id));
  // Older saves called the Follow music sensitivity "adventure".
  const {adventure,...preset}=o;
  return {flight:[1.25,1.9],mood:[.48,.48],camSpeed:.86,sky:-1,
    ...preset,sensitivity:o.sensitivity??adventure??.58,family:o.family??0,id:keepId?o.id:'s'+uid()};
}
function loadFlags(data){
  flags={};
  for(const o of saved)if(['out','fav'].includes(data.flags?.[o.id]))flags[o.id]=data.flags[o.id];
  only=data.only===true&&saved.some(o=>flags[o.id]==='fav');
}
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
const previous=read(storeKey,[]),review=read(filterKey,{});
if(Array.isArray(previous))saved=previous.filter(valid).map(fresh);
let pristine=!review.seeded&&!saved.length&&!Object.keys(review.flags||{}).length;
// Preserve original IDs (w, j, s), local renames, removals and review flags.
// In v2 the loops were already ordinary saves. In v3 the world mixes are too.
if(review.version!==3){
  const ids=new Set(saved.map(o=>o.id));
  const missing=rows=>rows.filter(o=>!ids.has(o.id)).map(fresh);
  const first=saved.findIndex(o=>seeds.has(o.id));
  saved.splice(first<0?saved.length:first,0,...missing(mixes));
  if(!review.seeded)saved.push(...missing(starters));
}
loadFlags(review);
function persist(){
  pristine=false;
  try{
    localStorage.setItem(storeKey,JSON.stringify(saved));
    localStorage.setItem(filterKey,JSON.stringify({flags,only,seeded:true,version:3}));
    return true;
  }catch{notify('Browser storage is full or unavailable. Export your presets to keep these changes.');return false}
}
const active=o=>flags[o.id]!=='out';
const travel=()=>saved.filter(o=>active(o)&&(!only||flags[o.id]==='fav'));
const allowed=()=>[...new Set(travel().flatMap(o=>o.tour||[o.family]))];
function flag(id,value){
  flags[id]=flags[id]===value?'':value;
  if(!travel().length)only=false;
  persist();render();
}
function open(){
  filter='all';$('shelf').hidden=false;$('library').setAttribute('aria-expanded','true');
  $('entries').scrollTop=0;render();
}
function cancel(){
  $('decision').hidden=true;$('doChange').onclick=null;
}
function close(){cancel();$('shelf').hidden=true;$('library').setAttribute('aria-expanded','false')}
function confirmAction(text,verb,apply){
  $('decision').querySelector('span').textContent=text;
  $('doChange').textContent=verb;
  $('doChange').onclick=()=>{cancel();apply()};
  $('decision').hidden=false;$('cancelChange').focus();
}
$('cancelChange').onclick=cancel;
function action(label,tip,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=tip;b.setAttribute('aria-label',tip);b.onclick=fn;return b;
}
function rename(o,extra){
  const form=document.createElement('form'),field=document.createElement('input');
  form.className='rename';field.value=o.name;field.maxLength=50;field.setAttribute('aria-label','Preset name');
  const apply=action('Done','Apply name');apply.type='submit';
  const back=action('Cancel','Cancel rename',()=>render());
  form.append(field,apply,back);
  form.onsubmit=e=>{
    e.preventDefault();
    if(!field.value.trim())return;
    o.name=field.value.trim();persist();render();
  };
  extra.replaceChildren(form);field.focus();field.select();
}
function render(){
  cancel();
  const wrap=$('entries');
  document.querySelectorAll('[data-filter]').forEach(b=>{
    const key=b.dataset.filter;
    b.setAttribute('aria-pressed',String(key===filter));
    b.querySelector('small').textContent=saved.filter(o=>key==='all'?active(o):flags[o.id]===key).length;
  });
  $('shortOnly').setAttribute('aria-pressed',String(only));
  const scroll=wrap.scrollTop;wrap.replaceChildren();
  for(const o of saved.filter(o=>filter==='all'?active(o):flags[o.id]===filter)){
    const row=document.createElement('div'),star=flags[o.id]==='fav',out=!active(o);
    row.className='row';
    const openBtn=action('', 'Load '+o.name,()=>{recall(o);close()});
    openBtn.className='load';
    const label=document.createElement('span'),detail=document.createElement('small'),icon=document.createElement('canvas');
    icon.width=icon.height=72;const g=icon.getContext('2d');
    if(o.points.length===1){
      drawShell(g,72,o.family);
    }else{
      g.translate(36,36);g.lineWidth=2.4;g.strokeStyle='#cecdd7';
      o.points.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](a*11-27,(b+1)*9-27));g.closePath();g.stroke();
    }
    const info=sceneSummary(o,palettes,reduced,palette.nameOf(o));
    label.textContent=o.name;
    if(o.points.length>1||o.name!==info[0]){
      detail.textContent=(o.points.length>1?'Loop · ':'')+info[0];
      label.append(detail);
    }
    openBtn.append(icon,label);row.append(openBtn);
    const extra=document.createElement('div');
    extra.className='entryDetail';extra.hidden=true;
    const facts=o.description&&!seeds.has(o.id)?[o.description,...info]:info.slice(1);
    if(o.points.length>1){
      const styles=[];
      for(const p of o.points){
        const style=materialName(p[1]);if(styles.at(-1)!==style)styles.push(style);
        if(styles.length===7){styles.push('…');break}
      }
      if(styles.length>1)facts.splice(1,0,'Styles · '+styles.join(' → '));
    }
    for(const line of facts.filter(Boolean)){
      const note=document.createElement('small');note.textContent=line;extra.append(note);
    }
    const disclosure=action('','Details for '+o.name,()=>{
      extra.hidden=!extra.hidden;disclosure.setAttribute('aria-expanded',String(!extra.hidden));
      if(!extra.hidden)extra.scrollIntoView({block:'nearest'});
    });
    disclosure.className='details';disclosure.setAttribute('aria-expanded','false');disclosure.setAttribute('aria-expanded','false');row.append(disclosure);
    extra.append(action('Rename','Rename '+o.name,()=>rename(o,extra)));
    if(!out){
      const btn=action('',(star?'Unshortlist ':'Shortlist ')+o.name,()=>flag(o.id,'fav'));
      btn.className='bookmark';btn.append($('bookmarkIcon').content.cloneNode(true));
      btn.setAttribute('aria-pressed',String(star));row.append(btn);
    }
    row.append(action(out?'↶':'−',(out?'Restore ':'Set aside ')+o.name,()=>flag(o.id,'out')));
    if(out)row.append(action('×','Delete '+o.name,()=>confirmAction('Delete “'+o.name+'” permanently?','Delete',()=>{
      saved=saved.filter(s=>s!==o);delete flags[o.id];persist();render();
    })));
    wrap.append(row,extra);
  }
  if(!wrap.childElementCount)wrap.textContent=filter==='fav'?'Use the bookmark to shortlist a favorite.':filter==='out'?'Use − to set items aside. Restore them here.':'Save the current mix or a drawn loop above.';
  wrap.scrollTop=scroll;
}
$('save').onsubmit=e=>{
  e.preventDefault();
  const data=snapshot();
  const fallback=scenes[data.family].name+' · '+atlas[data.family][1+Math.round(data.points[0][0])];
  const item=fresh({...data,name:$('nickname').value.trim()||fallback});
  if(!valid(item)){notify('Choose a valid mix before saving.');return}
  saved.unshift(item);if(persist())notify('Saved “'+item.name+'”');
  $('nickname').value='';filter='all';render();$('entries').scrollTop=0;
};
$('shortOnly').onclick=()=>{
  if(!only&&!saved.some(o=>flags[o.id]==='fav')){notify('Bookmark at least one preset first.');return}
  only=!only;persist();render();
};
$('library').onclick=()=>$('shelf').hidden?open():close();
$('closeShelf').onclick=close;
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();$('entries').scrollTop=0});
document.addEventListener('pointerdown',e=>{if(!$('shelf').contains(e.target)&&!$('library').contains(e.target))close()});
$('export').onclick=()=>{
  const file=new Blob([JSON.stringify({version:3,saved,flags,only,palettes:palette.exportRows()},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='refrain-presets.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(![1,2,3].includes(data.version)||!Array.isArray(data.saved)||!data.saved.every(valid))throw Error();
    if(data.palettes!==undefined&&!palette.validLibrary(data.palettes))throw Error();
    const question=data.palettes?'Merge presets and palettes, including review choices?':'Merge presets and apply the imported shortlist and exclusions?';
    confirmAction(question,'Import',()=>{
      const incoming=new Map(data.saved.map(fresh).map(o=>[o.id,o])),kept={};
      // A fresh profile may adopt removals from a backup. Never remove
      // existing personal presets, or resurrect older deleted starters.
      const covered=o=>data.version===3||(data.version===2&&o.id.startsWith('j'));
      if(pristine)saved=saved.filter(o=>!covered(o)||incoming.has(o.id));
      for(const o of saved){
        const seed=seeds.get(o.id),imported=incoming.get(o.id);
        if(seed&&imported&&o.name===seed.name)o.name=imported.name;
        const legacy=seed&&data.version<3&&(o.id.startsWith('w')||data.version===1&&o.id.startsWith('j'));
        if(!imported&&!legacy)kept[o.id]=flags[o.id];
        incoming.delete(o.id);
      }
      const added=[...incoming.values()];
      saved=added.concat(saved);loadFlags({...data,flags:{...kept,...data.flags}});
      if(data.palettes)palette.merge(data.palettes);
      persist();render();notify(data.palettes?'Presets and palettes imported.':'Imported '+added.length+' presets and updated review choices.');
    });
  }catch{notify('Choose a valid Refrain preset export.')}
};
return {open,close,allowed,travel,name:id=>saved.find(o=>o.id===id)?.name};
}
