// Render nine reference frames offline. No playback, WebGL or browser needed.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const studio=read('studio.js');
const colors=studio.slice(studio.indexOf('const palettes='),studio.indexOf('let toastTimer;'));
const setup=[read('atlas.js'),read('scenes.js'),colors,read('flight.js'),read('light.js'),
  'return {scenes,inks,materials,flightRig,makeDesktopScene};'].join('\n');
const {scenes,inks,materials,flightRig,makeDesktopScene}=new Function('window',setup)({addEventListener(){}});
const w=448,h=252,gap=4,W=w*3+2*gap,H=h*3+2*gap;
const sheet=Buffer.alloc(H*(W*3+1));
let frame;
const surface={
  addEventListener(){},
  getContext(){return {
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>{frame=image.data}
  }}
};
const draw=makeDesktopScene(surface),rig=flightRig(surface,false);
const samples=[[7],[8],[0,3,-1,0,6],[3],[0,4,4],[0,4,5],[1,2,0],[7,5,3,0,9],[11]];
const styles=new Set();
samples.forEach(([id,x,y,sky,color],n)=>{
  const scene=scenes[id];
  x??=scene.point[0];y??=scene.point[1];sky??=y===5?4:scene.sky;
  color??=scene.color<0?Math.max(0,y):scene.color;
  const audio=[.1,.2,.1,3];
  rig.home();rig.step(1,audio,scene.flight,.86,id===8&&x===0?1:0,id===7&&x===0?1:0);
  draw({x,y,sky:Array.from({length:5},(_,i)=>Number(i===sky)),motion:[1.42,1.42],audio,colors:inks[color],
    lift:.02,voice:new Float32Array(12).fill(.3),realm:[id,id,0],rig},w,h,false,0);
  const tones=new Set(new Uint32Array(frame.buffer)).size;
  assert(tones>100,'Missing material '+materials[y+1]);
  if(id===8&&y===1)assert(tones>8000,'Expected smooth gradients on Summits');
  styles.add(materials[y+1]);
  const left=n%3*(w+gap),top=Math.floor(n/3)*(h+gap);
  for(let i=0;i<h;i++){
    let p=(top+i)*(W*3+1)+1+3*left;
    for(let j=0;j<w;j++){
      const q=4*(i*w+j);
      sheet[p++]=frame[q];sheet[p++]=frame[q+1];sheet[p++]=frame[q+2];
    }
  }
});
assert.equal(styles.size,7);
function chunk(type,bytes){
  const data=Buffer.concat([Buffer.from(type),bytes]);
  const size=Buffer.alloc(4),crc=Buffer.alloc(4);
  size.writeUInt32BE(bytes.length);crc.writeUInt32BE(zlib.crc32(data));
  return Buffer.concat([size,data,crc]);
}
const header=Buffer.alloc(13);
header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=2;
fs.writeFileSync(path.join(root,'Scenes.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(sheet)),
  chunk('IEND',Buffer.alloc(0))
]));
console.log('Rendered and checked',styles.size,'desktop materials');
