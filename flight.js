// Camera coordinates are independent of the world and sound clocks.
function flightRig(canvas,reduced){
  const {sin,cos,exp,atan2,PI}=Math,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const keys=new Set();
  let yaw=0,pitch=0,turn=0,clock=0,travel=0,travelMix=0,hand=null,dx=0,dy=0,zoom=0;
  let autoYaw=0,autoPitch=0,smooth=[reduced?0:1.47,1.95];
  const rig={eye:[0,0,3.05],matrix:new Float32Array(9),copies:[[0,1]],pad:smooth.slice(),speed:reduced?0:.86,free:false};
  function basis(a,b,roll){
    const c=cos(a),s=sin(a),k=cos(b),j=sin(b),r=cos(roll),z=sin(roll);
    const right=[c,0,-s],up=[-s*j,k,-c*j],back=[s*k,j,c*k];
    for(let i=0;i<3;i++){
      rig.matrix[3*i]=r*right[i]+z*up[i];
      rig.matrix[3*i+1]=r*up[i]-z*right[i];
      rig.matrix[3*i+2]=back[i];
    }
  }
  function copies(){
    const z=rig.eye[2],k=Math.round(z/6);
    rig.copies=[];
    for(let j=k-2;j<=k+2;j++){
      const d=(z-6*j)*rig.matrix[8],far=clamp((12-Math.abs(z-j*6))/4,0,1);
      if(d< -3.6||far<.01)continue;
      const fade=far*(j===0?1:travelMix);
      if(fade>.005)rig.copies.push([j*6,fade]);
    }
  }
  rig.setFree=value=>{
    if(value===rig.free)return;
    rig.free=value;keys.clear();
    if(value){yaw=autoYaw;pitch=autoPitch;dx=dy=0}
    else{travel=0;travelMix=0;zoom=0;dx=dy=turn=0;rig.eye=[0,0,3.1]}
  };
  rig.home=()=>{rig.setFree(false);turn=zoom=travel=travelMix=clock=dx=dy=0;rig.pad=[0,2];rig.eye=[0,0,3.1];smooth=rig.pad.slice()};
  rig.key=(code,down)=>{
    if(!['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(code))return false;
    if(down){if(!code.startsWith('Shift'))rig.setFree(true);keys.add(code)}else keys.delete(code);
    return true;
  };
  window.addEventListener('blur',()=>{keys.clear();hand=null});
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);hand=[e.clientX,e.clientY]});
  canvas.addEventListener('pointermove',e=>{
    if(!hand||!canvas.hasPointerCapture(e.pointerId))return;
    const a=(e.clientX-hand[0])*.005,b=(hand[1]-e.clientY)*.005;
    hand=[e.clientX,e.clientY];
    if(rig.free){yaw-=a;pitch=clamp(pitch+b,-1.55,1.55)}
    else{dx-=a;dy=clamp(dy-b,-1.1,1.1)}
  });
  canvas.addEventListener('lostpointercapture',()=>hand=null);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();const amount=clamp(e.deltaY,-150,150)*.0027;
    if(rig.free)for(let i=0;i<3;i++)rig.eye[i]+=amount*rig.matrix[i*3+2];
    else zoom=clamp(zoom+amount,-2.5,4);
  },{passive:false});
  rig.step=(dt,sound,pad,rate,summits=0,breaker=0)=>{
    const ease=1-exp(-dt*4.3);
    if(rig.free){
      basis(yaw,pitch,0);
      const key=s=>Number(keys.has('Key'+s)),delta=[key('D')-key('A'),key('E')-key('Q'),key('S')-key('W')];
      const speed=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?4:1.29);
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)rig.eye[i]+=speed*delta[j]*rig.matrix[i*3+j];
      travelMix+=(1-travelMix)*ease;copies();return;
    }
    for(let i=0;i<2;i++)smooth[i]+=(pad[i]-smooth[i])*ease;
    const [x,y]=smooth,weight=i=>Math.max(0,1-Math.abs(x-i*1.25)/1.25);
    const glide=weight(1),orbit=weight(2),sweep=weight(3),pass=weight(4);
    const elapsed=dt*rate;
    clock+=elapsed;
    if(!hand){dx*=exp(-dt*2.25);dy*=exp(-dt*2.25)}
    turn+=elapsed*orbit*.52;
    turn=atan2(sin(turn),cos(turn));
    turn*=exp(-dt*(1-orbit)**3*1.75);
    const depth=4.96-.86*y;
    travelMix+=(pass-travelMix)*ease;
    travel+=elapsed*pass*(.58+.38*y);
    if(travel>3)travel-=6;
    travel*=exp(-dt*2.25*(1-pass)**2);
    // Glide down the valley and above the surf. Other paths and manual
    // flight can still take the camera underneath the surface.
    const a=glide*(1-.63*summits)*(.6*sin(clock*.47)+.13*sin(clock*.93))+turn+sweep*1.27*sin(clock*.58)+dx;
    const pitchWave=.235*(1-.64*summits-.45*breaker)*cos(clock*.56);
    const b=clamp(glide*(.245*summits+.11*breaker+pitchWave)+.34*orbit*sin(clock*.56)+.69*sweep*cos(clock*.71)+dy,-1.36,1.36);
    const d=clamp(depth+zoom+.36*glide*sin(clock*.51)+sweep*1.73*cos(clock*.88)+orbit*.37*sin(clock*.41),.21,10);
    autoYaw=a;autoPitch=b;
    const head=a-.088*glide*cos(clock*.47)-.075*sweep*sin(clock*.67);
    basis(head,b,.11*sweep*sin(clock*.81));
    rig.eye[0]=d*sin(a)*cos(b)+pass*.18*sin(clock*.86);
    rig.eye[1]=d*sin(b)+pass*.15*cos(clock*.57);
    rig.eye[2]=d*cos(a)*cos(b)-travel;
    if(travelMix>.004)copies();else rig.copies=[[0,1]];
  };
  return rig;
}

// XR uses its own local, level reference space. No desktop roll or dolly is inherited.
function headsetMode(button,getRenderer,animate,steer,notify,controls){
  let session=null,busy=false,space,layer,menuFrame,previous=0;
  const rig={eye:[0,0,2.04],matrix:[1,0,0,0,1,0,0,0,1],copies:[[0,1]]};
  const axis=v=>Math.abs(v||0)>.17?v:0;
  function update(now,frame){
    if(!session)return;
    session.requestAnimationFrame(update);
    const pose=frame.getViewerPose(space);if(!pose)return;
    const dt=previous?Math.min(.065,(now-previous)/1000):0;previous=now;
    for(const s of session.inputSources){
      if(!s.gamepad)continue;
      const axes=s.gamepad.axes;
      const x=axis(axes.at(-2)),y=axis(axes.at(-1));
      if(s.handedness==='left'){
        const m=pose.transform.matrix;
        rig.eye[0]+=dt*.55*(x*m[0]+y*m[8]);rig.eye[2]+=dt*.55*(x*m[2]+y*m[10]);
      }else if(x||y)steer(dt*x,dt*y);
    }
    const state=animate(now,true),draw=getRenderer();
    const menu=menuFrame(now,frame,pose,state);
    for(const view of pose.views){
      draw({...state,rig},{view,viewport:layer.getViewport(view),framebuffer:layer.framebuffer,menu});
    }
  }
  button.onclick=async()=>{
    if(session){await session.end();return}
    if(busy)return;
    if(!navigator.xr){notify('WebXR is unavailable. Connect a PC VR headset and use a WebXR browser.');return}
    busy=true;
    try{
      const s=await navigator.xr.requestSession('immersive-vr');
      session=s;
      s.addEventListener('end',()=>{session=null;menuFrame=null;button.setAttribute('aria-pressed','false')},{once:true});
      const gl=getRenderer().gl;
      await gl.makeXRCompatible();
      layer=new XRWebGLLayer(s,gl,{antialias:false,depth:false,alpha:false});
      s.updateRenderState({baseLayer:layer,depthNear:.07,depthFar:160});
      space=await s.requestReferenceSpace('local');
      menuFrame=headsetMusic(s,space,controls);
      rig.eye=[0,0,2.04];previous=0;button.setAttribute('aria-pressed','true');
      s.requestAnimationFrame(update);
    }catch(e){
      if(session)await session.end().catch(()=>{});
      notify('VR could not start. Check the headset connection, WebXR support and VR permissions.');
    }finally{busy=false}
  };
  return ()=>!!session;
}
