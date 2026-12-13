// Seed numbers also address the renderer's immutable color table. The library
// can rename or remove a swatch without shifting any of those numbers.
function validPalette(stops){
  return Array.isArray(stops)&&stops.length===5&&stops.every(c=>typeof c==='string'&&/^[0-9a-f]{6}$/i.test(c));
}
function palettePicker($,palettes,toInk,automatic,notify){
  const key='refrain.palettes.v1',swatches=$('orbit'),editor=$('editor');
  const fields=[],channels=[$('hue'),$('sat'),$('value')],stops=$('stops');
  const shelf=$('paletteShelf'),list=$('inkList'),nameField=$('paletteName');
  const uid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  const seeds=palettes.map(([name,...colors],i)=>({id:'p'+i,name,colors,flag:''}));
  const seedIndex=id=>id?.startsWith('p')?Number(id.slice(1)):-1;
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v.toLowerCase()===b[i].toLowerCase());
  function validLibrary(rows){
    if(!Array.isArray(rows))return false;
    const ids=new Set();
    for(const row of rows){
      if(!row||typeof row.id!=='string'||ids.has(row.id)||typeof row.name!=='string'||
        !row.name.trim()||row.name.length>50||!validPalette(row.colors)||!['','fav','out'].includes(row.flag))return false;
      const seed=seeds[seedIndex(row.id)];
      if(seed?row.id!==seed.id:!/^c[a-z0-9]{1,40}$/.test(row.id))return false;
      ids.add(row.id);
    }
    return true;
  }
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  let rows=read(key),pristine=!validLibrary(rows);
  function persist(){
    pristine=false;
    try{localStorage.setItem(key,JSON.stringify(rows))}
    catch{notify('Could not save palettes in this browser. Export your presets to keep a copy.')}
  }
  if(pristine){
    rows=seeds.map(row=>({...row}));
    const legacy=read('refrain.palette.v1');
    if(validPalette(legacy)){
      rows.unshift({id:uid(),name:'Custom',colors:legacy,flag:''});persist();
    }
  }
  // A backup can establish the initial list, including deliberate removals.
  // On an existing profile, merge by ID and preserve local edits.
  function merge(items){
    if(pristine)rows=items.slice();
    else{
      const local=new Map(rows.map(row=>[row.id,row]));
      const added=[];
      for(const item of items){
        const row=local.get(item.id),seed=seeds[seedIndex(item.id)];
        if(!row&&!seed)added.push(item);
        if(row&&seed&&row.name===seed.name)row.name=item.name;
        if(row&&seed&&same(row.colors,seed.colors))row.colors=item.colors.slice();
        if(row&&!row.flag)row.flag=item.flag;
      }
      rows=added.concat(rows);
    }
    persist();set(current.index,current.values,current.id);renderSwatches();
  }
  let current,previous,initial,colors,chosen=2,filter='all',pending=false;
  let editing=null,creating=false,fromList=false;
  function match(index,values,id){
    // Old presets with only a seed number still represent the original five
    // colors, even if the user has since edited that entry in the library.
    if(!values)return index<0?null:rows.find(row=>row.id==='p'+index&&same(row.colors,seeds[index].colors));
    return rows.find(row=>(!id||row.id===id)&&same(row.colors,values));
  }
  function nameOf(o){
    return match(o.color,o.customPalette,o.paletteId)?.name;
  }
  function sync(){
    const selected=rows.find(row=>row.id===current.id);
    const automatic=current.index<0&&!current.values;
    $('inkName').textContent=automatic?'World colors':selected?.name||'Current colors';
    for(const b of swatches.children)b.setAttribute('aria-pressed',String(
      b.value==='-1'?automatic:b.dataset.id===current.id));
  }
  function set(index,values,id){
    const row=match(index,values,id);
    current={index:values?-1:index,id:row?.id,values:values?.slice(),ink:values?toInk(values):null};
    sync();
  }
  function select(row){
    const n=seedIndex(row.id);
    const original=n>=0&&same(row.colors,seeds[n].colors);
    set(n,original?null:row.colors,row.id);
  }
  function gradient(values){
    return 'linear-gradient(100deg,#'+values.join(',#')+')';
  }
  // Balance rows after additions or resizes so a single swatch never wraps
  // onto a line by itself in a wide window.
  function sizeOrbit(){
    const width=$('swatches').clientWidth,count=swatches.childElementCount;
    if(!width||!count)return;
    const capacity=Math.max(1,Math.floor((width-12)/36));
    const columns=Math.ceil(count/Math.ceil(count/capacity));
    const pitch=Math.min(48,Math.floor((width-12)/columns));
    swatches.style.setProperty('--pitch',pitch+'px');
    swatches.style.maxWidth=(columns*pitch+12)+'px';
  }
  new ResizeObserver(sizeOrbit).observe($('swatches'));
  function renderSwatches(){
    swatches.replaceChildren();
    function swatch(row){
      const b=document.createElement('button'),n=row?seedIndex(row.id):-1;
      b.title=row?.name||'World colors';b.setAttribute('aria-label',b.title);
      b.value=row&&n<0?row.id:n;b.dataset.id=row?.id||'auto';
      if(row)b.style.setProperty('--pigment',gradient(row.colors));
      else b.append(document.createElement('i'));
      b.onpointerenter=b.onfocus=()=>$('inkName').textContent=b.title;
      b.onpointerleave=b.onblur=sync;
      b.onclick=()=>row?select(row):set(-1);
      swatches.append(b);
    }
    swatch(null);
    for(const flag of ['fav',''])for(const row of rows)if(row.flag===flag)swatch(row);
    sizeOrbit();sync();
  }
  set(-1);renderSwatches();

  function action(text,label,fn){
    const b=document.createElement('button');
    b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.title=label;
    b.onclick=fn;return b;
  }
  function changed(){persist();renderSwatches();renderList()}
  function confirmDelete(row){
    renderList();
    const target=Array.from(list.children).find(el=>el.dataset.id===row.id);
    const text=document.createElement('span');
    text.textContent='Delete “'+row.name+'”?';
    const cancel=action('Cancel','Cancel',renderList);
    target.replaceChildren(text,cancel,action('Delete','Confirm palette deletion',()=>{
      rows=rows.filter(item=>item.id!==row.id);changed();
    }));
    pending=true;cancel.focus();
  }
  function renderList(){
    pending=false;
    const scroll=list.scrollTop;list.replaceChildren();
    for(const b of $('inkFilters').querySelectorAll('[data-inks]'))
      b.setAttribute('aria-pressed',String(b.dataset.inks===filter));
    for(const row of rows){
      if(filter==='all'?row.flag==='out':row.flag!==filter)continue;
      const line=document.createElement('div'),out=row.flag==='out',fav=row.flag==='fav';
      line.className='inkRow';line.dataset.id=row.id;
      const ramp=document.createElement('i'),title=document.createElement('span');
      ramp.style.background=gradient(row.colors);title.textContent=row.name;
      const pick=action('','Use palette '+row.name,()=>{
        select(row);manage(false);$('manageInks').focus();
      });
      pick.className='inkPick';pick.append(ramp,title);pick.disabled=out;
      pick.setAttribute('aria-pressed',String(row.id===current.id));
      line.append(pick);
      if(out){
        line.append(action('Restore','Restore palette '+row.name,()=>{row.flag='';changed()}),
          action('Delete','Delete palette '+row.name,()=>confirmDelete(row)));
      }else{
        const bookmark=action('',(fav?'Unshortlist':'Shortlist')+' palette '+row.name,()=>{
          row.flag=fav?'':'fav';changed();
        });
        bookmark.className='bookmark';bookmark.setAttribute('aria-pressed',String(fav));
        bookmark.append($('bookmarkIcon').content.cloneNode(true));
        const edit=action('','Edit palette '+row.name,()=>openEditor(row));
        edit.title='Edit name and colors';
        edit.append($('editInk').querySelector('svg').cloneNode(true));
        line.append(edit,bookmark,
          action('−','Set aside palette '+row.name,()=>{row.flag='out';changed()}));
      }
      list.append(line);
    }
    if(!list.childElementCount)list.textContent=filter==='fav'?'No favorites yet.':filter==='out'?'No palettes set aside.':'No active palettes.';
    list.scrollTop=scroll;
  }
  function manage(open){
    shelf.hidden=!open;$('swatches').hidden=open;$('manageInks').setAttribute('aria-expanded',String(open));
    if(open){filter='all';list.scrollTop=0;renderList()}
    else{
      pending=false;list.replaceChildren();sizeOrbit();
      swatches.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    }
  }
  $('manageInks').onclick=()=>manage(true);
  $('closeInks').onclick=()=>{manage(false);$('manageInks').focus()};
  for(const b of $('inkFilters').querySelectorAll('[data-inks]'))b.onclick=()=>{
    filter=b.dataset.inks;list.scrollTop=0;renderList();
  };

  const asHex=n=>Math.round(255*n).toString(16).padStart(2,'0');
  function hsv(h,s,v){
    const channel=n=>{
      const k=(n+h/60)%6;
      return asHex(v*(1-s*Math.max(0,Math.min(k,4-k,1))));
    };
    return channel(5)+channel(3)+channel(1);
  }
  function setChannels(c){
    const [r,g,b]=toInk([c]),v=Math.max(r,g,b),d=v-Math.min(r,g,b);
    const h=d===0?0:v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d;
    if(d)channels[0].value=Math.round((h+6)%6*60);
    channels[1].value=v?Math.round(d*100/v):0;
    channels[2].value=Math.round(v*100);
  }
  function writeField(i){
    const field=fields[i];
    field.value='#'+colors[i].toUpperCase();
    field.removeAttribute('aria-invalid');
  }
  function update(){
    const [h,s]=channels.map(el=>+el.value);
    channels[1].style.setProperty('--ramp','#fff,#'+hsv(h,1,1));
    channels[2].style.setProperty('--ramp','#000,#'+hsv(h,s/100,1));
    stops.style.setProperty('--spectrum',colors.map(c=>'#'+c).join(','));
    fields.forEach((field,i)=>{
      const b=field.previousElementSibling;
      b.style.setProperty('--color','#'+colors[i]);
      b.setAttribute('aria-pressed',String(i===chosen));
      b.setAttribute('aria-label','Edit color '+(i+1)+', #'+colors[i].toUpperCase());
    });
    current={index:-1,values:colors,ink:toInk(colors)};
  }
  function pick(i){
    chosen=i;setChannels(colors[i]);update();
  }
  for(let i=0;i<5;i++){
    const pair=document.createElement('div'),b=document.createElement('button'),field=document.createElement('input');
    b.setAttribute('aria-controls','channels');
    b.onclick=()=>pick(i);
    b.onkeydown=e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();
      pick((i+(e.key==='ArrowRight'?1:4))%5);
      fields[chosen].previousElementSibling.focus({preventScroll:true});
    };
    field.type='text';field.maxLength=7;field.spellcheck=false;field.autocomplete='off';
    field.placeholder='#RRGGBB';field.setAttribute('aria-label','Hex color '+(i+1));
    field.onfocus=()=>{pick(i);field.select()};
    field.oninput=()=>{
      const c=field.value.trim().replace(/^#/,'');
      if(!/^[0-9a-f]{6}$/i.test(c)){field.setAttribute('aria-invalid','true');return}
      field.removeAttribute('aria-invalid');
      colors[i]=c.toLowerCase();pick(i);
    };
    field.onblur=()=>{if(!editor.hidden&&!field.hasAttribute('aria-invalid'))writeField(i)};
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('applyInk').click()}};
    fields.push(field);pair.append(b,field);stops.append(pair);
  }
  for(const el of channels)el.oninput=()=>{
    colors[chosen]=hsv(+channels[0].value,channels[1].value/100,channels[2].value/100);
    writeField(chosen);update();
  };
  function openEditor(row,create=false){
    fromList=!shelf.hidden;
    if(fromList)manage(false);
    previous=current;editing=row;creating=create;
    colors=row?row.colors.slice():current.values?.slice()||(current.index>=0?seeds[current.index].colors.slice():automatic().reduce((a,v,i)=>{
      if(i%3===0)a.push('');
      a[a.length-1]+=asHex(v);return a;
    },[]));
    initial=colors.slice();fields.forEach((field,i)=>writeField(i));
    // World colors vary with the scene. Edit those as a local override,
    // leaving the world's defaults and the named library entries intact.
    nameField.hidden=!creating&&!row;
    nameField.value=row?.name||'';
    editor.setAttribute('aria-label',creating?'New palette':'Edit colors');
    $('applyInk').querySelector('span').textContent=creating?'Save palette':row?'Save changes':'Use colors';
    editor.hidden=false;$('swatches').hidden=true;pick(2);
    if(creating||fromList)nameField.focus({preventScroll:true});
    else fields[chosen].previousElementSibling.focus({preventScroll:true});
  }
  $('customize').onclick=()=>openEditor(null,true);
  $('editInk').onclick=()=>openEditor(rows.find(row=>row.id===current.id));
  function finish(cancel=false){
    if(!shelf.hidden)manage(false);
    if(editor.hidden)return;
    editor.hidden=true;$('swatches').hidden=false;
    if(cancel||editing||(!current.id&&same(colors,initial)))current=previous;
    editing=null;
    sync();
  }
  function returnToList(row){
    const last=filter;
    manage(true);
    if(last!==filter){filter=last;renderList()}
    list.querySelector('[data-id="'+row.id+'"] .inkPick')?.focus();
  }
  $('cancelInk').onclick=()=>{
    const row=editing;
    finish(true);
    if(fromList)returnToList(row);
    else (creating?$('customize'):$('editInk')).focus();
  };
  nameField.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('applyInk').click()}};
  $('applyInk').onclick=()=>{
    const invalid=fields.find(f=>f.hasAttribute('aria-invalid'));
    if(invalid){invalid.focus();return}
    if(!creating&&!editing){
      finish();$('editInk').focus();return;
    }
    const row=editing||{id:uid(),flag:''};
    let i=1;
    while(rows.some(item=>item.name==='Palette '+i))i++;
    row.name=nameField.value.trim()||row.name||'Palette '+i;
    row.colors=colors.slice();
    if(creating)rows.unshift(row);
    persist();finish();
    if(fromList&&same(initial,row.colors)){
      renderSwatches();returnToList(row);return;
    }
    select(row);renderSwatches();
    const b=swatches.querySelector('[aria-pressed=true]')||$('editInk');
    b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'});
  };
  function escape(){
    if(!editor.hidden)$('cancelInk').click();
    else if(!shelf.hidden){if(pending)renderList();else $('closeInks').click()}
    else return false;
    return true;
  }
  return {set,finish,escape,nameOf,validLibrary,merge,exportRows:()=>rows,
    get index(){return current.index},get ink(){return current.ink},get id(){return current.id},
    get colors(){return current.values?.slice()}};
}
