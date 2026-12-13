// Each source feeds the same spectrum analyser. The live branch never reaches the speakers.
function createMusic(onChange,onError){
  let ac,analyser,out,binData,source,track,stream,localUrl,delay,hiss,clockTimer;
  let mode='demo',playing=false,title='demo',generation=0,waiting=false;
  let floor=.05,lastLow=0,lastTrigger=-10,step=0,when=0;
  const meter=new Float32Array(42), bands=new Float32Array(4);
  const note=n=>440*Math.pow(2,(n-69)/12);
  function update(){onChange({playing,mode,title,waiting})}
  function init(){
    if(ac)return;
    ac=new AudioContext();
    analyser=ac.createAnalyser();
    analyser.fftSize=2048;analyser.smoothingTimeConstant=.15;
    binData=new Float32Array(analyser.frequencyBinCount);
    out=ac.createGain();out.gain.value=.75;
    out.connect(ac.destination);out.connect(analyser);
  }
  function dispose(){
    generation++;
    clearInterval(clockTimer);
    if(stream)stream.getTracks().forEach(t=>t.stop());
    if(track){track.onended=track.onerror=null;track.pause();track.removeAttribute('src');track.load()}
    if(localUrl)URL.revokeObjectURL(localUrl);
    if(ac)ac.close().catch(()=>{});
    stream=track=localUrl=source=ac=analyser=delay=null;
    playing=waiting=false;mode='demo';title='demo';
    floor=.05;lastLow=0;lastTrigger=-10;
    update();
  }
  function voice(at,freq,peak,len,attack,wave='sine',wet=false,dip=0){
    const oscillator=ac.createOscillator(),env=ac.createGain();
    oscillator.type=wave;
    oscillator.frequency.setValueAtTime(freq,at);
    if(dip)oscillator.frequency.exponentialRampToValueAtTime(dip,at+.12);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(peak,at+attack);
    env.gain.exponentialRampToValueAtTime(.00004,at+len);
    oscillator.connect(env);env.connect(out);
    if(wet)env.connect(delay);
    oscillator.start(at);oscillator.stop(at+len+.01);
  }
  function percussion(at,cutoff,gain,len){
    const n=ac.createBufferSource(),filter=ac.createBiquadFilter(),env=ac.createGain();
    n.buffer=hiss;filter.type='highpass';filter.frequency.value=cutoff;
    env.gain.setValueAtTime(gain,at);env.gain.exponentialRampToValueAtTime(.00001,at+len);
    n.connect(filter);filter.connect(env);env.connect(out);
    n.start(at);n.stop(at+len);
  }
  function compose(){
    const chords=[[33,52,55,60,64],[29,52,57,60,65],[36,52,55,59,62],[31,50,57,59,62]];
    const seq=[3,-1,1,0,2,-1,1,-1,2,0,1,-1,3,2,-1,-1];
    const seconds=60/97/2;
    delay=ac.createDelay(1);delay.delayTime.value=seconds*1.5;
    const damp=ac.createBiquadFilter(),feedback=ac.createGain();
    damp.frequency.value=2400;feedback.gain.value=.38;
    delay.connect(damp);damp.connect(feedback);feedback.connect(out);feedback.connect(delay);
    hiss=ac.createBuffer(1,Math.ceil(ac.sampleRate*.3),ac.sampleRate);
    const b=hiss.getChannelData(0);
    for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
    step=0;when=ac.currentTime+.035;
    function queue(){
      if(ac.state!=='running')return;
      if(when<ac.currentTime-.08)when=ac.currentTime+.02;
      while(when<ac.currentTime+.22){
        const bar=Math.floor(step/8)%16,s=step%8,ch=chords[bar%4],active=bar<15||s<3;
        if(!s){
          for(let i=1;i<5;i++){
            voice(when,note(ch[i]),.047,4.5,.29,'triangle',true);
            voice(when,note(ch[i])*.997,.04,4.9,.58);
          }
        }
        if(active){
          if(s===0||s===4||(bar>=8&&s%2===0))voice(when,156,.53,.49,.004,'sine',false,45);
          if(s===0||s===3||s===6)voice(when+.03,note(ch[0]+(s===3?12:0)),.24,1.3,.035,'triangle');
          if(s===4)percussion(when,1450,.105,.23);
          if(s%2)percussion(when,6200,.114,s===7?.17:.095);
          const ix=seq[(step+(bar>7?2:0))%16];
          if(ix>=0){
            const freq=note(ch[ix+1]+12);
            voice(when,freq,.165,1.67,.016,'sine',true);
            voice(when,freq*2.001,.043,.56,.008,'sine',true);
          }
        }
        when+=seconds;step++;
      }
    }
    queue();clockTimer=setInterval(queue,45);
  }
  function fail(id,err){
    if(id!==generation)return;
    const input=mode==='mic',desktop=mode==='desktop';
    dispose();
    onError(desktop?'Choose a screen or tab and enable audio sharing.':input?'Live input needs a connected microphone and browser permission.':"Couldn't play that audio. Try a local MP3, WAV or the demo.");
  }
  async function toggle(){
    if(waiting)return;
    if(mode==='mic'||mode==='desktop'){dispose();return}
    const id=generation;
    try{
      init();
      if(playing){
        if(track)track.pause();await ac.suspend();
        if(id===generation){playing=false;update()}
        return;
      }
      const resume=ac.resume();
      if(track)await track.play();
      await resume;
      if(id!==generation)return;
      if(mode==='demo'&&!delay)compose();
      playing=true;update();
    }catch(err){fail(id,err)}
  }
  function open(file){
    dispose();
    const id=generation;
    try{
      init();mode='file';title=file.name.replace(/\.[^.]+$/,'');
      track=new Audio();source=ac.createMediaElementSource(track);source.connect(out);
      localUrl=URL.createObjectURL(file);track.src=localUrl;
      track.onerror=()=>fail(id,Error('Unsupported media'));
      track.onended=()=>{playing=false;track.currentTime=0;update()};
      toggle();
    }catch(err){fail(id,err)}
  }
  async function live(type='mic'){
    const wasLive=mode===type;dispose();
    if(wasLive)return;
    const id=generation;
    mode=type;waiting=true;update();
    try{
      init();
      const resume=ac.resume();
      const capture=type==='desktop'
        ?await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,systemAudio:'include',selfBrowserSurface:'exclude'})
        :await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      if(id!==generation){capture.getTracks().forEach(t=>t.stop());return}
      stream=capture;
      // Display audio requires an explicit picker. Drop its video track immediately.
      for(const v of stream.getVideoTracks())v.stop();
      if(!stream.getAudioTracks().some(t=>t.readyState==='live'))throw Error('Select shared audio');
      stream.getAudioTracks()[0].onended=()=>{if(id===generation)dispose()};
      await resume;
      if(id!==generation)return;
      source=ac.createMediaStreamSource(stream);source.connect(analyser);
      waiting=false;playing=true;update();
    }catch(err){fail(id,err)}
  }
  function measure(dt,time,gain){
    const active=playing&&analyser;
    let lo=0,body=0,air=0;
    if(active){
      analyser.getFloatFrequencyData(binData);
      const df=ac.sampleRate/analyser.fftSize;
      for(let i=1;i<binData.length&&i*df<13600;i++){
        const p=10**(binData[i]*.1);
        if(i*df<160)lo+=p;
        else if(i*df<2700)body+=p;
        else air+=p;
      }
      const energy=(v,s)=>1-Math.exp(-Math.sqrt(v)*s*gain);
      lo=energy(lo,9);body=energy(body,15);air=energy(air,38);
      if(lo>.09&&lo>floor*1.12+.035&&lo-lastLow>.018&&time-lastTrigger>.22)lastTrigger=time;
      lastLow=lo;floor+=(lo-floor)*(1-Math.exp(-dt/.39));
      for(let j=0;j<meter.length;j++){
        const i=Math.min(binData.length-1,Math.max(1,Math.round(34*420**(j/meter.length)/df)));
        const v=Math.min(1,Math.max(0,(binData[i]+86)/70));
        meter[j]=Math.max(v,meter[j]*Math.exp(-dt*7));
      }
    }else{
      for(let j=0;j<meter.length;j++)meter[j]*=Math.exp(-dt*7);
    }
    const values=[lo,body,air];
    for(let i=0;i<3;i++){
      const target=values[i],rise=[.034,.055,.014][i];
      bands[i]+=(target-bands[i])*(1-Math.exp(-dt/(target>bands[i]?rise:.17)));
    }
    bands[3]=Math.min(4,time-lastTrigger);
    return bands;
  }
  return {measure,meter,toggle,live,open,dispose};
}
