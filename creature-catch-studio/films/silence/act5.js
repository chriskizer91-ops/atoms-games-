/* ACT 5, 59.8 - 75.8: the silence. One blow, the world stands still, the moon goes dark; a boy with one cube; the two of them; the throw that swallows the light. */
import {B} from '../silence_before_the_drop.js';
export default async S=>{const {V3,ss,mix,cl,hit,THREE}=S,C=h=>new THREE.Color(h),RAD=Math.PI/180;
// ---------- the place: the temple of the dimmed Lunarion. `yaw` = the camera angle from which the moon stands exactly behind the middle of the terrace; the columns turn with it and frame it
const place=(yaw,up=16,extra={},col=-55)=>({...extra,place:{turn:col+yaw,sun:[-Math.sin(yaw*RAD),Math.tan(up*RAD),-Math.cos(yaw*RAD)]}}),far=(yaw,up=16)=>[-Math.sin(yaw*RAD)*99,Math.tan(up*RAD)*99,-Math.cos(yaw*RAD)*99];
const QUIET={wisps:null,effects:[],eclipse:{shadow:0}};                                  // the temple without its owner: none of its smoke either
const TOP=C('#070d4a'),LOW=C('#3428a8'),RING=C('#8a4cff'),AIR=C('#4a3a96'),DEEP=C('#080a2a');
const night=(L,sky=1,glow=1)=>{const U=L.hero.fx.legend.uniforms;U.sS.value=.02;U.uD.value=1;U.sA.value.copy(TOP).multiplyScalar(sky);U.sB.value.copy(LOW).multiplyScalar(sky);U.sC.value.copy(RING).multiplyScalar(glow);U.cL.value.copy(AIR).multiplyScalar(sky*1.2);U.cS.value.copy(DEEP).multiplyScalar(sky);};
// ---------- the moon and its eclipse, drawn over the one of the game (which cannot be moved in time). dark: 0 full moon ... 1 the ring; ring: strength of the corona; spark: the last pearl of light at its edge
const moon=(L,size=.17)=>{const dir=V3(...L.cfg.place.sun).normalize(),u={k:{value:1},ring:{value:1},spark:{value:0},t:{value:0}},m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xy*4.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*4.,1.);}',
 fragmentShader:`uniform float k,ring,spark,t;varying vec2 q;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float r=length(q),o=max(r-1.,0.),disc=smoothstep(1.01,.99,r),end=smoothstep(4.,2.2,r);vec2 e=q/max(r,.001),s=q-mix(vec2(2.4,.7),vec2(0.),k);float sh=length(s)-1.03,lit=smoothstep(-.02,.20,sh),gone=smoothstep(.55,1.,k);
  float mare=smoothstep(.35,.7,n(q*2.1+3.)*.6+n(q*4.7)*.3+n(q*11.)*.1);vec3 c=mix(vec3(.90,.88,1.),vec3(.50,.50,.80),mare*.8)*(.7+.3*sqrt(max(0.,1.-r*r)));c=mix(c,vec3(1.,.40,.50),exp(-max(sh,0.)*6.)*.6)*lit*1.12;
  c+=vec3(.030,.012,.055)*(.5+.9*mare)*(1.-lit)*(.35+.65*r*r);
  float f=n(e*3.1+t*.05)*.55+n(e*8.3-t*.04)*.45;f*=f;float in_=exp(-o*26.),mid=exp(-o*mix(8.5,2.6,f)),out_=exp(-o*1.25);
  vec3 cor=vec3(1.,.86,.80)*in_*1.55+vec3(1.,.34,.62)*mid*(.45+.9*f)+vec3(.36,.16,.95)*out_*.26*(.7+.6*f);cor*=ring*gone;
  vec2 pe=q-vec2(-.72,.70);float pl=exp(-dot(pe,pe)*42.)*3.2+exp(-length(pe)*5.)*.8;cor+=vec3(1.,.93,.86)*pl*spark;
  vec3 halo=vec3(.45,.50,1.)*(exp(-o*3.)*.40+exp(-o*1.1)*.16)*(1.-gone);
  gl_FragColor=vec4(c*disc+(cor+halo)*(1.-disc)*end+vec3(1.,.93,.86)*pl*spark*disc*.35,disc);}`}));
 m.frustumCulled=false;m.renderOrder=-8.5;m.scale.setScalar(100*Math.tan(size));L.scene.add(m);const f=(k=1,ring=1,spark=0,sz)=>{u.k.value=k;u.ring.value=ring;u.spark.value=spark;u.t.value=S.live.T;if(sz)m.scale.setScalar(100*Math.tan(sz));m.position.copy(S.camera.position).addScaledVector(dir,100);m.quaternion.copy(S.camera.quaternion);};return f;};
// ---------- splinters of the terrace, thrown up by the blow; they obey the clock of the world, so the silence holds them in the air
const splinters=(L,at,n=110)=>{const g=new THREE.DodecahedronGeometry(1,0),m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#7d74ac',roughness:.85,flatShading:true}),n),P=[];m.frustumCulled=false;m.castShadow=true;
 for(let i=0;i<n;i++){const a=Math.random()*6.283,r=.35+Math.random()*1.7,v=1.2+Math.random()*5.2;P.push({p:V3(Math.cos(a)*r,0,Math.sin(a)*r).add(at),v:V3(Math.cos(a)*(.6+Math.random()*2.2),v,Math.sin(a)*(.6+Math.random()*2.2)),s:.012+.060*Math.random()**3,ax:V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),w:4+Math.random()*9,f:V3(1,.45+Math.random()*.5,.6+Math.random()*.5)});}
 L.scene.add(m);const M=new THREE.Matrix4,Q=new THREE.Quaternion,X=V3();return t=>{P.forEach((c,i)=>{const k=Math.max(0,t);X.copy(c.p).addScaledVector(c.v,k);X.y-=2.4*k*k;M.compose(X,Q.setFromAxisAngle(c.ax,c.w*k),V3().copy(c.f).multiplyScalar(t>0&&X.y>-.02?c.s:0));m.setMatrixAt(i,M);});m.instanceMatrix.needsUpdate=true;};};
// ---------- threads of light that fly into the cube
const threads=(L,n=240)=>{const q=new THREE.PlaneGeometry(2,1,1,8).translate(0,.5,0),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*3),col=['#ff7ac0','#9a6cff','#ffb0dc','#6a6cff','#fff0fa'].map(C);
 for(let i=0;i<n;i++){const z=Math.random()*2-1,t=Math.random()*6.283,r=Math.sqrt(1-z*z),d=V3(r*Math.cos(t),r*Math.sin(t)*.8,z*.6-.4).normalize();if(d.x<0&&Math.abs(Math.atan2(d.y,-d.x)-.62)<.42)d.y*=-1;/* none across his face */a.set([d.x,d.y,d.z,1.8+2.8*Math.random()],i*4);b.set([Math.random(),.003+.009*Math.random()**2,0,0],i*4);col[i%5].toArray(c,i*3);}
 g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(b,4));g.setAttribute('c',new THREE.InstancedBufferAttribute(c,3));g.instanceCount=n;const u={at:{value:V3()},k:{value:0}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`attribute vec4 a,b;attribute vec3 c;uniform vec3 at;uniform float k;varying vec2 q;varying vec3 col;varying float al;void main(){float x=clamp((k*1.45-b.x*.8)/.62,0.,1.),r=a.w*(1.-x*x),len=a.w*3.*x*(1.-x);q=position.xy;col=c;al=step(.001,x)*step(x,.999)*smoothstep(0.,.25,x);
  vec3 p=at+a.xyz*(max(.02,r)+len*position.y);vec4 w=viewMatrix*vec4(p,1.);vec3 d=mat3(viewMatrix)*a.xyz,s=normalize(cross(d,w.xyz));w.xyz+=s*position.x*b.y*(1.-.6*position.y);gl_Position=projectionMatrix*w;}`,
 fragmentShader:'varying vec2 q;varying vec3 col;varying float al;void main(){float s=1.-abs(q.x);s*=s;gl_FragColor=vec4(col*3.2*s*pow(1.-q.y,1.4)*al,1.);}'}));m.frustumCulled=false;m.renderOrder=8;L.scene.add(m);return(at,k)=>{m.visible=k>0&&k<1;u.at.value.copy(at);u.k.value=k;};};
// ---------- small helpers for bones: turn one a little more about an axis of the world (without piling up), or place the cube
const nudge=(b,ax,deg)=>{const u=b.userData;if(u.out&&b.quaternion.equals(u.out))b.quaternion.copy(u.in);u.in=b.quaternion.clone();const p=b.parent.getWorldQuaternion(new THREE.Quaternion),r=new THREE.Quaternion().setFromAxisAngle(V3(...ax).normalize(),deg*RAD);b.quaternion.premultiply(p.clone().invert().multiply(r).multiply(p));u.out=b.quaternion.clone();b.updateWorldMatrix(false,true);};
/* pitch, yaw, roll in degrees as one turn for nudge */
const turned=(x,y,z)=>[[x,y,z],Math.hypot(x,y,z)];
const cubeAt=(g,pos,rot,size)=>{const b=g.bones.cube;b.parent.updateWorldMatrix(true,false);new THREE.Matrix4().copy(b.parent.matrixWorld).invert().multiply(new THREE.Matrix4().compose(pos,rot.isQuaternion?rot:new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),V3(size,size,size))).decompose(b.position,b.quaternion,b.scale);b.updateWorldMatrix(false,true);};
/* seen this near, the cube of the game burns out to white: hold its own light down, and take the varnish off */
const calmCube=(L,k=.5)=>{L.guests[0].root.traverse(o=>{if(!o.isMesh||o.material.name!=='cube')return;const m=o.material,oc=m.onBeforeCompile,key=m.customProgramCacheKey;m.clearcoat=.25;m.envMapIntensity=.3;m.onBeforeCompile=s=>{oc.call(m,s);s.fragmentShader=s.fragmentShader.replace('(1.15+1.6*fr)',`(${k.toFixed(2)}+${(k*1.5).toFixed(2)}*fr)`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.35;');};m.customProgramCacheKey=()=>key.call(m)+'calm'+k;m.needsUpdate=true;});L.own=[];L.scene.traverse(o=>{if(o.isPointLight&&!/^film/.test(o.name))L.own.push(o);});};
const hush=(L,k)=>L.own?.forEach(l=>l.intensity*=k);
/* the light of the cube on the boy: from the cube, a little toward the lens, never so near that skin burns */
const cubeLight=(L,c,up=0,fwd=.30)=>{const d=S.camera.position.clone().sub(c).normalize();L.lights.film0.position.copy(c).addScaledVector(d,fwd).add(V3(0,up,0));};
/* a soft light that stays before his face whatever the arms do: d metres toward the lens, x to the right of the picture */
const faceLight=(L,x=.25,y=.05,d=.85)=>{const h=L.guests[0].bone('head',[0,.16,0]),c=S.camera.position.clone().sub(h).setY(0).normalize();L.lights.film1.position.copy(h).addScaledVector(c,d).add(V3(c.z*x,y,-c.x*x));};
/* the boy's own glow (rim, eye sparks, teeth) can be turned: L.boy.rim = colour of the rim, L.boy.own = how much light everything but skin and cube sends out */
const boyGlow=L=>{const own={value:1},seen=new Set();L.boy={own,rim:null};L.guests[0].root.traverse(o=>{const m=o.isMesh&&o.material;if(!m||seen.has(m))return;seen.add(m);const oc=m.onBeforeCompile,key=m.customProgramCacheKey,all=!/cube|skin/.test(m.name);m.onBeforeCompile=s=>{oc.call(m,s);L.boy.rim=s.uniforms.uRim?.value||L.boy.rim;if(all){s.uniforms.uOwn=own;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uOwn;').replace('#include <opaque_fragment>','outgoingLight*=uOwn;\n#include <opaque_fragment>');}};m.customProgramCacheKey=()=>key.call(m)+(all?'own':'');m.needsUpdate=true;});};

const T1=B(29),T2=T1+5,T3=B(33),T4=B(35),T5=T4+1,T6=T5+.75,T7=T6+.5,T8=T7+.25,END=B(37);
// 1 ---------- the blow, and then nothing moves any more; only the creature falls silent and slowly looks at us
const Y1=-15;
S.add('act5-eclipse',T1,T2,{hero:'lunariond',cfg:place(Y1,16.5,{eclipse:{size:.001},wisps:null,look:{eyeGlow:2.6}}),clips:[['EclipseFang',{on:T1,hit:1.13,from:.2,fade:.1}]],
 warp:T=>mix(1,.012,ss(T1+.05,T1+.45,T)),
 cam:q=>({yaw:mix(-46,-11,1-(1-ss(-.25,1.25,q.u))**1.5),pitch:-10,dist:mix(5.6,6.1,ss(0,1,q.u))+.42*(1-ss(T1+.35,T1+1.8,q.T))-.12*hit(q.T,T1,.01,.8),aim:[0,mix(1.70,1.45,ss(T1+.35,T1+1.8,q.T)),0],focus:S.camera.position.distanceTo(q.bone('head')),shake:.5*hit(q.T,T1,.01,.5)}),
 setup:L=>{L.moon=moon(L,.285);L.chips=splinters(L,V3(.1,0,.5));},
 each:(q,L)=>{const k=ss(T1+.25,T1+2.4,q.T),d=ss(.35,1,k),p=hit(q.T,T1+2.25,.30,1.1);L.moon(k,1+.5*p,p+.05*d);night(L,mix(1.05,.34,d),mix(.5,.8,d));L.chips(L.w-L.W2(T1)+.05);const h=L.hero.bones,still=ss(T1+.7,T1+3.3,q.T);L.hero.fx.legend.mark(mix(.4,1.15,still));nudge(h.head,[.98,0,-.17],17*still);nudge(h.jaw,[.98,0,-.17],-34*ss(T1+.6,T1+2.2,q.T));S.dim(mix(.75,.16,d),mix(.8,.30,d));L.lights.rim.position.set(-Math.sin(Y1*RAD)*7,3.4,-Math.cos(Y1*RAD)*7);L.lights.rim.intensity=mix(6,8,d);L.lights.rim.color.set('#c9b4ff').lerp(C('#eab4ff'),d);},
 lights:[{type:'point',color:'#5a6cff',power:q=>3.8+4*hit(q.T,T1,.01,1.),range:6,pos:[.7,.6,2.4]}],
 motes:[{n:200,kind:'spark',color:'#ffd6ec',color2:'#8a6cff',size:.022,box:[6,4,6],ahead:3.6,vel:[.3,1.2,.1]},{n:120,kind:'dust',color:'#b7a4ff',size:.012,box:[4,3,4],ahead:2}],
 look:{expo:1.05,con:.45,ap:.35,flash:q=>.11*hit(q.T,T1,.01,.3),flashTint:[.85,.8,1],shafts:.45,shaftTint:[.8,.6,1],sun:far(Y1,16.5),shaftAt:.8,streak:q=>.2+.9*hit(q.T,T1+2.25,.25,1),streakTint:[.9,.55,.95],haze:.03,hazeTint:[.07,.06,.24],hazeTop:.9}});
S.WORDS.push({text:'THEN THE MOON WENT DARK',a:T1+1.8,b:T1+4.8,y:.88,size:.068,track:.34,power:1.35,fill:['#ffffff','#ffc4e4'],dark:.12,in:.9,out:.5,grow:.02});
// 2 ---------- one light is left
S.add('act5-ember',T2,T3,{place:'lunariond',cfg:place(-34,13,QUIET),guests:[{id:'player-a',turn:0,clips:[['Throw',{on:T2,hit:.385,rate:.035,hold:true}]]}],
 cam:q=>({aim:q.guests[0].bone('head',[0,.02,.05]).lerp(V3(-.06,1.36,.1),.75),yaw:mix(-20,-8,q.u),pitch:mix(-7,-4,q.u),dist:mix(1.95,1.6,ss(0,1,q.u))}),setup:L=>{calmCube(L,.42);L.moon=moon(L,.20);},
 each:(q,L)=>{S.dim(.015,.05);night(L,.13,.35);L.moon(1,.42);hush(L,.25);const g=q.guests[0],up=ss(T2+1.1,T2+2.3,q.T);nudge(g.bones.chest,[1,0,0],1.4*Math.sin(q.t*2.1));nudge(g.bones.head,[1,0,0],mix(5,-5,up));cubeLight(L,g.bone('cube'),.0,.22);},
 lights:[{type:'point',color:'#6f86ff',power:q=>.42*(1+.10*Math.sin(q.t*4.2))*ss(-.5,.6,q.t),range:3,pos:[0,1,0]},{type:'dir',color:'#ff7ac0',power:1.5,pos:[1.4,2.2,-4],target:[0,1,0]}],
 motes:{n:90,kind:'dust',color:'#9a9cff',size:.008,box:[2.4,1.6,2.4],ahead:1.4,vel:[.01,.05,.01]},look:{expo:1.15,con:.4,ap:.8,vig:.5,sat:1.05}});
// 3 ---------- they stand before each other
const Y3=-14,YW=Y3*RAD,out=(r,x=0,y=YW)=>[Math.sin(y)*r+Math.cos(y)*x,0,Math.cos(y)*r-Math.sin(y)*x];
S.add('act5-two',T3,T4,{hero:'lunariond',cfg:place(Y3-5,15.5,{look:{eyeGlow:3.0}}),idle:{from:3.56,rate:.1},guests:[{id:'player-a',at:out(2.9,-1.12),turn:Y3+150,size:.40,clips:[['Throw',{on:T3,hit:.40,rate:.02,hold:true}]]}],
 cam:q=>{const p=out(mix(6.4,5.2,ss(-.1,1.05,q.u)),mix(-.9,-.35,q.u));p[1]=mix(.30,.38,q.u);return{pos:p,aim:[...out(0,-.30)].map((x,i)=>i===1?mix(1.10,1.05,q.u):x),fov:32,shake:.12*hit(q.T,T3,.01,.6)};},
 setup:L=>{calmCube(L,.8);L.moon=moon(L,.24);},
 each:(q,L)=>{const b=hit(q.T,T3,.02,1.2),h=q.hero.bones;nudge(h.head,...turned(mix(-3,4,ss(T3+.6,T4-.3,q.T)),-3,4));night(L,.42,.8);L.moon(1,1.1+.5*b,.5*b);S.dim(.20,.32);L.lights.rim.position.set(-Math.sin(YW)*7,3.4,-Math.cos(YW)*7);L.lights.rim.intensity=8;L.lights.rim.color.set('#ffb0d8');cubeLight(L,q.guests[0].bone('cube'),.05,-.10);},
 lights:[{type:'point',color:'#6a8cff',power:.35,range:3,pos:[0,1,0]},{type:'point',color:'#4a6cff',power:5,range:7,pos:out(3,1.4).map((x,i)=>i===1?.9:x)}],
 motes:[{n:160,kind:'spark',color:'#ffd6ec',color2:'#8a6cff',size:.02,box:[7,4,7],ahead:3.5}],
 look:{expo:1.05,con:.45,ap:.10,shafts:.45,shaftTint:[.9,.5,.9],sun:far(Y3-5,15.5),streak:.25,streakTint:[.9,.55,.95],haze:.05,hazeTint:[.08,.06,.26],hazeTop:.8}});
// 4 ---------- the build: he runs, it watches, he runs, it watches
const inHand=(q,k=.8)=>{const g=q.guests?.[0];if(!g)return;const h=g.bone('hand_R'),p=g.bone('index2_R').add(g.bone('middle2_R')).add(g.bone('thumb3_R')).multiplyScalar(1/3),d=p.clone().sub(h).normalize();cubeAt(g,p.addScaledVector(d,.03),g.bones.hand_R.getWorldQuaternion(new THREE.Quaternion),k);};
const Y4=-38;
S.add('act5-run',T4,T5,{place:'lunariond',cfg:place(Y4,15,QUIET),guests:[{id:'player-a',turn:-20,idle:{clip:'Run',from:.1,rate:1},path:T=>({at:out(mix(-1.6,.7,(T-T4)/(T5-T4)),0,-20*RAD)})}],
 cam:q=>{inHand(q);return{aim:q.guests[0].holder.position.clone().add(V3(0,1.10,0)),yaw:mix(-46,-32,q.u),pitch:-8,dist:mix(3.5,2.9,q.u),shake:.25};},setup:L=>{calmCube(L,.6);L.moon=moon(L,.22);},
 each:(q,L)=>{night(L,.42,.8);L.moon(1,1.2);S.dim(.22,.36);L.lights.rim.position.set(-Math.sin(Y4*RAD)*7,3.4,-Math.cos(Y4*RAD)*7);L.lights.rim.intensity=7;L.lights.rim.color.set('#ffb0d8');cubeLight(L,q.guests[0].bone('cube'),.05,.3);faceLight(L);},
 lights:[{type:'point',color:'#7f86ff',power:.55,range:3,pos:[0,1,0]},{type:'point',color:'#c6c2ff',power:.9,range:2.2,pos:[0,1,0]}],motes:{n:120,kind:'spark',color:'#ffd6ec',color2:'#8a6cff',size:.016,box:[4,3,4],ahead:2.5,vel:[.2,.3,1.2]},look:{expo:1.1,con:.42,ap:.45,streak:.2,streakTint:[.9,.55,.95]}});
S.add('act5-eyes',T5,T6,{hero:'lunariond',cfg:place(2,13,{look:{eyeGlow:3.0},wisps:null}),idle:{from:3.8,rate:.1},
 cam:q=>({aim:q.bone('eye_L').lerp(q.bone('eye_R'),.5).add(V3(0,-.02,0)),yaw:mix(5,0,q.u),pitch:-3,dist:mix(2.05,1.5,q.u)}),setup:L=>{L.moon=moon(L,.24);},
 each:(q,L)=>{nudge(q.hero.bones.head,...turned(mix(-1,4,q.u),mix(19,14,q.u),5));night(L,.3,.8);L.moon(1,1.2);S.dim(.10,.2);L.lights.rim.intensity=8;L.lights.rim.color.set('#ffb0d8');},lights:[{type:'point',color:'#4a6cff',power:1.6,range:5,pos:[.5,.7,2.4]}],look:{expo:1.1,con:.45,streak:.25,streakTint:[.9,.55,.95]}});
const Y6=-22,DX=t=>mix(-.95,.95,t);
S.add('act5-dash',T6,T7,{place:'lunariond',cfg:place(Y6,9,QUIET,-46),guests:[{id:'player-a',turn:Y6+82,idle:{clip:'Run',from:.35,rate:1.15},path:T=>({at:out(.6,DX((T-T6)/(T7-T6)),Y6*RAD)})}],
 cam:q=>{inHand(q);const x=DX(q.u)*.62;return{pos:out(4.3,x,Y6*RAD).map((v,i)=>i===1?.38:v),aim:out(.6,x,Y6*RAD).map((v,i)=>i===1?.98:v),fov:32,shake:.3};},setup:L=>{calmCube(L,.9);boyGlow(L);L.moon=moon(L,.25);},
 each:(q,L)=>{night(L,.42,.8);L.moon(1,1.3);S.dim(.10,.2);L.lights.rim.intensity=7;L.lights.rim.color.set('#ffb0d8');cubeLight(L,q.guests[0].bone('cube'),.05,.3);faceLight(L,.6,.05,.6);L.boy.rim?.set('#ffe0dc').multiplyScalar(1.5);},
 lights:[{type:'point',color:'#7f86ff',power:.45,range:3,pos:[0,1,0]},{type:'point',color:'#c6c2ff',power:.9,range:2.2,pos:[0,1,0]}],look:{expo:1.1,con:.45,ap:.2,streak:.25,streakTint:[.9,.55,.95]}});
S.add('act5-pupil',T7,T8,{hero:'lunariond',cfg:place(2,13,{look:{eyeGlow:3.0},wisps:null}),idle:{from:3.8,rate:.1},
 cam:q=>({aim:q.bone('eye_L').lerp(q.bone('eye_R'),.5).add(V3(0,-.108,0)),yaw:0,pitch:-2,dist:mix(.80,.70,q.u)}),setup:L=>{L.moon=moon(L,.24);},each:(q,L)=>{nudge(q.hero.bones.head,...turned(3,13,5));night(L,.3,.8);L.moon(1,1.2);S.dim(.10,.2);L.lights.rim.intensity=8;},lights:[{type:'point',color:'#4a6cff',power:1.6,range:5,pos:[.3,.7,2.2]}],look:{expo:1.15,con:.45}});
// 5 ---------- the throw: one cube against the dark, and all the light goes into it
const TH=T4+3,Y8=-6;
S.add('act5-throw',T8,END,{place:'lunariond',cfg:place(Y8-6,17,QUIET),guests:[{id:'player-a',turn:-14,path:T=>({turn:mix(72,-14,ss(TH-.27,TH+.01,T))}),clips:[['Throw',{on:TH,hit:1.03,rate:1,hold:true}]]}],warp:T=>mix(1,.30,ss(TH+.04,TH+.35,T)),
 /* the cube flies along rays of the lens: first out to the free side beside him, then it grows evenly, ever faster, until it fills the picture */
 cam:q=>{const g=q.guests?.[0],L=S.live,pos=V3(...out(mix(3.05,2.85,ss(0,.45,q.u)),0,Y8*RAD)).add(V3(0,.62,0)),aim=V3(0,1.16,0);
  if(g&&q.T>=TH){const f=aim.clone().sub(pos).normalize(),r=V3(Math.cos(Y8*RAD),0,-Math.sin(Y8*RAD)),v=r.clone().cross(f),t=Math.tan(16.5*RAD);if(!L.from){const o=g.bone('cube').sub(pos),d=o.dot(f);L.from={d,x:o.dot(r)/d/t,y:o.dot(v)/d/t};}
   const k=cl((q.T-TH)/.90),d=L.from.d*(.36/L.from.d)**(k**1.4),side=ss(-.06,.12,k),home=ss(.38,1,k),x=mix(mix(L.from.x,1.02,side),.05,home),y=mix(mix(L.from.y,-.36,side),.02,home);cubeAt(g,pos.clone().addScaledVector(f,d).addScaledVector(r,x*t*d).addScaledVector(v,y*t*d),[k*4.2,k*5.5+.4,.3+k],1);}
  return{pos,aim,fov:33,focus:g?mix(pos.distanceTo(g.bone('head')),Math.max(.2,pos.distanceTo(g.bone('cube'))),ss(TH+.35,TH+.70,q.T)):3,shake:.4*hit(q.T,TH,.02,.5)};},
 setup:L=>{calmCube(L,.55);boyGlow(L);L.moon=moon(L,.23);L.threads=threads(L);L.scene.traverse(o=>{if(o.isPoints)o.visible=false;});},
 each:(q,L)=>{const g=q.guests[0],gone=ss(TH+.15,TH+.80,q.T),left=1-gone;cubeLight(L,g.bone('cube'),.0,-.25);faceLight(L,mix(-.2,.35,ss(TH-.2,TH+.1,q.T)),.04);L.lights.film1.color.set('#c6c2ff').lerp(C('#8fa6ff'),gone);L.boy.own.value=mix(1,.4,gone);L.boy.rim?.set('#ffd9a0').multiplyScalar(left);L.threads(g.bone('cube'),cl((q.T-TH-.06)/.80));night(L,.42*left,.8*left);hush(L,.45);L.moon(1,1.25*left,0,mix(.23,.15,gone*gone));S.dim(.25*left,.4*left+.01);L.lights.rim.intensity=7*left;L.lights.rim.color.set('#ffb0d8');},
 lights:[{type:'point',color:'#7f86ff',power:q=>(.6+.35*hit(q.T,TH,.1,.6))*(1-.7*ss(TH+.2,TH+.6,q.T)),range:4,pos:[0,1,0]},{type:'point',color:'#bcbcff',power:q=>.9-.45*hit(q.T,TH-.04,.12,.5)+.9*ss(TH+.15,TH+.5,q.T)-.5*ss(TH+.7,TH+.88,q.T),range:2.2,pos:[0,1,0]}],look:{expo:1.12,con:.42,ap:q=>mix(.28,.10,ss(TH,TH+.3,q.T)),near:.4,fade:q=>1-.985*ss(TH+.90,TH+.93,q.T),streak:q=>.2+.6*ss(TH+.2,TH+.8,q.T),streakTint:[.7,.6,1]}});
S.WORDS.push({text:'ONE CUBE CAN BRING BACK THE LIGHT',a:T4-.8,b:T4+1.75,y:.88,size:.062,track:.22,power:1.4,fill:['#ffffff','#b9c4ff'],dark:.15,in:.5,out:.35,grow:.02});
};
