// Indexes are stable across existing saves. Each scene has a suggested
// starting point, camera path, palette and backdrop.
const scenes=[
  ['Origin',      [4,4],    [1.4,1.95], -1,0],
  ['Cosmos',      [2,.05],  [1.4,1.7],   0,0],
  ['Kaleidoscope',[1,4],    [1.25,1.9],  7,0],
  ['Living reef', [1,1],    [1.25,1.8],  6,1],
  ['Architecture',[0,2],    [1.7,1.6],   2,3],
  ['Sky',         [2,1],    [1.25,1.6],  1,3],
  ['Mathematics', [1,5],    [1.35,1.7],  8,4],
  ['Ocean',       [0,1],    [1.05,1.8], 14,1],
  ['Mountains',   [0,1],    [1.05,1.7], 15,2],
  ['Circuits',    [0,3],    [1.25,1.8], 11,0],
  ['Quantum',     [1,0],    [1.8,1.65], 12,0],
  ['Clockwork',   [0,2],    [1.25,1.8], 13,3]
].map(([name,point,flight,color,sky],family)=>({name,point,flight,color,sky,family}));
const sceneOrder=[7,8,5,3,9,10,11,0,1,2,4,6];
// Splats sits above Particles at -1, preserving coordinates in old saves.
const materials=['Splats','Particles','Silk','Facets','Wire','Plasma','Ink'];
const materialName=y=>materials[Math.round(y)+1];
// Keep legacy numbers stable. A preset that used automatic sky resolves
// to a single background when opened, then world changes leave it alone.
const skies=['Stars','Coast','Alpine','Sunrise','Paper','Foundry','Da Vinci','Black hole','Saturn','Aurora'];
function presetSky(o){
  if(o.sky>=0&&o.sky!=null)return o.sky;
  return o.points[0][1]>=4.5?4:scenes[o.family??0].sky;
}
const paths=['Still','Glide','Orbit','Swoop','Passage'];
function sceneSummary(o,palettes,reduced=false,paletteName){
  const p=o.points[0],flight=o.flight||[1.25,1.9];
  const palette=paletteName||(o.customPalette?'Custom palette':o.color<0?'World palette':palettes[o.color][0]);
  const sky=skies[presetSky(o)]+(o.skyOpacity<1&&o.skyOpacity!=null?' '+Math.round(o.skyOpacity*100)+'%':'');
  const route=(o.tour||[o.family]).map(i=>scenes[i].name).join(' → ');
  const style=materialName(p[1]),form=atlas[o.family][1+Math.round(p[0])];
  const action=o.points.length>1?'Loop from ':o.drift?'Drift from ':'';
  const camera=paths[Math.round(flight[0]/1.25)],speed=reduced?0:(o.camSpeed??.86);
  const mood=o.mood||[.48,.48],pct=v=>Math.round(v*100)+'%';
  const distance=['Wide','Float','Close','Inside'][Math.round(flight[1]*3/5)];
  return [route,action+form+' in '+style,sky+' · '+palette,
    camera+' · '+distance+' · '+speed+'×',
    'Shape speed '+o.speed+'× · Sound response '+pct(o.gain),
    'Intensity '+pct(mood[0])+' · Rigidity '+pct(mood[1]),
    o.drift?'Drift speed '+(o.driftSpeed??1)+'×':'',
    o.follow?'Following music · Sensitivity '+pct(o.sensitivity??.58):''];
}
