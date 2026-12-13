// Shared delay for the desktop interface and the open WebXR panel.
const controlIdleMs=2300,controlFadeMs=500;
// Both the desktop and the headset use this drawing and the same hit regions.
// The invisible form controls retain tab navigation and screen reader support.
function musicControls($,reduced){
  const canvas=$('waves'),panel=$('followPanel'),g=canvas.getContext('2d');
  const slider=$('sensitivity'),power=$('followToggle');
  const W=700,H=330,left=116,span=W-2*left;
  const elHeight=id=>id==='followToggle'?137:123;
  const nodes=[
    ['driveShape',92,135],['driveFlight',220,100],['followToggle',350,82],
    ['driveMood',480,100],['driveScene',608,135]
  ].map(([id,x,y])=>({el:$(id),x,y,box:[x-63,y-53,126,elHeight(id)]}));
  const regions=[...nodes,{el:slider,box:[left-29,211,span+58,88]}];
  for(const {el,box:[x,y,w,h]} of regions){
    Object.assign(el.style,{left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'});
  }
  const hit=(x,y)=>regions.find(({box:[a,b,w,h]})=>x>=a&&x<a+w&&y>=b&&y<b+h)?.el;
  const change=x=>{
    slider.value=Math.max(0,Math.min(1,(x-left)/span));
    slider.oninput();
  };
  let drag=null;
  function slide(e){
    if(e.pointerId!==drag)return;
    const r=panel.getBoundingClientRect();
    change((e.clientX-r.left)*W/r.width);
  }
  slider.onpointerdown=e=>{
    e.preventDefault();slider.focus({preventScroll:true});
    slider.setPointerCapture(e.pointerId);drag=e.pointerId;slide(e);
  };
  slider.onpointermove=slide;
  slider.onlostpointercapture=()=>drag=null;
  // XR sends coordinates in the same space as the canvas. Drag only the dial
  // that was grabbed, even when a controller ray crosses another control.
  function select(x,y){
    const el=hit(x,y);
    if(el===slider){change(x);return true}
    if(el)el.click();
    return false;
  }
  const {sin}=Math,tau=2*Math.PI;
  function path(fn,n=68){
    g.beginPath();
    for(let j=0;j<=n;j++){const [x,y]=fn(j/n);g.lineTo(x,y)}
    g.stroke();
  }
  function circle(x,y,r,col){
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function mist(x,y,r,col,alpha){
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,col);grad.addColorStop(1,'transparent');
    g.globalAlpha=alpha;circle(x,y,r,grad);g.globalAlpha=1;
  }
  let font;
  function label(s,x,y,col){
    g.fillStyle=col;g.font=font;
    g.fillText(s,x,y);
  }
  const symbols=['shape','flight','music','mood','world'];
  function paint(time,audio,inks,xr=null){
    const t=reduced?0:time,energy=reduced?0:audio[0];
    const d=xr?1.5:Math.min(2,Math.max(1,canvas.clientWidth*devicePixelRatio/W));
    const w=Math.round(W*d),h=Math.round(H*d);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    g.setTransform(w/W,0,0,h/H,0,0);g.clearRect(0,0,W,H);
    const style=getComputedStyle(panel);
    const size=xr?18:Math.min(20,parseFloat(style.fontSize)*W/Math.max(1,canvas.clientWidth));
    font=style.fontWeight+' '+size+'px '+style.fontFamily;
    const active=power.getAttribute('aria-checked')==='true';
    const accent=inks[1],pearl='#fffaf1';
    g.lineCap='round';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
    if(xr){
      g.save();g.translate(350,160);g.scale(2.16,1);
      const bg=g.createRadialGradient(0,0,60,0,0,161);
      bg.addColorStop(0,'#060817fc');bg.addColorStop(.65,'#060817f2');bg.addColorStop(1,'transparent');
      circle(0,0,161,bg);g.restore();
      label('Follow music',350,19,pearl);
    }
    // Fine strands link the five marks, with the motion confined to the ink.
    g.strokeStyle='#c4c5d1';g.lineWidth=1;
    for(let k=0;k<2;k++){
      g.globalAlpha=.25-k*.11;
      path(v=>[20+660*v,85+83*(2*v-1)**2+(5+k)*sin(20*v+.61*k+t*.7)+k-2],100);
    }
    g.globalAlpha=1;
    const hot=el=>xr?xr.hover===el:el.matches(':hover,:focus-visible');
    nodes.forEach(({el,x,y},i)=>{
      const main=el===power,on=main?active:el.checked,focus=hot(el);
      drawControl(g,symbols[i],x,y,main?43:31,on,focus,t+i*.85,energy,accent);
      const caption=main?(on?'On':'Off'):xr&&i===1?'Flight (PC)':el.getAttribute('aria-label');
      label(caption,x,y+(main?69:55),on||focus||main?pearl:'#babacc');
    });
    const amount=+slider.value,arc=v=>[left+span*v,246-21*(2*v-1)**2];
    g.globalAlpha=1;g.strokeStyle='#bdbacf68';g.lineWidth=1.4;path(arc);
    for(let i=0;i<=40;i++){
      const [x,y]=arc(i/40);
      circle(x,y,i%10?1:2.6,i<=amount*40?accent:'#a3a5bc');
    }
    g.strokeStyle=accent;g.lineWidth=2.4;path(v=>arc(v*amount));
    const [x,y]=arc(amount);
    mist(x,y,26,accent,.55);circle(x,y,8,pearl);
    g.beginPath();g.arc(x,y,hot(slider)?16:12,0,tau);g.lineWidth=hot(slider)?2:1;g.stroke();
    label('Sensitivity   '+Math.round(amount*100)+'%',350,284,pearl);
  }
  return {canvas,paint,hit,select,change,width:W,height:H};
}

// Freeze the panel in local tracking space when the grip is pressed. The ray
// and the stereo quad share this transform, independent of the scene camera.
function headsetMusic(session,space,controls){
  const width=1.66,height=width*controls.height/controls.width;
  let visible=false,plane=null,owner=null,drag=null,painted=-Infinity;
  let lastAim=null,lastInput=null;
  const menu={canvas:controls.canvas,model:new Float32Array(16),pointer:[-1,-1],version:0,opacity:1};
  function point(frame,source){
    if(!plane||!source?.targetRaySpace)return;
    const pose=frame.getPose(source.targetRaySpace,space);
    if(!pose)return;
    const m=pose.transform.matrix;
    function component(i,j){
      let v=0;
      for(let k=0;k<3;k++)v+=plane[i+k]*(m[j+k]-(j===12?plane[12+k]:0));
      return v;
    }
    const facing=component(8,8);
    if(facing<.02)return;
    const d=component(8,12)/facing;
    if(d<0)return;
    const u=.5+(component(0,12)-d*component(0,8))/width;
    const v=.5-(component(4,12)-d*component(4,8))/height;
    return [u,v];
  }
  session.addEventListener('squeezestart',e=>{
    // A grip brings a faded panel back in front of the viewer. An explicit
    // close stays closed until another grip, regardless of controller motion.
    visible=!visible||menu.opacity===0;
    owner=e.inputSource;drag=null;plane=null;painted=-Infinity;
    lastAim=null;lastInput=null;menu.opacity=1;
  });
  session.addEventListener('selectstart',e=>{
    if(!visible||drag)return;
    owner=e.inputSource;lastInput=null;
    if(menu.opacity===0)return;
    const p=point(e.frame,owner);
    if(!p)return;
    if(controls.select(p[0]*controls.width,p[1]*controls.height))drag=owner;
    painted=-Infinity;
  });
  session.addEventListener('selectend',e=>{
    if(e.inputSource===drag){drag=null;lastInput=null}
  });
  session.addEventListener('inputsourceschange',e=>{if(e.removed.includes(drag))drag=null});
  return (now,frame,pose,state)=>{
    if(!visible)return null;
    if(!plane){
      plane=new Float32Array(pose.transform.matrix);
      // Center the panel just below eye level, at arm's-length pointing distance.
      for(let k=0;k<3;k++)plane[12+k]-=1.46*plane[8+k]+.15*plane[4+k];
      menu.model.set(plane);
      for(let k=0;k<3;k++){menu.model[k]*=width;menu.model[4+k]*=height}
    }
    let p=point(frame,owner);
    if(!drag&&(!p||p.some(v=>v<0||v>1))){
      for(const s of session.inputSources){
        const q=point(frame,s);
        if(q&&q.every(v=>v>=0&&v<=1)){owner=s;p=q;break}
      }
    }
    menu.pointer=p||[-1,-1];
    const x=menu.pointer[0]*controls.width,y=menu.pointer[1]*controls.height;
    // Measure deliberate controller motion in panel coordinates, independent
    // of headset turns. Ignore small tracking jitter from a resting hand.
    const inside=p&&p.every(v=>v>=0&&v<=1);
    // A resting ray can cross the edge repeatedly. Only reset the anchor
    // after the ray has travelled far enough to count as a real movement.
    if(p&&(!lastAim||Math.hypot(x-lastAim[0],y-lastAim[1])>=12)){
      if(inside)lastInput=now;
      lastAim=inside?[x,y]:null;
    }
    if(drag||lastInput===null)lastInput=now;
    if(drag&&p)controls.change(x);
    const fade=Math.max(0,Math.min(1,(now-lastInput-controlIdleMs)/controlFadeMs));
    menu.opacity=1-fade*fade*(3-2*fade);
    if(!menu.opacity)return null;
    // Move the reticle at headset frame rate, updating the texture only once
    // for both eyes and at most 20 times a second during normal animation.
    if(now-painted>=50){
      const inks=[6,9].map(i=>'rgb('+Array.from(state.colors.subarray(i,i+3),v=>Math.round(102+v*153)).join(',')+')');
      controls.paint(state.motion[0],state.audio,inks,{hover:controls.hit(x,y)});
      menu.version++;painted=now;
    }
    return menu;
  };
}
