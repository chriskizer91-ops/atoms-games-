// The film stage. Loads one scene of the game's viewer (character, place, light, effects: all unchanged) and films it.
// A film is a list of shots, see films/*.js and README.md. In the page everything is reached through  S.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '/web/meshopt_decoder.js';
import {makePost,LOOK} from './post.js';
const FPS=30,qs=new URLSearchParams(location.search),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),RAD=Math.PI/180;
/* the same chance every time: a shot drawn twice is the same shot */
let seed=1;Math.random=()=>{seed=(seed*48271)%2147483647;return seed/2147483647;};let clock=0;performance.now=()=>clock*1000;
const W=innerWidth,H=innerHeight,renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.localClippingEnabled=true;renderer.toneMapping=THREE.NoToneMapping;document.getElementById('view').append(renderer.domElement);
const camera=new THREE.PerspectiveCamera(30,W/H,.02,200),post=makePost(renderer,W,H),pmrem=new THREE.PMREMGenerator(renderer);
/* small helpers for films */
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},io=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10);},out=(a,b,x)=>1-(1-cl((x-a)/(b-a)))**3,inn=(a,b,x)=>cl((x-a)/(b-a))**3;
/** a value along keys [[time,value],...], smooth */
export const keys=(k,t)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0])return mix(k[i-1][1],k[i][1],ss(k[i-1][0],k[i][0],t));return k.at(-1)[1];};
/** a push that swells before the moment T0 and rings out after it: never a jump */
export const hit=(T,T0,pre=.10,post=.45)=>{const d=T-T0;return d<0?ss(-pre,0,d)**2:Math.exp(-d/post*3);};
export const wob=(t,s=0)=>Math.sin(t*1.13+s)*.5+Math.sin(t*2.31+s*1.7)*.3+Math.sin(t*3.77+s*2.9)*.2;
const S=window.S={THREE,renderer,camera,post,LOOK,cl,mix,ss,io,out,inn,keys,hit,wob,V3,SHOTS:[],SONG:null,shot:null,live:null,FPS,W,H};
S.add=(id,a,b,o)=>{S.SHOTS.push({id,a,b,...o});};
S.lows=()=>S.SONG?.hits.low||[];
/** how hard the drum is hitting right now, 0..1; swells into it */
S.drum=(T,kind='low',pre=.05,post=.32)=>{let m=0;for(const [t,k] of S.SONG?.hits[kind]||[]){if(t>T+pre)break;if(t<T-1.2)continue;m=Math.max(m,hit(T,t,pre,post)*cl(k/1.1));}return m;};

// ---------- loading, the same way the viewer does it
const skyMesh=e=>new THREE.Mesh(new THREE.SphereGeometry(60,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:new THREE.Color(e.top)},b:{value:new THREE.Color(e.horizon)},c:{value:new THREE.Color(e.bottom)},p:{value:e.sharp??.6}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;uniform float p;void main(){float y=normalize(d).y;gl_FragColor=vec4(y>0.?mix(b,a,pow(y,p)):mix(b,c,pow(-y,p*.7)),1.);}'}));
function envFrom(e){const s=new THREE.Scene();s.add(skyMesh(e));for(const p of e.panels||[]){const m=new THREE.Mesh(new THREE.PlaneGeometry(p.size[0],p.size[1]),new THREE.MeshBasicMaterial({color:new THREE.Color(p.color).multiplyScalar(p.power),side:THREE.DoubleSide}));m.position.set(...p.pos);m.lookAt(0,1,0);s.add(m);}return pmrem.fromScene(s,.03).texture;}
const files=new Map(),bytes=async u=>{if(!files.has(u)){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);files.set(u,await r.arrayBuffer());if(files.size>24)files.delete(files.keys().next().value);}return files.get(u).slice(0);};
const glb=async u=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await bytes(u),''),json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.json();};
const merge=(a,b)=>{for(const k in b||{})a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?merge({...a[k]},b[k]):b[k];return a;};
const dirOf=id=>new URL(`/web/chars/${id}/`,location.href);
const solid=root=>root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});

// ---------- an actor plays clips; the start is counted back so that the moment that matters falls on the beat
class Actor{
 constructor(gltf,cfg,spec,W2){this.gltf=gltf;this.root=gltf.scene;this.cfg=cfg;this.mixer=new THREE.AnimationMixer(gltf.scene);this.acts={};this.len={};for(const a of gltf.animations){this.acts[a.name]=this.mixer.clipAction(a);this.len[a.name]=a.duration;}
  this.cur=null;this.name='';this.w=0;const idle=spec.idle||{};this.idle={clip:idle.clip||(this.acts.Idle?'Idle':gltf.animations[0].name),from:idle.from||0,rate:idle.rate??1};
  this.todo=(spec.clips||[]).map(([name,o={}])=>{if(!this.acts[name])throw Error(`${spec.id}: no clip ${name}, has ${Object.keys(this.acts)}`);const rate=o.rate||1,from=o.from||0;const at=W2(o.on)-((o.hit??from)-from)/rate;return{name,rate,from,at,loop:!!o.loop,fade:o.fade??.18,hold:!!o.hold};}).sort((a,b)=>a.at-b.at);
  this.mixer.addEventListener('finished',()=>{if(!this.hold)this.play(this.idle.clip,{rate:this.idle.rate,loop:true,fade:.35});});this.play(this.idle.clip,{rate:this.idle.rate,from:this.idle.from,loop:true,fade:0});this.bones={};this.root.traverse(o=>{if(o.isBone)this.bones[o.name]??=o;});}
 play(n,{rate=1,from=0,loop=false,fade=.2,hold=false}={}){const a=this.acts[n];if(this.cur===a&&loop&&this.loop)return;const old=this.cur;a.reset();a.time=from;a.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,Infinity);a.clampWhenFinished=true;a.enabled=true;a.timeScale=rate;a.setEffectiveWeight(1);a.play();if(old&&old!==a){if(fade>0)old.crossFadeTo(a,fade,false);else old.stop();}this.cur=a;this.name=n;this.loop=loop;this.hold=hold;}
 step(dt,w){while(this.todo.length&&this.todo[0].at<=w){const c=this.todo.shift();this.play(c.name,{...c,from:c.from+Math.max(0,w-c.at)*c.rate});}this.mixer.update(dt);}
 phase(){return this.cur?this.cur.time/this.cur.getClip().duration:0;}
 /** where a bone is, in the world; names may be the beginning of the name */
 bone(n,off){const b=this.bones[n]||this.bones[Object.keys(this.bones).find(k=>k.startsWith(n))];if(!b)throw Error('no bone '+n+' in '+Object.keys(this.bones).slice(0,80));b.updateWorldMatrix(true,false);const p=b.getWorldPosition(V3());return off?p.add(V3(...off)):p;}
}
const composerStub={setPixelRatio(){},setSize(){},passes:[],render(){}};
/* dust, snow, embers, petals in the air around the lens: they give a picture its depth */
const MK={dust:[0,.0,.02,.35],snow:[0,-.28,.10,.9],ember:[1,.35,.18,1],petal:[2,-.18,.22,1],spark:[1,.10,.10,1],leaf:[2,-.22,.30,1],bubble:[3,.22,.06,.9]};
function motes(o){const [shape,vy,wobble,al]=MK[o.kind||'dust'],n=o.n||160,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('s',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const u={T:{value:0},c:{value:new THREE.Color(o.color||'#ffe2b0').multiplyScalar(o.power??1)},c2:{value:new THREE.Color(o.color2||o.color||'#ffe2b0').multiplyScalar(o.power??1)},mid:{value:V3()},box:{value:V3(...(o.box||[4,2.4,4]))},vel:{value:V3(...(o.vel||[.05,vy,.02]))},sz:{value:o.size||.008},wb:{value:o.wobble??wobble},al:{value:o.alpha??al},floorY:{value:o.floor??-99}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 s;uniform float T,sz,wb,floorY;uniform vec3 mid,box,vel;varying vec2 q;varying float k,r;void main(){q=position.xy;r=s.w;vec3 p=s.xyz*box+vel*T*(.5+s.w)+wb*vec3(sin(T*(.7+s.x)+s.y*40.),sin(T*(.5+s.y)+s.z*40.),cos(T*(.6+s.z)+s.x*40.));p=mod(p-mid+box*.5,box)-box*.5+mid;vec3 e=abs(p-mid)/box*2.;k=(1.-smoothstep(.7,1.,max(e.x,max(e.y,e.z))))*step(floorY,p.y);vec4 c=viewMatrix*vec4(p,1.);k*=smoothstep(.05,.35,-c.z);float z=sz*(.4+1.2*s.w*s.w);
  ${shape===2?'float t=s.x*6.28+T*(1.5+2.*s.y),f=cos(T*(2.+3.*s.z)+s.y*20.);vec2 d=vec2(q.x*(.3+.7*abs(f))*.7,q.y);c.xy+=mat2(cos(t),sin(t),-sin(t),cos(t))*d*z;':'c.xy+=q*z;'}gl_Position=projectionMatrix*c;}`,
  fragmentShader:`uniform vec3 c,c2;uniform float al,T;varying vec2 q;varying float k,r;void main(){float d=length(q),a;${['a=smoothstep(1.,.0,d);a*=a;','a=exp(-d*d*5.)*smoothstep(1.,.7,d)*(.6+.4*sin(T*7.*r+r*50.));','a=smoothstep(.0,.12,1.-q.y*q.y-abs(q.x));','a=smoothstep(1.,.92,d)*(.14+.7*smoothstep(.65,.96,d))+.7*smoothstep(.25,.1,length(q-vec2(-.35,.42)));'][shape]}a*=k*al;if(a<.004)discard;gl_FragColor=vec4(mix(c,c2,r)*a,a*${shape===1?'.05':'1.'});}`}));m.frustumCulled=false;m.renderOrder=9;m.userData.u=u;return m;}

// ---------- a shot
S.begin=async shot=>{
 if(S.live)S.end();seed=20261227;clock=0;S.shot=shot;const id=shot.place||shot.hero,dir=dirOf(id),at=p=>new URL(p,dir).href,cfg=merge(await json(at('model.json')),shot.cfg);
 const g=await glb(at('model.glb')),set=cfg.set&&shot.set!==false?await glb(at(cfg.set)):null,fx=cfg.fx&&shot.fx!==false?await import(at(cfg.fx)):null,scene=new THREE.Scene(),sky=skyMesh(cfg.sky);sky.name='sky';if(cfg.skyVisible!==false)scene.add(sky);scene.environment=envFrom(cfg.env||cfg.sky);scene.environmentIntensity=cfg.envIntensity??1;if(cfg.fog)scene.fog=new THREE.Fog(cfg.fog.color,cfg.fog.near,cfg.fog.far);
 const lights={},base=[];const light=(l,i)=>{const L=l.type==='point'?new THREE.PointLight(l.color,l.power,l.range||0,l.decay??2):l.type==='spot'?new THREE.SpotLight(l.color,l.power,0,l.angle||.6,.6):new THREE.DirectionalLight(l.color,l.power);L.position.set(...l.pos);L.name=l.name||'light'+i;if(L.target){L.target.position.set(...(l.target||cfg.camera.target));scene.add(L.target);}
  if(l.shadow){L.castShadow=true;const q=l.map??2048;L.shadow.mapSize.set(q,q);L.shadow.radius=l.soft??4;L.shadow.bias=-.0004;L.shadow.normalBias=l.normalBias??.012;const c=L.shadow.camera,r=l.shadow;if(c.isOrthographicCamera){c.left=c.bottom=-r;c.right=c.top=r;}c.near=.05;c.far=40;c.updateProjectionMatrix();}scene.add(L);lights[L.name]=L;base.push([L,l.power]);return L;};
 (cfg.lights||[]).forEach(light);solid(g.scene);scene.add(g.scene);if(set){set.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!/ground|floor/i.test(o.name);}});scene.add(set.scene);}
 /* the clock of the world may run slower than the song (warp): count it out once, to know when a move has to begin */
 const warm=shot.warm??2.2,A0=shot.a-warm,N=Math.ceil((shot.b-A0)*240)+2,tab=new Float64Array(N);const wp=shot.warp;for(let i=1;i<N;i++){const T=A0+(i-.5)/240;tab[i]=tab[i-1]+(wp&&T>shot.a?wp(T):1)/240;}const W2=T=>{const x=(T-A0)*240;if(x<=0)return(T-A0);const i=Math.min(N-2,x|0);return x>N-1?tab[N-1]+(T-shot.b):mix(tab[i],tab[i+1],x-i);};
 const live=S.live={scene,cfg,set,lights,base,T:A0,W2,w:0,guests:[],actors:[],junk:[]},controls={target:V3(...cfg.camera.target),addEventListener(){},removeEventListener(){},update(){},enabled:true};camera.fov=cfg.camera.fov||30;camera.updateProjectionMatrix();
 {const c=cfg.camera,y=c.yaw*RAD,p=c.pitch*RAD;camera.position.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)).multiplyScalar(c.dist).add(controls.target);camera.lookAt(controls.target);camera.updateMatrixWorld();}
 const ctx={THREE,renderer,camera,controls,composer:composerStub,bloom:{strength:0,radius:0,threshold:1},scene,cfg,add:o=>scene.add(o)};
 const hero=live.hero=new Actor(g,cfg,{id,...(shot.place?{}:{clips:shot.clips,idle:shot.idle})},W2);live.actors.push(hero);
 const kind=/person\.js|person_place|square\.js|\/fx\.js/.test(cfg.fx||'')&&/^(player|juniper|trainer|villager)/.test(id)?'person':'creature';
 hero.fx=fx?.setup?.({...ctx,gltf:g,set,mixer:hero.mixer,pair:null,style:cfg.style||(kind==='person'?'toon':'real'),id,getClip:()=>hero.name,getClipTime:()=>hero.phase()})||null;if(shot.place||shot.hideHero)g.scene.visible=false;
 for(const s of shot.guests||[]){const d2=dirOf(s.id),c2=merge(await json(new URL('model.json',d2).href),s.cfg),g2=await glb(new URL('model.glb',d2).href),person=/^(player|juniper|trainer|villager)/.test(s.id)||s.person,m=await import(person?(s.id==='player-a'?'/web/chars/player-a/fx.js':'/web/fx/person.js'):'/web/fx/creature.js');
  solid(g2.scene);const holder=new THREE.Group();holder.position.set(...(s.at||[0,0,0]));holder.rotation.y=(s.turn||0)*RAD;holder.scale.setScalar(s.size||1);scene.add(holder);holder.add(g2.scene);if(s.noShadow)g2.scene.traverse(o=>{o.castShadow=false;});
  const a=new Actor(g2,c2,s,W2);a.holder=holder;a.spec=s;a.id=s.id;a.fx=m.setup?.({...ctx,gltf:g2,set:null,cfg:{...c2,effects:s.effects===false?[]:c2.effects},mixer:a.mixer,pair:null,guest:{stop:[]},style:person?'toon':'real',id:s.id,getClip:()=>a.name,getClipTime:()=>a.phase()})||null;live.guests.push(a);live.actors.push(a);}
 (shot.lights||[]).forEach((l,i)=>{const p=l.power,L=light({...l,power:typeof p==='function'?0:p,name:l.name||'film'+i},i);if(typeof p==='function')L.userData.power=p;if(l.on)L.userData.on=l.on;});
 live.motes=[].concat(shot.motes||[]).map(o=>{const m=motes(o);m.userData.o=o;scene.add(m);return m;});
 live.ctx=ctx;live.controls=controls;live.q=null;await shot.setup?.(live,S);
 for(const [n,on] of Object.entries(shot.show||{}))scene.traverse(o=>{if(o.name===n||new RegExp(n).test(o.name))o.visible=on;});
 post.cut();while(live.T<shot.a-1e-6)step(Math.min(1/30,shot.a-live.T));post.cut();return{a:shot.a,b:shot.b};
};
function step(dT){const L=S.live,w0=L.W2(L.T),w1=L.W2(L.T+dT),dt=Math.max(1e-6,w1-w0);L.T+=dT;L.w=w1;clock=100+w1;
 for(const a of L.actors){if(a.holder&&a.spec.path){const p=a.spec.path(L.T,S);if(p.at)a.holder.position.set(...p.at);if(p.turn!=null)a.holder.rotation.y=p.turn*RAD;if(p.tilt!=null)a.holder.rotation.x=p.tilt*RAD;if(p.roll!=null)a.holder.rotation.z=p.roll*RAD;if(p.size!=null)a.holder.scale.setScalar(p.size);}a.step(dt,w1);}
 L.scene.updateMatrixWorld(true);place(L.T);for(const a of L.actors)a.fx?.update?.(dt,100+w1);place(L.T);
 L.shot?.step?.(dt,L.T);for(const m of L.motes){const u=m.userData.u;u.T.value=w1;u.mid.value.copy(camera.position).addScaledVector(camera.getWorldDirection(V3()),(m.userData.o.ahead??1.2));}}
/* what a shot's functions are given: T song time, t seconds since the cut, u 0..1 through the shot, the hero, the drums */
function moment(T){const L=S.live,s=S.shot,h=L.hero;return{T,t:T-s.a,u:cl((T-s.a)/(s.b-s.a)),left:s.b-T,hero:h,guests:L.guests,bone:(n,o)=>h.bone(n,o),at:h.root.position,drum:(k,a,b)=>S.drum(T,k,a,b),live:L};}
function place(T){const L=S.live,s=S.shot,c=L.cfg.camera,q=moment(T),d=s.cam?.(q,S)||{},aim=d.aim?(d.aim.isVector3?d.aim.clone():V3(...d.aim)):V3(...c.target).add(L.hero.root.position),yaw=(d.yaw??c.yaw)*RAD,pitch=(d.pitch??c.pitch)*RAD,dist=d.dist??c.dist*(d.k??1);
 if(d.shift)aim.add(V3(...d.shift));if(d.pos)camera.position.copy(d.pos.isVector3?d.pos:V3(...d.pos));else camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(aim);
 if(d.minY!=null)camera.position.y=Math.max(camera.position.y,d.minY);camera.up.set(0,1,0);const sh=d.shake||0;const jx=sh*wob(T*9.1,1),jy=sh*wob(T*10.3,5);camera.lookAt(aim);camera.rotateY(jx*.02+(d.pan||0)*RAD);camera.rotateX(jy*.02+(d.tilt||0)*RAD);camera.rotateZ(((d.roll||0)+sh*wob(T*8.3,9)*.6)*RAD);camera.fov=d.fov??c.fov??30;camera.updateProjectionMatrix();camera.updateMatrixWorld();L.controls.target.copy(aim);L.focus=d.focus||camera.position.distanceTo(aim);L.q=q;}
const val=(x,q)=>typeof x==='function'?x(q,S):Array.isArray(x)?x.map(y=>typeof y==='function'?y(q,S):y):x;
/** draws the picture at song time T (T must not run backwards inside a shot) */
S.frame=T=>{const L=S.live,s=S.shot,n=Math.max(1,Math.round(val(s.sub??1,moment(T)))),sh=.55/FPS;const T1=T-1/FPS;while(L.T<T1-1e-6)step(Math.min(1/FPS,T1-L.T));post.mark(camera);while(L.T<T-1e-6)step(T-L.T);
 for(let i=0;i<n;i++){if(i)step(sh/n);const q=L.q;s.each?.(q,L,S);for(const [l] of L.base){const p=l.userData.power;if(p)l.intensity=p(q,S);l.userData.on?.(l,q,S);}
  if(n>1){const a=i*2.4,r=.35;camera.setViewOffset(W,H,Math.cos(a)*r,Math.sin(a)*r,W,H);}renderer.toneMapping=THREE.NoToneMapping;post.expose(L.scene,camera,n,i);if(n>1)camera.clearViewOffset();}
 const P={};for(const k in LOOK)P[k]=val(s.look?.[k]??S.LOOKS?.[s.mood]?.[k]??S.BASE?.[k]??LOOK[k],L.q);P.expo*=L.cfg.exposure??1;post.develop(camera,P,T,L.focus,n,letters(T));renderer.setRenderTarget(null);};
// ---------- words: drawn as light into the picture, letter by letter, so that they glow like everything else
/* S.WORDS.push({text,a,b,y:.5,size:.06 (of the height),font:'Cinzel',weight:600,track:.2,power:1.4,dark:.0,fill:['#fff','#ffd98a'],grow:.04,in:.5,out:.4,x:.5,wave:true}) */
S.WORDS=[];const page=document.createElement('canvas');page.width=W;page.height=H;const pen=page.getContext('2d'),paper=new THREE.CanvasTexture(page);paper.colorSpace=THREE.NoColorSpace;paper.minFilter=THREE.LinearFilter;paper.generateMipmaps=false;paper.premultiplyAlpha=true;
function letters(T){const on=S.WORDS.filter(w=>T>=w.a&&T<w.b);if(!on.length)return null;pen.clearRect(0,0,W,H);let dark=0,pow=[0,0,0];for(const w of on){const size=(w.size||.06)*H,t=T-w.a,left=w.b-T,I=w.in??.5,O=w.out??.4;pen.font=`${w.weight||600} ${size}px '${w.font||'Cinzel'}'`;pen.textBaseline='middle';pen.textAlign='center';
  const tr=(w.track??.2)*size*(1+(w.grow??.05)*t),L=[...w.text],wd=L.map(c=>pen.measureText(c).width),tot=wd.reduce((a,b)=>a+b,0)+tr*(L.length-1);let x=W*(w.x??.5)-tot/2;const g=pen.createLinearGradient(0,H*(w.y??.5)-size*.42,0,H*(w.y??.5)+size*.42),f=[].concat(w.fill||['#ffffff']);f.forEach((c,i)=>g.addColorStop(f.length>1?i/(f.length-1):0,c));
  L.forEach((c,i)=>{const d=w.wave===false?0:Math.abs(i-(L.length-1)/2)/L.length*.5,k=ss(d*I,d*I+I,t)*ss(0,O,left);if(k>0){pen.globalAlpha=k;const bl=(1-k)*size*.10;pen.filter=bl>.4?`blur(${bl.toFixed(1)}px)`:'none';pen.fillStyle=g;pen.fillText(c,x+wd[i]/2,H*(w.y??.5)+(1-k)*size*.06);}x+=wd[i]+tr;});
  pen.globalAlpha=1;pen.filter='none';const e=ss(0,I,t)*ss(0,O,left);dark=Math.max(dark,(w.dark||0)*e);const p=w.power??1.4;pow=pow.map(q=>Math.max(q,typeof p==='function'?p(T,S):p));}paper.needsUpdate=true;return{texture:paper,dark,power:pow};}
S.dim=(key,env)=>{const L=S.live;for(const [l,p] of L.base)if(!l.userData.power&&!l.name.startsWith('film'))l.intensity=p*key;L.scene.environmentIntensity=(L.cfg.envIntensity??1)*env;};
S.grab=(q=.95)=>renderer.domElement.toDataURL('image/jpeg',q);
S.end=()=>{const L=S.live;if(!L)return;for(const a of L.actors)try{a.fx?.dispose?.();}catch(e){}const seen=new Set();L.scene.traverse(o=>{o.geometry?.dispose();o.shadow?.map?.dispose();for(const m of [].concat(o.material||[])){if(seen.has(m))continue;seen.add(m);for(const v of Object.values(m))v?.isTexture&&v.dispose();m.dispose();}});L.scene.environment?.dispose();S.live=null;};
S.fonts=async L=>{for(const [n,u,w] of L){const f=new FontFace(n,`url(${u})`,{weight:String(w||400)});await f.load();document.fonts.add(f);}};
/** opens a film; "film:part" opens only that part of it (films/film.js decides what that means) */
S.film=async n=>{S.SHOTS=[];S.WORDS=[];S.LOOKS={};S.BASE={};const [f,part]=n.split(':'),m=await import(`/films/${f}.js`);await m.default(S,part);S.SHOTS.sort((x,y)=>x.a-y.a);return S.SHOTS.map(s=>[s.id,s.a,s.b]);};
S.ready=true;
