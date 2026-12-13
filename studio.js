(() => {
'use strict';
const $=id=>document.getElementById(id);
const sky=$('sky'),pad=$('map'),map=pad.getContext('2d'),tip=$('tooltip');
const clamp=(v,max=1)=>Math.max(0,Math.min(max,v)),mix=(a,b,k)=>a+(b-a)*k;
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
const media=materials;
const palettes=[
  ['Deep space','141844','3a37ae','5a8dff','72e6ff','eef7ff'],
  ['Rosewater','391253','ac347f','fb7196','ffb087','ffebcc'],
  ['Quicksilver','100f22','394661','a6bad1','ceeff7','fff1da'],
  ['Ultraviolet','180559','761cff','ff2894','188bff','32ffe4'],
  ['Solar flare','241059','862881','f23c41','ff932c','ffedaa'],
  ['Moonlight','0d0d16','353444','7b7d8a','d2d3df','fffefd'],
  ['Bioluminescence','050d38','174695','00b6ad','80fdb3','f8ffb5'],
  ['Electric orchard','23095d','831276','d2277e','ff8f38','cff978'],
  ['Twin pulsars','ff2f7d','fb9655','7a23ff','13b1ff','20f9da']
,
  ['Midnight reef','040e36','104282','086f89','29f9cf','d6ffad'],
  ['Alpenglow','0e1734','364b89','7396c9','ffa481','fff2d3'],
  ['Phosphor','081c26','025968','00bc94','a3fc47','ecffd6'],
  ['Two states','120e5a','2747d6','cd27ff','42e6ff','fff4f8'],
  ['Verdigris','132c38','14847e','b05921','f4af49','fff2bd'],
  ['Sea glass','062948','046480','14b4b0','90ebe0','fff7d6'],
  ['Glacier','142151','3a5482','8097b5','f6b694','fff8e8']
];
const toInk=stops=>stops.flatMap(c=>[0,2,4].map(j=>parseInt(c.slice(j,j+2),16)/255));
const inks=palettes.map(([, ...stops])=>toInk(stops));
let toastTimer;
function notify(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('msg').hidden=true,4400)}
const draw=desktopRenderer(sky,$('detail'),notify);
let vrScene;
function vrRenderer(){
  draw.stop();
  if(!vrScene||vrScene.gl.isContextLost()){
    vrScene=buildScene(document.createElement('canvas'));
  }
  return vrScene;
}
let playback=false,input=false;
const audio=createMusic(({playing,mode,waiting,title})=>{
  playback=playing;input=mode==='mic'||mode==='desktop';
  const name=mode==='file'?title:'demo';
  $('resetAudio').hidden=mode!=='file';
  $('demo').hidden=mode==='demo';
  $('source').classList.toggle('playing',playing);
  $('listen').querySelector('span').textContent=waiting?'Cancel':input?(mode==='mic'?'Stop mic':'Stop desktop'):(playing?'Pause ':'Play ')+name;
  $('listen').title=input?'Disconnect':(playing?'Pause ':'Play ')+name;
  $('glyph').setAttribute('d',input?'M5 5H19V19H5Z':playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 4L20 12L6 20Z');
  pressed('mic',mode==='mic');pressed('desktop',mode==='desktop');
},notify);
function display(open){if(!open)closeResolution();$('display').hidden=!open;$('view').setAttribute('aria-expanded',String(open))}
$('view').onclick=()=>display($('display').hidden);
$('display').addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#resolution'))display(false)});
document.addEventListener('pointerdown',e=>{if(!$('display').contains(e.target)&&!$('view').contains(e.target))display(false)});
function sources(open){$('sources').hidden=!open;$('source').setAttribute('aria-expanded',String(open))}
$('source').onclick=()=>sources($('sources').hidden);
for(const id of ['source','view']){
  const icon=$(id).querySelector('canvas');
  icon.width=icon.height=120;
  drawControl(icon.getContext('2d'),id,60,60,46,false,false,0,0);
}
$('listen').onclick=()=>input?audio.dispose():audio.toggle();
$('resetAudio').onclick=audio.dispose;
$('demo').onclick=()=>{audio.dispose();audio.toggle();sources(false)};
$('open').onclick=()=>{sources(false);$('file').click()};
for(const id of ['mic','desktop'])$(id).onclick=()=>{sources(false);audio.live(id)};
$('file').onchange=e=>{const f=e.target.files[0];if(f)audio.open(f);e.target.value=''};
window.addEventListener('pagehide',audio.dispose);
document.addEventListener('pointerdown',e=>{if(!$('sources').contains(e.target)&&!$('source').contains(e.target))sources(false)});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rig=flightRig(sky,reduced);
const state={x:4,y:4,motion:new Float32Array([1.2,1,0,0]),audio:null,colors:new Float32Array(inks[4]),lift:0,
  rig,sky:skies.map((_,i)=>Number(i===0)),realm:[0,0,0],mood:[.48,.48],voice:new Float32Array(12)};
let target=[4,4],mood=[.48,.48],family=0,backdrop=0,route=[],phase=0,speed=reduced?.2:1,driftSpeed=reduced?.2:1,gain=1;
let mode='Free',tab='',zen=false,hover=null,sensitivity=.58,idle=0,activeId='w0',tour=null,driftStart;
const cameraX=paths,cameraY=['Wide','Float','Close','Inside'];
const moodX=['Calm','Lively','Intense'],moodY=['Fluid','Balanced','Rigid'];
const autoPalette=scenes.map(s=>s.color);
let autoAge=0,nextVisit=10,section=0,aim=[4,4],baseShape=[4,4],smoothEnergy=.25,brightness=.4,prevLevel=0;
let autoPad=rig.pad.slice(),autoMood=mood.slice();
const palette=palettePicker($,palettes,toInk,worldColors,notify);
const collection=createCollection($,notify,recall,snapshot,palettes,reduced,palette);
const tracks=['Shape','Flight','Mood','Scene'];
const drives=id=>mode==='Music'&&$('drive'+id).checked;
const selectedTracks=()=>tracks.filter(id=>$('drive'+id).checked);
const activePad=()=>drives('Flight')?autoPad:rig.pad;
function release(track){
  if(!drives(track))return;
  if(track==='Flight')rig.pad=autoPad.slice();
  if(track==='Shape')target=[state.x,state.y];
  if(track==='Mood')mood=autoMood.slice();
  $('drive'+track).checked=false;
  if(!tracks.some(drives))setMode('Free');
}
for(const track of tracks){
  const control=$('drive'+track);
  control.onchange=()=>{
    if(mode!=='Music')return;
    if(!control.checked){control.checked=true;release(track);return}
    if(track==='Shape')baseShape=aim=[state.x,state.y];
    if(track==='Flight'){rig.setFree(false);autoPad=rig.pad.slice()}
    if(track==='Mood')autoMood=mood.slice();
    if(track==='Scene')autoAge=0;
  };
}
function setFamily(n){
  if(family===n)return;
  family=n;hover=null;syncWorld();
}
function cycle(dir){
  const pool=collection.travel(),i=pool.findIndex(o=>o.id===activeId);
  if(!pool.length){notify('Restore a preset to cycle through it.');return}
  recall(pool[i<0?(dir>0?0:pool.length-1):(i+dir+pool.length)%pool.length]);
}
const world=$('world');
document.addEventListener('pointerdown',e=>{
  if(tab&&!$('instrument').contains(e.target))show('');
});
$('library').addEventListener('click',()=>{if(tab)show('')});
function browse(button,move){
  button.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  };
  let wheelAt=-Infinity;
  button.addEventListener('wheel',e=>{
    e.preventDefault();
    if(e.timeStamp-wheelAt<180||!e.deltaY)return;
    wheelAt=e.timeStamp;move(Math.sign(e.deltaY));
  },{passive:false});
}
browse($('library'),cycle);
browse(world,dir=>chooseWorld(sceneOrder[(sceneOrder.indexOf(family)+dir+sceneOrder.length)%sceneOrder.length]));
const ribbon=$('ribbon'),pen=ribbon.getContext('2d');
const tabs=Array.from(document.querySelectorAll('[data-tab]'));
const instruments=[$('library'),...tabs];
function setMode(value,start=[state.x,state.y]){
  if(mode==='Music'&&value!=='Music'){
    if(drives('Flight'))rig.pad=autoPad.slice();
    if(drives('Mood'))mood=autoMood.slice();
  }
  mode=value;
  activeId=null;tour=null;
  pressed('drift',value==='Drift');
  $('driftRate').hidden=value!=='Drift';
  const drawing=['Drawing','Armed','Loop'].includes(value);
  pressed('path',drawing);
  $('path').querySelector('span').textContent=drawing?(value==='Loop'?'Stop loop':'Cancel'):'Draw loop';
  if(value==='Free')target=[state.x,state.y];
  if(!drawing)route=[];
  phase=0;
  if(value==='Drift')driftStart=start.slice();
  if(value==='Music'){
    if(drives('Flight'))rig.setFree(false);
    autoAge=0;nextVisit=7;section=0;
    autoPad=rig.pad.slice();autoMood=mood.slice();baseShape=aim=start.slice();
  }
  const following=value==='Music';
  $('followToggle').setAttribute('aria-checked',String(following));
  $('autoLabel').textContent=following?'Following music':'Follow music';
  $('auto').classList.toggle('following',following);
}
$('followToggle').onclick=()=>{
  if(mode!=='Music'&&!selectedTracks().length){
    notify('Choose what should follow the music.');return;
  }
  setMode(mode==='Music'?'Free':'Music');
};
$('drift').onclick=()=>setMode(mode==='Drift'?'Free':'Drift');
$('path').onclick=()=>{route=[];setMode(['Free','Drift','Music'].includes(mode)?'Armed':'Free')};
function bind(id,val,update){
  $(id).value=val;$(id).oninput=()=>update(+$(id).value);$(id).oninput();
}
bind('pace',speed,v=>{speed=v;$('rate').textContent=v+'×'});
bind('skyOpacity',1,v=>{
  state.skyOpacity=v;
  const percent=Math.round(v*100)+'%';
  $('skyPercent').textContent=percent;$('skyOpacity').setAttribute('aria-valuetext',percent);
});
bind('impact',1,v=>{gain=v;$('gain').textContent=Math.round(v*100)+'%'});
bind('camSpeed',rig.speed,v=>{rig.speed=v;$('cameraValue').textContent=v+'×'});
bind('driftSpeed',driftSpeed,v=>{driftSpeed=v;$('driftValue').textContent=v+'×'});
bind('sensitivity',sensitivity,v=>{sensitivity=v;$('sensitivity').setAttribute('aria-valuetext',Math.round(v*100)+'%')});
const follow=musicControls($,reduced);
function worldColors(){
  const p=autoPalette[family];
  if(p>=0)return inks[p];
  const y=Math.max(0,state.y),l=Math.floor(y),r=Math.ceil(y),a=y-l;
  return inks[l].map((v,i)=>mix(v,inks[r][i],a*a*(3-2*a)));
}
function setSky(n){
  backdrop=n;
  for(const b of $('skies').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.value===n));
}
for(const [i,label] of skies.entries()){
  const b=document.createElement('button'),skyline=document.createElement('canvas');
  skyline.width=288;skyline.height=120;skyline.setAttribute('aria-hidden','true');
  drawSkyline(skyline.getContext('2d'),i+1);
  b.append(skyline,label);b.value=i;
  b.onclick=()=>setSky(i);$('skies').append(b);
}
setSky(0);
function worldPage(background){
  const open=tab==='world';
  $('worldPanel').hidden=!open;
  $('aboutWorld').hidden=!open||background;
  $('skies').hidden=$('skyLevel').hidden=!open||!background;
  pressed('showWorlds',!background);
  pressed('showBackdrops',background);
  if(open)$(background?'skies':'aboutWorld').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
$('showWorlds').onclick=()=>worldPage(false);
$('showBackdrops').onclick=()=>worldPage(true);
function transfer(){
  release('Flight');rig.setFree(false);
}
$('free').onclick=()=>{
  release('Flight');rig.setFree(!rig.free);
};
$('home').onclick=()=>{transfer();rig.home()};
function fit(canvas,ctx){
  const dpr=window.devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);return [w,h];
}

function record(v){
  if(route.length){
    const [x,y,d]=route[route.length-1],dist=Math.hypot(x-v[0],y-v[1]);
    if(dist<.023)return;
    route.push([v[0],v[1],d+dist]);
  }else route.push([v[0],v[1],0]);
}

function snapshot(){
  const loop=mode==='Loop';
  // Save the authored controls for Follow music. Saving their moving
  // offsets would apply the music response a second time on recall.
  const point=drives('Shape')?baseShape:shapePoint();
  return {points:loop?route.map(([x,y])=>[x,y]):[point.slice()],tour:loop?tour:null,
    family:loop&&tour?tour[0]:family,color:palette.index,customPalette:palette.colors,paletteId:palette.id,sky:backdrop,skyOpacity:state.skyOpacity,speed,gain,
    mood:mood.slice(),flight:rig.pad.slice(),camSpeed:rig.speed,
    drift:mode==='Drift',driftSpeed,follow:mode==='Music',tracks:selectedTracks(),sensitivity};
}
function recall(o){
  palette.finish();setMode('Free');setFamily(o.family);
  for(const [id,val] of [['pace',o.speed],['impact',o.gain],['camSpeed',reduced?0:o.camSpeed??.86],
    ['skyOpacity',o.skyOpacity??1],['driftSpeed',o.driftSpeed??(reduced?.2:1)],['sensitivity',o.sensitivity??.58]]){
    $(id).value=val;$(id).oninput();
  }
  rig.home();rig.pad=(o.flight||[1.25,1.9]).slice();mood=(o.mood||[.48,.48]).slice();
  palette.set(o.color,o.customPalette,o.paletteId);setSky(presetSky(o));
  for(const track of tracks)$('drive'+track).checked=o.tracks?o.tracks.includes(track):track!=='Scene';
  target=o.points[0].slice();
  if(o.points.length>1){
    o.points.forEach(record);record(o.points[0]);if(route.length>1)setMode('Loop');
  }else if(o.drift)setMode('Drift',target);
  else if(o.follow&&selectedTracks().length)setMode('Music',target);
  activeId=o.id;tour=mode==='Loop'?o.tour||null:null;
}
function show(which){
  if(mode==='Drawing'||mode==='Armed')setMode('Free');
  tab=which;tip.hidden=true;hover=null;
  if(which)collection.close();
  if(tab!=='tone')palette.finish();
  worldPage(false);
  $('followPanel').hidden=tab!=='music';
  $('padShell').hidden=!['shape','flight','mood'].includes(tab);
  $('tone').hidden=tab!=='tone';
  for(const [id,name] of [['shaping','shape'],['flying','flight']])$(id).hidden=tab!==name;
  for(const b of tabs){b.classList.toggle('active',tab===b.dataset.tab);b.setAttribute('aria-expanded',String(tab===b.dataset.tab))}
  if(!$('padShell').hidden)pad.setAttribute('aria-label',tab==='mood'?
    'Mood map. Move right for faster, stronger motion and down for fewer ripples.':
    tab+' map. Drag or use arrow keys.');
  paint();
}
for(const b of tabs)b.onclick=()=>show(tab===b.dataset.tab?'':b.dataset.tab);
// The selection follows the pointer immediately. Only the animated surface eases.
function shapePoint(){
  if(mode==='Free'||mode==='Drawing'||(mode==='Music'&&!drives('Shape')))return target;
  return [state.x,state.y];
}
// World changes keep the map coordinates, manual palette, backdrop and camera.
function chooseWorld(value){
  if(mode==='Music')release('Scene');
  if(tour)setMode('Free');
  setFamily(value);activeId=null;
  show('');world.focus({preventScroll:true});
}
function syncWorld(){
  for(const b of $('aboutWorld').children)b.setAttribute('aria-pressed',String(+b.value===family));
}
for(const i of sceneOrder){
  const b=document.createElement('button'),mark=document.createElement('canvas');
  mark.width=mark.height=88;mark.setAttribute('aria-hidden','true');
  drawShell(mark.getContext('2d'),88,i);
  b.value=i;b.append(mark,scenes[i].name);b.onclick=()=>chooseWorld(i);
  $('aboutWorld').append(b);
}
syncWorld();
const resolution=$('resolution'),choices=$('resChoices');
function closeResolution(focus=false){
  resolution.setAttribute('aria-expanded','false');choices.hidden=true;
  if(focus)resolution.focus({preventScroll:true});
}
function syncResolution(){
  resolution.querySelector('span').textContent=resolution.value==='0'?'Native':resolution.value+'p';
  for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.value===resolution.value));
}
for(const value of resolutionSteps){
  const b=document.createElement('button');
  b.textContent=value==='0'?'Native':value+'p';b.dataset.value=value;
  b.onclick=()=>{resolution.value=value;resolution.onchange();syncResolution();closeResolution()};
  choices.append(b);
}
syncResolution();
resolution.onclick=()=>{
  if(!choices.hidden){closeResolution(true);return}
  choices.hidden=false;resolution.setAttribute('aria-expanded','true');
  choices.querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
for(const panel of [choices,$('aboutWorld'),$('skies')])panel.onkeydown=e=>{
  const cols=getComputedStyle(panel).gridTemplateColumns.split(' ').length;
  const step={ArrowDown:cols,ArrowRight:1,ArrowUp:-cols,ArrowLeft:-1}[e.key];
  if(!step)return;
  e.preventDefault();e.stopPropagation();
  const items=Array.from(panel.children);
  items[(items.indexOf(e.target)+step+items.length)%items.length].focus();
};
// UI maps have a common 0..5 extent. Stored style coordinates are
// -1..5 so legacy loops retain both their path and their timing.
const shapeMapPoint=([x,y])=>[x,(y+1)*5/6];
function axes(){
  if(tab==='flight')return [cameraX,cameraY,activePad()];
  if(tab==='mood')return [moodX,moodY,(drives('Mood')?autoMood:mood).map(x=>x*5)];
  return [atlas[family].slice(1),media,shapeMapPoint(shapePoint())];
}
function layout(){
  const w=pad.clientWidth,h=pad.clientHeight,left=w<405?62:w<650?80:94;
  return [left,36,w-left-(w<405?28:w<650?35:44),h-54];
}
// Slightly bowed meridians keep labels and pointer coordinates aligned.
function point(x,y){
  const [l,t,w,h]=layout();
  return [l+x*w/5,t+y*h/5-9*Math.sin(Math.PI*x/5)];
}
// Dragging is continuous through the label gutters. A label shortcut is
// recognized only when the gesture starts on a label, never on overshoot.
function where(e,allowLabel){
  const [l,t,w,h]=layout(),rect=pad.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  const edge=(n,size)=>n<=4?0:n>=size-4?5:n*5/size;
  const X=edge(x-l,w),top=t-9*Math.sin(Math.PI*X/5);
  if(allowLabel){
    const [xs,ys,at]=axes();
    if(x<l-10&&y>=t-12)return [at[0],Math.round(clamp((y-t)/h)*(ys.length-1))*5/(ys.length-1)];
    if(x>=l-10&&y<top-10)return [Math.round(X*(xs.length-1)/5)*5/(xs.length-1),at[1]];
  }
  return [X,edge(y-top,h)];
}
function applyPad(p){
  if(tab==='flight'){transfer();rig.pad=p}
  else if(tab==='mood'){
    // Mood changes the animation of the current surface, never its map or path.
    mood=p.map(v=>v*.2);
    if(drives('Mood'))autoMood=mood.slice();
  }else{
    if(mode==='Music')release('Shape');
    else if(mode!=='Drawing'&&mode!=='Free')setMode('Free');
    target=[p[0],p[1]*6/5-1];
    if(mode==='Free')activeId=null;
    if(mode==='Drawing')record(target);
  }
}
let padDrag=null;
function dragPad(e){
  if(!padDrag||e.pointerId!==padDrag.id)return;
  if(!padDrag.moved&&Math.hypot(e.clientX-padDrag.x,e.clientY-padDrag.y)<4)return;
  padDrag.moved=true;
  applyPad(where(e,false));
}
pad.onpointerdown=e=>{
  if(padDrag||e.button!==0)return;
  padDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  pad.classList.add('pointer');pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);
  if(mode==='Armed'&&tab==='shape')setMode('Drawing');
  hover=null;tip.hidden=true;applyPad(where(e,true));
};
pad.onpointermove=e=>{
  if(padDrag){dragPad(e);return}
  const p=where(e,true);
  hover=p;
  const [xs,ys]=axes(),i=Math.round(p[0]*(xs.length-1)/5),j=Math.round(p[1]*(ys.length-1)/5);
  const a=i*5/(xs.length-1),b=j*5/(ys.length-1),q=point(a,b);
  tip.hidden=Math.hypot(a-p[0],b-p[1])>.43;
  tip.textContent=xs[i]+' · '+ys[j];
  tip.style.left=Math.min(q[0]+12,pad.clientWidth-tip.offsetWidth)+'px';tip.style.top=(pad.offsetTop+q[1]-34)+'px';
};
pad.onpointerleave=()=>{hover=null;tip.hidden=true};
pad.onpointerup=dragPad;
pad.onlostpointercapture=e=>{
  if(padDrag?.id!==e.pointerId)return;
  padDrag=null;
  if(mode!=='Drawing')return;
  if(route.length<2||route.at(-1)[2]<.14){setMode('Free');notify('Draw a longer path to make a loop.');return}
  const end=route.at(-1)[2];record(route[0]);setMode('Loop');phase=end/.64;
};
pad.onblur=()=>pad.classList.remove('pointer');
pad.onkeydown=e=>{
  const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!step)return;e.preventDefault();pad.classList.remove('pointer');
  const [xs,ys,here]=axes(),start=here;
  applyPad(start.map((v,i)=>clamp(v+step[i]*(e.shiftKey?5/((i?ys:xs).length-1):.15),5)));
};
function updatePilot(dt){
  const [bass,mid,high,hit]=state.audio;
  const strength=.44*bass+.36*mid+.2*high;
  smoothEnergy=mix(smoothEnergy,strength,1-Math.exp(-dt*.88));
  brightness=mix(brightness,(high+.06)/(high+mid+bass+.17),1-Math.exp(-dt*.69));
  prevLevel=mix(prevLevel,smoothEnergy,1-Math.exp(-dt*.2));
  if(sensitivity===0){
    if(drives('Shape'))target=aim=baseShape.slice();
    if(drives('Flight'))autoPad=rig.pad.slice();
    if(drives('Mood'))autoMood=mood.slice();
    return;
  }
  const music=playback&&strength>.015&&gain>0;
  autoAge+=dt*(music?.78+.62*smoothEnergy:0);
  const pool=drives('Scene')?collection.allowed():[];
  const variety=sensitivity;
  if(drives('Scene')&&music&&autoAge>nextVisit&&(hit<.18||Math.abs(prevLevel-smoothEnergy)>.15||autoAge>nextVisit+4)){
    section++;autoAge=0;nextVisit=21-15*variety;
    const signatures=[0,7,10,4,9,5,1,2,3,11,6,8];
    const index=Math.round((brightness*12+smoothEnergy*8+bass*3+section)*1.22);
    const allowed=pool;
    for(let k=0;k<signatures.length;k++){
      const candidate=signatures[(index+k)%signatures.length];
      if(allowed.includes(candidate)&&candidate!==family){setFamily(candidate);break}
    }
  }
  if(!music)return;
  if(drives('Scene')&&pool.length&&!pool.includes(family))setFamily(pool[0]);
  const a=autoAge*.34+section*1.72,k=1-Math.exp(-dt*.72);
  const energy=(smoothEnergy-.35)*1.35+(smoothEnergy-prevLevel)*.33,treble=brightness-.27;
  const pulse=variety*energy,air=variety*treble*1.4;
  if(drives('Mood'))autoMood=[mix(autoMood[0],clamp(mood[0]+pulse),k),mix(autoMood[1],clamp(mood[1]+air),k)];
  if(drives('Shape')){
    // Keep the original neutral trajectory independent of the Mood cursor.
    const E=clamp(.48+pulse),M=clamp(.48+air);
    const destination=[.32+3.54*E+.92*M+variety*Math.sin(a),.34+2.65*M+1.45*E+variety*Math.cos(a*.64)];
    aim=aim.map((value,i)=>mix(value,mix(baseShape[i],i?Math.max(-1,Math.min(5,destination[i])):clamp(destination[i],5),clamp(1.65*variety)),k));
    target=aim;
  }
  if(drives('Flight')){
    autoPad=[mix(autoPad[0],clamp(rig.pad[0]+variety*(energy*3.2+Math.sin(a+.43*section)),5),k),
      mix(autoPad[1],clamp(rig.pad[1]+variety*(1.65*energy+.55*Math.cos(a)),4.8),k)];
  }
}
function navigation(dt){
  if(mode==='Drift')phase+=dt*driftSpeed*(.8+.55*state.audio[1]+.25*state.audio[0]);
  if(mode==='Loop')phase+=dt*speed;
  if(mode==='Music')updatePilot(dt);
  if(mode==='Drift'){
    const k=clamp(phase*.25),v=k*k*(3-2*k);
    target=[mix(driftStart[0],2.5+2.48*Math.sin(phase*.151+1.3),v),mix(driftStart[1],2+2.98*Math.sin(phase*.217+2.1),v)];
  }else if(mode==='Loop'){
    const len=route.at(-1)[2],d=(phase*.64)%len;
    if(tour){
      const segment=Math.floor(phase*.64/len*tour.length);
      setFamily(tour[segment%tour.length]);
    }
    let j=1;while(j<route.length-1&&route[j][2]<d)j++;
    const a=route[j-1],b=route[j],k=clamp((d-a[2])/(b[2]-a[2]));
    target=[mix(a[0],b[0],k),mix(a[1],b[1],k)];
  }
  const ease=1-Math.exp(-dt/(mode==='Drawing'?.07:.21));
  state.x=clamp(mix(state.x,target[0],ease),5);state.y=Math.max(-1,Math.min(5,mix(state.y,target[1],ease)));
  const R=state.realm;
  if(R[0]===R[1]&&family!==R[0]){R[1]=family;R[2]=0}
  if(R[0]!==R[1]){
    R[2]=clamp(R[2]+dt*(family!==R[1]?2.1:mode==='Music'?.36:.79));
    if(R[2]===1){R[0]=R[1];R[2]=0}
  }
  for(let i=0;i<state.sky.length;i++){
    state.sky[i]=mix(state.sky[i],Number(i===backdrop),1-Math.exp(-dt*3.7));
  }
  const colors=palette.ink||inks[palette.index]||worldColors();
  const tint=1-Math.exp(-dt*(palette.index<0&&!palette.ink?2.34:5.6));
  for(let i=0;i<15;i++)state.colors[i]=mix(state.colors[i],colors[i],tint);
  for(let i=0;i<2;i++)state.mood[i]=mix(state.mood[i],(drives('Mood')?autoMood:mood)[i],ease);
  state.lift=mix(state.lift,zen||document.body.classList.contains('sleep')?0:tab?clamp(278/innerHeight,.46):.026,1-Math.exp(-dt*4.3));
  const first=clamp(1-state.x),amount=first*first*(3-2*first);
  const terrain=i=>amount*((R[0]===i?1-R[2]:0)+(R[1]===i?R[2]:0));
  rig.step(dt,state.audio,activePad(),rig.speed,terrain(8),terrain(7));
}
function paintPad(){
  const [w,h]=fit(pad,map),[xs,ys,current]=axes(),q=point(...current);
  const [left,top,gw,gh]=layout();
  const accent=document.body.style.getPropertyValue('--ink')||'#ffe0ac';
  const type=getComputedStyle(pad);
  map.font=type.fontWeight+' '+type.fontSize+' '+type.fontFamily;map.textBaseline='middle';map.lineWidth=1;
  function dot(x,y,r,fill){
    map.beginPath();map.arc(x,y,r,0,Math.PI*2);map.fillStyle=fill;map.fill();
  }
  for(let i=0;i<xs.length;i++){
    const x=i*5/(xs.length-1),a=point(x,0),b=point(x,5);
    map.fillStyle=Math.abs(current[0]-x)<.51?accent:'#c7c3cf';map.textAlign='center';map.fillText(xs[i],a[0],a[1]-18,gw/(xs.length-1)-3);
    map.strokeStyle='#f0e5ff15';map.setLineDash([1,6]);map.beginPath();map.moveTo(...a);map.lineTo(...b);map.stroke();map.setLineDash([]);
  }
  for(let j=0;j<ys.length;j++){
    const y=j*5/(ys.length-1),a=point(0,y);
    map.fillStyle=Math.abs(current[1]-y)<.55?accent:'#c7c3cf';map.textAlign='right';map.fillText(ys[j],left-13,a[1]);
    map.strokeStyle='#f5deef26';map.beginPath();
    for(let i=0;i<=60;i++)map.lineTo(...point(i/12,y));map.stroke();
    for(let i=0;i<xs.length;i++){
      const x=i*5/(xs.length-1),pt=point(x,y),d=Math.hypot(current[0]-x,current[1]-y),hot=hover&&Math.hypot(hover[0]-x,hover[1]-y)<.43;
      dot(...pt,hot?3.7:1.66+clamp(1.45-d),hot?'#fff':d<1.2?accent:'#cac3ceaa');
    }
  }
  if(tab==='mood'&&drives('Mood')){
    dot(...point(...mood.map(v=>v*5)),3,'#98eeed');
  }
  if(tab==='shape'&&route.length){
    map.strokeStyle=accent;map.lineWidth=1.36;map.lineJoin='round';map.beginPath();
    route.forEach((s,i)=>map[i?'lineTo':'moveTo'](...point(...shapeMapPoint(s))));map.stroke();
  }
  map.strokeStyle=accent;map.shadowColor=accent;map.shadowBlur=9;
  dot(...q,4,'#fff6dd');
  map.beginPath();map.ellipse(...q,12,8,-.55,0,Math.PI*2);map.stroke();map.shadowBlur=0;
}
function paint(){
  if(zen||document.body.classList.contains('sleep'))return;
  const set=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
  const preset=activeId&&collection.name(activeId);
  const title=(preset?preset+' · ':'')+'Presets (L) · Scroll to browse';
  if($('library').title!==title)$('library').title=title;
  pressed('free',rig.free);
  document.body.classList.toggle('daylight',state.skyOpacity*(state.sky[1]+state.sky[2]+state.sky[3]+state.sky[4]+state.sky[6])>.45);
  if(!$('padShell').hidden){
    const manual=tab==='flight'&&rig.free;
    pad.hidden=manual;$('cameraRate').hidden=manual;
    set('free',manual?'Return to camera map':'Fly with keys');
    const hint=manual?'WASD to fly · Q/E for height · Shift to accelerate':
      tab==='shape'&&mode==='Armed'?'Draw a path. Release to loop it.':'';
    $('mapHint').hidden=!hint;
    set('mapHint',hint);
    if(!manual)paintPad();
  }
  const inks=[6,9].map(i=>'rgb('+Array.from(state.colors.subarray(i,i+3),v=>Math.round(102+v*153)).join(',')+')');
  if(document.body.style.getPropertyValue('--ink')!==inks[1])document.body.style.setProperty('--ink',inks[1]);
  const t=reduced?0:state.motion[0];
  drawRibbon(pen,fit(ribbon,pen)[1],t,reduced?[0,0]:state.audio,instruments,inks[1]);
  if(tab==='music')follow.paint(t,state.audio,inks);
}
function hide(){
  collection.close();sources(false);display(false);show('');zen=!zen;
  document.body.classList.toggle('zen',zen);
  $('hud').inert=zen;$('unhide').hidden=!zen;wakeUI();
}
// A scene can keep drawing while the browser delays ordinary timers. Use
// one deadline for both paths, then remove the entire overlay from layout.
const controls=$('controls'),heldPointers=new Set();
controls.style.setProperty('--fade-time',controlFadeMs+'ms');
let resumeFocus=null,lastPointer=null,idleAt=Infinity;
function armIdle(delay){
  clearTimeout(idle);
  idleAt=performance.now()+delay;
  if(Number.isFinite(delay))idle=setTimeout(advanceIdle,delay);
}
function advanceIdle(){
  if(!document.body.classList.contains('sleep')){
    document.body.classList.add('sleep');
    tip.hidden=true;hover=null;
    if(!reduced){armIdle(controlFadeMs);return}
  }
  armIdle(Infinity);
  const field=document.activeElement;
  if(controls.contains(field)){
    resumeFocus={field,start:field.selectionStart,end:field.selectionEnd};
  }
  controls.hidden=true;
  // Drop the old artwork too, including on browsers that cache canvas layers.
  pen.resetTransform();pen.clearRect(0,0,ribbon.width,ribbon.height);
}
function wakeUI(){
  if(document.body.classList.contains('sleep')){
    controls.hidden=false;
    document.body.classList.remove('sleep');
    if(resumeFocus?.field.isConnected){
      const {field,start,end}=resumeFocus;
      field.focus({preventScroll:true});
      if(start!=null)field.setSelectionRange(start,end);
    }
    resumeFocus=null;
    if(!xr())paint();
  }
  armIdle(heldPointers.size?Infinity:zen?1100:controlIdleMs);
}
window.addEventListener('pointerdown',e=>{
  // A tap with no preceding movement wakes the panel without clicking through it.
  if(document.body.classList.contains('sleep')){
    e.stopPropagation();e.preventDefault();
  }
  lastPointer=e;
  // A missing button release (e.g. after a native file picker) must not
  // suppress the fade indefinitely. Only actual drag controls need a hold.
  if(e.target.matches('#map,input[type=range],#sky'))heldPointers.add(e.pointerId);
  wakeUI();
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{
  if(type==='lostpointercapture'&&!heldPointers.has(e.pointerId))return;
  lastPointer=e;
  heldPointers.delete(e.pointerId);wakeUI();
},true);
window.addEventListener('blur',()=>{if(heldPointers.size){heldPointers.clear();wakeUI()}});
window.addEventListener('pointermove',e=>{
  if(!e.isTrusted)return;
  // A streamed pointer may keep sending identical coordinates or wander a
  // pixel or two. Measure from the last accepted point so slow moves count.
  const released=!e.buttons&&heldPointers.delete(e.pointerId);
  if(!released&&lastPointer?.pointerId===e.pointerId&&Math.hypot(e.clientX-lastPointer.clientX,e.clientY-lastPointer.clientY)<4)return;
  lastPointer=e;wakeUI();
},{capture:true,passive:true});
for(const type of ['wheel','keydown','input'])window.addEventListener(type,e=>{
  if(e.isTrusted&&(type!=='wheel'||e.deltaX||e.deltaY))wakeUI();
},{capture:true,passive:true});
$('hide').onclick=$('unhide').onclick=hide;
async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{notify('Use F11 for browser fullscreen.')}
}
$('full').onclick=fullscreen;sky.ondblclick=hide;
function inText(){return document.activeElement.matches('input:not([type=range]),textarea,select')}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const key=e.key.toLowerCase();
  if(key==='escape'){
    if(!choices.hidden){closeResolution(true);return}
    if(palette.escape())return
    if(!$('decision').hidden){$('cancelChange').click();return}
    if(!$('shelf').hidden){collection.close();$('library').focus({preventScroll:true})}
    else if(!$('sources').hidden)sources(false);
    else if(!$('display').hidden)display(false);
    else if(zen)hide();
    else if(tab)show('');
    else if(rig.free)$('home').click();
    return;
  }
  if(inText()||e.repeat)return;
  if(rig.key(e.code,true)){if(rig.free)release('Flight');return}
  if(key==='l'&&!zen)$('library').click();
  if(key==='h')hide();
  if(key==='f')fullscreen();
  if(key==='r')$('home').click();
  if(!zen&&/^[1-6]$/.test(key))tabs[key==='5'?0:key==='6'?5:+key].click();
  if(key===' '&&(!['BUTTON','INPUT'].includes(e.target.tagName)||zen)){e.preventDefault();$('listen').click()}
});
window.addEventListener('keyup',e=>rig.key(e.code,false));
const xr=headsetMode($('vr'),vrRenderer,frame,(x,y)=>{
  if(mode!=='Free')setMode('Free');
  target=[clamp(target[0]+x,5),clamp(target[1]+y,5)];
},notify,follow);
let previous=0,paintedAt=-100;
function frame(now,inVR=false){
  if(!inVR){
    requestAnimationFrame(frame);
    if(performance.now()>=idleAt)advanceIdle();
    if(xr())return;
  }
  const dt=previous?clamp((now-previous)*.001,.16):.016;previous=now;
  if(!inVR&&document.hidden)return;
  state.audio=audio.measure(dt,now*.001,gain);
  for(let i=0;i<12;i++)state.voice[i]=clamp(gain*Math.max(...audio.meter.slice(i*3,i*3+4)));
  navigation(dt);
  const tempo=dt*speed*(.58+.86*state.mood[0]);
  state.motion[0]+=tempo*.83;
  state.motion[1]+=tempo*(.83+state.audio[1]*1.45);
  if(inVR)return {...state,y:Math.max(0,state.y),frameTime:now};
  if(!zen&&(padDrag||now-paintedAt>48)){paint();paintedAt=now}
  draw(state,now);
}
window.addEventListener('resize',paint);
frame(performance.now());
document.getElementById('startup').remove();
document.body.classList.add('ready');wakeUI();
})();
