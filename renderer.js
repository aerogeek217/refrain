// One persistent 2D renderer for the entire desktop session. The canvas
// stays in the worker. Changing detail never loads a new graphics program.
function desktopWorker(){
  let draw;
  self.onmessage=({data})=>{
    try{
      if(data.canvas){
        draw=makeDesktopScene(data.canvas);
        self.postMessage({ready:true});
        return;
      }
      draw(data.state,data.width,data.height,data.detail,data.level);
      self.postMessage({width:data.width,height:data.height,detail:data.detail});
    }catch{self.postMessage({failed:true})}
  };
}

// A "p" setting is a cap on the short edge, never an instruction to upscale.
// Both modes use the same pixel grid, including after a resize or a DPI change.
function desktopSize(w,h,dpr,cap,embedded){
  const limit=embedded?2073600:8847360;
  const scale=Math.min(dpr||1,Math.sqrt(limit/(w*h)),4096/Math.max(w,h),cap?cap/Math.min(w,h):Infinity);
  return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}

const resolutionSteps=['0','1440','1080','900','720'];
function desktopRenderer(sky,button,notify){
  const embedded=window.self!==window.top||!['https:','http:','file:'].includes(location.protocol)||
    /Codex|Electron|WebView/i.test(navigator.userAgent);
  const resolution=document.getElementById('resolution');
  const drawSize=document.getElementById('drawSize');
  const key='refrain.resolution.v1';
  try{
    const saved=localStorage.getItem(key);
    if(resolutionSteps.includes(saved))resolution.value=saved;
  }catch{} // Sandboxed previews may disallow storage.
  let fallback=null;
  let client,layer,timer,ready=false,pending=false,attempted=false,first=true;
  let detail=false,sentAt=0,next=0,level=0,slow=0,fast=0;
  function mark(){
    document.body.dataset.renderer=detail?'detail':'light';
    button.setAttribute('aria-pressed',String(detail));
    button.textContent=detail?'HD on':'High detail';
    button.title=detail?'Return to standard detail':'Add fine surface contours, light and particles';
  }
  function report(width,height){
    const size=width+' × '+height;
    if(drawSize.textContent!==size)drawSize.textContent=size;
  }
  resolution.onchange=()=>{
    try{localStorage.setItem(key,resolution.value)}catch{}
    level=slow=fast=next=0;
  };
  button.onclick=()=>{
    detail=!detail;level=slow=fast=next=0;
    mark();
  };
  mark();
  function close(){
    clearTimeout(timer);
    client?.terminate();client=null;
    ready=pending=false;
    layer?.remove();layer=null;next=0;
  }
  function recover(){
    const visible=ready&&layer&&!layer.hidden;
    close();
    if(visible)notify('Continuing with local canvas drawing.');
  }
  function start(){
    attempted=true;
    if(!window.Worker||!window.OffscreenCanvas||!sky.transferControlToOffscreen)return;
    try{
      const source=['"use strict";',lorenzCurve.toString(),';',createBackdrop.toString(),';',makeDesktopScene.toString(),';(',desktopWorker.toString(),')();'];
      const url=URL.createObjectURL(new Blob(source,{type:'text/javascript'}));
      try{client=new Worker(url)}finally{URL.revokeObjectURL(url)}
      const owner=client;
      layer=document.createElement('canvas');
      layer.id='detailLayer';layer.hidden=true;layer.setAttribute('aria-hidden','true');
      sky.after(layer);
      const surface=layer.transferControlToOffscreen();
      owner.onerror=e=>{e.preventDefault();if(client===owner)recover()};
      owner.onmessage=({data})=>{
        if(client!==owner)return;
        clearTimeout(timer);
        if(data.failed){recover();return}
        if(data.ready){ready=true;return}
        pending=false;
        if(layer.hidden){
          layer.hidden=false;
          // The original canvas remains the pointer target and recovery path.
          sky.width=sky.height=1;fallback=null;
        }
        report(data.width,data.height);
        if(data.detail!==detail)return;
        const elapsed=performance.now()-sentAt;
        // The lowest geometry tier protects the audio and UI during
        // sustained load. Keep the requested pixel dimensions unchanged.
        slow=elapsed>(level>0?37:52)?slow+1:0;
        fast=elapsed<(level<0?26:17)?fast+1:0;
        if(slow>=6){level=Math.max(-1,level-1);slow=0}
        if(fast>=45){level=Math.min(2,level+1);fast=0}
      };
      timer=setTimeout(recover,2400);
      owner.postMessage({canvas:surface},[surface]);
    }catch{recover()}
  }
  function render(state,now){
    if(pending||now<next)return;
    const w=sky.clientWidth,h=sky.clientHeight;
    if(!w||!h)return;
    const [width,height]=desktopSize(w,h,window.devicePixelRatio,Number(resolution.value),embedded);
    if(!attempted)start();
    if(!ready){
      if(client&&!first)return;
      first=false;
      const then=performance.now();
      if(!fallback)fallback=makeDesktopScene(sky);
      fallback(state,width,height,detail,0);
      report(width,height);
      next=now+Math.max(embedded?49:32,Math.min(125,(performance.now()-then)*1.7));
      return;
    }
    const {eye,matrix,copies}=state.rig;
    pending=true;sentAt=performance.now();next=now+(embedded?40:15);
    timer=setTimeout(recover,1800);
    try{
      client.postMessage({state:{...state,rig:{eye,matrix,copies}},width,height,detail,level});
    }catch{recover()}
  }
  render.stop=()=>{close();attempted=false;first=true};
  window.addEventListener('pagehide',render.stop);
  return render;
}
