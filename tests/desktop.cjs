// Run with node tests/desktop.cjs. No browser, GPU or real canvas required.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','renderer.js'),'utf8');
const desktopSize=vm.runInNewContext(source+'\n;desktopSize');
for(const [args,want] of [
  [[1920,1080,2,0,false],[3840,2160]],
  [[1920,1080,2,1440,false],[2560,1440]],
  [[1920,1080,2,1080,false],[1920,1080]],
  [[1920,1080,2,900,false],[1600,900]],
  [[1920,1080,2,720,false],[1280,720]],
  [[900,1600,2,1080,false],[1080,1920]],
  [[1280,800,1,1080,false],[1280,800]],
  [[2560,1080,1,900,false],[2133,900]],
  [[1920,1080,2,0,true],[1920,1080]],
  [[7680,4320,1,0,false],[3966,2231]]
])assert.deepEqual([...desktopSize(...args)],want);

function checkSwitch(useWorker){
  const saved=new Map([['refrain.resolution.v1','1080']]);
  const resolution={options:['0','1440','1080','900','720'].map(value=>({value})),value:'0'};
  const label={},button={setAttribute(){}};
  const sky={clientWidth:1920,clientHeight:1080,after(){},transferControlToOffscreen(){}};
  const calls=[],workers=[];
  const page={
    document:{body:{dataset:{}},getElementById:id=>id==='resolution'?resolution:label,
      createElement:()=>({transferControlToOffscreen:()=>({}),setAttribute(){},remove(){}})},
    localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
    location:{protocol:'file:'},navigator:{userAgent:'Browser'},devicePixelRatio:2,
    performance:{now:()=>1},addEventListener(){},setTimeout(){},clearTimeout(){},
    makeDesktopScene:()=>((state,width,height,detail)=>calls.push([width,height,detail])),
    lorenzCurve(){},createBackdrop(){},OffscreenCanvas:class {},Blob,URL,
    Worker:useWorker?class{
      constructor(){workers.push(this)}
      terminate(){}
      postMessage({canvas,width,height,detail}){
        if(canvas){this.onmessage({data:{ready:true}});return}
        calls.push([width,height,detail]);
        this.onmessage({data:{width,height,detail}});
      }
    }:undefined
  };
  page.self=page.top=page.window=page;
  const render=vm.runInNewContext(source+'\n;desktopRenderer',page)(sky,button,()=>{});
  const state={rig:{eye:[],matrix:[],copies:[]}};
  render(state,100);
  assert.deepEqual(calls.at(-1),[1920,1080,false]);
  button.onclick();render(state,200);
  assert.deepEqual(calls.at(-1),[1920,1080,true]);
  resolution.value='0';resolution.onchange();render(state,300);
  assert.equal(saved.get('refrain.resolution.v1'),'0');
  assert.deepEqual(calls.at(-1),[3840,2160,true]);
  assert.equal(label.textContent,'3840 × 2160');
  button.onclick();render(state,400);
  assert.deepEqual(calls.at(-1),[3840,2160,false]);
  assert.equal(workers.length,useWorker?1:0);
  if(useWorker){
    workers[0].onmessage({data:{failed:true}});
    render(state,500);
    assert.deepEqual(calls.at(-1),[3840,2160,false]);
  }
  render.stop();
}
checkSwitch(true);
checkSwitch(false);
console.log('Desktop resolution, persistence, detail toggles and fallback passed.');

const flight=fs.readFileSync(path.join(__dirname,'..','flight.js'),'utf8');
const makeRig=vm.runInNewContext(flight+'\n;flightRig',{window:{addEventListener(){}}});
for(const free of [false,true]){
  const events={};
  const rig=makeRig({
    addEventListener(name,fn){events[name]=fn},
    setPointerCapture(){},hasPointerCapture(){return true}
  },false);
  rig.home();rig.setFree(free);
  const pointer=(clientX,clientY)=>({pointerId:1,clientX,clientY});
  events.pointerdown(pointer(100,100));
  events.pointermove(pointer(140,130));
  rig.step(.1,[],rig.pad,0);
  // Guided flight orbits the scene. Free flight turns in place.
  assert.ok(rig.matrix[2]<0,'horizontal drag direction changed');
  assert.ok(free?rig.matrix[5]<0:rig.matrix[5]>0,'vertical drag direction');
  events.pointermove(pointer(60,70));
  rig.step(.1,[],rig.pad,0);
  assert.ok(rig.matrix[2]>0);
  assert.ok(free?rig.matrix[5]>0:rig.matrix[5]<0);
}
console.log('Camera drag direction passed in guided and free flight.');
