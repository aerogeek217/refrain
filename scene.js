// All landmarks use the same parameter space, animation clock and particle IDs.
// The GPU interpolates the surface in world space before projecting it.
function buildScene(canvas) {
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:true});
  if(!gl) throw Error('WebGL 2 is unavailable. Open this file in a desktop browser with graphics acceleration enabled.');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  if(debug&&/swiftshader|llvmpipe|software rasterizer|basic render driver/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))){
    throw Error('Software WebGL detected');
  }
  const common=`#version 300 es
  precision highp float;
  precision highp int;
  uniform vec4 view;       // aspect, vertical center, scale, pixel ratio
  uniform vec4 sound;      // bass, body, air, age of last kick
  uniform vec4 motion;     // integrated time, integrated flow, steering x/y
  uniform vec2 map;
  uniform vec3 eye;
  uniform mat3 camera;
  uniform mat4 headset,projection;
  uniform int stereo;
  uniform vec2 repeatZ;
  uniform vec3 colors[5];
  const float TAU=6.28318530718;
  float sat(float x){return clamp(x,0.,1.);}
  float sq(float x){return x*x;}
  float pick(float k,float x){return 1.-smoothstep(0.,1.,abs(k-x));}
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
  vec3 palette(float t){
    t=sat(t)*3.999;
    int i=int(t);return mix(colors[i],colors[i+1],fract(t));
  }
  `;
  const quad=common+`
  out vec2 coord;
  void main(){
    coord=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(coord*2.-1.,0.,1.);
  }`;
  const background=common+`
  uniform sampler2D landscape;
  uniform float nightWeight,skyOpacity;
  in vec2 coord;
  out vec4 frag;
  void main(){
    if(skyOpacity==0.){frag=vec4(0.,0.,0.,1.);return;}
    float t=motion.x;
    vec2 p=(coord-vec2(.5,view.y))*vec2(view.x,1.)*2.;
    vec3 ray=normalize(vec3(p/view.z,-1.));
    if(stereo==1){
      vec4 worldRay=inverse(projection)*vec4(coord*2.-1.,.5,1.);
      ray=transpose(mat3(headset))*normalize(worldRay.xyz);
    }
    vec3 starDir=transpose(camera)*ray;
    vec2 sky=vec2(atan(starDir.x,-starDir.z),asin(starDir.y))*2.1;
    vec2 q=rot(-.42)*sky*2.+vec2(.024*t,0.);
    float n=noise(q)+.46*noise(q*2.5)+.24*noise(q*5.1)+.14*noise(q*13.);
    float mist=pow(sat(n*.73),3.)*exp(-abs(q.y+.48*sin(q.x))*1.65);
    vec3 field=mix(colors[1],colors[3],.5+.5*sin(1.9*sky.x+n));
    vec3 col=vec3(.004,.005,.013)+field*(.098*mist+.026*exp(-2.*dot(p,p)));
    for(int i=0;i<3;i++){
      float s=float(i);
      vec2 grid=sky*(24.+s*25.)+eye.xy*.45*s;
      vec2 cell=floor(grid),f=fract(grid)-.5;
      float key=hash(cell+5.);
      f+=.82*(vec2(hash(cell+2.),hash(cell+8.))-.5);
      float r=length(f),amp=smoothstep(.82+.035*s,1.,key);
      float flicker=.6+.34*sin(key*443.+t*(1.+s))+.55*sound.z;
      float v=amp*flicker*(exp(-r*r*530.)+.05*exp(-r*r*38.));
      col+=mix(field,vec3(1.),key*.55)*v*(.4+.38*s);
    }
    if(nightWeight<.998){
      // The distant panorama is attached to the world, never the viewer.
      vec2 uv=vec2(.5)+sky*vec2(1.,-1.7777778)/(2.1*2.094395);
      vec3 painting=texture(landscape,uv).rgb;
      float edge=smoothstep(.34,.74,abs(uv.y-.5));
      col=col*nightWeight+painting*mix(.76,.16,edge);
    }
    frag=vec4(col*skyOpacity,1.);
  }`;
  const vertex=common+atlasShader+`
  uniform vec2 mesh;
  uniform int cloud;
  out vec3 world;
  out vec2 uv;
  out vec4 info;
  out vec3 spark;
  flat out float seam;
  void main(){
    float id=float(gl_VertexID);
    vec2 key=vec2(mod(id,513.),floor(id/513.));
    float r0=hash(key+13.),r1=hash(key+17.),r2=hash(key+83.);
    vec2 st=vec2(mod(id,mesh.x+1.),floor(id/(mesh.x+1.)))/mesh;
    float t=motion.x,f=motion.y,x=map.x,y=map.y;
    float powder=pick(0.,y),silk=pick(1.,y),glass=pick(2.,y),wire=pick(3.,y),fire=pick(4.,y),ink=pick(5.,y);
    float low=sound.x,mel=sound.y,air=sound.z;
    if(cloud==1){
      st=vec2(fract(r0+f*(.024+.012*r2)),r1);
    }
    uv=st;
    float u=st.x,v=st.y,a=TAU*u,w=2.*v-1.;
    float h=sin(6.*a+8.*w+.96*t)*.6+sin(13.*a-14.*v-f*1.52)*.4;
    float beat=exp(-sq((v-sound.w*.88)*13.))*exp(-sound.w*1.46);
    float warp=.024*h+.014*sin(12.*a+5.*w-t)+beat*.054;
    warp*=(.5+low+2.6*fire+.65*ink-.48*wire)*(.62+.74*mood.x);
    float width=1.+.085*low;
    float b=3.3*(2.*u-1.);
    vec3 P=vec3(0.);
    if(x<1.){
      float z=1.62-6.4*v;
      float ridge=sin(b*2.6+z*2.+.64*f)+.43*sin(5.2*b-3.3*z-.73*t)+.23*cos(b*9.+1.3*f);
      float height=-.43+.21*z+.115*ridge*width+(.31+.27*low)*sin(1.6*b-z*1.25+t*.41)+warp;
      height+=.23*abs(b)+.12*mel*cos(z*6.-f);
      P+=pick(0.,x)*vec3(b,height,z);
    }
    if(x>0.&&x<2.){
      float dx=b+.34*sin(2.3*w+t*.43)+.18*cos(b*2.+t*.3);
      float arch=.4*sin(1.44*b+.63*t+w)+.28*sin(3.12*b-w*.93-t*.5);
      float rise=.57*w*width+.19*sin(b*3.+1.8*w+.63*f)+warp;
      P+=pick(1.,x)*vec3(dx,rise+arch,.59*cos(2.2*b+1.5*w+t*.54)+.23*sin(w*5.+t));
    }
    if(x>1.&&x<3.){
      float angle=2.2*b+TAU*v+.52*f+.26*sin(b*2.+t);
      float radius=(.48+.23*cos(3.*TAU*v)+.082*sin(b*3.-t)+warp)*width;
      vec2 yz=radius*vec2(cos(angle),sin(angle));
      P+=pick(2.,x)*vec3(b,yz.x+.19*sin(b*1.1-t*.42),1.43*yz.y);
    }
    if(x>2.&&x<4.){
      float m=v*TAU,tube=.13+.047*cos(5.*m+3.*a)+warp*.73;
      float radius=(.64+.265*cos(3.*a+.28*t)+tube*cos(m+2.*a))*width;
      float angle=2.*a+.18*t;
      vec3 knot=vec3(radius*cos(angle),radius*sin(angle),.62*sin(3.*a+.28*t)+tube*sin(m+2.*a));
      knot.yz=rot(.36*sin(.32*t))*knot.yz;
      knot.xz=rot(.42*cos(.23*t))*knot.xz;
      P+=pick(3.,x)*knot;
    }
    if(x>3.&&x<5.){
      float blade=cos(11.*a+v*4.+.66*t+.48*sin(3.*a-t*.44));
      float flute=cos(22.*a-3.*v+.8*f);
      float angle=a+.12*t+.34*sin(3.4*v-f*.36)+.059*blade;
      float r=.186+.119*low+v*(.785+.142*blade+.069*flute+.07*sin(6.*a+.5*t))+warp*(.3+v);
      float z=.32*blade*sin(v*3.14)+.28*flute*v+.29*sin(v*11.-.57*f)+beat*.38;
      P+=pick(4.,x)*vec3(r*cos(angle),r*sin(angle),z);
    }
    if(x>4.){
      float depth=15.6*v*v;
      float angle=a+2.2*v+.2*t+.19*sin(5.*a+v*8.+t*.5);
      float radius=.81+.073*cos(7.*a+v*6.+t*.41)+.085*sin(depth*1.9+f*2.)+warp+.13*low;
      vec2 turn=vec2(sin(v*7.+t*.5),cos(v*9.-.43*t));
      P+=pick(5.,x)*vec3(radius*vec2(cos(angle),sin(angle))+turn*v*.72,2.12-depth);
    }
    float origin=mix(1.-step(.5,realm.x),1.-step(.5,realm.y),realm.z);
    P*=origin;seam=0.;
    for(int term=0;term<termCount;term++){
      cut=0.;
      P+=terms[term].y*form(int(terms[term].x),u,v,warp);
      seam+=terms[term].y*cut;
    }
    P+=.027*(1.-mood.y)*sin(P.yzx*5.+t);
    if(cloud==1){
      float spread=(.038+powder*.17+fire*.061)*pow(r2,2.);
      P+=spread*vec3(hash(key+2.)-.5,hash(key+3.)-.5,hash(key+19.)-.5)*2.;
    }
    P.xy*=(1.+low*.035)*(1.-origin*(.19*pick(4.,x)+.054*pick(3.,x)));
    P.z+=repeatZ.x;
    vec3 cp=camera*(P-eye);
    float focus=max(.04,-cp.z*.367);
    if(stereo==1){
      vec4 realEye=headset*vec4(cp*1.8,1.);
      gl_Position=projection*realEye;
      cp=realEye.xyz/1.8;
    }else{
      gl_Position=vec4(cp.xy*view.z/vec2(view.x,1.)+vec2(0.,view.y*2.-1.)*(-cp.z),-cp.z-.11,-cp.z);
    }
    world=cp+vec3(0.,0.,2.725);
    float fade=(.46+.54*smoothstep(-5.8,-1.,cp.z))*smoothstep(-19.,-7.,cp.z)*smoothstep(.07,.52,-cp.z)*repeatZ.y;
    info=vec4(h,beat,fade,warp);
    float chance=pow(hash(key+38.),12.);
    float hue=.48+.22*cos(3.*a+f*.38)+.28*sin(5.*v+t*.32)+.11*h;
    spark=mix(palette(hue),vec3(1.),.76*chance)*(.48+.6*air+.48*beat)*fade;
    spark*=.15+.98*powder+.32*fire+.18*silk;
    spark*=.36+chance*3.4;
    gl_PointSize=clamp(view.w*(1.12+chance*(2.05+air*2.9))/sqrt(focus),1.,12.);
  }`;
  const surface=common+`
  in vec3 world;
  in vec2 uv;
  in vec4 info;
  flat in float seam;
  out vec4 frag;
  float lines(float p,float width){
    float d=abs(fract(p+.5)-.5);
    float px=max(fwidth(p),.0002);
    return (1.-smoothstep(width*.42,width+px*.78,d))*min(1.,width*1.9/px);
  }
  void main(){
    float y=map.y,t=motion.x,f=motion.y;
    float u=uv.x,v=uv.y,a=u*TAU;
    float h=info.x,hit=info.y,fade=info.z;
    float low=sound.x,mid=sound.y,hi=sound.z;
    float moving=v+pick(5.,map.x)*.064*f;
    float ridge=.49+.27*cos(a*3.+v*4.-f*.43)+.17*sin(2.*a-.36*t)+.22*sin(7.*v+.65*t);
    float hue=ridge+.076*h+.06*low;
    vec3 col=vec3(0.);
    vec3 base=palette(hue);
    float pulse=.36+.64*pow(.5+.5*cos(3.*a-1.46*f+v*5.),2.);
    float edge=1.-smoothstep(.0,.023,min(v,1.-v));
    if(y<1.)col+=pick(0.,y)*base*(.024+.042*pulse+hit*.14);
    if(y>0.&&y<2.){
      float fiber=moving*155.+1.4*sin(a*4.+v*11.+t*.54)+.42*h;
      float line=lines(fiber,.083),thread=lines(fiber/7.,.043);
      float folds=pow(.5+.5*cos(v*31.+2.2*h+2.*a+t*.55),3.);
      vec3 weave=mix(base,palette(hue+.19),.5*folds+thread*.32);
      col+=pick(1.,y)*weave*(.038+.145*line+thread*.31+folds*(.18+.53*line)+.12*edge+hit*.42)*(.52+pulse);
    }
    if(y>1.&&y<3.){
      vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
      vec2 cell=vec2(u*72.,v*24.);
      vec2 tile=floor(cell)+step(1.,fract(cell.x)+fract(cell.y))*.5;
      normal=normalize(normal+.38*vec3(hash(tile+3.)-.5,hash(tile+5.)-.5,hash(tile)-.5));
      vec3 reflected=reflect(normalize(world-vec3(0,0,2.72)),normal);
      float shine=.5+.5*cos(6.*reflected.x+3.*reflected.y+.44*t);
      float rim=pow(1.-abs(normal.z),3.);
      vec3 coat=palette(.51+.33*reflected.y+.18*shine);
      float spec=pow(shine,31.)*(.25+.75*sq(reflected.y));
      col+=pick(2.,y)*(coat*(.05+.26*shine*shine+.43*rim+hit*.36)+spec*vec3(.74,.82,.9));
    }
    if(y>2.&&y<4.){
      float crossline=lines(u*60.-.42*f,.016);
      float rail=lines(moving*25.,.026);
      float chase=pow(.5+.5*cos(a*7.-3.1*f+v*7.),14.);
      float point=pow(.5+.5*cos(a*60.-TAU*.42*f),12.)*lines(25.*moving,.09);
      col+=pick(3.,y)*(base*(.011+.32*crossline+.94*rail+.18*hit)*(pulse+.42)+palette(1.-hue)*rail*chase+point*(.33+.8*hi));
    }
    if(y>3.&&y<5.){
      vec2 p=vec2(u*13.+t*.125,moving*6.-f*.22);
      float n=noise(p+1.5*h)+.46*noise(p*2.8+h)+.19*noise(p*7.6);
      float flame=sat(.5+.5*sin(8.5*n+3.*v+h+t*.57));
      float vein=pow(flame,12.);
      float wave=pow(.5+.5*sin(10.*a+v*8.-1.3*f+1.4*h),3.);
      vec3 heat=palette(.17+.57*hue+.24*flame+.14*wave);
      col+=pick(4.,y)*(heat*(.061+flame*.095+vein*.42+edge*.32+hit*.51+wave*.25)*(.46+pulse)+.36*vein*wave);
    }
    if(y>4.){
      float swirls=sin(a*4.+v*11.+t*.41)+.46*sin(9.*a-v*21.+h-.25*f)+.42*h;
      float ink=lines(swirls*3.6+moving*8.,.034);
      float paper=pow(.5+.5*sin(swirls*4.1+v*19.),10.);
      col+=pick(5.,y)*palette(.45+.4*paper+.2*ink)*(.01+.31*ink+.65*paper+.17*hit);
    }
    float light=.66+.27*mid+.38*pow(.5+.5*cos(a*2.+moving*15.-f),3.);
    frag=vec4(col*fade*light*(1.-smoothstep(.0,.42,seam)),1.);
  }`;
  const stars=common+`
  in vec3 spark;
  out vec4 frag;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    frag=vec4(spark*exp(-dot(p,p)*3.6),1.);
  }`;
  // Close motes are in the same coordinate system as the forms. Camera
  // translation moves them faster than the sky, even between landmarks.
  const motes=common+`
  uniform float skyOpacity;
  out vec3 spark;
  void main(){
    float i=float(gl_VertexID);
    vec2 seed=vec2(mod(i,91.),floor(i/91.));
    vec3 tile=vec3(12.,12.,6.);
    vec3 q=vec3(hash(seed+3.),hash(seed+5.),hash(seed+12.))*tile;
    float tint=hash(seed+15.);
    q.xy+=.18*vec2(sin(i+motion.x*.41),cos(i+motion.x*.34));
    q.z+=motion.y*(.024+.048*tint);
    vec3 offset=mod(q-eye+.5*tile,tile)-.5*tile;
    vec3 cp=camera*offset;
    float distanceToEye=length(cp);
    float a=smoothstep(.25,.86,distanceToEye)*(1.-smoothstep(.64,1.,max(abs(offset.z)/3.,max(abs(offset.x),abs(offset.y))/6.)));
    if(stereo==1)gl_Position=projection*headset*vec4(cp*1.8,1.);
    else gl_Position=vec4(cp.xy*view.z/vec2(view.x,1.)+vec2(0.,view.y*2.-1.)*(-cp.z),-cp.z-.11,-cp.z);
    gl_PointSize=clamp((1.7+3.2*tint)*view.w/max(.3,distanceToEye),1.,11.);
    spark=skyOpacity*mix(palette(tint),vec3(1.),.26)*a*(.56+.75*sound.z)*(.28+.72*tint);
  }`;
  const post=common+`
  in vec2 coord;
  uniform sampler2D renderTex;
  out vec4 frag;
  void main(){
    vec3 col=textureLod(renderTex,coord,0.).rgb;
    vec3 glow=textureLod(renderTex,coord,2.3).rgb*.29+textureLod(renderTex,coord,4.).rgb*.24+textureLod(renderTex,coord,5.4).rgb*.21;
    col+=glow*(.95+sound.x*.22);
    float edge=length((coord-.5)*vec2(1.,1.12));
    col*=1.-.43*smoothstep(.32,.77,edge);
    col=pow(1.-exp(-col*1.45),vec3(.91));
    frag=vec4(col,1.);
  }`;
  function compile(kind,src){
    const s=gl.createShader(kind);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(v,f){
    const p=gl.createProgram();
    gl.attachShader(p,compile(gl.VERTEX_SHADER,v));
    gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const out={p};
    for(const n of ['view','motion','sound','map','mesh','cloud','colors[0]','realm','mood','voice[0]','camera','eye','repeatZ','stereo','projection','headset','skyOpacity','curve','termCount','terms[0]'])
      out[n]=gl.getUniformLocation(p,n);
    return out;
  }
  // A texture is uploaded only when the Follow music drawing changes. Both
  // eyes project the same local-space panel. The reticle can move every frame.
  let hud,menuTex,lastMenu,version;
  function overlay({view,menu}){
    if(!hud){
      hud=program(`#version 300 es
        uniform mat4 projection, headset, model;
        out vec2 uv;
        void main(){
          uv=vec2(gl_VertexID & 1,gl_VertexID >> 1);
          gl_Position=projection*headset*model*vec4(uv.x-.5,.5-uv.y,0.,1.);
        }`,`#version 300 es
        precision highp float;
        in vec2 uv;
        uniform sampler2D panel;
        uniform vec2 pointer;
        uniform float panelOpacity;
        out vec4 frag;
        void main(){
          frag=texture(panel,uv);
          float d=length((uv-pointer)*vec2(textureSize(panel,0)));
          vec4 mark=mix(vec4(1.),vec4(.04,.04,.09,1.),smoothstep(5.,7.,d));
          frag=mix(frag,mark,1.-smoothstep(8.,10.,d));
          frag.a*=panelOpacity;
        }`);
      hud.model=gl.getUniformLocation(hud.p,'model');
      hud.pointer=gl.getUniformLocation(hud.p,'pointer');
      hud.opacity=gl.getUniformLocation(hud.p,'panelOpacity');
      menuTex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,menuTex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D,menuTex);
    if(lastMenu!==menu||menu.version!==version){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,menu.canvas);
      lastMenu=menu;version=menu.version;
    }
    gl.useProgram(hud.p);
    gl.uniformMatrix4fv(hud.projection,false,view.projectionMatrix);
    gl.uniformMatrix4fv(hud.headset,false,view.transform.inverse.matrix);
    gl.uniformMatrix4fv(hud.model,false,menu.model);
    gl.uniform2fv(hud.pointer,menu.pointer);
    gl.uniform1f(hud.opacity,menu.opacity);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.BLEND);
  }
  const sky=program(quad,background),sheets=program(vertex,surface),dust=program(vertex,stars),particles=program(motes,stars),finish=program(quad,post);
  const panorama=gl.createTexture(),paintSky=createBackdrop();
  const nightWeight=gl.getUniformLocation(sky.p,'nightWeight');
  gl.bindTexture(gl.TEXTURE_2D,panorama);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  let backdrop,backgroundTime=-Infinity;
  function paintPanorama(state){
    const night=state.sky?.[0]??1;
    gl.uniform1f(nightWeight,night);
    gl.uniform1f(sky.skyOpacity,state.skyOpacity??1);
    gl.bindTexture(gl.TEXTURE_2D,panorama);
    if(night>=.998||state.skyOpacity===0){backgroundTime=-Infinity;return}
    if(!backdrop){
      const c=document.createElement('canvas');c.width=1280;c.height=720;
      backdrop=c.getContext('2d',{alpha:false,willReadFrequently:true});
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    // Use the shared XR frame timestamp. A slow upload must never change
    // the texture between the left and right eye of the same frame.
    const now=state.frameTime??performance.now();
    if(now>=backgroundTime&&now-backgroundTime<65)return;
    backgroundTime=now;
    paintSky(backdrop,{...state,lift:0},1280,720);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,backdrop.canvas);
  }
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,1024,1,0,gl.RGBA,gl.FLOAT,lorenzCurve());
  gl.activeTexture(gl.TEXTURE0);
  const nx=396,ny=108,indices=new Uint32Array(nx*ny*6);
  let pos=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=j*(nx+1)+i;
    indices.set([k,k+1,k+nx+1,k+nx+1,k+1,k+nx+2],pos);
    pos+=6;
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const fbo=gl.createFramebuffer(),tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  let w=0,h=0;
  const terms=new Float32Array(8);
  function draw(state,xr=null){
    const [width,height]=state.pixels||[canvas.width,canvas.height];
    if(!xr&&(!width||!height))return;
    if(!xr&&(width!==w||height!==h)){
      canvas.width=w=width;canvas.height=h=height;
      gl.viewport(0,0,w,h);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot create the display buffer.');
    }
    const rig=state.rig,aspect=xr?xr.viewport.width/xr.viewport.height:w/h;
    let termCount=0;
    const anchor=Math.floor(state.x),u=state.x-anchor,s=u*u*(3-2*u);
    for(let i=0;i<2;i++){
      const realm=state.realm[i],amount=i?state.realm[2]:1-state.realm[2];
      if(!realm||amount===0)continue;
      for(let n=0;n<2;n++){
        const k=amount*(n?s:1-s);
        if(k<.00001)continue;
        terms[2*termCount]=6*(realm-1)+anchor+n;
        terms[2*termCount+1]=k;
        termCount++;
      }
    }
    function use(p,z=0,opacity=1){
      gl.useProgram(p.p);
      gl.uniform4f(p.view,aspect,xr?.5:.5+state.lift*.5,Math.min(2.29-state.lift*1.94,aspect*2.15),Math.max(1,(xr?xr.viewport.height:h)/920));
      gl.uniform3fv(p.eye,rig.eye);
      gl.uniformMatrix3fv(p.camera,false,rig.matrix);
      gl.uniform2f(p.repeatZ,z,opacity);
      gl.uniform1i(p.stereo,xr?1:0);
      if(xr){
        gl.uniformMatrix4fv(p.projection,false,xr.view.projectionMatrix);
        gl.uniformMatrix4fv(p.headset,false,xr.view.transform.inverse.matrix);
      }
      gl.uniform1i(p.curve,1);
      gl.uniform3fv(p.realm,state.realm);
      gl.uniform1i(p.termCount,termCount);
      gl.uniform2fv(p['terms[0]'],terms);
      gl.uniform2fv(p.mood,state.mood);
      gl.uniform1fv(p['voice[0]'],state.voice);
      gl.uniform4fv(p.sound,state.audio);
      gl.uniform4fv(p.motion,state.motion);
      gl.uniform2f(p.map,state.x,state.y);
      gl.uniform3fv(p['colors[0]'],state.colors);
      gl.uniform2f(p.mesh,nx,ny);
      gl.uniform1i(p.cloud,p===dust?1:0);
    }
    if(xr){
      const v=xr.viewport;gl.bindFramebuffer(gl.FRAMEBUFFER,xr.framebuffer);
      gl.viewport(v.x,v.y,v.width,v.height);
    }else{
      gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    }
    gl.bindTexture(gl.TEXTURE_2D,null);
    use(sky);paintPanorama(state);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(const [z,opacity] of rig.copies){
      use(sheets,z,opacity);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
      use(dust,z,opacity);gl.drawArrays(gl.POINTS,0,xr?62000:Math.min(176000,Math.max(56000,Math.floor(w*h*.074))));
    }
    if(state.skyOpacity!==0){
      use(particles);gl.uniform1f(particles.skyOpacity,state.skyOpacity??1);
      gl.drawArrays(gl.POINTS,0,2850);
    }
    gl.disable(gl.BLEND);
    if(xr){
      if(xr.menu)overlay(xr);
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
    use(finish);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  draw.gl=gl;
  return draw;
}
