// The cinema part of the studio: what a camera, a lens and a colour room do to the picture.
//   scene (with real motion blur from several moments) -> haze -> light shafts -> depth of field -> bloom and streaks -> grade -> screen
// Every number in a shot's "look" may also be a function of the moment.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export const LOOK={
 expo:1,con:.32,sat:1.12,vib:.22,warm:0,shadow:[0,0,0],light:[1,1,1],black:.012,       // colour room: shadow = tint added to the dark, light = tint of the bright
 bloom:.55,bloomAt:.85,bloomWide:.62,streak:0,streakTint:[.55,.75,1],                   // streak = the horizontal flare of a cinema lens
 ap:.5,focus:0,near:1,sharp:.10,                                                         // aperture (0 = all sharp); focus = metres, 0 = what the camera looks at; near = how much things in front blur; sharp = share of the distance that stays crisp
 haze:0,hazeFrom:0,hazeTint:[.6,.7,.9],hazeTop:1.5,hazeSky:.0,hazeGlow:[0,0,0],          // haze = how much per metre, hazeTop = metres until it thins out, hazeGlow = tint toward the sun
 shafts:0,shaftTint:[1,.85,.6],sun:null,shaftAt:.75,shaftLen:.9,                        // sun = [x,y,z] a place or a far direction
 vig:.30,ca:.00035,grain:.016,flash:0,flashTint:[1,1,1],fade:1,fadeTint:[0,0,0],blur:.5,bars:0 };
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 v;\n'+f,uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false,toneMapped:false});
export function makePost(renderer,W,H){
 const HF=THREE.HalfFloatType,LF=THREE.LinearFilter,rt=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:HF,minFilter:LF,magFilter:LF,depthBuffer:false,generateMipmaps:false,...o});
 const main=rt(W,H,{samples:4,depthBuffer:true});main.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
 const sum=rt(W,H),A=rt(W,H),B=rt(W,H),halfA=rt(W/2,H/2),halfB=rt(W/2,H/2),sA=rt(W/4,H/4),sB=rt(W/4,H/4),stA=rt(W/8,H/4),stB=rt(W/8,H/4),M=[1,2,3,4,5,6].map(i=>rt(W>>i,H>>i)),U=[1,2,3,4,5].map(i=>rt(W>>i,H>>i));
 const D=`uniform sampler2D tZ;uniform float zn,zf;float dist(vec2 u){float d=texture2D(tZ,u).x;return zn*zf/(zf-d*(zf-zn));}\n`,Dz={tZ:main.depthTexture,zn:.02,zf:200};
 const add=mat('uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,v);if(!(c.r>=0.&&c.r<1e4))c.r=0.;if(!(c.g>=0.&&c.g<1e4))c.g=0.;if(!(c.b>=0.&&c.b<1e4))c.b=0.;gl_FragColor=vec4(min(c.rgb,vec3(60.))*k,1.);}',{t:null,k:1});add.blending=THREE.CustomBlending;add.blendSrc=add.blendDst=THREE.OneFactor;add.transparent=true;
 const NO=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float h31(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
 // haze that lies on the ground, drifts, and glows toward the sun; plus the camera's own motion blur
 const haze=mat(D+NO+`uniform sampler2D t;uniform mat4 inv,prev;uniform vec3 eye,tint,glow,sunD;uniform float k,from,top,sky,T,blur;uniform vec2 px;
 void main(){float z=dist(v);vec4 w=inv*vec4(v*2.-1.,texture2D(tZ,v).x*2.-1.,1.);w/=w.w;vec3 c=texture2D(t,v).rgb;
  if(blur>0.&&z<zf*.95){vec4 q=prev*w;vec2 m=(v-(q.xy/q.w*.5+.5))*blur;float L=length(m/px);if(L>1.){m*=min(1.,46./L);float j=h2(gl_FragCoord.xy)-.5;c=vec3(0.);for(int i=0;i<9;i++)c+=texture2D(t,v+m*((float(i)+j)/8.-.5)).rgb;c/=9.;}}
  if(k>0.){vec3 d=normalize(w.xyz-eye);float far=step(45.,z);float zz=mix(z,45.,far);vec3 p=eye+d*min(zz,14.);float n=n3(vec3(p.xz*.55+vec2(T*.10,-T*.05),T*.06)+vec3(0.,p.y*.8,0.))*.6+n3(vec3(p.xz*1.5-vec2(T*.16,T*.03),T*.1+4.))*.4;
   float y=mix(w.y,eye.y+d.y*45.,far);float a=1.-exp(-max(0.,zz-from)*k*(.45+1.1*n));a*=exp(-max(0.,y)/max(top,.01));a*=mix(1.,sky,far);float s=pow(max(dot(d,sunD),0.),5.);c=mix(c,tint+glow*s,clamp(a,0.,1.));}
  gl_FragColor=vec4(c,z);}`,{...Dz,t:null,inv:new THREE.Matrix4,prev:new THREE.Matrix4,eye:new THREE.Vector3,tint:new THREE.Vector3,glow:new THREE.Vector3,sunD:new THREE.Vector3(0,1,0),k:0,from:0,top:1,sky:0,T:0,blur:0,px:new THREE.Vector2(1/W,1/H)});
 // light shafts: what is bright runs out from the sun and is cut off by whatever stands before it
 const sMask=mat(`uniform sampler2D t;uniform vec2 sun;uniform float at,asp;void main(){vec4 c=texture2D(t,v);float l=max(c.r,max(c.g,c.b));vec2 d=(v-sun)*vec2(asp,1.);float near=exp(-dot(d,d)*3.5);gl_FragColor=vec4(c.rgb*smoothstep(at,at*1.6,l)*step(14.,c.a)*near,1.);}`,{t:null,sun:new THREE.Vector2,at:.7,asp:W/H});
 const sBlur=mat(NO+`uniform sampler2D t;uniform vec2 sun;uniform float len;void main(){vec2 d=(sun-v)*len/24.;vec2 u=v+d*h2(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.,s=0.;for(int i=0;i<24;i++){c+=texture2D(t,u).rgb*w;s+=w;w*=.955;u+=d;}gl_FragColor=vec4(c/s,1.);}`,{t:null,sun:new THREE.Vector2,len:.9});
 // depth of field: one gather in a golden spiral; a sharp thing never bleeds into the blur behind it
 const COC=`uniform float foc,ap,nearK,maxR,crisp;float coc(float z){float c=(z-foc)/max(z,.01);c=sign(c)*max(0.,abs(c)-crisp)*ap*maxR*2.2;return clamp(c<0.?-c*nearK:c,0.,maxR);}\n`;
 const down=mat('uniform sampler2D t;uniform vec2 px;void main(){vec4 a=texture2D(t,v+px*vec2(-.5,-.5)),b=texture2D(t,v+px*vec2(.5,-.5)),c=texture2D(t,v+px*vec2(-.5,.5)),d=texture2D(t,v+px*vec2(.5,.5));gl_FragColor=vec4((a.rgb+b.rgb+c.rgb+d.rgb)*.25,min(min(a.a,b.a),min(c.a,d.a)));}',{t:null,px:new THREE.Vector2(1/W,1/H)});
 const dof=mat(COC+`uniform sampler2D t;uniform vec2 px;void main(){vec4 c0=texture2D(t,v);float z0=c0.a,s0=coc(z0);vec3 c=c0.rgb;float tot=1.,r=1.1,a=6.2831*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));for(int i=0;i<90;i++){if(r>=maxR)break;a+=2.39996323;vec4 s=texture2D(t,v+vec2(cos(a),sin(a))*px*r);float z=coc(s.a);if(s.a>z0)z=min(z,s0*2.);float m=smoothstep(r-.6,r+.6,z);vec3 sc=s.rgb;c+=mix(c/tot,sc,m);tot+=1.;r+=1.15/r;}gl_FragColor=vec4(c/tot,1.);}`,{t:null,px:new THREE.Vector2(2/W,2/H),foc:3,ap:0,nearK:1,maxR:13,crisp:.1});
 const dofMix=mat(COC+`uniform sampler2D t,b;uniform vec2 px;void main(){vec4 c=texture2D(t,v);float s=coc(c.a);vec3 q=(texture2D(b,v+px*vec2(-.9,-.35)).rgb+texture2D(b,v+px*vec2(.35,-.9)).rgb+texture2D(b,v+px*vec2(.9,.35)).rgb+texture2D(b,v+px*vec2(-.35,.9)).rgb)*.25;gl_FragColor=vec4(mix(c.rgb,q,smoothstep(.6,2.2,s)),c.a);}`,{t:null,b:null,px:new THREE.Vector2(2/W,2/H),foc:3,ap:0,nearK:1,maxR:13,crisp:.1});
 // bloom: a long chain of ever smaller pictures, so the glow is wide and soft and has no steps
 const pre=mat('uniform sampler2D t;uniform float at;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(at*.75,at*1.6,l)/(1.+l*.12);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.))+4.*g(vec2(0.)))/8.,1.);}',{t:null,at:1,px:new THREE.Vector2(1/W,1/H)});
 const dn=mat('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px*vec2(-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb;gl_FragColor=vec4(c/8.,1.);}',{t:null,px:new THREE.Vector2});
 const up=mat('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(b,v+px*vec2(-1.,0.)).rgb*2.+texture2D(b,v+px*vec2(1.,0.)).rgb*2.+texture2D(b,v+px*vec2(0.,1.)).rgb*2.+texture2D(b,v+px*vec2(0.,-1.)).rgb*2.+texture2D(b,v+px*vec2(-1.)).rgb+texture2D(b,v+px*vec2(1.,-1.)).rgb+texture2D(b,v+px*vec2(-1.,1.)).rgb+texture2D(b,v+px).rgb+texture2D(b,v).rgb*4.;gl_FragColor=vec4(mix(texture2D(t,v).rgb,c/16.,k),1.);}',{t:null,b:null,px:new THREE.Vector2,k:.6});
 const streak=mat('uniform sampler2D t;uniform float px,at;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-12;i<=12;i++){float f=float(i),w=exp(-f*f/60.);vec3 q=texture2D(t,v+vec2(f*px,0.)).rgb;c+=max(q-at,0.)*w;s+=w;}gl_FragColor=vec4(c/s,1.);}',{t:null,px:.01,at:0});
 // colour room and lens
 const grade=mat(NO+`uniform sampler2D t,bl,sh,st;uniform float expo,con,sat,vib,warm,black,bloom,shafts,stk,vig,ca,grain,flash,fade,T,asp,bars;uniform vec3 shadow,light,shT,stT,flT,fdT;
 vec3 neutral(vec3 c){float a=.8-.04,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<a)return c;float e=1.-a;float n=1.-e*e/(p+e-a);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
 vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));}
 vec3 get(vec2 u){return texture2D(t,u).rgb;}
 void main(){vec2 q=v-.5;float r2=dot(q*vec2(asp/1.6,1.),q*vec2(asp/1.6,1.));vec2 o=q*r2*ca*14.;vec3 c=ca>0.?vec3(get(v+o).r,get(v).g,get(v-o).b):get(v);
  c+=texture2D(bl,v).rgb*bloom;c+=texture2D(sh,v).rgb*shT*shafts;c+=texture2D(st,v).rgb*stT*stk;
  c*=expo;c*=vec3(1.+.12*warm,1.,1.-.14*warm);c*=mix(1.,smoothstep(.78,.05,r2),vig);
  c+=flT*flash;c=srgb(clamp(neutral(max(c,0.)),0.,1.));
  vec3 s=c*c*(3.-2.*c);c=mix(c,s,con);float l=dot(c,vec3(.2627,.678,.0593));float m=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,sat+vib*(1.-m));
  c+=shadow*(1.-smoothstep(0.,.55,l));c*=mix(vec3(1.),light,smoothstep(.25,.9,l));c=c*(1.-black)+black*.35;
  float g=h2(gl_FragCoord.xy+fract(T*7.13)*vec2(917.,433.))+h2(gl_FragCoord.xy*1.7+fract(T*3.7)*vec2(311.,777.))-1.;c+=g*grain*(.35+1.2*l*(1.-l)*2.);
  c=mix(fdT,c,fade);if(bars>0.){float y=abs(v.y-.5)*2.;c*=1.-smoothstep(1.-bars-.002,1.-bars+.002,y);}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,{t:null,bl:null,sh:null,st:null,expo:1,con:0,sat:1,vib:0,warm:0,black:0,bloom:0,shafts:0,stk:0,vig:0,ca:0,grain:0,flash:0,fade:1,T:0,asp:W/H,bars:0,shadow:new THREE.Vector3,light:new THREE.Vector3(1,1,1),shT:new THREE.Vector3,stT:new THREE.Vector3,flT:new THREE.Vector3(1,1,1),fdT:new THREE.Vector3});
 const letters=mat('uniform sampler2D t,w;uniform float dark;uniform vec3 k;void main(){vec4 c=texture2D(t,v),l=texture2D(w,v);c.rgb*=1.-dark;gl_FragColor=vec4(c.rgb*(1.-l.a)+l.rgb*l.rgb*k,c.a);}',{t:null,w:null,dark:0,k:new THREE.Vector3(1,1,1)});
 const quad=new FullScreenQuad(),go=(m,to,u)=>{for(const k in u)m.uniforms[k].value=u[k];quad.material=m;renderer.setRenderTarget(to);quad.render(renderer);};
 const v3=a=>new THREE.Vector3(...a),pv=new THREE.Matrix4,last=new THREE.Matrix4;let has=false;
 return{main,cut(){has=false;},mark(c){last.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);has=true;},
  /** one moment of the exposure */
  expose(scene,camera,n,i){renderer.setRenderTarget(main);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);if(!i){renderer.setRenderTarget(sum);renderer.clear();}const ac=renderer.autoClear;renderer.autoClear=false;go(add,sum,{t:main.texture,k:1/n});renderer.autoClear=ac;},
  /** the rest: from the exposed picture to the screen */
  develop(camera,P,T,focus,n,words){
   pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);if(!has)last.copy(pv);has=true;let sun=null,sd=v3([0,1,0]);
   if(P.sun){const s=v3(P.sun),w=s.length()>30?camera.position.clone().add(s.clone().normalize().multiplyScalar(100)):s.clone();sd=w.clone().sub(camera.position).normalize();const q=w.clone().project(camera),f=camera.getWorldDirection(new THREE.Vector3).dot(sd);if(f>.05)sun=new THREE.Vector2(q.x*.5+.5,q.y*.5+.5);}
   const Z={zn:camera.near,zf:camera.far};go(haze,A,{...Z,t:sum.texture,inv:pv.clone().invert(),prev:last,eye:camera.position,tint:v3(P.hazeTint),glow:v3(P.hazeGlow),sunD:sd,k:P.haze,from:P.hazeFrom,top:P.hazeTop,sky:P.hazeSky,T,blur:n>1?0:P.blur});last.copy(pv);
   let pic=A;const sh=P.shafts>0&&sun?P.shafts*Math.max(0,1-Math.max(0,Math.hypot((sun.x-.5)*1.2,sun.y-.5)-.6)*1.4):0;if(sh>0){go(sMask,sA,{t:A.texture,sun,at:P.shaftAt});go(sBlur,sB,{t:sA.texture,sun,len:P.shaftLen});go(sBlur,sA,{t:sB.texture,sun,len:P.shaftLen*.35});}
   if(P.ap>0){const f={foc:P.focus||focus,ap:P.ap,nearK:P.near,crisp:P.sharp,maxR:13*H/864};go(down,halfA,{t:A.texture});go(dof,halfB,{t:halfA.texture,...f});go(dofMix,B,{t:A.texture,b:halfB.texture,...f});pic=B;}
   if(words){const to=pic===A?B:A;go(letters,to,{t:pic.texture,w:words.texture,dark:words.dark,k:v3(words.power)});pic=to;}
   go(pre,M[0],{t:pic.texture,at:P.bloomAt});for(let i=1;i<M.length;i++)go(dn,M[i],{t:M[i-1].texture,px:new THREE.Vector2(1/M[i-1].width,1/M[i-1].height)});let b=M.at(-1);for(let i=M.length-2;i>=0;i--){go(up,U[i],{t:M[i].texture,b:b.texture,px:new THREE.Vector2(1/b.width,1/b.height),k:P.bloomWide});b=U[i];}
   if(P.streak>0){go(streak,stA,{t:M[1].texture,px:1/stA.width,at:.55});go(streak,stB,{t:stA.texture,px:3.2/stA.width,at:0});go(streak,stA,{t:stB.texture,px:7/stA.width,at:0});}
   go(grade,null,{t:pic.texture,bl:U[0].texture,sh:sA.texture,st:stA.texture,expo:P.expo,con:P.con,sat:P.sat,vib:P.vib,warm:P.warm,black:P.black,bloom:P.bloom,shafts:sh,stk:P.streak,vig:P.vig,ca:P.ca,grain:P.grain,flash:P.flash,fade:P.fade,T,bars:P.bars,shadow:v3(P.shadow),light:v3(P.light),shT:v3(P.shaftTint),stT:v3(P.streakTint),flT:v3(P.flashTint),fdT:v3(P.fadeTint)});}};
}
