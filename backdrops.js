// Distant scenery shared by the desktop worker, the local canvas fallback and
// the headset. Cache no more than the two plates involved in a dissolve.
// Artwork coordinates use a 900-unit height with bleed for camera motion.
function createBackdrop(){
  const {sin,cos,PI,min,max,abs,floor,sqrt}=Math,tau=PI*2,H=900;
  let g,W,seed,t,flow,bass,air,scale,ratio;
  const plates=new Map();
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const hash=x=>{const n=sin(x*731.11)*13572.218;return n-floor(n)};
  function noise(x){
    const j=floor(x),k=x-j;
    return hash(j)+(hash(j+1)-hash(j))*k*k*(3-2*k);
  }
  function surface(w,h){
    if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function stops(l,colors){
    colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l;
  }
  const linear=(x,y,u,v,...c)=>stops(g.createLinearGradient(x,y,u,v),c);
  const wash=(a,b,...c)=>linear(0,a,0,b,...c);
  const aura=(x,y,r,...c)=>stops(g.createRadialGradient(x,y,0,x,y,r),c);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function full(c){rect(-W*.14,-130,W*1.28,1160,c)}
  function fill(c,rule='nonzero'){g.fillStyle=c;g.fill(rule)}
  function line(c,w=1){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  function run(c,w,...p){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);
    line(c,w);
  }
  function oval(x,y,rx,ry,c,w=0,start=0,end=tau){
    g.beginPath();g.ellipse(x,y,rx,ry,0,start,end);
    if(w)line(c,w);else fill(c);
  }
  const disc=(x,y,r,c)=>oval(x,y,r,r,c);
  function glow(x,y,r,c){rect(x-r,y-r,2*r,2*r,aura(x,y,r,c,c.slice(0,7)+'00'))}
  function stroke(x,y,a,b,u,v,z,q,c,w){
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(a,b,u,v,z,q);line(c,w);
  }
  function fibers(old){
    for(let i=0;i<(old?230:115);i++){
      const x=(rnd()*1.2-.1)*W,y=rnd()*1100-100,r=20+130*rnd();
      glow(x,y,r,i%2?'#fff5d221':old?'#76420d10':'#755f4809');
    }
    g.beginPath();
    for(let i=0;i<8200;i++){
      const x=(rnd()*1.2-.1)*W,y=rnd()*1100-100;
      g.moveTo(x,y);g.lineTo(x+1+rnd()*6,y+4*rnd()-2);
    }
    line(old?'#4b1d0730':'#66482419',.7);
    for(let i=0;i<3400;i++)rect(rnd()*W,rnd()*H,rnd()*2,1,old?'#45271521':'#ffffff80');
  }
  function clouds(y,range,n,shade){
    // Tinted, overlapping wisps share a single soft, irregular cloud base.
    g.save();g.scale(1,.36);
    for(let i=0;i<n;i++){
      const x=(rnd()*1.2-.1)*W,h=(y+range*rnd())/.36,r=55+rnd()*146;
      for(let j=0;j<12;j++){
        const d=(rnd()-.5)*2;
        glow(x+d*r,h-r*(1-d*d)*rnd()*.36,r*(.29+.42*rnd()),shade);
      }
    }
    g.restore();
  }
  function ridge(j,base,amp,paint,snow=0){
    const count=Math.ceil(W*1.24/2);
    const h=new Float32Array(count);
    for(let i=0;i<count;i++){
      const u=i*2/H+44.19*j;
      let v=0;
      for(let n=0;n<8;n++)v+=(noise(u*3.3*2**n)-.5)*(.565**n);
      h[i]=base-amp*(.4+v);
    }
    const x=i=>i*2-W*.12;
    g.beginPath();g.moveTo(-W*.12,1030);
    for(let i=0;i<count;i++)g.lineTo(x(i),h[i]);
    g.lineTo(x(count),1030);g.closePath();fill(paint);
    if(!snow)return;
    g.save();g.clip();
    for(let i=0;i<count-14;i+=2){
      const a=h[i],slope=h[i+12]-h[i],b=x(i),lit=slope>0;
      const drop=(.2+noise(i*.06)*.7)*amp*.42;
      const len=drop*(.25+rnd()*.88);
      g.beginPath();g.moveTo(b,a-1);g.lineTo(b+11,h[i+5]);
      g.lineTo(b-.47*len+5,a+len*.7);g.lineTo(b-.62*len,a+len);
      g.globalAlpha=snow*(lit?.67:.21)*(.62+.38*noise(i*.18));
      fill(wash(a-1,a+len,lit?'#fff0df':'#c3daef','#cedaec00'));
    }
    g.restore();
  }
  function pine(x,b,h){
    g.moveTo(x-h*.18,b+7);
    for(let k=0;k<7;k++)g.lineTo(x-h*(7-k)/35,b-k*.14*h),
      g.lineTo(x-h*(6-k)/55,b-(k+.8)*.14*h);
    g.lineTo(x,b-h);
    for(let k=6;k>=0;k--)g.lineTo(x+h*(6-k)/55,b-(k+.8)*.14*h),
      g.lineTo(x+h*(7-k)/35,b-k*.14*h);
    g.lineTo(x+h*.18,b+7);g.closePath();
  }
  function grove(y,span,offset,height,tint){
    g.beginPath();
    g.moveTo(offset,y+32);
    for(let j=0;j<=120;j++){
      const x=offset+span*j/120;
      g.lineTo(x,y-height*.62*noise(x*.012)-1);
    }
    g.lineTo(offset+span,y+32);g.closePath();fill(tint);
    g.beginPath();
    for(let j=0;j<210;j++){
      const x=offset+span*rnd(),h=height*( .15+.85*rnd()),b=y-height*.62*noise(x*.012);
      pine(x,b,h);
    }
    fill(tint);
  }
  function glimmer(x,y,span,c){
    g.beginPath();
    for(let i=0;i<390;i++){
      const d=rnd()**2,b=y+d*(1020-y);
      const a=x+span*(.12+d)*(rnd()-.5)*rnd();
      g.moveTo(a,b);g.lineTo(a+(.3+d)*rnd()*55,b);
    }
    line(c,1.1);
  }
  function landscape(id){
    const coast=id===1,alps=id===2,paper=id===4;
    const x=W*(alps?.24:.745),y=alps?167:paper?236:coast?219:332;
    if(paper){
      full(wash(-90,981,'#ddceaf','#fff9e4','#f3e8d2','#c7cdbb'));
      fibers(false);
      disc(x,y,72,wash(y-72,y+72,'#c44e39','#e9a17f'));
      for(let i=0;i<5;i++){
        const b=494+94*i;
        ridge(i+21,b,208+i*11,wash(b-223,b, ['#84899075','#89918b99','#647d7f9e','#35515899','#243c43c2'][i],'#eee3cc15'));
      }
      for(let i=0;i<12;i++){
        const u=W*.14+rnd()*W*.16,v=H*(.24+rnd()*.115),a=rnd()*10+5;
        stroke(u-a,v-a*.3,u-a*.4,v-a*.3,u,v,u,v+1,'#283940ad',1.7);
        stroke(u,v+1,u+a*.3,v-2,u+a*.6,v-3,u+a,v-2,'#283940ad',1.5);
      }
      return;
    }
    const colors=coast?['#276699','#74cddc','#fff0c9']:alps?['#264678','#679ac5','#f8d3bf']:['#453672','#cd79a2','#ffbf84'];
    full(wash(-86,436,...colors));
    glow(x,y,460,alps?'#ffeadeb0':'#fff5ceba');
    glow(x,y,164,'#ffdc96ca');glow(x,y,82,'#fff0c9cc');
    disc(x,y,alps?30:coast?44:81,wash(y-55,y+65,'#fffffd','#fff9de','#ffdfaa'));
    clouds(50,258,22,coast?'#fffcf123':'#fff0df19');
    clouds(305,83,12,'#ffdeb030');
    if(alps){
      for(let i=0;i<5;i++){
        const b=457+i*115;
        ridge(2.1+i,b,248,wash(b-245,b,['#807f9b','#626d8c','#4f6081','#304b67','#162f4c'][i],i<2?'#f1c8b4':'#85a6b5'),.89-i*.15);
        clouds(b-36,40,13,'#ffe8cf15');
      }
      grove(850,W*1.24,-W*.12,87,'#26445a');rect(-W*.12,875,W*1.24,160,'#26445a');
      ridge(67,974,152,'#19364a');
      return;
    }
    const base=coast?442:539;
    for(let i=0;i<4;i++){
      const b=base+i*10;
      ridge(9+i,b,(coast?118:206)-i*13,wash(b-180,b,coast?'#337593':'#79416b',coast?'#7aacb4':'#e08884'));
    }
    rect(-W*.12,base,W*1.24,1010-base,coast?wash(base,932,'#7ccace','#187e95','#08495a'):wash(base,932,'#ffa97b','#a45376','#383562'));
    for(let i=0;i<1250;i++){
      const d=rnd()**2,z=base+d*534;
      rect((rnd()*1.21-.11)*W,z,(d+.15)*(rnd()*109+4),.65+d*1.08,i%2?'#fbe7d52a':'#362d5c15');
    }
    glimmer(x,base,510,'#ffebbd93');
    for(const side of [0,1]){
      g.save();if(side){g.translate(W,0);g.scale(-1,1)}
      for(let j=0;j<3;j++){
        const end=W*((side?.21:.4)-j*.069),b=base+19+36*j;
        g.beginPath();g.moveTo(-.12*W,b);
        for(let u=-.12*W;u<end;u+=4)g.lineTo(u,b-(99+85*noise(u*.011+j)+19*noise(u*.04))*min(1,(end-u)/end));
        const color=coast?['#397486','#275b6c','#183d4f'][j]:['#9a526f','#643b5f','#382d4b'][j];
        g.lineTo(end,b);g.closePath();fill(wash(b-136,b,color,'#203f4c77'));
        for(let v=0;v<94;v++){
          const a=rnd()*end,z=b+1+rnd()*55*(1-a/end);
          rect(a,z,6+rnd()*42,1.5,color+'55');
        }
      }
      g.restore();
    }
  }
  // A seamless field of pits, flecks and broad stains. Only built when an
  // antique scene is first opened. No per-frame noise or texture readback.
  let grain;
  function distress(c,paper,gear=false){
    if(!grain){
      grain=new Float32Array(512*512);
      const saved=seed;seed=107;
      for(let step=64;step;step>>=1){
        const count=512/step,mask=count-1;
        const field=Float32Array.from({length:count*count},()=>rnd()-.5);
        for(let y=0;y<512;y++){
          const a=floor(y/step)*count,b=(a+count)%field.length,fy=(y%step)/step;
          for(let x=0;x<count;x++){
            const u=(x+1)&mask;
            const left=field[a+x]*(1-fy)+field[b+x]*fy;
            const diff=(field[a+u]*(1-fy)+field[b+u]*fy-left)/step;
            for(let j=0;j<step;j++)grain[512*y+x*step+j]+=left+j*diff;
          }
        }
      }
      seed=saved;
    }
    const ctx=c.getContext('2d'),w=c.width,h=c.height;
    const image=ctx.getImageData(0,0,w,h),p=image.data;
    for(let y=0,i=0;y<h;y++){
      const row=(y&511)*512,slow=(((y>>2)+177)&511)*512;
      for(let x=0;x<w;x++,i+=4){
        if(!p[i+3])continue;
        const n=grain[row+(x&511)],cloud=grain[slow+(((x>>2)+97)&511)];
        const speck=grain[((x*71+y*31)&511)*512+((y*139-x*41)&511)];
        if(paper){
          // Iron gall ink has dry, broken strokes. Foxing darkens the
          // blue channel first, so the darkest stains go reddish brown.
          const stain=max(0,n+cloud*.9+speck*.22-.58);
          const shade=5*n+5*cloud+6*speck;
          if(gear){p[i+3]*=min(1,.85+shade*.033);continue}
          p[i]+=shade-stain*11;p[i+1]+=shade-stain*18;p[i+2]+=shade-stain*22;
        }else{
          const light=min(1,(p[i]+p[i+1])*.007);
          const oxide=max(0,cloud*.54+n+speck*.4-.33);
          const rust=max(0,-cloud*.72-n-speck*.27-.52)*(gear?1:.31);
          const d=light*(n*10+cloud*9+speck*12-rust*12)*(gear?1:.54);
          const copper=oxide*light*(gear?35:10);
          p[i]+=d-copper+rust*light*4;p[i+1]+=d-copper*.29-rust*light*9;
          p[i+2]+=d+copper*.05-rust*light*12;
        }
      }
    }
    ctx.putImageData(image,0,0);
  }
  const ink='#50321e';
  // Bake the worn surfaces onto the gears themselves. Both trains use the
  // same three sprites so the pits and tooling marks turn with the teeth.
  function castWheel(r,teeth,paper){
    const target=g,extent=r+PI*r/teeth+15,size=Math.ceil(2*extent*max(.85,scale));
    const c=surface(size,size);
    g=c.getContext('2d',{willReadFrequently:true});
    g.translate(size/2,size/2);g.scale(size/(2*extent),size/(2*extent));
    g.lineCap=g.lineJoin='round';
    const a=tau/teeth,d=PI*r/teeth,n=teeth>27?8:6;
    function shape(){
      g.beginPath();
      for(let j=0;j<teeth;j++){
        for(const [v,z] of [[-.5,-1],[-.29,-1],[-.18,.92],[.18,.92],[.29,-1]]){
          const w=(j+v)*a,R=r+d*z;
          g.lineTo(R*cos(w),R*sin(w));
        }
      }
      g.closePath();
      for(let j=0;j<n;j++){
        const u=(j+.5)*tau/n;
        g.moveTo(.71*r*cos(u-.32*tau/n),.71*r*sin(u-.32*tau/n));
        g.arc(0,0,.71*r,u-.32*tau/n,u+.32*tau/n);
        g.arc(0,0,.27*r,u+.22*tau/n,u-.22*tau/n,true);g.closePath();
      }
    }
    if(!paper){
      g.save();g.translate(2,4);shape();fill('#171b1a','evenodd');line('#151614',5);g.restore();
    }
    shape();
    if(!paper){
      fill('#685c49','evenodd');line('#28251e',3);
      g.save();g.clip('evenodd');
      line('#968467',6);line('#463d30',2.3);
      for(let j=0;j<teeth;j++){
        g.rotate(a);
        rect(r-d*.42,-d*.31,d*1.5,d*.63,j%5?'#bca57c28':'#2d211c47');
        run('#dacaaa4d',1.5,r-d*.7,-d*.42,r+d*.74,-d*.27);
      }
      for(let j=0;j<450;j++){
        const u=rnd()*tau,R=r*(.76+rnd()*.28),x=R*cos(u),y=R*sin(u);
        const len=rnd()**3*34;
        run(j%4?'#22191747':'#c5b59580',.6+rnd(),x,y,x+len,y+len*(rnd()-.56));
      }
      g.restore();
    }else{
      line(ink,1.65);g.save();g.translate(1.6,-1.15);shape();line('#60422599',.86);g.restore();
      g.clip('evenodd');
      for(let y=-r*2;y<r*2;y+=3+rnd()*2)run('#4d311d98',.85,-r,y,r,y-r*.85);
    }
    for(const [v,w] of [[.24,2],[.764,4],[.8,1.3],[.86,1]]){
      oval(0,0,r*v,r*v,paper?ink:v===.764?'#302b22':'#b5a17b88',paper?.95:w);
    }
    if(!paper){
      for(let j=0;j<170;j++){
        const R=(.74+.23*rnd())*r,u=rnd()*tau;
        oval(0,0,R,R,j%2?'#1b211c74':'#b6ad927c',.3+rnd()*1.7,u,u+.02+rnd()**2*1.1);
      }
      for(let j=0;j<n;j++){
        g.rotate(tau/n);
        run('#afa58885',1.65,.28*r,-.046*r,.72*r,-.069*r);
        run('#24261d91',3,.28*r,.046*r,.72*r,.069*r);
        disc(r*.83,0,r*.035,'#26251e');disc(r*.83-1,-1,r*.022,'#897959');
      }
      disc(0,0,r*.22,'#2e302b');disc(0,0,r*.168,'#786953');
      oval(0,0,r*.177,r*.177,'#ac9b76',1.4);disc(0,0,r*.089,'#393731');
      rect(0,-r*.032,.132*r,r*.064,'#36332a');
    }
    distress(c,paper,true);g=target;
    return {c,extent};
  }
  function wheel(x,y,r,teeth,angle,paper=false){
    const wheels=plates.get(paper?6:5).wheels;
    if(!wheels.has(teeth)){
      // Keep the tooling marks independent of the ember positions.
      const saved=seed;seed=137*teeth;
      wheels.set(teeth,castWheel(r,teeth,paper));seed=saved;
    }
    const {c,extent}=wheels.get(teeth);
    g.save();g.translate(x,y);g.rotate(angle);
    g.drawImage(c,-extent,-extent,extent*2,extent*2);
    g.restore();
  }
  function foundry(){
    full(wash(0,950,'#293336','#656252','#85684d','#232827'));
    glow(.63*W,443,400,'#e7c3937b');
    for(let j=0;j<3;j++){
      const color=['#555347','#333833','#242828'][j],b=490+124*j;
      for(let i=0;i<30;i++){
        const x=(rnd()*1.24-.12)*W,w=50+rnd()*142,y=b-rnd()*180;
        rect(x,y,w,1020-y,color);
        if(i%2===0){
          const h=80+rnd()*220;
          rect(x+9,y-h,24,h,color);rect(x+5,y-h,32,8,color);
          rect(x+10,y-h+10,2,h-13,'#b5b09857');
          for(let t=0;t<h-15;t+=25){
            rect(x+7,y-h+t,28,4,'#20252266');rect(x+9,y-h+t,24,1,'#c4b79142');
          }
          for(let k=0;k<9;k++)glow(x+19+k*9,y-h-5-15*k,26+k*7,'#2729243f');
        }
        for(let k=0;k<14;k++)if(rnd()>.45)rect(x+8+k%5*9,y+16+floor(k/5)*14,4,8,'#e1bc8787');
      }
      clouds(b-80,90,11,'#d2c29d0f');
    }
    for(const side of [0,1]){
      g.save();if(side){g.translate(W,0);g.scale(-1,1)}
      for(let j=0;j<3;j++){
        const x=W*(.04+.067*j),w=45-j*9;
        g.beginPath();g.moveTo(x,-100);g.lineTo(x,99+j*62);
        g.quadraticCurveTo(x,158+j*62,x-51,158+j*62);g.lineTo(-W*.13,158+j*62);
        line('#21201b',w+5);
        line(linear(x-w*.5,0,x+w*.5,0,'#2e312a','#554c39','#635b4a','#413932','#232623'),w);
        for(let i=0;i<4;i++)rect(x-w*.63,-12+i*53,w*1.26,11,wash(-12+i*53,i*53,'#80755d','#262422'));
      }
      rect(-W*.12,724,W*.43,290,'#141b1d');
      rect(.363*W,721,.021*W,300,'#161c1c');
      rect(-W*.12,718,W*.515,15,'#12191a');
      for(let j=0;j<7;j++){
        const x=j*.048*W;
        run('#181f1d',9,x,720,x+.048*W,581,x+.096*W,720);
      }
      rect(-W*.12,578,W*.48,12,'#22241f');
      rect(-W*.12,577,W*.48,2,'#80755d');
      g.restore();
    }
    clouds(250,400,42,'#a9a58d0c');
    full(aura(W*.5,424,W*.72,'#0e151533','#17212542','#071112be'));
  }
  function parchment(){
    full('#cab994');
    fibers(true);
    // Uneven tides of old water damage and smaller groups of fox spots.
    for(let i=0;i<125;i++){
      const x=rnd()*W,y=rnd()*H,r=6+128*rnd()**3;
      const edge=min(x,W-x,y,H-y);
      if(edge>98&&r>32&&rnd()<.84)continue;
      g.save();g.translate(x,y);g.rotate(rnd()*PI);g.scale(.6+rnd()*.55,1);
      g.beginPath();
      for(let j=0;j<100;j++){
        const a=j*tau/100,z=r*(.59+.39*noise(i*54+j*.098)+.073*noise(j*.72));
        g.lineTo(z*cos(a),z*sin(a));
      }
      g.closePath();fill(i%4?'#8251230c':'#fff1c512');line('#77502e12',.5+rnd()*1.3);
      for(let j=0;j<18;j++){
        const R=.4+rnd()**4*min(5,r*.16);
        disc((rnd()-.5)*r*2,(rnd()-.5)*r*2,R,j%3?'#693c1838':'#6a381c19');
      }
      g.restore();
    }
    full(aura(W*.49,415,W*.64,'#f3e5c574','#dfcda222','#49200e65'));
    // Light catches the high side of an old fold. Break the crease where
    // the paper has softened, and feather the rubbed margins.
    for(let j=0;j<2;j++){
      g.save();
      if(j){g.translate(.49*W,-100);g.rotate(PI*.496)}
      else {g.translate(-.12*W,468);g.rotate(.008)}
      for(let i=0;i<(j?1100:W*1.25);i+=2){
        const v=3*noise(i*.019)+noise(i*.2),a=rnd();
        g.globalAlpha=.4+.6*a;
        rect(i,v-5,2,4,'#fae8c52e');rect(i,v,2,1.3,'#674d3155');
        rect(i,v+2,2,2+11*a,'#6e471c11');
      }
      g.restore();
    }
    for(let j=0;j<4;j++){
      g.save();g.translate(j===1||j===2?W:0,j>1?H:0);g.rotate(j*PI/2);
      const length=j%2?H:W;
      rect(-100,-100,length+200,195,wash(-20,95,'#41240b64','#6a47251b','#64401e00'));
      for(let i=-60;i<length+60;i+=2){
        const y=22*noise(i*.043+j*41)+8*rnd();
        rect(i,-66,2,62+y,'#4b240e28');rect(i,y-6,2,1+rnd()*6,'#f2da9f3b');
      }
      g.restore();
    }
  }
  function marginalia(x,y,len){
    g.save();g.translate(x*W,y);g.rotate(-.056);
    // Clusters of overlapping cursive loops, pen lifts and long descenders.
    for(let j=0;j<7;j++){
      let a=0;const v=j*17;
      while(a<len*(j===6?.51:1)){
        const u=a,h=3+rnd()*4;
        g.beginPath();g.moveTo(a,v);
        for(let k=0;k<3+rnd()*6;k++){
          const b=v+1.6*rnd()+2*sin(a*.036),w=3+rnd()*5;
          const tall=rnd()<.17?2:1,drop=rnd()<.14?8:0;
          g.bezierCurveTo(a+w,b-h*tall-3,a+w+3,b-h*tall,a+w*.44,b+drop);
          g.quadraticCurveTo(a+w*.2,b+drop+2,a+w,b-.8);
          a+=w;
        }
        line(j%3?'#533322bc':'#60391d9d',.74+rnd()*.59);
        if(rnd()<.43)run('#4d2918a4',.9,u-3,v-7,u+8+rnd()*6,v-8);
        a+=6+rnd()*6;
      }
    }
    g.restore();
  }
  function notebook(){
    parchment();
    const sepia='#573523',faint='#4b2c1889';
    // Fine ruled arcs and the construction for an ornithopter wing.
    g.save();g.translate(W*.046,94);g.scale(min(1,W/1320),min(1,W/1320));
    for(const r of [96,173,175,234,266])oval(203,229,r,r,faint,.82);
    for(let j=0;j<18;j++)run('#78422365',.76,203,229,203+339*cos(j*.35),229+339*sin(j*.35));
    for(let j=0;j<170;j++){
      const a=rnd()*tau,R=95+rnd()*159;
      oval(203,229,R,R,'#5838243b',.4+rnd()*.67,a,a+.3*rnd());
    }
    for(let i=0;i<4;i++)stroke(22,353,49,52,283,-29,520,39+i*2,ink,1.3);
    for(let j=0;j<9;j++){
      const u=j/9,x=28+492*u,y=343-297*u+44*sin(4*u),x2=x+55,y2=343-297*(u+1/9)+44*sin(4*(u+1/9));
      stroke(28,354,61,82,x+8,-2,x,y,sepia,2.2);
      stroke(30,354,78,96,x+3,11,x+6,y,ink,1);
      stroke(x,y,x+12,y-31,x2-4,y2-11,x2,y2,ink,1.6);
      for(let k=0;k<16;k++){
        const z=k/16;
        stroke(28,354,68,100,x+z*48,20+rnd()*7,x+z*53,y-32*z-20*sin(PI*z),faint,.41+rnd()*.59);
        const u=x+z*54,v=y-31*z-19*sin(PI*z);
        run('#45230d99',.84,u,v,u+9+rnd()*9,v-rnd()*31);
      }
      for(let k=0;k<5;k++){
        const v=rnd()*5-2;
        stroke(28+v,355+v,65,80+v,x+8,-2,x+v,y+v,sepia+'73',.77);
      }
    }
    g.restore();
    // Aerial screw in perspective, axes, ribs and cross-hatched fabric.
    g.save();g.translate(W*.833,400);
    const s=min(1,W/1280);g.scale(s,s);
    run(faint,1,-261,15,258,15);run(ink,2,-3,-337,-3,232,5,224,5,-330);
    for(let j=0;j<3;j++){
      const r=210-j*49,y=80-j*128;
      oval(0,y,r,r*.27,faint,1);
      stroke(-r,y,-r+28,y-73,r-38,y-84,r,y-135,ink,2.2);
      stroke(-r,y,-r+61,y+70,r+34,y+63,r,y-135,sepia,2);
      for(let k=0;k<100;k++){
        const u=k/100,x=-r+2*r*u,z=sin(u*PI);
        const top=y-135*u-22*z;
        run(k%10?faint:ink,k%10?.45+.59*rnd():1.7,x,top+rnd(),x+19*z,y-135*u+96*z);
        run('#4b2f20ac',.7+rnd()*.6,x,top,x-13*z,top+z*(15+rnd()*22));
        if(k%10===0)run(ink,.66,x-4,top-8,x+17*z,y-135*u+97*z+9);
      }
    }
    for(let j=0;j<4;j++)oval(0,207+j*4,135,31,ink,1);
    for(let j=0;j<12;j++)run(sepia,1,0,85,135*cos(j*.524),207+31*sin(j*.524));
    g.restore();
    for(const area of [[.05,531,161],[.76,718,243],[.61,63,162],[.32,725,131]])marginalia(...area);
    for(let j=0;j<23;j++){
      const v=j*14+15;
      run(faint,.73,W*.041,v,W*.041+8,v);
    }
    glow(W*.49,450,W*.34,'#e1d3ac4f');
  }
  function headland(side){
    g.save();
    if(side){g.translate(W,0);g.scale(-1,1)}
    const end=side?.255*W:.203*W,c='#090f1d';
    const shore=x=>597+max(0,1-x/end)**1.42*(side?86:122);
    const hill=x=>shore(x)-max(0,1-x/end)*(66+37*noise(.024*x+side));
    g.beginPath();g.moveTo(-W*.12,shore(-W*.12));
    for(let x=-W*.12;x<end;x+=3)g.lineTo(x,hill(x));
    g.lineTo(end,597);
    for(let x=end;x>=-W*.12;x-=4)g.lineTo(x,shore(x)+4*noise(x*.064));
    g.closePath();fill(c);
    g.beginPath();
    for(let j=0;j<270;j++){
      const x=end-rnd()*(end+.12*W),h=(side?133:105)*(1-x/end)**.6*(.1+.85*rnd()),y=hill(x);
      pine(x,y-6,h);
    }
    fill(c);
    for(let j=0;j<350;j++){
      const x=rnd()*(end+.12*W)-.12*W,y=shore(x)+1+58*rnd()**2*(1-x/end);
      rect(x,y,2+48*rnd(),.6+rnd()*2,'#070e1949');
    }
    g.restore();
  }
  function night(id){
    full(wash(-80,946,'#040513','#0b0c22',id===9?'#153654':'#100c1a','#02040e'));
    if(id!==9){
      g.save();g.translate(.5*W,405);g.rotate(-.31);
      for(let j=0;j<180;j++){
        const x=(rnd()-.5)*W*1.54,y=123*sin(4*x/W)+111*(rnd()+rnd()-1);
        glow(x,y,48+rnd()*182,j%3?'#36406b13':id===7?'#a8534714':'#76466f14');
      }
      for(let j=0;j<5800;j++){
        const x=(rnd()-.5)*W*1.54,y=123*sin(4*x/W)+197*(rnd()+rnd()+rnd()-1.5);
        rect(x,y,1.25,.98,'#ffeddb4f');
      }
      g.restore();
    }
    for(let j=0;j<1700;j++){
      const x=(rnd()*1.24-.12)*W,y=rnd()*1110-100,r=.25+1.18*rnd()**7;
      disc(x,y,r,j%2?'#adc9fc9a':'#fff4e594');
      if(r>1.33)glow(x,y,r*6,'#8cb7ff91');
    }
    if(id===9){
      glow(.45*W,495,W*.54,'#32607e75');
      for(let j=0;j<3;j++)ridge(21+j,642,180-j*36,wash(364,664,'#9dafcc','#213850','#101828'),.38);
      rect(-W*.13,596,W*1.26,420,wash(595,980,'#2a496a','#08172e','#030818'));
      for(let i=0;i<1000;i++)rect(rnd()*W,596+rnd()*304,rnd()*36,1,'#9ac9cc1c');
      headland(0);headland(1);
      ridge(74,990,150,'#060e1c');
    }
    if(id===8){
      g.save();g.translate(W*.244,322);g.rotate(-.295);
      const r=min(201,W*.14);
      g.scale(r/200,r/200);
      glow(0,0,363,'#738cdb85');
      function rings(back){
        for(let i=0;i<235;i++){
          const k=238+i;
          if(k>365&&k<384||k>418&&k<424)continue;
          g.globalAlpha=(i<42?.16:i<125?.42:.24)*(.39+.61*rnd());
          oval(0,0,k,k*.231,i%3?'#aea9a6':'#7887ae',1.36,back?PI:0,back?tau:PI);
        }
        g.globalAlpha=1;
      }
      rings(true);
      disc(0,0,200,'#b1abb2');
      g.save();g.clip();
      for(let i=-205;i<204;i+=2){
        const n=.51*noise(i*.04)+.22*noise(i*.17)+.27*noise(i*.54);
        const c='rgb('+floor(128+118*n)+','+floor(109+114*n)+','+floor(117+62*n)+')';
        stroke(-220,i,-62,i+39,64,i+42,220,i,c,3.45);
      }
      g.fillStyle=aura(125,-138,321,'#fff9cc85','#d9884930','#40314f70','#08081de8','#030415');
      g.fillRect(-210,-210,420,420);g.restore();
      oval(0,0,199,199,linear(-186,60,136,-138,'#40458930','#fef0be'),2.5);
      g.save();g.clip();oval(0,0,349,97,'#2617364a',33,0,PI);g.restore();
      rings(false);g.restore();
      glow(W*.826,157,82,'#b0c7ff77');
      disc(W*.826,157,32,aura(W*.826-17,139,52,'#fdedcf','#77748c','#0c0d25'));
    }
    if(id===7){
      g.save();g.translate(.758*W,320);g.rotate(-.198);
      const r=min(151,W*.109);
      g.scale(r/150,r/150);
      glow(0,0,415,'#a2584854');glow(-98,-51,211,'#ae695453');
      disc(0,0,153,'#010105');
      // The far side of the disk bends over the shadow, with a fainter
      // secondary image below. Keep the inner silhouette sharply defined.
      g.globalCompositeOperation='lighter';
      for(let j=0;j<175;j++){
        const k=j/174,u=150+117*k*k;
        g.globalAlpha=(1-k)**2*(.046+.25*rnd());
        const c=linear(-255,0,250,0,'#cb442300','#cb805d91','#dba78c51','#a8694528','#db5a2400');
        stroke(-490,2,-130,6,-u,-u,-.02,-u,c,2.5);
        stroke(0,-u,u,-u,171,2,490,-2,c,2.45);
        oval(0,0,u,136+41*k,c,1.11,0,PI);
      }
      const fuel=linear(-615,0,599,0,'#ff772200','#fb633720','#ffb14a4d','#ffd2894d','#eb65362e','#ff6c3200');
      for(let i=0;i<226;i++){
        const k=i/226,z=(k-.2)*118;
        g.globalAlpha=(1-k)**1.7*(.02+.32*rnd());
        g.beginPath();g.moveTo(-612,z*.08);
        g.bezierCurveTo(-298,z*.25,-156,z*.84+12,0,z*.84+12);
        g.bezierCurveTo(156,z*.84+12,292,z*.21,600,-3);
        line(fuel,.92+.9*rnd());
      }
      g.globalAlpha=1;
      oval(0,0,135,135,'#bd674468',2.1);
      oval(0,0,133,133,'#b0837351',1);
      g.restore();
    }
  }
  // The distant objects sit behind a layer of haze. Downsample the
  // static plate once to diffuse edges without a live canvas blur.
  function diffuse(c,id){
    const haze=surface(Math.ceil(W*.24),216);
    const ctx=haze.getContext('2d',{alpha:false,willReadFrequently:true});
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(c,0,0,haze.width,haze.height);
    g.save();g.resetTransform();
    g.globalAlpha=.88;g.drawImage(haze,0,0,c.width,c.height);
    g.globalAlpha=1;
    rect(0,0,c.width,c.height,id===9?'#080d1d58':id===8?'#05081996':'#08081768');
    g.restore();
  }
  function plate(id){
    const c=surface(Math.ceil(W*1.2*scale),Math.ceil(1080*scale));
    g=c.getContext('2d',{alpha:false,willReadFrequently:true});
    g.scale(scale,scale);g.translate(W*.1,90);g.lineCap='round';g.lineJoin='round';
    seed=9321+id*343;
    if(id===0)full('#03040c');
    else if(id<=4)landscape(id);
    else if(id===5)foundry();
    else if(id===6)notebook();
    else {night(id);diffuse(c,id)}
    if(id===5||id===6)distress(c,id===6);
    return {image:c,wheels:new Map()};
  }
  function animate(id){
    const pulse=1+.12*bass,alpha=g.globalAlpha;
    seed=4271;
    if(id===1||id===3){
      const base=id===1?442:539;
      g.globalAlpha=alpha*(.36+air*.38);
      for(let j=0;j<180;j++){
        const d=rnd(),a=rnd()*W;
        const x=a+sin(flow*.65+13*d)*(d+.1)*18,y=base+468*d*d;
        const len=(3+27*d)*(.53+.47*sin(a+t));
        run('#fff9dc99',1+d,x-len,y,x+len,y);
      }
    }else if(id===2||id===4){
      g.globalAlpha=alpha*(.45+.17*air);
      g.scale(1,.21);
      for(let j=0;j<13;j++){
        const x=((rnd()+.0023*t)%1.4-.2)*W;
        glow(x,(390+250*rnd())/.21,200+150*rnd(),'#fff6ec91');
      }
    }else if(id===5){
      const a=flow*.082;
      g.globalAlpha=alpha*.83;
      // Equal pitch on each gear pair. Odd tooth phase aligns gaps with teeth.
      function train(x,y,k,dir){
        g.save();g.translate(x,y);g.scale(k,k);
        wheel(0,0,216,36,a*dir);
        wheel(240,-180,84,14,-a*dir*36/14+Math.atan2(-180,240)*50/14+PI/14);
        wheel(-66,354,144,24,-a*dir*1.5+Math.atan2(354,-66)*60/24+PI/24);
        g.restore();
      }
      const k=min(1,W/1340);
      train(W*.068,375,k,1);train(W*.884,639,-k,-1);
      g.globalAlpha=alpha*.62;
      for(let i=0;i<65;i++){
        const x=(rnd()*W+sin(i+flow)*9),y=900-((rnd()*940+flow*(12+i%17))%940);
        const r=1.15*rnd()*pulse;
        disc(x,y,r,'#cfb990');if(i%5===0)glow(x,y,9+r*6,'#ce915341');
      }
      glow(.69*W,412,90+95*bass,'#cdad8921');
    }else if(id===6){
      g.globalAlpha=alpha*.75;
      g.save();g.translate(W*.118,778);
      const k=min(1,W/1250);g.scale(k,k);
      wheel(0,0,117,36,.028*flow,true);
      wheel(169,0,52,16,-.063*flow+PI/16,true);g.restore();
      const a=flow*.074;
      oval(.83*W,391,240,240,'#81563579',1);
      run('#764520a8',1.5,.83*W,391,.83*W+240*cos(a),391+240*sin(a));
    }else if(id===7){
      g.translate(.758*W,320);g.rotate(-.198);
      const k=min(151,W*.109)/150;g.scale(k,k);
      g.globalCompositeOperation='lighter';
      glow(-151,0,107*pulse,'#b7644728');
      for(let i=0;i<74;i++){
        const r=185+rnd()*402,a=rnd()*tau+flow*140/r;
        const intensity=(.04+.1*rnd())*(.52+.48*air);
        const w=a%tau;if(w>PI)continue;
        g.save();g.translate(r*cos(w),(5+.102*r)*sin(w));
        g.scale(1,.115);g.globalAlpha=alpha*intensity;
        glow(0,0,33+36*rnd(),'#c79276a2');g.restore();
      }
      const angle=PI*1.15+.38*sin(t*.6);
      glow(145*cos(angle),145*sin(angle),68,'#c4916979');
    }else if(id===8){
      const x=W*(.74+.044*cos(.098*t)),y=253+117*sin(t*.098);
      glow(x,y,24,'#847fa12a');
      disc(x,y,15,aura(x-4,y-5,12,'#ada19b85','#66647870','#17112400'));
      glow(W*.15,236,109*pulse,'#9daee611');
    }else if(id===9){
      g.globalCompositeOperation='lighter';
      for(let j=0;j<2;j++){
        for(let i=-46;i<446;i++){
          const u=i/400,x=u*W,h=.007*x+flow*.29+j*4;
          const y=222+j*80+75*sin(h)+33*sin(h*1.81)+15*cos(h*3.13);
          const v=200+66*cos(h*2.1)+62*air;
          g.globalAlpha=alpha*(.085+.064*noise(i*.059)+.037*sin(h*8))*(.74+.26*sin(8*u+t*.26));
          const c=wash(y-v,y+70,'#3b69d000',j?'#6143be54':'#0d6d8570',j?'#388ffc95':'#2af8afbd','#15ab7700');
          rect(x,y-v,W/200,v+70,c);
          // Let the reflection die away before the tree-lined shore.
          if(u>.18&&u<.77){
            g.globalAlpha*=.25*min(1,(u-.18)*9,(.77-u)*9);
            rect(x,596,W/200,251,wash(596,847,'#478add00',j?'#478add':'#22dcaf','#128c9200'));
          }
        }
      }
    }
  }
  return function paint(target,state,width,height){
    const q=width/height;
    const density=min(1.6,height/H,2112/(q*H));
    if(q!==ratio||density!==scale){plates.clear();ratio=q;scale=density;W=H*q}
    t=state.motion[0];flow=state.motion[1];bass=state.audio[0];air=state.audio[2];
    const weights=state.sky;
    const ids=Array.from(weights.keys()).sort((a,b)=>weights[b]-weights[a]).slice(0,2);
    if(weights[ids[1]]<.004)ids.pop();
    for(const i of plates.keys())if(!ids.includes(i))plates.delete(i);
    const m=state.rig.matrix;
    const dx=W*.047*m[2],dy=H*(.041*m[5]-.071*(state.lift||0));
    for(let j=0;j<ids.length;j++){
      const id=ids[j];
      if(!plates.has(id))plates.set(id,plate(id));
      g=target;g.save();g.scale(height/H,height/H);g.translate(dx,dy);
      g.globalAlpha=j?weights[id]/(weights[id]+weights[ids[0]]):1;
      g.drawImage(plates.get(id).image,-W*.1,-90,W*1.2,1080);
      g.restore();
    }
    for(const id of ids){
      if(!id)continue;
      g.save();g.scale(height/H,height/H);g.translate(dx,dy);
      g.globalAlpha=weights[id];g.lineJoin='round';g.lineCap='round';
      animate(id);g.restore();
    }
  };
}
