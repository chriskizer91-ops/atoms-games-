import {B} from '../silence_before_the_drop.js';
/* ACT 2: the first drop. One signature move per drum. A cut comes three pictures before its drum, so that the eye sees the blow fall exactly on it. */
export default async S=>{const {V3,ss,mix,hit,out,keys,THREE}=S;
const {kit,KINDS}=await import('/web/fx/blocks.js');
KINDS.a2fire=[0,-.45,2.4,.08,.55,.055,'#ffb838','#ff5a0c',1.2];
KINDS.a2foam=[3,2.4,1.6,.04,.9,.05,'#ffffff','#bfe4ff',0,.55];
KINDS.a2water=[2,3.2,.5,0,1.1,.016,'#e8fbff','#7fd0ff',0,.9];
const P=.1,H=[19.80,21.30,23.30,25.30,26.80,27.80,29.30,31.30,33.30,34.80],cut=H.map((h,i)=>i?h-P:h).concat(B(17));
/** the world almost stands still right after the blow, then runs on */
const slow=(h,d=.7,a=.05,b=.5)=>T=>1-d*ss(h+a,h+a+.1,T)*(1-ss(h+b,h+b+.35,T));
/** things that happen at a song time, in step with the slowed world; own particle kit */
const rig=(L,cues=[],tick)=>{const K=kit({...L.ctx,gltf:{scene:L.hero.root}});cues=cues.map(c=>[...c]);L.shot={step(dt,T){K.update(dt,100+L.w);for(const c of cues)if(c[1]&&T>=c[0]){const f=c[1];c[1]=null;f(K,L);}tick?.(dt,T,K);}};return K;};
/** the painted sky of a place, darker or tinted: c -> c*mul+add */
const dome=(L,mul,add=[0,0,0])=>L.scene.traverse(o=>{const m=o.material;if(o.renderOrder===-10&&m?.isShaderMaterial&&/gl_FragColor=vec4\(max\(c,0\.\),1\.\)/.test(m.fragmentShader)){const f=a=>`vec3(${a.map(x=>x.toFixed(4))})`;m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(max(c,0.),1.)',`gl_FragColor=vec4(max(c*${f(mul)}+${f(add)},0.),1.)`);m.needsUpdate=true;}});
/** pieces of the ground thrown up at T0: they fly by the clock of the world */
const debris=(L,T0,{n=40,at=[0,0,0],r=.6,up=3,wide=1.6,size=.07,color='#2a2422',glow='#000000',power=0,g=6,toward=[0,0,0],shape='rock'})=>{
 const geo=shape==='ice'?new THREE.OctahedronGeometry(1,0):new THREE.DodecahedronGeometry(1,0);if(shape==='ice')geo.scale(.45,1.3,.45);const mat=new THREE.MeshStandardMaterial({color,roughness:shape==='ice'?.15:.95,flatShading:true,emissive:glow,emissiveIntensity:power}),m=new THREE.InstancedMesh(geo,mat,n),R=Math.random,D=[];m.castShadow=true;m.frustumCulled=false;
 for(let i=0;i<n;i++){const a=R()*6.283,q=.3+.7*R();D.push({p:V3(at[0]+Math.cos(a)*r*q,at[1],at[2]+Math.sin(a)*r*q),v:V3(Math.cos(a)*wide*(.3+R())+toward[0]*R(),up*(.35+.75*R()),Math.sin(a)*wide*(.3+R())+toward[2]*R()),s:size*(.25+R()**2.2),ax:V3(R()-.5,R()-.5,R()-.5).normalize(),w:(R()-.5)*14});}
 L.scene.add(m);const w0=L.W2(T0),M=new THREE.Matrix4,Q=new THREE.Quaternion,p=V3(),sc=V3();return()=>{const t=L.w-w0;m.visible=t>=0;if(t<0)return;D.forEach((d,i)=>{const y=d.p.y+d.v.y*t-.5*g*t*t;p.set(d.p.x+d.v.x*t,y,d.p.z+d.v.z*t);Q.setFromAxisAngle(d.ax,d.w*t);m.setMatrixAt(i,M.compose(p,Q,sc.setScalar(y<-.15&&t>.1?0:d.s)));});m.instanceMatrix.needsUpdate=true;};};
/** lightning from the sky: jagged ribbons that face the lens, with branches; k = how bright now */
const lightning=(L,from,to,{color='#b48cff',w=.035,n=60,jag=.11,arms=4,power=5}={})=>{const R=Math.random,path=(a,b,n,j)=>{let P=[a.clone(),b.clone()],k=a.distanceTo(b)*j;while(P.length<n){const Q=[];for(let i=0;i<P.length-1;i++)Q.push(P[i],P[i].clone().lerp(P[i+1],.4+.2*R()).add(V3((R()-.5)*k*2,(R()-.5)*k*.5,(R()-.5)*k*1.2)));Q.push(P.at(-1));P=Q;k*=.56;}return P;};
 const main=path(V3(...from),V3(...to),n,jag),N=main.length-1,lines=[[main,1]];for(let i=0;i<arms;i++){const k=2+Math.floor(R()*(N*.75)),a=main[k],s=R()<.5?-1:1,l=a.distanceTo(main[N]);lines.push([path(a,a.clone().add(V3(s*(.2+.35*R())*l,-(.3+.35*R())*l,(R()-.5)*.4*l)),12,jag*1.3),.5]);}
 const tot=lines.reduce((s,l)=>s+l[0].length,0),mk=(col,wd,op)=>{const g=new THREE.BufferGeometry,ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(tot*6),3));let o=0;for(const [p] of lines){for(let i=0;i<p.length-1;i++)ix.push(o+i*2,o+i*2+1,o+i*2+3,o+i*2,o+i*2+3,o+i*2+2);o+=p.length*2;}g.setIndex(ix.map(x=>x));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(power),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}));m.frustumCulled=false;m.renderOrder=8;m.userData={wd,op};L.scene.add(m);return m;},ms=[mk(color,w*1.0,.10),mk(color,w*.42,.5),mk('#ffffff',w*.2,1)];
 return k=>{const cam=S.camera.position;for(const m of ms){m.visible=k>.01;if(!m.visible)continue;m.material.opacity=Math.min(1,k*m.userData.op);const a=m.geometry.attributes.position;let o=0;for(const [p,f] of lines)for(let i=0;i<p.length;i++){const t=p[Math.min(p.length-1,i+1)].clone().sub(p[Math.max(0,i-1)]),e=t.cross(cam.clone().sub(p[i])).normalize().multiplyScalar(m.userData.wd*f*(f<1?1-i/p.length*.85:1));a.setXYZ(o++,p[i].x+e.x,p[i].y+e.y,p[i].z+e.z);a.setXYZ(o++,p[i].x-e.x,p[i].y-e.y,p[i].z-e.z);}a.needsUpdate=true;}};};
/** how a stroke of lightning burns: there at once, a dip, one more swell, gone */
const stroke=(T,h)=>T<h-.035?0:Math.max(ss(h-.035,h,T)*Math.exp(-Math.max(0,T-h)*13),.7*ss(h+.12,h+.17,T)*Math.exp(-Math.max(0,T-h-.17)*7));
/** a huge sun or moon that stands behind the hero */
const disc=(L,pos,size,halo,low,high)=>{const v=a=>`vec3(${a.map(x=>x.toFixed(3))})`,m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;void main(){float r=length(q),d=smoothstep(.40,.385,r),g=exp(-r*r*5.)*smoothstep(1.,.7,r);gl_FragColor=vec4(mix(${v(halo)}*g*.8,mix(${v(low)},${v(high)},smoothstep(-.4,.4,q.y)),d),max(d,g*.7));}`}));m.scale.setScalar(size);m.position.set(...pos);m.lookAt(0,1,0);m.renderOrder=-9;m.frustumCulled=false;L.scene.add(m);return m;};
const near=(h,a=.05,b=.10)=>q=>q.T>h-a&&q.T<h+b?3:1;

/* 1 INFERNOTOAD: the slam. The blow knocks the lens back */
{const h=19.83;S.add('act2-toad',cut[0],cut[1],{hero:'infernotoad',clips:[['MagmaSlam',{on:h,hit:1.155}]],warp:slow(h,.5,.10,.4),sub:near(h,.05,.1),
 setup:L=>{L.rocks=debris(L,h,{n:70,at:[0,0,.45],r:.45,up:3.4,wide:1.5,toward:[-.3,0,.3],size:.05,color:'#1a1210',glow:'#ff3a04',power:.03});rig(L,[[h,K=>{K.ring({at:[0,0,.35],size:2.6,color:'#ff7a28',life:.7,y:.05,alpha:.9,soft:.10});for(let i=0;i<10;i++){const a=(i+.5)/10*6.283,x=Math.sin(a),z=Math.cos(a);K.burst({kind:'a2fire',at:[x*.95,.03,.1+z*.95],n:14,speed:1.7,dir:[x,.9,z],spread:.35,size:1.1,jitter:.1});}K.burst({kind:'ember',at:[0,.1,.2],n:200,speed:3.4,dir:[0,.8,-.2],spread:2,size:1.3,jitter:.5});K.burst({kind:'smoke',at:[0,.02,.4],n:30,speed:1.6,spread:1.7,size:1.6,jitter:.3});}]]);},
 each:(q,L)=>L.rocks(),
 cam:q=>({aim:q.bone('head').lerp(V3(0,.66,.1),.75),yaw:mix(-30,-22,q.u),pitch:mix(-11,-4,q.u),dist:mix(1.75,2.6,out(h-.02,h+.5,q.T))-.35*ss(h+.5,cut[1],q.T),shift:[.12,.04,0],fov:40,roll:mix(7,3,q.u),shake:1.4*hit(q.T,h,.04,.55),minY:.12}),
 lights:[{type:'point',color:'#ff6a1c',pos:[0,.35,.9],range:5,power:q=>.6+4*hit(q.T,h,.05,.8)},{type:'dir',color:'#38d8d0',pos:[3,2.2,-3],power:3}],
 motes:[{kind:'ember',n:110,color:'#ffb050',color2:'#ff4a10',size:.012,box:[4,2.6,4],vel:[.3,.8,.2],power:3}],
 look:{expo:q=>.9-.12*hit(q.T,h,.05,.4),flash:q=>.04*hit(q.T,h,.03,.2),flashTint:[1,.45,.12],ap:.45,sharp:.2,near:.8,haze:.05,hazeTint:[.16,.05,.02],hazeTop:.7,streak:.25,streakTint:[1,.45,.15],bloom:.32,con:.45,shadow:[-.005,.012,.02]}});}

/* 2 STORMEEL: it calls the sky down */
{const h=H[1],h2=22.30;S.add('act2-stormeel',cut[1],cut[2],{hero:'stormeel',clips:[['Thunder',{on:h,hit:1.12}]],warp:slow(h,.6,.12,.6),cfg:{lights:undefined},
 setup:L=>{dome(L,[.20,.13,.42],[.012,.004,.03]);const o=[1.5,2.0,.2];L.b1=lightning(L,[2.6,7.5,-2.5],[1.45,2.0,.1],{color:'#a878ff',w:.045,arms:6});L.b2=lightning(L,[-3.2,7.5,-4.5],[-2.6,.0,-3.6],{color:'#c49cff',w:.035,arms:6});L.b3=lightning(L,[4.6,7,-5],[3.9,0,-4.2],{color:'#a878ff',w:.03,arms:5});rig(L,[[h,K=>{K.burst({kind:'magic',at:o,n:60,speed:2.4,spread:3,size:1.6});K.ring({at:[.6,0,.2],size:3,color:'#c8ff7a',life:.9,y:.05,alpha:.6,soft:.12});}],[h2,K=>K.burst({kind:'magic',at:o,n:50,speed:2.2,spread:3,size:1.4})]]);},
 each:(q,L,S)=>{L.b1(stroke(q.T,h));L.b2(stroke(q.T,h2));L.b3(stroke(q.T,h2+.06)*.8);S.dim(.42,.45);},
 cam:q=>({aim:q.bone('head').lerp(V3(.75,1.5,0),mix(.68,.6,q.u)),yaw:mix(6,26,q.u),pitch:mix(-6,-1,q.u),dist:mix(5.0,4.2,ss(0,1,q.u)),fov:36,roll:-6,shake:.8*hit(q.T,h,.04,.5)+.5*hit(q.T,h2,.04,.4),minY:.2}),
 lights:[{type:'dir',color:'#b38cff',pos:[2.6,4,-3.5],power:q=>2.4+8*stroke(q.T,h)+7*stroke(q.T,h2)},{type:'point',color:'#d8ff70',pos:[1.2,1.8,1.2],range:7,power:q=>8+20*stroke(q.T,h)}],
 motes:[{kind:'spark',n:120,color:'#d6ff80',color2:'#b48cff',size:.018,box:[7,4,7],vel:[.2,.35,.1],power:2,ahead:4}],
 look:{expo:1.15,con:.42,haze:.05,hazeTint:[.07,.04,.16],hazeTop:1,ap:.10,sharp:.3,streak:.35,streakTint:[.65,.45,1],shadow:[.012,0,.035],flash:q=>.05*stroke(q.T,h)+.03*stroke(q.T,h2),flashTint:[.75,.65,1]}});}

/* 3 RIMEDRAKE: the ice breaks out of the ground */
{const h=H[2];S.add('act2-rimedrake',cut[2],cut[3],{hero:'rimedrake',clips:[['IceStorm',{on:h,hit:1.50}]],warp:slow(h,.55,.16,.6),
 cfg:{ice:{sky:['#040a26','#12357a','#4a8fd0','#bfe4ff'],aurora:.9}},
 setup:L=>{const g=new THREE.CylinderGeometry(.62,1,1,6,1);g.translate(0,.5,0);const t=new THREE.ConeGeometry(.62,.42,6,1);t.translate(0,1.21,0);const n=22,mat=new THREE.MeshPhysicalMaterial({color:'#6fc4ff',roughness:.08,metalness:0,clearcoat:1,flatShading:true,transparent:true,opacity:.86,emissive:'#1a6ad8',emissiveIntensity:.35,envMapIntensity:1.6}),A=new THREE.InstancedMesh(g,mat,n),C=new THREE.InstancedMesh(t,mat,n),D=[],R=Math.random;for(const m of[A,C]){m.frustumCulled=false;m.castShadow=true;L.scene.add(m);}
  for(let i=0;i<n;i++){const back=i<14,a=back?(120+i/13*170)*Math.PI/180:0,r=back?1.7+.9*R():0,p=back?V3(Math.sin(a)*r*1.35,-.05,Math.cos(a)*r):V3([-1.5,-1.05,1.35,1.75,-1.9,2.1,-.75,1.1][i-14],-.05,[.95,1.35,.9,.35,.3,1.0,1.75,1.45][i-14]);const o=p.clone().setY(0).normalize();D.push({p,h:back?.9+1.5*R():.28+.35*R(),w:back?.16+.12*R():.07+.05*R(),q:new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),V3(o.x*.5,1,o.z*.5).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),R()*3)),d:-.04+.12*R()});}
  const M=new THREE.Matrix4,s=V3();const kk=kit({...L.ctx,gltf:{scene:L.hero.root}});for(const m of[A,C]){const c=kk.crystal(m,{color:'#7cc8ff',glow:'#9fdcff',power:.3,env:1.5,flat:true,scale:5});if(c?.isMaterial)m.material=c;m.material.transparent=true;m.material.opacity=.9;}L.ice=T=>{D.forEach((d,i)=>{const t=T-h-d.d+.05,k=t<=0?0:Math.min(1,out(0,.16,t))*(1+.12*Math.exp(-t*9)*Math.sin(t*30));s.set(d.w,Math.max(1e-4,d.h*k),d.w);M.compose(d.p,d.q,s);A.setMatrixAt(i,M);C.setMatrixAt(i,M);});A.instanceMatrix.needsUpdate=C.instanceMatrix.needsUpdate=true;A.visible=C.visible=T>h-.05;};
  L.rocks=debris(L,h,{n:60,at:[0,0,0],r:1.3,up:3.6,wide:1.4,toward:[-1,0,1.5],size:.07,color:'#bfe6ff',glow:'#2a7ae0',power:.4,shape:'ice'});
  rig(L,[[h,K=>{for(let i=0;i<10;i++){const a=i/10*6.283;K.burst({kind:'frost',at:[Math.cos(a)*1.2,.1,Math.sin(a)*1.2],n:22,speed:2,spread:1.4,size:2});K.burst({kind:'snow',at:[Math.cos(a)*1.3,.1,Math.sin(a)*1.3],n:26,speed:2.4,spread:1.4,size:2.2});}K.ring({at:[0,0,0],size:4,color:'#9fe0ff',life:.8,y:.05,alpha:.8,soft:.1});}]]);},
 each:(q,L,S)=>{L.ice(q.T);L.rocks();S.dim(.8,.8);},
 cam:q=>({aim:q.bone('head').lerp(V3(0,1.25,0),.6),yaw:mix(-42,-14,ss(0,1,q.u)),pitch:mix(-9,-1,q.u),dist:mix(2.7,3.3,out(h-.05,h+.7,q.T))-.35*ss(h+.7,cut[3],q.T),fov:36,roll:mix(5,-2,q.u),shift:[0,.05,0],shake:1.0*hit(q.T,h,.04,.6),minY:.16}),
 lights:[{type:'point',color:'#5ab4ff',pos:[0,.4,-1.6],range:7,power:q=>8+34*hit(q.T,h,.05,1)},{type:'dir',color:'#ff9ad0',pos:[-4,2.4,-4],power:2.0}],
 motes:[{kind:'snow',n:240,color:'#eaf6ff',size:.014,box:[6,4,6],vel:[1.6,-.5,.7],ahead:3}],
 look:{expo:.86,con:.42,bloom:.42,ap:.3,sharp:.25,haze:.05,hazeTint:[.12,.26,.55],hazeTop:.8,streak:.25,streakTint:[.4,.7,1],flash:q=>.05*hit(q.T,h,.03,.25),flashTint:[.6,.85,1]}});}

/* 4 SUNMANE: a sun goes up under a black sky */
{const h=H[3];S.add('act2-sunmane',cut[3],cut[4],{hero:'sunmane',clips:[['BlazeMane',{on:h,hit:.56}]],warp:slow(h,.55,.12,.5),cfg:{look:{storm:{sun:[-.35,.16,-.9]}}},
 setup:L=>{dome(L,[.55,.5,.85]);let F;const K0=rig(L,[[h,K=>{K.burst({kind:'a2fire',bone:'head',at:[0,1.9,-.1],n:170,speed:3.6,spread:3,size:2.4,jitter:.5});K.burst({kind:'ember',at:[0,1.8,0],n:260,speed:4.2,spread:3,size:2.2,jitter:.5});K.ring({at:[0,0,.2],size:4,color:'#ffa030',life:.8,y:.05,alpha:.8,soft:.10});}]],(dt,T)=>{const p=1.5*ss(h-.06,h+.10,T)*(1-.25*ss(h+.3,h+1.2,T));F?.forEach((f,i)=>f.power=p*(1-.12*(i%3)));});F=[[0,.95,.62],[.5,.72,.5],[-.5,.72,.5],[.86,.28,.42],[-.86,.28,.42]].map(([x,y,z])=>K0.flame({bone:'head',off:[x,y,-.35],size:z,height:z*2.6,colors:['#ff4a06','#ff9a1e','#ffe28a'],light:0}));},
 each:(q,L,S)=>S.dim(.60,.45),
 cam:q=>({aim:q.bone('head').lerp(V3(0,1.75,.4),.6),yaw:mix(28,14,q.u),pitch:mix(-13,-8,q.u),dist:mix(3.1,3.8,out(h-.04,h+.6,q.T))-.4*ss(h+.5,cut[4],q.T),fov:38,roll:-5,shift:[-.28,.12,0],shake:.9*hit(q.T,h,.04,.5),minY:.2}),
 lights:[{type:'point',color:'#ff8a20',pos:[0,2.4,-.9],range:9,power:q=>4+12*hit(q.T,h,.05,1.1)},{type:'dir',color:'#ffb050',pos:[-3.5,3,-6],power:3.2}],
 motes:[{kind:'ember',n:200,color:'#ffd070',color2:'#ff8a20',size:.018,box:[7,4.5,7],vel:[.9,.8,.3],power:3,ahead:3.5}],
 look:{expo:.8,con:.5,bloom:.32,ap:.32,sharp:.25,shafts:.35,sun:[-35,16,-90],shaftTint:[1,.6,.3],haze:.03,hazeTint:[.10,.07,.16],hazeGlow:[.4,.16,.03],hazeTop:1.2,streak:.25,streakTint:[1,.5,.2],flash:q=>.05*hit(q.T,h,.03,.25),flashTint:[1,.55,.15]}});}

/* 5 BONEPANTHER: violet fire */
{const h=H[4];S.add('act2-panther',cut[4],cut[5],{hero:'bonepanther',clips:[['BoneRattle',{on:h,hit:.92}]],warp:slow(h,.5,.12,.4),
 setup:L=>{disc(L,[9,10,-38],17,[.30,.10,.85],[.55,.30,1.3],[.95,.75,1.7]);rig(L,[[h,K=>{K.burst({kind:'shade',bone:'jaw',at:[0,.9,.6],n:40,speed:1.8,spread:1.6,size:2.6});K.burst({kind:'magic',at:[0,1,.6],n:80,speed:2.8,spread:2.4,size:1.5});K.ring({at:[0,0,.3],size:3.4,color:'#a060ff',life:.7,y:.05,alpha:.8,soft:.1});}]]);},
 each:(q,L,S)=>S.dim(.85,.6),
 cam:q=>({aim:q.bone('head').lerp(V3(0,1,.7),.5),yaw:mix(-24,-12,q.u),pitch:mix(-9,-6,q.u),dist:mix(2.7,2.0,q.u)+.3*hit(q.T,h,.05,.6),shift:[0,.12,0],fov:42,roll:6,shake:.9*hit(q.T,h,.04,.5),minY:.2}),
 lights:[{type:'point',color:'#8a3cff',pos:[0,1.2,-1.0],range:8,power:q=>12+16*hit(q.T,h,.05,.8)},{type:'dir',color:'#9a6cff',pos:[4,3,-4],power:4},{type:'dir',color:'#ff5ab0',pos:[-5,2,-1],power:1.8}],
 motes:[{kind:'ember',n:140,color:'#d0a0ff',color2:'#7a30ff',size:.016,box:[5,3,5],vel:[.2,.7,.2],power:2.6,ahead:2.4}],
 look:{expo:1,con:.42,ap:.4,sharp:.2,haze:.08,hazeTint:[.09,.03,.22],hazeTop:.8,streak:.35,streakTint:[.6,.35,1],shadow:[.012,0,.03]}});}

/* 6 GOOSEIDON: the honk on the crest */
{const h=H[5];S.add('act2-gooseidon',cut[5],cut[6],{hero:'gooseidon',clips:[['HonkBlast',{on:h,hit:.84}]],warp:slow(h,.5,.15,.6),cfg:{sky:{top:'#14226e',horizon:'#ff8a4a',bottom:'#2a5aa0',sharp:.5}},
 setup:L=>{disc(L,[-20,10,-34],17,[.9,.30,.06],[1.05,.24,.05],[1.35,.62,.12]);rig(L,[[h,K=>{for(let i=0;i<9;i++){const x=(i/8-.5)*1.5;K.burst({kind:'a2foam',at:[x,.72,.62],n:26,speed:2.2,dir:[0,1,.5],spread:.7,size:1});K.burst({kind:'a2water',at:[x,.7,.66],n:16,speed:2.6,dir:[0,1,.8],spread:.8,size:.45});}}]]);},
 cam:q=>({aim:q.bone('head').lerp(V3(.05,1.12,.1),.75),yaw:mix(36,20,q.u),pitch:mix(-13,-9,q.u),dist:mix(2.15,2.75,out(h-.04,h+.6,q.T))-.3*ss(h+.6,cut[6],q.T),fov:42,roll:-6,shift:[.02,.0,0],shake:.9*hit(q.T,h,.04,.5),minY:.13}),
 lights:[{type:'dir',color:'#ff8a40',pos:[-3,1.6,-4],power:4.2}],
 motes:[{kind:'bubble',n:60,color:'#ffffff',size:.012,box:[4,2.5,4],vel:[.3,.3,.4]},{kind:'spark',n:90,color:'#ffd9a0',size:.010,box:[4,2.5,4],vel:[.4,.1,.6],power:2}],
 look:{expo:.84,con:.46,bloom:.36,ap:.3,sharp:.25,sun:[-20,10,-34],shafts:.15,shaftTint:[1,.6,.35],haze:.02,hazeTint:[.9,.5,.3],hazeTop:1,streak:.2,streakTint:[1,.6,.3]}});}

/* 7 GNASHTRAP: snap, and the lens goes down its throat */
{const h=H[6];S.add('act2-gnashtrap',cut[6],cut[7],{hero:'gnashtrap',clips:[['SnapShut',{on:h,hit:1.03}]],cfg:{macro:{shafts:0}},warp:slow(h,.6,.08,.5),sub:near(h,.06,.05),
 setup:L=>{rig(L,[[h,K=>{K.burst({kind:'leaf',at:[0,1.4,.5],n:70,speed:3,spread:2.4,size:1.8});K.burst({kind:'petal',at:[0,1.4,.5],n:50,speed:2.8,spread:2.4,size:2});}]]);},
 cam:q=>({aim:q.bone('head').lerp(V3(.05,1.35,.4),.5),yaw:mix(-14,4,q.u),pitch:mix(-10,-4,q.u),dist:mix(2.9,2.6,q.u)-1.6*ss(30.55,31.2,q.T)**2,fov:38,roll:5*(1-q.u),shake:.9*hit(q.T,h,.04,.5),minY:.2}),
 lights:[{type:'dir',color:'#ff4aa0',pos:[-4,2.4,-3],power:3.4},{type:'dir',color:'#50ffd0',pos:[4,3,-4],power:2.6}],
 motes:[{kind:'petal',n:60,color:'#ff6ab0',color2:'#c8ff5a',size:.022,box:[5,3,5],vel:[.5,-.2,.3],ahead:2.4}],
 look:{expo:1.02,con:.42,ap:.35,sharp:.2,haze:.06,hazeTint:[.02,.10,.12],hazeTop:1,streak:.15}});}

/* 8 COALOSSUS: the furnace roars, seen by a mouse */
{const h=H[7];S.add('act2-coalossus',cut[7],cut[8],{hero:'coalossus',clips:[['Roar',{on:h,hit:1.2}]],warp:slow(h,.74,.22,1.7),
 setup:L=>{L.rocks=debris(L,h,{n:60,at:[0,0,.6],r:1.6,up:3.4,wide:1.0,size:.08,color:'#1a1210',glow:'#ff3a04',power:.03,g:4});rig(L,[[h,K=>{K.burst({kind:'a2fire',at:[0,.3,.4],n:120,speed:3.4,spread:1.6,size:3,jitter:1});K.burst({kind:'ember',at:[0,1.6,.6],n:260,speed:4.4,spread:2.6,size:3,jitter:.8});K.ring({at:[0,0,.3],size:5,color:'#ff7a28',life:.9,y:.06,alpha:.9,soft:.1});}]]);},
 each:(q,L,S)=>{L.rocks();S.dim(1,.8);},
 cam:q=>({aim:q.bone('head').lerp(V3(0,1.9,.6),.5),yaw:mix(36,26,q.u),pitch:mix(-15,-8,q.u),dist:mix(4.3,3.3,ss(0,1,q.u))+.5*hit(q.T,h,.05,.9),fov:40,roll:-5,shift:[-.38,-.1,.1],shake:1.2*hit(q.T,h,.05,1.1),minY:.25}),
 lights:[{type:'point',color:'#ff5a14',pos:[0,.6,1.6],range:9,power:q=>3+8*hit(q.T,h,.08,1.6)},{type:'dir',color:'#30c8d8',pos:[-6,4,-6],power:4},{type:'dir',color:'#ff9040',pos:[6,5,-6],power:3}],
 motes:[{kind:'ember',n:220,color:'#ffb050',color2:'#ff3a08',size:.022,box:[7,5,7],vel:[.3,1.1,.3],power:3,ahead:3.5}],
 look:{expo:.98,con:.42,ap:.35,sharp:.22,haze:.05,hazeTint:[.18,.05,.02],hazeTop:1,streak:.25,streakTint:[1,.4,.12],flash:q=>.04*hit(q.T,h,.04,.3),flashTint:[1,.4,.1],shadow:[-.004,.008,.02]}});}

/* 9 THUNDARAB: the charge */
{const h=H[8];S.add('act2-thundarab',cut[8],cut[9],{hero:'thundarab',clips:[['ScarabCharge',{on:h,hit:1.25}]],warp:slow(h,.5,.12,.5),
 cfg:{sky:{top:'#1a1466',horizon:'#e0608a',bottom:'#5a2c50'},macro:{shafts:0,back:['#3a2a90','#b84a90','#6a2a58','#ffb0d0'],bokehColors:['#ffd070','#ff90c0']}},
 setup:L=>{L.b1=lightning(L,[-1.6,4,-2.2],[-.9,.0,-1.2],{color:'#ffc83a',w:.02,arms:5});L.b2=lightning(L,[1.9,4,-2.4],[1.1,0,-1.0],{color:'#ffc83a',w:.02,arms:5});L.rocks=debris(L,h,{n:50,at:[0,0,.5],r:.3,up:2.6,wide:1.2,toward:[-.6,0,1.2],size:.035,color:'#c08a50'});rig(L,[[h,K=>{K.burst({kind:'sand',at:[0,.03,.5],n:260,speed:2.8,spread:1.4,size:2.2,jitter:.25});K.burst({kind:'dust',at:[0,.05,.5],n:40,speed:1.6,spread:1.8,size:2.4,jitter:.25});K.burst({kind:'zap',at:[0,.2,.5],n:60,speed:2.6,spread:2,size:2});K.ring({at:[0,0,.45],size:2,color:'#ffd860',life:.6,y:.03,alpha:.9,soft:.1});}]]);},
 each:(q,L,S)=>{L.b1(stroke(q.T,h));L.b2(stroke(q.T,h+.08)*.9);L.rocks();S.dim(.75,.7);},
 cam:q=>({aim:q.bone('head').lerp(V3(0,.5,.3),.6),yaw:mix(-36,-20,q.u),pitch:mix(1,4,q.u),dist:mix(1.75,2.2,out(h-.04,h+.6,q.T))-.15*ss(h+.5,cut[9],q.T),fov:38,roll:6,shift:[0,.06,0],shake:1.0*hit(q.T,h,.04,.5),minY:.1}),
 lights:[{type:'dir',color:'#ff60a8',pos:[-2,1.6,-3],power:4},{type:'point',color:'#ffd040',pos:[0,.6,.9],range:4,power:q=>.6+3*stroke(q.T,h)},{type:'dir',color:'#6a5cff',pos:[3,1.5,-1.5],power:2.4}],
 motes:[{kind:'spark',n:130,color:'#ffe060',color2:'#ff9ac8',size:.010,box:[3,2,3],vel:[.3,.2,.2],power:2.4}],
 look:{expo:.95,con:.42,ap:.12,sharp:.25,haze:.06,hazeTint:[.30,.10,.22],hazeTop:.5,streak:.35,streakTint:[1,.7,.3],flash:q=>.05*stroke(q.T,h),flashTint:[1,.8,.4]}});}

/* 10 TEMPESTRAM: the thunder rolls over the hill */
{const h=H[9];S.add('act2-tempestram',cut[9],cut[10],{hero:'tempestram',clips:[['Thunder',{on:h,hit:1.62}]],warp:slow(h,.5,.14,.5),
 setup:L=>{dome(L,[.45,.5,.75]);L.b1=lightning(L,[-1.8,7,-3],[-1.35,0,-.9],{color:'#8fc0ff',w:.04,arms:6});L.b2=lightning(L,[2.6,7,-3.4],[1.7,0,-1.2],{color:'#8fc0ff',w:.04,arms:6});L.b3=lightning(L,[.4,8,-6],[.9,0,-5],{color:'#b0d0ff',w:.035,arms:6});L.rocks=debris(L,h,{n:60,at:[0,0,.5],r:.6,up:3,wide:1.4,toward:[0,0,1.4],size:.032,color:'#5a4a2a'});rig(L,[[h,K=>{K.burst({kind:'drop',at:[0,.1,.5],n:160,speed:3,spread:1.4,size:1.2,jitter:.5});K.ring({at:[0,0,.3],size:3.4,color:'#bfe0ff',life:.7,y:.05,alpha:.8,soft:.1});}]]);},
 each:(q,L,S)=>{L.b1(stroke(q.T,h));L.b2(stroke(q.T,h+.05));L.b3(stroke(q.T,h+.42)*.9);L.rocks();S.dim(.4,.45);},
 cam:q=>({aim:q.bone('head').lerp(V3(0,.95,.3),.6),yaw:mix(30,16,q.u),pitch:mix(-9,-6,q.u),dist:mix(2.3,2.9,out(h-.04,h+.6,q.T))-.2*ss(h+.5,B(17),q.T),fov:42,roll:-6,shift:[-.22,.12,0],shake:1.2*hit(q.T,h,.04,.6),minY:.15}),
 lights:[{type:'dir',color:'#9cc4ff',pos:[-2,3.5,-4],power:q=>3+7*stroke(q.T,h)+5*stroke(q.T,h+.42)},{type:'dir',color:'#ff9a4a',pos:[5,1.5,-3],power:2.2}],
 motes:[{kind:'spark',n:200,color:'#cfe4ff',size:.010,box:[5,4,5],vel:[-1,-5,0],power:1.2,ahead:2.5}],
 look:{expo:1,con:.42,ap:.10,sharp:.3,haze:.04,hazeTint:[.10,.14,.24],hazeTop:1,streak:.4,flash:q=>.06*stroke(q.T,h),flashTint:[.75,.85,1]}});}
};
