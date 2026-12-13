// Shared desktop geometry. It runs in a worker or on the page if workers
// are blocked. All drawing uses the Canvas 2D API, including High detail.
function makeDesktopScene(canvas){
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!g)throw Error('Canvas is unavailable');
  const {sin,cos,floor,PI,abs,max,min,exp}=Math,tau=2*PI;
  const clamp=v=>min(1,max(0,v)),mix=(a,b,t)=>a+(b-a)*t;
  const fract=v=>v-floor(v),ease=v=>v*v*(3-2*v);
  const curve=lorenzCurve(),capacity=(324+1)*144;
  const points=new Float32Array(3*capacity);
  const X=new Float32Array(capacity),Y=new Float32Array(capacity),depth=new Float32Array(capacity);
  let seed=783265;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stars=Array.from({length:2000},()=>[random(),random(),random(),random()]);
  const dust=Array.from({length:10600},()=>[random(),random(),random(),random()]);
  let t=0,f=0,bass=0,voice,air=0,warp=0,phase=0;
  function position(n,u,v){
    const a=tau*u,b=tau*v,x=u*2-1,y=v*2-1;
    const r=.28+.73*v,group=k=>floor(v*k),part=k=>fract(v*k);
    const ring=(theta,radius,z)=>[radius*cos(theta),radius*sin(theta),z];
    const ball=(radius,l=y*PI*.5)=>[radius*cos(a)*cos(l),radius*sin(l),radius*sin(a)*cos(l)];
    const square=theta=>1/max(abs(cos(theta)),abs(sin(theta)));
    const j=group(18),s=part(18),side=v>.5?1:-1;
    switch(n){
      case 30:{const k=v*2.5;return [k*cos(a),-.47+.1*sin(8*k+f)+.15*v*cos(6*a+f)+v*.22,k*sin(a)]}
      case 0:
        return [3.2*x,-.38+.32*sin(4*x-5*v+t*.5)+.19*cos(8*x+7*v-f)+.29*abs(x),1.53-6*v];
      case 42:{
        const h0=6.6*x,z=2.9-12*v,angle=3.5*z+1.23*h0+f*1.2+.6*sin(2*x+.29*t);
        const crest=sin(angle),chop=.052*sin(5*h0+8*z-1.8*f)+.028*sin(9*h0-14*z+.63*t);
        const swell=(.21+.13*bass)*(.71+.29*cos(h0+t*.6));
        const height=-.61+swell*(crest+.4*crest**3)+chop+.12*sin(1.6*h0+z+t*.61);
        return [h0,height,z+.23*cos(angle)]
      }
      case 31:return [x*3+.1*sin(y*3),y*.62+.3*cos(3*x+f*.4)+.18*sin(a*4-t)*v,.6*sin(4*x+t*.38)+v*.64];
      case 1:
        return [x*3+.34*sin(2*y+.4*t),.6*y+.44*sin(4*x+.57*t+y)+.23*sin(10*x-y-t*.5),.63*cos(6*x+y*1.5+t*.5)];
      case 64:{const m=5*a+f*.4;return [x*1.52,.53*sin(m)+.19*cos(b),.53*cos(m)+.19*sin(b)]}
      case 2:{
        const m=7*x+b+f*.53,d=.47+.23*cos(3*b)+warp;
        return [3*x,d*cos(m)+.19*sin(4*x-t*.42),d*1.45*sin(m)];
      }
      case 3:{
        const c=.6+.26*cos(3*a+.28*t)+.14*cos(b+2*a);
        return ring(2*a+.18*t,c,.62*sin(3*a+.28*t)+.15*sin(b+2*a));
      }
      case 4:{
        // Keep the projected radius increasing outwards. The ripples
        // displace the surface in depth without folding the petal back.
        const theta=a+.11*sin(2*v-f*.36);
        const petal=cos(11*theta+v*2.6+.66*t+.46*sin(3*theta-.44*t)),vein=cos(22*theta-2*v+.8*f);
        return ring(theta+.12*t,
          .81*(.186+.119*bass+v*(.785+.113*petal+.029*vein+.07*sin(6*theta+.5*t))),
          .25*petal*sin(v*PI)+.082*vein*v+.19*sin(v*8-.57*f));
      }
      case 5:case 13:case 27:case 47:case 65:{
        const depth=13*v*v,m=a+2.2*v+.21*t;
        let d=.77+.076*sin(depth*2+f)+.07*cos(7*a+v*6);
        if(n===13)d+=.16*cos(7*a)+.1*cos(16*b+f);
        if(n===27)d=.78*square(a);
        if(n===47)d=.17+v*1.69+.14*cos(5*a-t);
        if(n===65)d=.46+.52*abs(sin(4*b+f*.32));
        return ring(n===27?a:m,d,n===47?-3*(1-v)**3:2-depth);
      }
      case 6:case 7:case 11:{
        const d=n===6?.3+v*v*1.42:.1+v*1.53,m=n===6?a:a+v*5+t*.26;
        const z=d*sin(m),k=n===6?.21:n===7?.41:.65;
        return [cos(m)*d,z*k+.12*cos(a*3+v*7+t)+(n===6?.28*sin(a)*exp(-v*6):.17*cos(m)*d),z*.76];
      }
      case 8:case 62:case 63:{
        const p=n===8?ball(.37,PI*(part(2)-.5)):ring(a+.21*t,.37+.31*part(2)+.12*cos(5*a+side*f),.3*sin(3*a+b));
        p[0]+=n===63?0:side*(.59+.13*sin(t));p[1]+=side*.12*cos(t*.62);p[2]+=side*.62*sin(t*.4);
        return p;
      }
      case 9:case 20:case 61:{
        const d=n===9?.78+.28*sin(6*a+3*b+t)+.25*cos(4*b+f):
          n===20?.64+.31*abs(sin(9*a)*cos(5*b)):.09+abs(sin(a*3+.12*t)*cos(b*1.5));
        return ball(d);
      }
      case 10:{const d=.1+.31*exp(-32*y*y)+.21*y*y;return [cos(a)*d-.36*y,1.34*y,d*sin(a)]}
      case 12:case 14:case 17:case 23:case 46:{
        const k=n===12?14:n===14?9:n===17?12:n===46?18:7;
        const theta=a+.095*sin(b+t),petal=k*theta;
        const radius=.18+.68*v+(.046+.131*v)*cos(petal+1.55*v)+.022*v*cos(3*petal-b);
        return ring(theta+t*.15,radius,.23*sin(1.5*b+1.2*cos(petal)+t));
      }
      case 15:return ring(a,.79+.32*y*cos(1.5*a+.38*t),.32*y*sin(1.5*a+.38*t)+.23*cos(3*a));
      case 16:return ring(a+v*3.5+t*.17,(.18+v)*square(a),.41*sin(5*b+t));
      case 18:case 22:case 24:case 25:case 26:case 43:case 51:case 67:{
        const count=n===26||n===22?12:18,k=group(count),d=part(count);
        const width=n===22?.03+.19*exp(-((d-.86)**2)*107):n===25?.126*(1-d):n===26?.08+.075*(2*d-1)**6:n===51?.14*(1-d)**2:n===24?.093*square(a):.085;
        const height=1.21+.5*sin(k*3.81)+.61*voice[k%12];
        if(n===18)return [(k-8.5)*.21+.18*sin(4*d+f*.39+k)+width*cos(a),d*height-.91+.08*cos(4*a),.61*cos(4*k)+width*sin(a)];
        if(n===43)return [(k-8.5)*.17+.1*cos(a)+d*.24*sin(f+k),d*height-.87,.57*sin(k*4)+.13*sin(a)];
        const offset=n===67?.35*sin(k*2.3+1.7*f):0;
        return [(n===26?cos(.52*k+.1*t):(k-(count-1)/2)*3.5/count)+width*cos(a),d*(n===26?1.45:height)-.75+offset,width*sin(a)+(n===26?sin(.52*k+.1*t):.53*cos(k*3.3))];
      }
      case 19:{const l=max(0,(v-.4)/.6),d=min(1,v*2.5),z=.65*sin(d*1.83)*(1-l*.48)+l*.16*cos(12*a+f+l*6);return [z*cos(a)+l*.16*sin(l*7+t),.2+.63*cos(d*1.84)-l*(1.07+.23*sin(8*a+t)),z*sin(a)]}
      case 44:{const k=group(12);return [(k-5.5)*.26+u*.31*sin(5*u+f+k)+.05*cos(b*12),1.08*x+.08*cos(k*5),.48*cos(k*4)+u*.22*cos(4*u+f+k)+.09*sin(b*12)]}
      case 21:{const k=group(9),d=part(9);return [(k%3-1)*1.1+.49*x,.55*(floor(k/3)-1)+.16*sin(k+f+2*abs(x))+.12*d,.7*sin(k+t*.41)+.4*d-.23*abs(x)]}
      case 28:return [(1.2-.68*v)*cos(a),-.89+floor(v*12)*.15+.14*v*cos(12*a),(1.2-.68*v)*sin(a)];
      case 29:return [x*2,.82-x*x*1.27+.14*cos(6*b)-.81*v,-1.47+2.9*v+.11*sin(6*b)];
      case 36:{const i=4*floor(u*1023);return [curve[i]+.04*cos(b),curve[i+1]+.04*sin(b),curve[i+2]]}
      case 37:{const d=1.5-.85*sin(b+.22*t);return [cos(a)/d,sin(a)/d,cos(b+.22*t)/d]}
      case 38:return ring(a+.3*sin(.34*t),square(a)*(.56+.19*cos(b*3)),.47*sin(3*b));
      case 39:return ring(a,.71+.26*cos(a*3)+.13*cos(a*9)+.065*cos(a*27),.62*sin(b+a));
      case 40:{const d=exp((u-1)*2.6);return ring(3*a+.32*t,d*(1+.38*cos(b)),d*.38*sin(b)+u-.5)}
      case 41:return ring(a,.66+.34*cos(a/2)*sin(b)-.17*sin(a/2)*sin(2*b),.47*sin(a/2)*sin(b)+.31*cos(a/2)*sin(2*b));
      case 48:{
        const z=2.7-10.2*v,h=5.7*x;
        const ridge=Math.sqrt(.018+sin(1.51*h+.61*z+.38*sin(2*z+.14*f))**2);
        const rock=.19*sin(4*h-3.2*z)+.068*sin(10*h+6*z)+.026*cos(17*h-9*z);
        const valley=ease(clamp(abs(h+.63*cos(1.31*z+t*.36))*.61))*(1-ease(clamp((z-1.15)*.66)));
        return [h,-.87+valley*(.64+.98*ridge+rock+.19*bass)+.045*rock,z]
      }
      case 32:case 49:case 50:case 52:case 53:{
        const z=1.6-6.5*v,o=3.2*x,d=.25*cos(5*o+z*2+f*.42)+.115*sin(8*o-z*4)+.042*sin(o*14-z*8);
        if(n===49){const k=.15+1.9*v;return [cos(a)*k,.91*exp(-(((v-.43)*5)**2))-.51+.15*cos(8*a),sin(a)*k]}
        if(n===32){const k=group(9);return [(k%3-1)*1.15+.38*cos(a),.58*(floor(k/3)-1)+.36*part(9)-.15+.09*cos(t+k),.68*cos(k)+.32*sin(a)]}
        const height=n===52?-1+(.95+d)*clamp(abs(o+.32*sin(z+t*.3))*1.93):n===53?floor(5*d)*.2+.28*sin(6*x+t):d*(n===50?1.35:1)+.21*abs(o);
        return [o,height-.22,z];
      }
      case 33:return [x*3.2,.32*y+.41*sin(6*x+t+v*3)+.28*cos(13*x-2*v+t*.52),1-3.6*v];
      case 34:return [x*2.62+.18*sin(a*35),(1-2*v)*1.25-.22*fract(u*4+f*.24),.65*sin(a*23)];
      case 35:return [x*3.1,side*(.26+.26*cos(x*5+.7*t)+.37*part(2)),1.1-4*part(2)];
      case 45:{const d=.09+.41*exp(-((u-.32)**2)*16)+.17*u**15;return [1.76*x,d*sin(b)+.14*sin(a+t),d*cos(b)+.56*sin(a+t*.82)]}
      case 54:case 56:{const m=.77*x+.28*cos(j*4),d=(j-8.5)*.083+.048*s+.18*max(-1,min(1,m*7));return [x*2.6,d*(n===56?cos(3*x+f*.43):1),.23*cos(j*3)+(n===56?d*sin(3*x+f*.43):0)]}
      case 55:return [cos(a)*square(a)*.52+(j-8.5)*.16,sin(a)*square(a)*.82,(j-8.5)*.17+s*.08];
      case 57:case 59:return ring(a,(.7+.21*y+.07*cos(24*a))*(n===59?square(a):1),.58*sin(b*3+t*.5));
      case 58:{const p=ball(.1+.09*voice[j%12],(s-.5)*PI);return [p[0]+(j%6-2.5)*.46,p[1]+.48*(floor(j/6)-1),p[2]+.39*sin(j+.5*f)]}
      case 60:return [x*2.14,y*1.27,.19*(sin(Math.hypot(x*2.14-.51,y*1.27)*23-f*2)+sin(Math.hypot(x*2.14+.51,y*1.27)*23-f*2))];
      case 66:{const k=group(3),m=a+(k===1?-1:1)*f*.31,d=.24+.22*part(3)+.06*max(0,cos(16*a));return [d*cos(m)+.99*(k-1),d*sin(m)+.23*(k-1),.08*sin(3*b)]}
      case 68:return ring(j*tau/18+f*.48+.34*s+.11*x,.16+s*.99,.26*x+.17*cos(s*6));
      case 69:return ring(a+.45*f,.77+.16*cos(b),.12*sin(b));
      case 70:return [x*1.46,(.58+.19*cos(b))*sin(7*a),(.58+.19*cos(b))*cos(7*a)];
      case 71:{const k=group(9),d=part(9);if(!k){const p=ball(.47,(d-.5)*PI);p[1]+=.36;return p}
        const m=k*tau/8+.21*t,distance=.3+.53*d+.07*cos(a)+.16*sin(5*d+t);
        return [distance*cos(m),.27-1.14*d+.18*cos(8*d+t+k),distance*sin(m)+.06*sin(a)]}
      default:return ring(a,r,0);
    }
  }
  const scenery=typeof createBackdrop==='function'&&g.drawImage?createBackdrop():null;
  // Minimal drawing contexts used for offline geometry samples have no path API.
  // Paint the far horizon with scanlines and a few bands of receding terrain.
  // The foreground is still the same navigable, audio-driven surface.
  const skyColors=[
    [[3,4,12],[3,4,12],[3,4,12]],
    [[51,158,201],[255,238,191],[5,93,131]],
    [[82,151,199],[255,205,172],[81,112,154]],
    [[115,111,191],[255,199,148],[221,127,123]],
    [[235,219,182],[255,248,222],[227,208,177]]
  ];
  const pack=(r,g,b)=>0xff000000|(min(255,max(0,b))<<16)|(min(255,max(0,g))<<8)|min(255,max(0,r));
  function horizon(sky,m,eye,lift){
    const [night,sea,alpine,dawn,paper]=sky;
    const day=1-night;
    if(day<.002){words.fill(0xff0c0403);return}
    const W=width,H=height;
    const middle=clamp(.46-.31*lift+.13*m[5]),base=floor(middle*H);
    const stop=k=>[0,1,2].map(channel=>sky.reduce((sum,w,i)=>sum+w*skyColors[i][k][channel],0));
    const top=stop(0),center=stop(1),bottom=stop(2);
    const seaLine=[8,121,149],island=sea+alpine;
    const sunX=W*(.1+.8*clamp(.79+.2*m[2]-.015*eye[0])),sunY=base-H*(.19+.024*sin(t*.13));
    const radius=H*(.056+.036*paper+.036*dawn+.008*bass);
    const taupe=paper*.93;
    for(let y=0;y<H;y++){
      const below=y>=base;
      const a=below?center:top,b=below?bottom:center;
      const fraction=below?(y-base)/(H-base):y/base;
      const blend=below?Math.sqrt(fraction):fraction*(1.25-.25*fraction);
      const water=below?sea:0;
      const ripple=water*(4*sin(130*Math.sqrt(fraction)-f)+3*cos(y*.62+f));
      const r=mix(a[0],b[0],blend)-water*(center[0]-seaLine[0])*(1-blend)+ripple;
      const green=mix(a[1],b[1],blend)-water*(center[1]-seaLine[1])*(1-blend)+ripple;
      const blue=mix(a[2],b[2],blend)-water*(center[2]-seaLine[2])*(1-blend)+ripple;
      words.fill(pack(r,green,blue),y*W,(y+1)*W);
      const dy=y-sunY;
      if(abs(dy)<radius){
        const half=Math.sqrt(radius*radius-dy*dy);
        words.fill(pack(255*day,(247-145*taupe)*day,(207-122*taupe)*day),
          y*W+max(0,floor(sunX-half)),y*W+min(W,Math.ceil(sunX+half)));
      }
      if(water>.02){
        const n=sin(y*72.14+2*f+7*sin(y*.57));
        if(n>.1){
          const shine=water*n*(1-fraction)**3;
          const x=sunX+H*(.02+.145*fraction)*sin(13*y+f);
          const half=H*(.014+.07*fraction)*(.72+.55*sin(y*14.7+t));
          words.fill(pack(mix(r,255,shine),mix(green,247,shine),mix(blue,191,shine)),
            y*W+max(0,floor(x-half)),y*W+min(W,Math.ceil(x+half)));
        }
      }
    }
    if(day-paper>.03){
      // Broken strips of cloud move slowly behind the foreground.
      for(let i=0;i<54;i++){
        const y=floor(base-H*(.04+.33*fract(i*.618)));
        if(y<0||abs(y-sunY)<radius+2)continue;
        const x=fract(.353*i+.003*t+m[2]*.19)*W;
        const w=H*(.03+.13*fract(i*.131));
        const value=(day-paper)*(.08+.11*fract(i*.732));
        const r=mix(top[0],center[0],y/base),v=mix(top[1],center[1],y/base),b=mix(top[2],center[2],y/base);
        const hue=pack(r+49*value,v+84*value,b+96*value);
        for(let q=0;q<=H*.002;q++){
          const row=y+q;
          words.fill(hue,row*W+max(0,floor(x-w)),row*W+min(W,floor(x+w)));
        }
      }
    }
    if(island<.005)return;
    const mass=alpine/island;
    for(let j=0;j<3;j++){
      const low=min(H-1,base+floor(H*mass*(.04+.09*j)));
      // Depth haze and a soft snow line keep the distant ranges receding.
      // The lookup tables cost only two short gradients per range.
      const red=mix(center[0],(151-48*j)*day,island),green=mix(center[1],(164-33*j)*day,island);
      const blue=mix(center[2],(183-21*j)*day,island);
      const gradient=new Uint32Array(H+1),snow=new Uint32Array(H+1);
      for(let i=0;i<=H;i++){
        const fade=ease(clamp(1-i/(.35*H)))*.57*mass;
        gradient[i]=pack(mix(red,center[0],fade),mix(green,center[1],fade),mix(blue,center[2],fade));
        const ice=ease(clamp(i/(.063*H)))*mass;
        snow[i]=pack(mix(red,244*day,ice),mix(green,226*day,ice),mix(blue,203*day,ice));
      }
      for(let x=0;x<W;x++){
        const u=x/H+1.72*j+eye[0]*(.014+.008*j)-m[2]*.25;
        const fold=abs(sin(6.4*u+.8*sin(5*u)))+.24*sin(24*u)+.12*sin(53*u)+.047*sin(132*u)+.021*sin(357*u);
        const mountain=.21+.14*fold-.055*j;
        const coast=max(0,.081*fold-.046-.032*j);
        const silhouette=mix(coast,mountain,mass);
        const high=max(0,low-floor(silhouette*H));
        const cap=j===0?min(low,high+floor(H*max(0,fold-.48)*.105)):high;
        for(let y=high;y<cap;y++)words[y*W+x]=snow[cap-y];
        for(let y=cap;y<low;y++)words[y*W+x]=gradient[low-y];
      }
    }
  }
  // Paint additive light directly into a native-size buffer. The line,
  // particle and triangle loops never schedule work on a graphics driver.
  let screen,bytes,words,width,height;
  const white=[255,244,220],blue=[161,188,255],starsColor=[205,223,255];
  const palette=Array.from({length:33},()=>[0,0,0]);
  function pixel(index,c,weight){
    const out=bytes;
    out[index]+=weight*c[0];
    out[index+1]+=weight*c[1];
    out[index+2]+=weight*c[2];
  }
  function speck(x,y,c,k){
    const u=floor(x),v=floor(y);
    if(u<0||u>=width-1||v<0||v>=height-1)return;
    const i=(v*width+u)*4;
    x-=u;y-=v;
    pixel(i,c,k*(1-x)*(1-y));pixel(i+4,c,k*x*(1-y));
    pixel(i+4*width,c,k*(1-x)*y);pixel(i+4*width+4,c,k*x*y);
  }
  function halo(x,y,r,c,power){
    const left=max(0,floor(x-r)),right=min(width,Math.ceil(x+r));
    const top=max(0,floor(y-r)),bottom=min(height,Math.ceil(y+r));
    const s=1/(r*r);
    for(let v=top;v<bottom;v++){
      const d=1-(v-y)*(v-y)*s;
      let idx=4*(v*width+left);
      for(let u=left;u<right;u++,idx+=4){
        let k=d-(u-x)*(u-x)*s;
        if(k>0){k*=k;pixel(idx,c,power*k*k)}
      }
    }
  }
  // Antialias the transverse coordinate of each sample. The brightness of
  // diagonal segments is corrected for the number of samples per unit length.
  function thread(ax,ay,bx,by,color,power,weight){
    const steep=abs(by-ay)>abs(bx-ax);
    let x0=steep?ay:ax,y0=steep?ax:ay,x1=steep?by:bx,y1=steep?bx:by;
    if(x0>x1){const x=x0,y=y0;x0=x1;y0=y1;x1=x;y1=y}
    const a=max(0,Math.ceil(x0)),b=min(steep?height:width,Math.ceil(x1));
    if(a>=b)return;
    const slope=(y1-y0)/(x1-x0);
    let y=y0+(a-x0)*slope;
    const end=(steep?width:height)-2,step=steep?4:width*4;
    power*=1+.37*slope*slope;
    for(let x=a;x<b;x++,y+=slope){
      if(y<1||y>=end)continue;
      const row=floor(y),i=steep?4*(x*width+row):4*(row*width+x);
      const f=y-row,k0=power*(1-f),k1=power*f;
      pixel(i,color,k0+k1*weight);pixel(i+step,color,k1+k0*weight);
      if(weight>.04){
        pixel(i-step,color,k0*weight);pixel(i+step*2,color,k1*weight);
      }
    }
  }
  // The fourth vertex channel is reciprocal camera distance. Unlike a row
  // sort, it interpolates linearly in screen space, even at crossing folds.
  const rgba=new Float32Array(4*capacity),dx=new Float64Array(4),dy=new Float64Array(4);
  let zBuffer,background,topRow,bottomRow;
  function beginSurface(translucent){
    if(!zBuffer||zBuffer.length!==words.length){
      zBuffer=new Float32Array(words.length);
      background=null;
    }else zBuffer.fill(0);
    // Blend the winning fragment with the original sky only once. Hidden
    // folds must never bleed through a nearer one during a material morph.
    if(translucent){
      if(!background)background=new Uint32Array(words.length);
      background.set(words);
    }
    topRow=height;bottomRow=0;
  }
  function triangle(i,j,k,facet,keep){
    if(Y[i]>Y[j]){const swap=i;i=j;j=swap}
    if(Y[j]>Y[k]){const swap=j;j=k;k=swap}
    if(Y[i]>Y[j]){const swap=i;i=j;j=swap}
    const ax=X[i],ay=Y[i],bx=X[j],by=Y[j],cx=X[k],cy=Y[k];
    const start=max(0,Math.ceil(ay)),end=min(height,Math.ceil(cy));
    if(end<=start)return;
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(abs(det)<1e-6)return;
    topRow=min(topRow,start);bottomRow=max(bottomRow,end);
    const ab=by===ay?0:(bx-ax)/(by-ay),ac=(cx-ax)/(cy-ay),bc=cy===by?0:(cx-bx)/(cy-by);
    const a=4*i,b=4*j,c=4*k;
    for(let channel=0;channel<4;channel++){
      const scale=(channel===3?1:1-facet)/det;
      const vb=(rgba[b+channel]-rgba[a+channel])*scale;
      const vc=(rgba[c+channel]-rgba[a+channel])*scale;
      dx[channel]=vb*(cy-ay)-vc*(by-ay);
      dy[channel]=vc*(bx-ax)-vb*(cx-ax);
    }
    const flat=facet/3;
    const r0=rgba[a]*(1-2*flat)+(rgba[b]+rgba[c])*flat;
    const g0=rgba[a+1]*(1-2*flat)+(rgba[b+1]+rgba[c+1])*flat;
    const b0=rgba[a+2]*(1-2*flat)+(rgba[b+2]+rgba[c+2])*flat;
    const dr=dx[0],dg=dx[1],db=dx[2],dz=dx[3];
    for(let y=start;y<end;y++){
      const v=y-ay,u=ax+v*ac,w=y<by?ax+v*ab:bx+(y-by)*bc;
      const left=max(0,Math.ceil(min(u,w))),right=min(width,Math.ceil(max(u,w)));
      if(right<=left)continue;
      const x=left-ax,last=y*width+right;
      let red=r0+x*dr+v*dy[0],green=g0+x*dg+v*dy[1];
      let blue=b0+x*db+v*dy[2],z=rgba[a+3]+x*dz+v*dy[3];
      for(let h=y*width+left;h<last;h++,z+=dz,red+=dr,green+=dg,blue+=db){
        if(z<=zBuffer[h])continue;
        zBuffer[h]=z;
        const q=h*4;
        if(keep>0){
          const sky=background[h];
          bytes[q]=red+keep*(sky&255);
          bytes[q+1]=green+keep*((sky>>>8)&255);
          bytes[q+2]=blue+keep*((sky>>>16)&255);
        }else{
          bytes[q]=red;bytes[q+1]=green;bytes[q+2]=blue;
        }
      }
    }
  }
  // Feather just the silhouette and large depth jumps. Interior shading,
  // sparks and deliberate wire strokes stay sharp at the selected resolution.
  function feather(a,b){
    for(let k=0;k<3;k++){
      const i=4*a+k,j=4*b+k,d=(bytes[i]-bytes[j])*.21;
      bytes[i]-=d;bytes[j]+=d;
    }
  }
  function softenEdges(){
    for(let y=max(0,topRow-1);y<bottomRow;y++){
      const first=y*width,end=first+width-1,below=y+1<height?width:0;
      for(let i=first;i<end;i++){
        const z=zBuffer[i],right=zBuffer[i+1],down=zBuffer[i+below];
        if(abs(z-right)>.041*(z+right))feather(i,i+1);
        if(abs(z-down)>.041*(z+down))feather(i,i+width);
      }
    }
  }
  // Oriented Gaussian footprints. Sort their centers into depth bins, then
  // composite back to front using the projected surface tangent for each axis.
  const bins=new Int32Array(256),links=new Int32Array(4800),splatData=new Float32Array(4800*9);
  const falloff=Float32Array.from({length:1025},(_,i)=>(exp(-i*4.5/1024)-exp(-4.5))/(1-exp(-4.5)));
  function splatCloud(strength,count,N,M,hits){
    bins.fill(-1);
    const step=N+1,unit=min(width,height),radius=min(43,max(5,unit*.038))*Math.sqrt(2100/count);
    for(let i=0;i<count;i++){
      const [a,v,k,r]=dust[i],u=fract(a+f*(.009+.012*k)),j=floor(v*M),p=j*step+floor(u*N);
      if(!depth[p]||!depth[p+1])continue;
      const d=depth[p],blend=fract(u*N),tx=X[p+1]-X[p],ty=Y[p+1]-Y[p];
      const length=Math.sqrt(tx*tx+ty*ty);
      if(length<.0001||length>width*.25)continue;
      const size=radius*(.48+.75*r+.32*hits[j]+.18*bass)*min(1.6,3.1/d);
      const tilt=sin(f*.42+18*v+6*a)*.43,cs=cos(tilt),sn=sin(tilt);
      const offset=(k*k-.23)*size*1.9;
      const q=i*9;
      splatData[q]=X[p]+blend*tx+offset*sin(a*81+t*.5);
      splatData[q+1]=Y[p]+blend*ty+offset*cos(v*93+f*.52);
      splatData[q+2]=(cs*tx-sn*ty)/length;
      splatData[q+3]=(sn*tx+cs*ty)/length;
      splatData[q+4]=size;splatData[q+5]=size*(.38+.43*k);
      splatData[q+6]=strength*(.28+.44*r+.11*air);
      splatData[q+7]=Math.round(32*clamp(.48+.23*sin(19*u+t)+.21*sin(11*v+f*.61)+.19*k+.1*hits[j]));
      splatData[q+8]=k**9*.64;
      const bin=min(255,floor(d*22));
      links[i]=bins[bin];bins[bin]=i;
    }
    for(let bin=255;bin>=0;bin--)for(let i=bins[bin];i>=0;i=links[i]){
      const q=i*9,x=splatData[q],y=splatData[q+1],u=splatData[q+2],v=splatData[q+3];
      const rx=splatData[q+4],ry=splatData[q+5],opacity=splatData[q+6];
      const color=palette[splatData[q+7]],shine=splatData[q+8];
      const red=mix(color[0],255,shine),green=mix(color[1],247,shine),blue=mix(color[2],243,shine);
      const A=1024/(rx*rx),B=1024/(ry*ry);
      const ax=u*u*A+v*v*B,cross=u*v*(A-B),ay=v*v*A+u*u*B;
      const extent=Math.sqrt(rx*rx*v*v+ry*ry*u*u);
      const start=max(0,Math.ceil(y-extent)),stop=min(height,Math.ceil(y+extent));
      for(let row=start;row<stop;row++){
        // Solve the conic per scanline, then step the quadratic with adds.
        const dy=row-y,center=x-dy*cross/ax,minQ=dy*dy*(ay-cross*cross/ax);
        const span=Math.sqrt(max(0,(1024-minQ)/ax));
        const lo=max(0,Math.ceil(center-span)),hi=min(width,Math.ceil(center+span));
        let dist=minQ+ax*(lo-center)**2,delta=ax*(2*(lo-center)+1);
        for(let h=4*(row*width+lo),last=4*(row*width+hi);h<last;h+=4,dist+=delta,delta+=2*ax){
          const alpha=opacity*falloff[min(1024,dist|0)];
          bytes[h]+=(red-bytes[h])*alpha;
          bytes[h+1]+=(green-bytes[h+1])*alpha;
          bytes[h+2]+=(blue-bytes[h+2])*alpha;
        }
      }
    }
  }
  // Each quality step preserves complete groups of 2, 3, 6, 9, 12 and 18 rows.
  const grids=[[144,36,1500],[192,36,2300],[216,72,3700],[216,36,4200],[252,72,6900],[324,108,10600]];
  return function draw(state,W,H,detail,level){
    if(width!==W||height!==H){
      width=canvas.width=W;height=canvas.height=H;
      screen=g.createImageData(W,H);bytes=screen.data;
      words=new Uint32Array(bytes.buffer);
    }
    // RGBA on little-endian PCs. Keep every pixel opaque.
    t=state.motion[0];f=state.motion[1];bass=state.audio[0];air=state.audio[2];
    phase=state.audio[3];voice=state.voice;
    const {matrix:m,eye,copies}=state.rig,c=state.colors;
    const sky=state.sky||[1,0,0,0,0],skyOpacity=state.skyOpacity??1;
    const daylight=sky[1]+sky[2]+sky[3]+sky[4]+(sky[6]||0),day=daylight*skyOpacity;
    // Fade the finished landscape, including the moving pieces, before
    // drawing the music. At zero skip painting and reading the sky entirely.
    if(!skyOpacity)words.fill(0xff000000);
    else if(sky[0]>.998)words.fill(pack(3*skyOpacity,4*skyOpacity,12*skyOpacity));
    else if(scenery){
      scenery(g,state,W,H);
      if(skyOpacity<1){
        g.save();g.fillStyle='#000';g.globalAlpha=1-skyOpacity;
        g.fillRect(0,0,W,H);g.restore();
      }
      screen=g.getImageData(0,0,W,H);
      bytes=screen.data;words=new Uint32Array(bytes.buffer);
    }else{
      horizon(sky.slice(0,5),m,eye,state.lift);
      if(skyOpacity<1)for(let q=0;q<bytes.length;q+=4){
        bytes[q]*=skyOpacity;bytes[q+1]*=skyOpacity;bytes[q+2]*=skyOpacity;
      }
    }
    const ox=W*.5,oy=H*(.5-.5*state.lift),lens=min(H*(2.29-1.94*state.lift),W*2.15)/2;
    const unit=max(.8,min(W/1100,H/820)),thickness=Math.sqrt(unit);
    for(let i=0;i<33;i++){
      const a=min(3,floor(i/8)),v=i/8-a;
      for(let k=0;k<3;k++)palette[i][k]=255*mix(c[3*a+k],c[3*a+k+3],v);
    }
    const materials=i=>ease(clamp(1-abs(state.y-i)));
    const splats=materials(-1),cloud=materials(0),silk=materials(1),chrome=materials(2),laser=materials(3),fire=materials(4),ink=materials(5);
    // Layered parallax gives the sky depth when gliding or steering by hand.
    const count=skyOpacity?floor(sky[0]*(detail?1900:780)):0;

    for(let i=0;i<count;i++){
      const [a,b,k,s]=stars[i];
      const x=fract(a+.24*m[2]+.002*t*k-eye[0]*k*.011)*W;
      const y=fract(b+.22*m[5]+.0012*f*s+eye[1]*k*.009)*H;
      const size=.21+1.14*k**4+.13*sin(12*b+t*s);
      if(k>.955)halo(x,y,min(11,(2+6*s)*unit),s<.68?blue:white,skyOpacity*(.21+.11*sin(t+42*s)));
      speck(x,y,starsColor,size*thickness*skyOpacity);
    }
    const forms=[],ix=floor(state.x),fraction=ease(state.x-ix);
    for(let i=0;i<2;i++)for(let k=0;k<2;k++){
      const amount=(i?state.realm[2]:1-state.realm[2])*(k?fraction:1-fraction);
      if(amount>.0001)forms.push([state.realm[i]*6+ix+k,amount]);
    }
    const seaForm=forms.find(([n])=>n===42)?.[1]||0;
    const peaks=forms.find(([n])=>n===48)?.[1]||0;
    const terrain=seaForm+peaks;
    // Spend extra samples along the depth axis of broad landscapes, where
    // a single row can cover hundreds of screen pixels near the camera.
    const [cols,rows,sparks]=grids[(detail?3:0)+max(0,level)];
    const fillWeight=silk+chrome+fire+.32*ink;
    const smooth=fillWeight>.003,landscape=terrain>.02;
    const compact=level<0;
    let N=cols,M=rows;
    if(landscape){
      N=max(N,detail?(compact?252:288):(compact?192:216));
      M=max(M,detail?(compact?108:144):(compact?72:108));
    }else if(smooth){
      N=max(N,detail?(compact?216:252):(compact?144:180));
      M=max(M,detail&&!compact?108:72);
    }
    const stride=N+1;
    const [energyMood,mechanical]=state.mood||[.48,.48];
    const hits=new Float32Array(M);
    for(let j=0;j<M;j++){
      const v=(j+.5)/M,hit=exp(-(((v-phase*.88)*13)**2)-phase);
      hits[j]=hit;
      for(let i=0;i<=N;i++){
        const u=i/N,pos=(j*stride+i)*3;
        warp=(.018+.024*fire+.023*bass)*sin(12*tau*u+5*v-f)+.06*hit;
        if(detail)warp+=.014*sin(6*tau*u+8*v+t)*cos(11*tau*u-14*v-f*1.52)*(.5+fire+bass);
        let x=0,y=0,z=0;
        for(let h=0;h<forms.length;h++){
          const [n,k]=forms[h],p=position(n,u,v);
          x+=p[0]*k;y+=p[1]*k;z+=p[2]*k;
        }
        warp*=(1-.79*terrain)*(.58+.89*energyMood)*(1-.54*fillWeight);
        const organic=1-mechanical;
        if(organic>.01){
          x+=organic*.046*sin(4*y+f);
          y+=organic*.046*cos(4*z+t);
        }
        points[pos]=x*(1+.053*bass)+warp*cos(u*tau);
        points[pos+1]=y*(1+.053*bass)+warp*sin(u*tau);
        points[pos+2]=z+warp;
      }
    }
    // Only continuous bands get a surface. Omit the seam between distinct
    // objects, even partway through a morph.
    const groups={8:2,18:18,21:9,22:12,24:18,25:18,26:12,28:12,32:9,35:2,43:18,44:12,51:18,
      54:18,55:18,56:18,58:18,62:2,63:2,66:3,67:18,68:18,71:9};
    const cuts=new Uint8Array(M);
    for(const [n] of forms){
      const step=M/(groups[n]||1);
      for(let j=step;j<M;j+=step)cuts[j]=1;
    }
    const extent=.33*W,margin=max(125*unit,.14*W);
    function project(z){
      for(let i=0;i<stride*M;i++){
        const p=i*3,x=points[p]-eye[0],y=points[p+1]-eye[1],d=points[p+2]-eye[2]+z;
        const distance=-(m[2]*x+m[5]*y+m[8]*d);
        depth[i]=0;
        if(distance<.14||distance>17)continue;
        const s=lens/distance;
        const px=ox+(m[0]*x+m[3]*y+m[6]*d)*s,py=oy-(m[1]*x+m[4]*y+m[7]*d)*s;
        if(px< -margin||py< -margin||px>W+margin||py>H+margin)continue;
        X[i]=px;Y[i]=py;depth[i]=distance;
      }
    }
    const connected=(p,q)=>depth[p]&&depth[q]&&abs(X[p]-X[q])+abs(Y[p]-Y[q])<extent;
    const norm=Math.sqrt(36/M);
    // Do not interpolate positive and negative strokes through invisible
    // gray when the user parks the opacity slider near the midpoint.
    const inkContrast=skyOpacity>.5?daylight:0;
    const strokePalette=palette.map(c=>c.map(v=>mix(v,-max(42,185-v*.55),inkContrast)));
    const pen=[mix(209,-174,inkContrast),mix(218,-169,inkContrast),mix(227,-140,inkContrast)];
    if(smooth)beginSurface(copies.some(pair=>pair[1]*fillWeight<.999));

    const glowScale=thickness*min(1.4,unit);
    for(const [z,opacity] of copies){
      if(opacity<.01)continue;
      project(z);
      const foreground=opacity>.4;
      const pigment=opacity*fillWeight>=.999?1:opacity*fillWeight;
      const mesh=opacity*laser;
      const widthFactor=min(.55,.03+.15*(unit-1)+.22*ink+.08*laser);
      // Central differences share normals at adjacent vertices. Use only
      // one side at a cut to avoid borrowing light from a separate object.
      if(pigment>.003)for(let j=0;j<M;j++){
        const v=(j+.5)/M,hit=hits[j],wave=sin(v*6-t*.36),pulse=cos(31*v+.63*t);
        const tint=16+10*wave+5*sin(v*13+f*.5),row=j*stride;
        const up=j&&!cuts[j]?3*stride:0,down=j+1<M&&!cuts[j+1]?3*stride:0;
        for(let i=0;i<=N;i++){
          const p=row+i;
          if(!depth[p])continue;
          const o=p*3,a=i?o-3:o,b=i<N?o+3:o,c=o-up,d=o+down;
          const ax=points[b]-points[a],ay=points[b+1]-points[a+1],az=points[b+2]-points[a+2];
          const bx=points[d]-points[c],by=points[d+1]-points[c+1],bz=points[d+2]-points[c+2];
          const angle=tau*i/N,luster=.5+.5*cos(angle*3+.43*f+v*5);
          const hue=16+8*sin(3*angle-2*v+t*.49)+7*wave+3*cos(11*v-f*.42);
          const shade=min(32,max(0,.26*tint+.74*hue));
          const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
          const inv=1/Math.sqrt(.0000000001+nx*nx+ny*ny+nz*nz);
          const facing=abs((nx*m[2]+ny*m[5]+nz*m[8])*inv);
          const sun=abs((.53*nx+.81*ny+.24*nz)*inv);
          const spec=clamp(sun)**9;
          const ridge=points[o+1],crest=clamp((ridge+.57)*4.7)*seaForm;
          const snow=peaks*ease(clamp((ridge-.37)*2.7));
          const glint=clamp(.16+.28*(1-facing)+.46*sun+.12*spec+.13*hit);
          const flow=.5+.5*sin(6*angle+v*12-f*1.27+.74*pulse+1.5*sin(3*angle-7*v+t));
          const firelight=.55*flow+.25*luster+.20*(1-facing);
          const folded=.5+.5*sin(12*v+t*.56+angle+.68*pulse);
          const seaHue=clamp(.15+.42*sun+.13*folded+.19*crest-.14*(1-v));
          const rock=clamp(.085+.34*sun+.19*max(0,ridge)+.15*spec+.37*snow);
          const level=clamp((.24*glint+.45*folded+.31*shade/32)*silk+
            (.68*glint+.32*spec)*chrome+(.14+.85*firelight)*fire+.17*ink);
          const base=mix(level,seaHue,seaForm*(silk+chrome));
          const tone=32*clamp(mix(base,rock,peaks*(silk+chrome)));
          const lo=floor(tone),low=palette[lo],high=palette[min(32,lo+1)];
          const pearl=clamp(.66*spec*chrome+.64*crest*crest+.53*snow+fire*.31*flow**9);
          const density=pigment;
          const glow=(.19*silk*(1-facing)+.38*fire*flow**4+.48*hit)*(1-day);
          const brightness=.64+.32*sun+.13*spec+.12*air;
          const power=density*(mix(.91+.17*folded,brightness,chrome+peaks*silk)+glow);
          const haze=peaks*day*ease(clamp((depth[p]-2.6)/8))*.55;
          for(let channel=0;channel<3;channel++){
            const color=mix(low[channel],high[channel],tone-lo);
            const value=mix(color,white[channel],pearl);
            const lit=mix(value,day>0.5?28+channel*8:222,ink);
            rgba[4*p+channel]=mix(lit*power,(166+channel*12)*density,haze);
          }
          rgba[4*p+3]=1/depth[p];
        }
      }
      // Resolve the entire surface before adding strokes. Ink follows
      // the visible contours instead of drawing lines through the back.
      if(pigment>.003)for(let j=1;j<M;j++){
        if(cuts[j])continue;
        const row=j*stride;
        for(let i=1;i<=N;i++){
          const p=row+i,q=p-stride;
          if(connected(p,p-1)&&connected(q,q-1)&&connected(p,q)&&connected(p-1,q-1)){
            triangle(p-1,p,q,chrome,1-pigment);
            triangle(p-1,q,q-1,chrome,1-pigment);
          }
        }
      }
      if(smooth&&z===copies.at(-1)[0])softenEdges();
      function occluded(p){
        const x=Math.round(X[p]),y=Math.round(Y[p]);
        return x>=0&&x<W&&y>=0&&y<H&&zBuffer[y*W+x]*depth[p]>1.018;
      }
      const accentBase=ink+laser;
      if(accentBase>.01)for(let j=0;j<M;j++){
        const v=(j+.5)/M,hit=hits[j],row=j*stride;
        const wave=sin(v*6-t*.36),tint=16+10*wave+5*sin(v*13+f*.5);
        const exposure=norm*opacity*(.56+.23*sin(18*v+f)+.62*hit);
        for(let i=1;i<=N;i++){
          const p=row+i,q=p-stride;
          if(!connected(p,p-1)||(ink>.01&&occluded(p)))continue;
          const angle=tau*i/N;
          const luster=.5+.5*cos(angle*3+.43*f+v*5);
          const hue=16+8*sin(3*angle-2*v+t*.49)+7*wave+3*cos(11*v-f*.42);
          const shade=min(32,max(0,Math.round(.26*tint+.74*hue)));
          const wash=.5+.5*sin(5*angle+v*11+.41*t);
          const accent=accentBase+ink*(-.94+.77*wash**3);
          if(accent>.01)thread(X[p-1],Y[p-1],X[p],Y[p],ink>.55?pen:strokePalette[shade],
            exposure*accent*(.65+.56*luster),widthFactor);
          if(mesh>.02&&j&&!cuts[j]&&i%3===0&&connected(p,q)){
            thread(X[p],Y[p],X[q],Y[q],strokePalette[shade],mesh*(.15+.44*luster),widthFactor*.42);
          }
        }
      }
      if(splats>.001)splatCloud(splats*opacity,foreground?(detail?(compact?2800:4100):2100):670,N,M,hits);
      const particleGain=1-cloud*(1-max(.13,min(1,H*H/490000)));
      const total=foreground?floor(sparks*(.32-.268*splats+.58*fire+.46*laser+.12*silk)+cloud*5100):min(700,sparks);
      for(let i=0;i<total;i++){
        const [a,v,k,r]=dust[i];
        const u=fract(a+f*(.024+.012*k)),j=floor(v*M);
        const p=j*stride+floor(u*N);
        if(!connected(p,p+1))continue;
        if(smooth&&fillWeight>.25&&occluded(p))continue;
        const blend=fract(u*N),spark=k**8;
        const spread=4+fire*15+cloud*24;
        const drift=spread*r*r*unit;
        const x=mix(X[p],X[p+1],blend)+drift*sin(a*482+t*.7);
        const y=mix(Y[p],Y[p+1],blend)+drift*cos(k*123+.41*f);
        const energy=.47+.46*air+.44*hits[j]+.19*cloud;
        if(foreground&&i<32&&day<.85){
          halo(x,y,min(42,(15+15*k)*glowScale),palette[7+(i%3)*9],.10*(1-day)*(1+fire*.28));
        }
        if(spark>.78&&i<2200)halo(x,y,min(12,unit*(2+r*6)),i%3===2?blue:white,(.26+energy*.46)*opacity);
        const light=opacity*particleGain*(.23+spark*1.55+cloud*1.14)*energy;
        const size=thickness*min(1.85,1.64/Math.sqrt(depth[p]));
        const dustColor=spark>.33?white:strokePalette[8+(i%25)];
        speck(x,y,dustColor,light*size);
        if(cloud>.04&&k>.43)halo(x,y,min(6,unit*(1.6+k*2.3)),dustColor,light*cloud*.61);
      }
    }
    g.putImageData(screen,0,0);
  };
}
