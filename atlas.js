// Six nearby forms per realm. Each one maps the same two surface coordinates
// and particle identities into space, including during a change of realm.
const atlas=[
  ['Origin','Tide','Veil','Helix','Knot','Iris','Vortex'],
  ['Cosmic','Eclipse','Disk','Binary','Nebula','Pulsar','Galaxy'],
  ['Psychedelic','Mandala','Nave','Prism','Möbius','Echo','Lotus'],
  ['Organic','Reef','Jelly','Spore','Flock','Forest','Bloom'],
  ['Architecture','City','Crystal','Temple','Transit','Citadel','Bridges'],
  ['Atmosphere','Lagoon','Aurora','Islands','Cirrus','Skyfall','Mirage'],
  ['Mathematics','Lorenz','Clifford','Tesseract','Fractal','Shell','Klein'],
  ['Abyss','Breaker','Vents','Kelp','Leviathan','Anemone','Whirlpool'],
  ['Highlands','Summits','Caldera','Glacier','Needles','Canyon','Fault'],
  ['Silicon','Traces','Memory','Bus','Core','Nodes','Socket'],
  ['Quantum','Slits','Orbital','Twins','Phases','Spin','Tunneling'],
  ['Clockwork','Cogs','Pistons','Turbine','Flywheel','Coils','Kraken']
];
function lorenzCurve(){
  const data=new Float32Array(4*1024);
  let x=.1,y=.2,z=12;
  for(let i=-400;i<1024;i++){
    for(let j=0;j<6;j++){
      const dt=.004;
      [x,y,z]=[x+10*(y-x)*dt,y+(x*(28-z)-y)*dt,z+(x*y-z*8/3)*dt];
    }
    if(i>=0)data.set([x/20,(z-25)/21,y/24,1],4*i);
  }
  return data;
}
const atlasShader=`
uniform highp sampler2D curve;
uniform vec3 realm;
uniform int termCount;
uniform vec2 terms[4];
uniform vec2 mood;
uniform float voice[12];
vec2 unit(float angle){return vec2(cos(angle),sin(angle));}
vec3 sphere(float a,float b){return vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));}
float squareRadius(float a){return 1./max(abs(sin(a)),abs(cos(a)));}
vec3 lorenz(float u){return texelFetch(curve,ivec2(int(clamp(u*1023.,0.,1023.)),0),0).xyz;}
// Independent bands use complete mesh rows. The rasterizer drops the join
// between each pair of objects instead of stretching a face across the gap.
float cut=0.;
vec2 splitBand(float v,float count){
  float z=min(v,.999999)*count,b=floor(z);
  float rows=108./count;
  float row=floor(z*rows+.001)-b*rows;
  if(row<.5&&b>0.)cut=1.;
  return vec2(b,sat(fract(z)*rows/(rows-1.)));
}
vec3 form(int n,float u,float v,float w){
  float a=u*TAU,t=motion.x,f=motion.y,lo=sound.x,hi=sound.z;
  float b=v*TAU,x=(u-.5)*2.,y=v*2.-1.;
  float radial=.55+.4*v;
  float pulse=.06*lo;
  if(n==0){ // warped photon ring
    float r=.30+1.45*v*v+pulse+.025*sin(a*4.+f);
    float z=sin(a)*r;
    return vec3(cos(a)*r,.20*z+sin(a)*.37*exp(-v*6.)+.18*exp(-sq(cos(a)*2.))*sin(a)+w,z);
  }
  if(n==1){
    float angle=a+v*4.+t*.3;
    vec3 disk=vec3(unit(angle)*(.18+v*1.48+pulse),w+.12*cos(a*3.+v*8.+t));
    disk.yz=rot(1.19)*disk.yz;disk.xy=rot(-.32)*disk.xy;return disk;
  }
  if(n==2){
    vec2 band=splitBand(v,2.);float s=band.x*2.-1.;
    vec3 p=sphere(a,(band.y-.5)*3.14159)*(.33+pulse+.03*sin(a*5.+t)+w);
    p.x+=s*(.66+.06*sin(t));p.xz=rot(.37*t)*p.xz;p.xy=rot(.4)*p.xy;return p;
  }
  if(n==3){
    vec3 gas=sphere(a,y*1.57);
    float n1=noise(gas.xy*2.+gas.z+vec2(.09*t,.15*f));
    gas*=.38+1.2*n1+3.*w+pulse;gas.x*=1.54;
    gas.xz=rot(.55*gas.y+t*.12)*gas.xz;return gas;
  }
  if(n==4){
    float r=.09+.27*exp(-y*y*35.)+.2*y*y+abs(w)+pulse;
    vec3 jet=vec3(r*cos(a+7.*v),y*1.6,r*sin(a+7.*v));
    jet.xy=rot(.51+.19*cos(t))*jet.xy;return jet;
  }
  if(n==5){
    vec2 band=splitBand(v,6.);float r=.08+u*1.53;
    vec3 arm=vec3(unit(5.4*u+band.x*TAU/6.+.75*band.y+.21*t)*r,w+.13*sin(b));
    arm.yz=rot(.9)*arm.yz;arm.xy=rot(.32)*arm.xy;return arm;
  }
  if(n==6){
    float p=cos(a*14.+t*.44);
    float r=.24+.63*v+.18*p+.048*cos(42.*a-5.*b)+pulse;
    return vec3(unit(a+.12*t)*r,.29*sin(3.*b+4.*p)+w);
  }
  if(n==7){
    vec2 arch=unit(a)*(.84+.11*cos(7.*a)+.045*cos(35.*a)+w+pulse);
    arch.y+=.58*max(0.,arch.y)-.12;
    return vec3(arch*(.91+.09*cos(v*82.+f)),1.96-12.*v);
  }
  if(n==8){
    vec2 band=splitBand(v,9.);float j=band.x;
    vec2 line=vec2(.73+.45*cos(a),.21*sin(a*3.+t))*mix(.2,1.3,band.y);
    return vec3(rot(j*TAU/9.+.27*sin(t))*line,.5*sin(3.*a+b+.6*t)+w);
  }
  if(n==9){
    float s=y*(.32+pulse);float m=1.5*a+.38*t;
    return vec3(unit(a)*(.79+s*cos(m)),s*sin(m)+.23*cos(3.*a)+w);
  }
  if(n==10){
    float d=v*5.+t*.25;
    return vec3(rot(d*.7)*unit(a)*squareRadius(a)*(.2+v+.06*cos(d*TAU)),.55*sin(d*TAU)+w);
  }
  if(n==11){
    vec2 band=splitBand(v,12.);float r=.07+band.y;
    vec2 petal=vec2(.14+r*(.57+.37*cos(a)),.235*r*sin(a));
    petal=rot(band.x*TAU/12.+t*.145)*petal;
    return vec3(petal,.49*sin(r*4.+t)+w+.12*cos(a)+pulse);
  }
  if(n==12){
    vec2 band=splitBand(v,18.);float k=band.x,q=band.y;
    float r=(.05+.1*cos(q*6.+2.*k)+.035*sin(6.*a+f))*(1.-.48*q);
    return vec3((k-8.5)*.19+cos(a)*r+.18*sin(t+q*3.+k)*q,q*(1.15+.54*sin(k*4.)+lo*.3)-.78,.49*sin(k*2.)+sin(a)*r);
  }
  if(n==13){
    float dome=min(1.,v*2.5),tail=max(0.,(v-.4)/.6);
    float r=(.67+pulse+.08*sin(t*2.))*sin(dome*1.84)*(1.-tail*.47);
    r+=tail*.16*cos(12.*a+f+tail*6.)+w;
    return vec3(r*cos(a)+tail*.22*sin(7.*tail+t),.2+.63*cos(dome*1.84)-tail*(1.06+.2*sin(a*8.+t)),r*sin(a));
  }
  if(n==14){
    vec3 p=sphere(a,y*1.57);
    p*=.67+.28*pow(abs(sin(9.*a)*cos(b*5.)),6.)+.12*cos(b*3.+t)+lo*.1+w;
    p.xz=rot(.25*t)*p.xz;return p;
  }
  if(n==15){
    vec2 band=splitBand(v,9.);float k=band.x,q=band.y;
    vec3 ray=vec3(.52*x*(1.-.58*q),.22*abs(x)*sin(f*2.+k+abs(x)*2.)+.025*w,q*.51-.23*abs(x));
    return ray+vec3((mod(k,3.)-1.)*1.18,.54*(floor(k/3.)-1.)+.12*cos(t+k),sin(k*7.+t*.67)*.68);
  }
  if(n==16){
    vec2 band=splitBand(v,12.);float j=band.x,q=band.y;
    float h=1.35+.58*sin(j*7.1)+pulse;
    float r=.032+.21*exp(-sq((q-.84)*10.))+.06*(1.-q);
    return vec3((j-5.5)*.32+.08*q*sin(.7*t+j)+r*cos(a),q*h-.84,.8*cos(j*11.)+r*sin(a));
  }
  if(n==17){
    float petals=sin(a*7.+v*4.);
    float r=(.25+.71*v)*(.83+.18*petals)+w;
    return vec3(unit(a+.45*v+.13*t)*r,.48*sin(v*6.+.65*t)+.43*petals*v);
  }
  if(n==18||n==19){
    vec2 band=splitBand(v,18.);float j=band.x,q=band.y;
    float r=.107*squareRadius(a);
    float h=.5+.74*hash(vec2(j,5.))+voice[int(mod(j,12.))]*.68;
    if(n==19){r*=1.1-1.07*pow(q,4.);h+=.32*sin(j*4.);}
    vec3 tower=vec3((j-8.5)*.209+r*cos(a),q*h-.84,r*sin(a)+.55*cos(j*3.5));
    if(n==19)tower.x+=q*.23*sin(j*8.);
    return tower;
  }
  if(n==20){
    vec2 band=splitBand(v,12.);float q=band.y;
    float r=.075+.064*pow(abs(2.*q-1.),6.)+.012*cos(12.*a);
    vec2 p=unit(band.x*TAU/12.+t*.1)*.97+r*unit(a);
    return vec3(p.x,q*1.37-.67,p.y);
  }
  if(n==21){
    return vec3(unit(a)*squareRadius(a)*(.75+.088*sin(14.*b+2.*f)+pulse),1.8-14.*v);
  }
  if(n==22){
    float r=.41+.68*(1.-v)+.09*floor(v*9.)/9.+.051*sign(cos(a*12.));
    return vec3(r*cos(a),-.87+floor(v*12.)*.14+.07*fract(v*12.)+.12*pow(v,5.)*cos(9.*a),r*sin(a));
  }
  if(n==23){
    vec2 band=splitBand(v,6.);float k=band.x;
    vec3 arch=vec3(x*2.,.78-1.25*x*x+.12*cos(b*6.)-.15*k,(k-2.5)*.61+.12*sin(b*6.));
    arch.xy=rot(.19*(k-2.5))*arch.xy;return arch;
  }
  if(n==24){
    vec2 band=splitBand(v,2.);
    if(band.x>0.)return sphere(a,3.14*(band.y-.5))*.67+vec3(-.73,.57,-1.8);
    float z=1.69-6.*band.y;
    return vec3(x*3.,-.41+.05*cos(z*7.+f)+.07*sin(x*8.+z*2.+t)+w,z);
  }
  if(n==25){
    vec2 band=splitBand(v,6.);float k=band.x;
    return vec3(3.2*x,.5*sin(x*4.+t*.3+.48*k)+.2*cos(9.*x+t+band.y)+.57*band.y-.34+w,.9-.64*k+.62*sin(5.*x+t*.54));
  }
  if(n==26){
    vec2 band=splitBand(v,9.);float k=band.x,q=band.y;
    float r=(.28+.16*sin(k*7.))*sin(q*2.6)*(.93+.08*sin(5.*a));
    return vec3((mod(k,3.)-1.)*1.15+r*cos(a),.59*(floor(k/3.)-1.)+.48*(q-.5)+.13*sin(t*.45+k)+w,.55*cos(k*10.)+r*sin(a));
  }
  if(n==27){
    return vec3(x*3.,(noise(vec2(x*4.+t*.06,v*2.))-.5)*1.48+.32*y+w*2.,1.1-3.6*v);
  }
  if(n==28){
    float rain=fract(u*4.+f*.24);
    return vec3(x*2.62+.18*sin(a*35.),(1.-2.*v)*1.25-.22*rain,.65*sin(a*23.)+.17*rain);
  }
  if(n==29){
    vec2 band=splitBand(v,2.);float q=band.y;
    return vec3(x*3.1,(2.*band.x-1.)*(.26+.26*cos(x*5.+.7*t)+.37*q+w),1.1-4.*q);
  }
  if(n==30){
    vec3 p=lorenz(u);p.xy+=unit(b)*(.014+pulse);p.xz=rot(.29*t)*p.xz;return p;
  }
  if(n==31){
    float r=.707,d=cos(.25*t),s=sin(.25*t);
    vec4 p=r*vec4(unit(a),unit(b));
    p.xw=rot(t*.27)*p.xw;p.yz=rot(.35*t)*p.yz;
    return p.xyz/(1.22-p.w*.81);
  }
  if(n==32){
    vec2 band=splitBand(v,12.);float k=band.x,q=band.y;
    vec4 p=vec4(unit(a)*squareRadius(a),mod(k,2.)*2.-1.,floor(mod(k,4.)/2.)*2.-1.);
    if(k>=4.)p=p.zyxw;if(k>=8.)p=p.xwzy;
    p.xy*=.96+.04*q;p.xw=rot(.31*t)*p.xw;p.yz=rot(.22*t)*p.yz;
    return p.xyz*.52/(1.2-.46*p.w);
  }
  if(n==33){
    vec3 p=vec3(0.);float r=.78;
    for(int j=0;j<5;j++){
      float q=floor(fract(u*pow(3.,float(j)))*3.)*TAU/3.;
      p+=r*vec3(unit(q+.32*t+.17*float(j)),sin(b+q));r*=.5;
    }
    return p+vec3(.07*unit(b),w);
  }
  if(n==34){
    float r=exp((u-1.)*2.6),k=.38*r;
    return vec3(unit(a*3.+.3*t)*(r+k*cos(b)),k*sin(b)+u-.5);
  }
  if(n==35){
    float radius=.66+.34*cos(a*.5)*sin(b)-.17*sin(a*.5)*sin(2.*b);
    return vec3(radius*cos(a),.47*sin(a*.5)*sin(b)+.31*cos(a*.5)*sin(2.*b),radius*sin(a));
  }
  if(n==36){ // inside a breaking wave
    float theta=v*5.37+.42*sin(2.*x+.7*t),r=.66+.36*v+.19*sin(x*4.+f)+w;
    return vec3(2.9*x,r*sin(theta)-.17+.18*x,r*cos(theta)-.8*x);
  }
  if(n==37){
    vec2 band=splitBand(v,12.);float j=band.x,q=band.y;
    float r=.09+.16*pow(q,3.)+.055*sin(9.*q+f+sin(j*6.));
    return vec3(.29*(j-5.5)+cos(a)*r+q*q*.22*sin(4.*q+f),q*(1.4+.5*sin(j*8.))-.87,.72*sin(j*4.)+r*sin(a));
  }
  if(n==38){
    vec2 band=splitBand(v,18.);float j=band.x,q=band.y;
    float leaf=sin(q*3.14)*.17*x;
    return vec3((j-8.5)*.18+leaf*cos(6.*q+j)+q*.28*cos(5.*q+.66*t+j*.36),
      -.98+q*(1.6+.48*cos(j*5.)),.7*sin(j*6.)+leaf*sin(6.*q+j));
  }
  if(n==39){
    float r=(.085+.37*exp(-sq((u-.32)*4.))+.17*pow(u,15.))*sqrt(max(0.,1.-pow(x,16.)));
    float fin=pow(abs(cos(b)),12.)*(exp(-sq((u-.45)*9.))+.65*pow(u,8.));
    vec3 p=vec3(x*1.76,r*sin(b)+.14*sin(a+t)+fin*.34,0.);
    p.z=(r+.85*fin)*cos(b)+.56*sin(a+.82*t);p.xy=rot(.15)*p.xy;return p;
  }
  if(n==40){
    vec2 band=splitBand(v,18.);float k=band.x,q=band.y;
    vec3 arm=vec3(.14+q*.91+.048*cos(a),.19*sin(7.*q+f+k)+.058*sin(a),.41*cos(4.*q+t+k));
    arm.xy=rot(k*TAU/18.+.27*sin(q*4.+t))*arm.xy;return arm;
  }
  if(n==41){
    float r=.16+1.7*v+.13*cos(a*5.+v*8.-t)+w;
    return vec3(unit(a+v*4.+t*.46)*r,-3.7*pow(1.-v,3.)+.32*cos(5.*a+f));
  }
  if(n>=42&&n<48){
    float z=1.65-6.7*v,xx=x*3.2;
    vec2 p=vec2(xx,z*.93+.24*f);
    float rock=0.,scale=.54;
    for(int oct=0;oct<5;oct++){
      rock+=scale*(1.-abs(noise(p)*2.-1.));
      p=rot(.71)*p*2.13;scale*=.54;
    }
    float ridge=rock*rock;
    float height=-.76+ridge*(1.3+pulse)+.12*cos(xx*4.+t)+.55*abs(x);
    if(n==43){
      float r=.13+1.8*v;
      return vec3(cos(a)*r,(ridge+.38)*exp(-sq((v-.4)*4.))-.68+lo*.1,r*sin(a));
    }
    if(n==44)height=-.7+.53*rock+.59*abs(sin(xx*4.5+rock*2.1))+.11*floor(6.*ridge);
    if(n==45)height=-.82+2.5*pow(rock,5.)+.23*voice[int(u*11.)];
    if(n==46)height=-.96+(ridge+.96)*smoothstep(.22,.64,abs(xx+.32*sin(z+t*.3)));
    if(n==47)height=-.52+floor(rock*6.)*.15+.36*sin(xx*2.+t)*sign(x);
    return vec3(xx,height+w*.6,z);
  }
  if(n==48||n==50){
    vec2 band=splitBand(v,18.);float k=band.x,q=band.y;
    float tap=clamp(8.*x+2.*sin(k*4.2),-1.,1.);
    float d=(k-8.5)*.086+q*.032;
    vec3 p=vec3(x*2.59,d+.19*tap,.23*cos(k*3.)+.12*voice[int(mod(k,12.))]);
    if(n==50)p.yz=rot(3.*x+.43*f)*p.yz;
    return p;
  }
  if(n==49){
    vec2 band=splitBand(v,18.);float k=band.x;
    vec3 p=vec3(unit(a)*squareRadius(a)*vec2(.56,.86),band.y*.061);
    p.x+=(k-8.5)*.157;p.z+=(k-8.5)*.183;
    p.xy=rot(.13*sin(2.*k+.55*t))*p.xy;return p;
  }
  if(n==51||n==53){
    float k=sin(10.*a+t*.27),r=.61+.17*y+.076*floor(3.*sin(4.*b+a))+.06*k;
    if(n==53)r=(.81+.04*sign(cos(24.*a))+.11*y)*squareRadius(a);
    vec3 p=vec3(unit(a)*r,.56*sin(3.*b+.5*t)+pulse);p.xz=rot(.42*cos(.28*t))*p.xz;
    return p;
  }
  if(n==52){
    vec2 band=splitBand(v,18.);float j=band.x;
    return sphere(a,(band.y-.5)*3.14)*(.085+.124*voice[int(mod(j,12.))])+vec3((mod(j,6.)-2.5)*.47,.48*(floor(j/6.)-1.),.39*sin(j+f*.5));
  }
  if(n==54){
    vec2 p=vec2(x*2.14,y*1.27);
    float s=sin(length(p-vec2(.51,0))*23.-2.*f)+sin(length(p+vec2(.51,0))*23.-2.*f);
    return vec3(p,s*(.145+pulse));
  }
  if(n==55){
    float m=sin(3.*a+t*.12)*cos(b*1.5);
    vec3 atom=sphere(a,y*1.57)*(.09+.98*abs(m)+w);
    atom.xz=rot(t*.27)*atom.xz;atom.xy=rot(-.36)*atom.xy;return atom;
  }
  if(n==56||n==57){
    vec2 band=splitBand(v,2.);float s=band.x*2.-1.,q=band.y;
    vec3 p=vec3(unit(a)*(.41+.35*q+.16*sin(5.*a+f*s)),.4*cos(3.*a+q*4.+s*t));
    if(n==56)p.x+=s*(.63+.27*cos(t*.59));else p.yz=rot(s*.7)*p.yz;
    p.xy=rot(t*.18)*p.xy;return p;
  }
  if(n==58){
    float r=.45+.29*cos(2.*b);
    vec3 p=vec3(x*1.87,r*unit(a*2.+b-.43*f));p.xy=rot(.58)*p.xy;return p;
  }
  if(n==59){
    float r=.32+.66*abs(sin(4.*b+f*.32))+w;
    return vec3(unit(a+.45*cos(5.*a))*r,1.9-8.*v);
  }
  if(n==60){
    vec2 band=splitBand(v,3.);float j=band.x,q=band.y;
    float r=.24+.23*q+.061*smoothstep(.04,.38,cos(16.*a))*smoothstep(.77,.92,q);
    float turn=(j==1.?-1.:1.)*(f*.31+lo*.035)+j*.19;
    vec3 p=vec3(unit(a+turn)*r,.076*sin(q*9.42)+.04*cos(8.*a));
    p.x+=.989*(j-1.);p.xy=rot(.25)*p.xy;p.xz=rot(.32*sin(t*.3))*p.xz;return p;
  }
  if(n==61){
    vec2 band=splitBand(v,9.);float q=band.y,k=band.x;
    float r=.09+.075*step(.65,q)+.027*sign(sin(q*46.));
    return vec3((k-4.)*.35+r*cos(a),q*1.21-.65+.41*sin(k*2.3+f*1.7),r*sin(a)+.38*cos(k));
  }
  if(n==62){
    vec2 band=splitBand(v,18.);float q=band.y;
    return vec3(rot(band.x*TAU/18.+f*.48+.34*q)*vec2(.16+q*.99,x*(.024+.121*q)),.26*x+.17*cos(q*6.));
  }
  if(n==63){
    vec2 band=splitBand(v,9.);
    float r=band.x<1.?(.86+.12*sin(a)):(.05+.81*u);
    vec2 p=band.x<1.?unit(band.y*TAU)*r:rot(band.x*TAU/8.)*vec2(r,.043*sin(6.28*band.y));
    return vec3(rot(.5*f)*p,.08*cos(b*9.));
  }
  if(n==64){
    float radius=.61+.17*cos(b);vec3 tube=vec3(unit(7.*a)*radius,.15*sin(b)+1.26*x);
    tube.yz=rot(1.04+.23*cos(t*.5))*tube.yz;return tube;
  }
  vec2 band=splitBand(v,9.);float k=band.x,q=band.y;
  if(k<1.)return sphere(a,(q-.5)*3.14)*.47+vec3(0,.36,0.);
  vec3 limb=vec3(.3+.53*q+.07*cos(a)+.16*sin(5.*q+t),.26-1.14*q+.16*cos(8.*q+t+k)+.024*floor(q*8.),.06*sin(a)+.18*sin(6.*q+t));
  limb.xz=rot(k*TAU/8.+t*.21)*limb.xz;return limb;
}
`;
