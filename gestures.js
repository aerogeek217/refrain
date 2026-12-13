// Open contours and a shared pearl-to-silver stroke for both rows.
const drawings=new Map();
function drawing(d){
  if(!drawings.has(d))drawings.set(d,new Path2D(d));
  return drawings.get(d);
}
function trace(g,d){g.stroke(drawing(d))}
function wash(grad,...colors){
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}
function glint(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r,r);g.fillStyle='#fffaf2';
  g.fill(drawing('M0 -1Q.08 -.08 .82 0Q.08 .08 0 1Q-.08 .08 -.82 0Q-.08 -.08 0 -1'));
  g.restore();
}
const glyphs={
  presets:'M-18 -5L0 -14L18 -5L0 4Z M-18 2L0 11L18 2 M-13 10L0 16L13 10',
  world:'M-12 7A14 14 0 1 1 13 -5M13 3A14 14 0 0 1 -7 12 M-14 2C-37 24 36 -10 11 -10',
  shape:'M-18 -5L-9 -15H9L18 -5L0 16Z M-18 -5H18 M-6 -5L0 16L6 -5',
  flight:'M-20 1Q0 -8 19 -16L9 15L-4 5Z M-4 5L19 -16',
  mood:'M0 16C-6 10 -18 5 -18 -6C-18 -17 -6 -18 0 -9C6 -18 18 -17 18 -6C18 5 6 10 0 16Z',
  tone:'M2 -17C-10 -18 -19 -8 -18 2C-17 12 -7 19 3 17Q10 16 7 10C4 4 7 1 14 2C24 2 18 -15 2 -17Z',
  music:'M-9 10L-9 -10L12 -16V5',
  source:'M-21 0C-12 0 -13 -13 -8 -13S-6 14 0 14S3 -10 9 -10S12 0 21 0',
  view:'M-21 0Q0 -26 21 0Q0 26 -21 0Z M6 0A6 6 0 1 1 -6 0A6 6 0 1 1 6 0Z'
};
function symbol(g,kind,strength){
  g.lineCap=g.lineJoin='round';g.lineWidth=2;
  g.strokeStyle=g.fillStyle=wash(g.createLinearGradient(-7,-18,9,16),'#c5d4ef','#fffaf0','#b6bece');
  trace(g,glyphs[kind]);
  if(kind==='tone')for(const [x,y] of [[-10,1],[-5,-7],[4,-9]]){
    g.beginPath();g.arc(x,y,2.1,0,Math.PI*2);g.fill();
  }
  if(kind==='music')for(const [x,y] of [[-13,11],[8,6]]){
    g.beginPath();g.ellipse(x,y,5.2,3.85,-.48,0,Math.PI*2);g.fill();
  }
  if(kind==='world')glint(g,16,-2,2.8*strength);
}
function drawControl(g,kind,x,y,r,on,focus,t,energy,accent='#ffdfbf'){
  g.save();g.translate(x,y);g.scale(r/32,r/32);
  const halo=wash(g.createRadialGradient(0,0,4,0,0,41),'#080a189e','#080a1768','#080a1400');
  g.fillStyle=halo;g.fillRect(-41,-41,82,82);
  const shimmer=.55+.45*Math.sin(t*.8);
  const active=on||focus;
  g.lineCap='round';
  if(active){
    const d=32+(energy*1.3+.55)*Math.sin(t*.85);
    g.strokeStyle=wash(g.createLinearGradient(-25,-25,22,23),on?accent:'#fff7df','#f3f5fa65','#a6bfd8d9');
    g.lineWidth=on?1.6:1.2;g.beginPath();
    g.ellipse(0,0,d+1,d-1,-.6,.1,6.24);g.stroke();
    if(on){
      g.fillStyle=accent;g.beginPath();g.arc(0,-d+.3,3.15,0,Math.PI*2);g.fill();
    }
  }
  g.scale(active?1.11:1.04,active?1.11:1.04);
  symbol(g,kind,.78+.34*shimmer+.28*energy);
  g.restore();
}

// Presets sit beyond the break in the ribbon. Each center uses the actual
// button layout so pointers still land correctly when the window is narrow.
function drawRibbon(g,h,t,audio,buttons,accent){
  const centers=buttons.map(b=>b.offsetLeft+b.offsetWidth/2);
  const start=centers[1],end=centers.at(-1),[bass,mid]=audio;
  const arc=v=>h*(.54-.074*Math.sin(Math.PI*v));
  g.save();g.strokeStyle='#d1cdd8';g.lineWidth=.9;
  for(let j=0;j<2;j++){
    g.globalAlpha=.22-j*.09;g.beginPath();
    for(let k=0;k<=100;k++){
      const v=k/100;
      g.lineTo(start+(end-start)*v,arc(v)+(3+j+mid*3)*Math.sin(v*25+.6*t+j*.86));
    }
    g.stroke();
  }
  for(let i=0;i<5;i++){
    const v=(i+.5)/5;
    g.globalAlpha=.35+.22*Math.sin(i*8+t*.54)+mid*.25;
    glint(g,start+(end-start)*v,arc(v)+(3+mid*3)*Math.sin(v*25+.6*t),2.3+bass*1.75);
  }
  g.restore();
  buttons.forEach((b,i)=>{
    const kind=b.dataset.tab||'presets',active=b.getAttribute('aria-expanded')==='true';
    const hot=b.matches(':hover,:focus-visible'),live=b.classList.contains('following');
    const r=Math.min(h*.351,b.offsetWidth*.35)*(hot?1.065:1);
    drawControl(g,kind,centers[i],i?arc((i-1)/5):h*.54,r,active||live,hot,
      t+i*.85,bass,accent);
  });
}

// Stable world IDs also appear in the preset library. Small landmarks stay
// distinct even when two worlds share the same palette.
const worldMarks=[
  null, // Origin
  ['M-18 6 C-23 -14 4 -21 12 -9 C20 4 4 12 -3 6 C-11 1 -3 -6 2 -3',
   'M18 -6 C23 14 -4 21 -12 9 C-20 -4 -4 -12 3 -6 C11 -1 3 6 -2 3'],
  null, // Kaleidoscope
  ['M-16 -3 C-15 -24 15 -24 16 -3 Q12 3 8 -2 Q4 3 0 -2 Q-4 3 -8 -2 Q-12 3 -16 -3Z',
   'M-9 2 Q-13 8 -8 15 M0 2 C-6 11 6 11 0 20 M9 2 Q5 8 10 15'],
  ['M-18 16V-5L-8 -10V16 M-6 16V-15L4 -20V16 M7 16V-8L17 -4V16 M-21 17H21'],
  ['M-13 12 C-23 11 -22 -3 -12 -2 C-10 -17 10 -17 12 -4 C24 -5 24 12 13 12Z'],
  ['M0 0 C-26 -33 -26 33 0 0 C26 -33 26 33 0 0Z'],
  ['M-21 10 C-8 8 -10 -21 10 -14 Q17 -12 18 -5 C9 -12 0 2 13 6 Q18 7 21 5 M-20 15 Q-10 16 -3 11 Q5 7 11 12 L20 13'],
  ['M-22 13 L-6 -16 L3 0 L10 -10 L22 13Z M-4 13 L3 0',
   'M-13 -3 L-8 -6 L-5 -3 L-2 -8'],
  ['M-12 -12H12V12H-12Z M-4 -4H4V4H-4Z',
   'M-6 -18V-12 M6 -18V-12 M6 18V12 M-6 18V12 M-18 -6H-12 M-18 6H-12 M12 -6H18 M12 6H18'],
  null, // Quantum
  null  // Clockwork
];
function drawShell(g,size,family){
  const {sin,cos,PI}=Math;
  g.save();g.translate(size/2,size/2);g.scale(size/52,size/52);
  g.lineCap='round';g.lineJoin='round';g.lineWidth=2.05;
  g.strokeStyle=wash(g.createLinearGradient(-8,-19,12,20),'#fff9ec','#b4c4dc','#dfbba7');
  const mark=worldMarks[family];
  if(mark){
    trace(g,mark[0]);
    if(mark[1]){g.lineWidth=1.6;g.strokeStyle='#b8b8c3';trace(g,mark[1])}
  }else if(family===11){
    g.beginPath();
    for(let i=0;i<32;i++){
      const a=(i+.5)*PI/16,r=i%4<2?20:15;
      g.lineTo(cos(a)*r,sin(a)*r);
    }
    g.closePath();g.stroke();g.strokeStyle='#b8b8c3';
    g.beginPath();g.arc(0,0,7,0,2*PI);g.stroke();
  }else{
    const count=family===10?3:family===2?6:5;
    g.lineWidth=1.55;
    for(let i=0;i<count;i++){
      g.rotate(PI*(family===10?1:2)/count);
      if(family===10){g.beginPath();g.ellipse(0,0,21,7,0,0,2*PI);g.stroke()}
      else{
        const petal=drawing(family===2?'M0 -21L7 -8L0 -3L-7 -8Z':'M0 -4C-19 -20 15 -26 6 -7Q4 -4 0 -4Z');
        g.stroke(petal);
      }
    }
    g.fillStyle='#dedce0';g.beginPath();g.arc(0,0,2.4,0,2*PI);g.fill();
  }
  g.restore();
}
// Miniature skies. The transparent edges leave each horizon open
// against the scene. These are painted once, independently of playback.
function drawSkyline(g,i){
  g.scale(3,3);
  const horizon=(y,...colors)=>wash(g.createLinearGradient(0,y,0,39),...colors);
  function layer(path,color){g.fillStyle=color;g.fill(drawing(path))}
  function rim(path,color,w=1){g.strokeStyle=color;g.lineWidth=w;trace(g,path)}
  function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  function glow(x,y,r,c){disc(x,y,r,wash(g.createRadialGradient(x,y,0,x,y,r),c,'transparent'))}
  g.lineJoin='round';g.lineCap='round';
  if(i===1){
    glow(51,22,35,'#49558eae');
    rim('M14 29Q38 17 80 12','#b2acd666',.7);
    for(const [x,y,r] of [[18,14,1.5],[30,23,4],[41,8,2],[52,19,6],[64,30,3],[74,11,3.8],[82,24,1.5]]){
      glow(x,y,r*1.6,'#cabfff99');glint(g,x,y,r);
    }
    for(let j=0;j<25;j++)disc(11+(j*149%73),7+(j*101%27),.56,'#dddcffb3');
  }else if(i===2){
    glow(58,22,28,'#84cee5bf');disc(58,17,6,'#d1edf8');
    layer('M3 20L93 20V38H3Z',horizon(20,'#759eb4','#25425f','#13264100'));
    layer('M2 10Q16 11 21 16T47 23H2 M98 12L81 15L72 21H98','#222f42');
    rim('M3 26Q27 20 42 24T91 23M26 31Q36 28 45 30T70 30','#97d6e5',.95);
    rim('M50 22H66M55 24H61M57 27H63','#fcffff',1.1);
  }else if(i===3){
    glow(42,25,27,'#7e91b9aa');
    layer('M0 27L24 13L42 27L67 9L96 25V39H0Z',horizon(11,'#d0deee','#677c9e','#111c2c00'));
    layer('M0 32L23 25L44 5L62 24L73 20L96 31V40H0Z',horizon(6,'#abc0df','#40536e','#0e182900'));
    layer('M23 25L44 5L61 23L48 17L45 13L40 22L39 16Z','#e3ecf5');
    rim('M0 31L19 29L31 23L45 30L66 23L94 29','#b1c0ce8c',.8);
  }else if(i===4){
    glow(48,24,38,'#d484649c');glow(48,21,22,'#f0b182be');
    disc(48,22,11,horizon(10,'#fff5c7','#f4be88','#b76663'));
    layer('M2 26Q18 19 38 25T71 24T98 27V40H0Z',horizon(23,'#a47479','#352d49','#34254400'));
    rim('M9 26Q18 20 38 25T71 24T92 27','#ffd6b4');
    rim('M19 17H41M59 20H75','#fcd0a1bf',.8);
  }else if(i===6||i===7){
    if(i===7)layer('M5 6L91 2L96 32L4 37Z','#bcab8a');
    const ink=i===7?'#472c1b':'#ac9a7c';
    for(const [x,y,r] of [[36,18,13],[61,27,9],[59,7,6]]){
      g.save();g.translate(x,y);g.strokeStyle=ink;g.lineWidth=i===7?.7:2;
      for(const k of [1,.38]){g.beginPath();g.arc(0,0,r*k,0,2*Math.PI);g.stroke()}
      for(let j=0;j<12;j++){
        g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,r*.89);g.lineTo(0,r+2);g.stroke();
        if(j%2===0)rim('M0 3L0 '+r,ink,1.2);
      }
      g.restore();
    }
    if(i===7)rim('M10 28L79 6M14 5L84 32M36 0V40M18 18H80',ink,.55);
  }else if(i===8||i===9){
    const color=i===8?'#ffba79':'#b8cfff';
    glow(48,20,35,color+'80');
    g.save();g.translate(48,20);g.rotate(-.21);
    disc(0,0,14,i===8?'#050611':horizon(-13,'#eed4b3','#60567a','#1a2440'));
    if(i===8)rim('M-16 0A16 16 0 0 1 16 0M-13 0A13 13 0 0 0 13 0',color,1.6);
    rim('M-14 -4C-80 -1 26 13 36 1Q36 -3 14 -4',color,1.5);
    g.restore();
  }else if(i===10){
    for(let k=0;k<28;k++){
      rim('M5 '+(k*.55)+'Q28 '+(k*.55+30)+' 54 '+(k*.36+10)+'T92 '+(k*.25+7),'rgba(107,239,196,'+(.015+k*.008)+')',1.3);
    }
    layer('M0 36L26 21L36 29L51 20L65 33L82 25L96 34Z','#545989');
    glint(g,31,8,3);
  }else{
    layer('M5 20L16 16L10 15L25 10L63 7L85 11L79 14L94 13L83 18L94 21L80 25L88 27L61 31L22 29L12 31L17 26L4 25L12 23Z',horizon(8,'#c3b9aa','#f6efdf','#aba69e'));
    for(let j=0;j<8;j++)rim('M'+(12+j*2)+' '+(32-j*3)+'l'+(47+(j*43)%14)+' -4','#b4a59290',.5);
    layer('M22 25Q42 10 65 17Q45 15 22 25','#484256');
  }
  g.globalCompositeOperation='destination-in';
  g.fillStyle=wash(g.createLinearGradient(0,0,96,0),'transparent','white','white','white','transparent');
  g.fillRect(0,0,96,40);
}
