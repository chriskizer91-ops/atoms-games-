import {B,END} from '../silence_before_the_drop.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshoptDecoder} from '/web/meshopt_decoder.js';
/* THE TITLE. Real letters: their outlines are traced from the font, then cut out of gold with a bevel and set on a dark plate. They rush in on the swell, faces first, and stand on 99.80. */
const HIT=B(49),IN=B(48,3);                                 // 99.80 and 99.30: the cut lies before the hit so that the letters arrive ON it

// ---------- the outline of a letter: marching squares over a large picture of it, height of a capital = 1
function outline(ch,font){const N=460,px=400,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.font=font.replace('%',px);g.textBaseline='alphabetic';g.fillText(ch,30,N-60);
 const cap=(()=>{const m=g.measureText('H');return m.actualBoundingBoxAscent;})(),wid=g.measureText(ch).width/cap,d=g.getImageData(0,0,N,N).data,A=(x,y)=>d[(y*N+x)*4+3]/255-.5;
 const next=new Map(),pt=new Map(),h=(x,y)=>{const k='h'+x+','+y;if(!pt.has(k)){const a=A(x,y),b=A(x+1,y);pt.set(k,[x+a/(a-b),y]);}return k;},v=(x,y)=>{const k='v'+x+','+y;if(!pt.has(k)){const a=A(x,y),b=A(x,y+1);pt.set(k,[x,y+a/(a-b)]);}return k;};
 for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){const a=A(x,y)>0,b=A(x+1,y)>0,e=A(x+1,y+1)>0,f=A(x,y+1)>0,n=a+2*b+4*e+8*f;if(!n||n===15)continue;const t=()=>h(x,y),r=()=>v(x+1,y),u=()=>h(x,y+1),l=()=>v(x,y),s=(p,q)=>next.set(p,q);
  ({1:()=>s(l(),t()),2:()=>s(t(),r()),3:()=>s(l(),r()),4:()=>s(r(),u()),5:()=>{s(l(),t());s(r(),u());},6:()=>s(t(),u()),7:()=>s(l(),u()),8:()=>s(u(),l()),9:()=>s(u(),t()),10:()=>{s(t(),r());s(u(),l());},11:()=>s(u(),r()),12:()=>s(r(),l()),13:()=>s(r(),t()),14:()=>s(t(),l())})[n]();}
 const loops=[];while(next.size){let k=next.keys().next().value;const L=[];while(next.has(k)){L.push(pt.get(k));const q=next.get(k);next.delete(k);k=q;}if(L.length>12)loops.push(L);}
 const thin=(P,e)=>{if(P.length<3)return P;const [a,b]=[P[0],P.at(-1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;let m=0,j=0;for(let i=1;i<P.length-1;i++){const q=Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/l;if(q>m){m=q;j=i;}}return m<e?[a,b]:[...thin(P.slice(0,j+1),e).slice(0,-1),...thin(P.slice(j),e)];};
 const area=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2;
 const L=loops.map(P=>{let j=0,m=0;P.forEach((p,i)=>{const q=Math.hypot(p[0]-P[0][0],p[1]-P[0][1]);if(q>m){m=q;j=i;}});const Q=[...thin(P.slice(0,j+1),.45).slice(0,-1),...thin([...P.slice(j),P[0]],.45).slice(0,-1)];return Q.map(([x,y])=>new THREE.Vector2((x-30)/cap,(N-60-y)/cap));}).map(Q=>({Q,a:Math.abs(area(Q.map(p=>[p.x,p.y])))})).sort((a,b)=>b.a-a.a);
 const sh=new THREE.Shape(L[0].Q);for(const o of L.slice(1))if(o.a>.002)sh.holes.push(new THREE.Path(o.Q));return{shape:sh,wid};}

const col=h=>new THREE.Color(h),ramp=(stops,k)=>{for(let i=1;i<stops.length;i++)if(k<=stops[i][0]){const [a,A]=stops[i-1],[b,Bc]=stops[i];return A.clone().lerp(Bc,Math.max(0,(k-a)/(b-a)));}return stops.at(-1)[1].clone();};
const FACE=[[0,col('#b8480a')],[.22,col('#e87a0a')],[.50,col('#ffb21a')],[.74,col('#ffd84e')],[1,col('#fff4bc')]],EDGE=[[0,col('#1c0720')],[.45,col('#5a1a10')],[.8,col('#c86a10')],[1,col('#ffe08a')]];

/* the gold of a face, from its foot to its head: worked out for every point, the few corners of a letter would show */
const GOLD=`{float k=clamp(vLy,0.,1.);vec3 g=vec3(${FACE[0][1].toArray().map(x=>x.toFixed(4))});${FACE.slice(1).map(([b,c],i)=>`g=mix(g,vec3(${c.toArray().map(x=>x.toFixed(4))}),smoothstep(${FACE[i][0].toFixed(3)},${b.toFixed(3)},k));`).join('')}diffuseColor.rgb=g;}`;

export default async S=>{const {V3,ss,mix,out,hit,cl}=S;
const fly=u=>.66*u+.34*u**3;                          // the way of the letters: fast from the first picture, fastest at the hit
const HITS=[[HIT,1],[103.14,.55],[104.80,.45],[105.13,.4]],beat=(T,pre=.06,post=.7)=>Math.max(...HITS.map(([t,k])=>k*hit(T,t,pre,post)));
S.add('act8-title',IN,END,{place:'lunarion',set:false,warm:1,
 cfg:{song:{motes:0},effects:[],wisps:null,place:{sun:[.035,.15,-1],sunSize:.17,glow:'#7f7cf4',cloudY:-2.2},sky:{top:'#03041c',horizon:'#432f98'}},
 setup:async(L)=>{
  const root=new THREE.Group();root.position.set(0,2.40,0);L.scene.add(root);const U=L.title={root,letters:[],sweep:{value:-9},glow:{value:0}};
  const mat=o=>{const m=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.35,roughness:.30,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:1.1,...(({gold,sw,...x})=>x)(o)});
   m.onBeforeCompile=s=>{s.uniforms.uSw=U.sweep;s.uniforms.uGl=U.glow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWt;varying float vLy;').replace('#include <project_vertex>','#include <project_vertex>\nvWt=(modelMatrix*vec4(transformed,1.)).xyz;vLy=position.y;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWt;varying float vLy;uniform float uSw,uGl;').replace('#include <color_fragment>',o.gold?GOLD:'#include <color_fragment>').replace('#include <opaque_fragment>',`{float d=vWt.x+vWt.y*.45-uSw;float b=exp(-d*d*5.)+.55*exp(-(d-.62)*(d-.62)*60.);outgoingLight+=diffuseColor.rgb*(.34+uGl)+vec3(1.,.86,.55)*b*${(o.sw??.95).toFixed(2)};}\n#include <opaque_fragment>`);};m.customProgramCacheKey=()=>'title'+!!o.gold;return m;};
  const face=mat({gold:true}),side=mat({metalness:.6,roughness:.24}),plate=new THREE.MeshStandardMaterial({color:'#170a3a',emissive:'#1a0c52',emissiveIntensity:.35,roughness:.5,metalness:.3,envMapIntensity:.5});
  const paint=(g,zTop)=>{const p=g.attributes.position,c=new Float32Array(p.count*3),face=new Uint8Array(p.count);for(const r of g.groups)if(r.materialIndex===0)face.fill(1,r.start,r.start+r.count);for(let i=0;i<p.count;i++){const k=face[i]?ramp(FACE,cl(p.getY(i))):ramp(EDGE,cl(p.getZ(i)/zTop)).multiplyScalar(.75+.4*cl(p.getY(i)));c.set([k.r,k.g,k.b],i*3);}g.setAttribute('color',new THREE.BufferAttribute(c,3));};
  /* the faces are flat: no shading that shows how they are cut into triangles */
  const flat=g=>{const N=g.attributes.normal,p=g.attributes.position;for(const r of g.groups)if(r.materialIndex===0)for(let i=r.start;i<r.start+r.count;i++)N.setXYZ(i,0,0,p.getZ(i)>.1?1:-1);};
  let dice=7;const own=()=>(dice=dice*16807%2147483647)/2147483647;       // its own chance: the letters start from the same places at every picture size
  const made={},cut=ch=>made[ch]??=(()=>{const {shape,wid}=outline(ch,"400 %px 'Lilita'");let g=new THREE.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:true,bevelThickness:.055,bevelSize:.036,bevelOffset:-.022,bevelSegments:3,curveSegments:1});g=toCreasedNormals(g,.7);flat(g);paint(g,.31);
   const b=toCreasedNormals(new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelOffset:.045,bevelSegments:2,curveSegments:1}),.7);return{g,b,wid};})();
  const line=(word,size,y,x0,arc,gap)=>{const w=[...word].map(c=>cut(c).wid*size+gap),tot=w.reduce((a,b)=>a+b,0)-gap;let x=x0-tot/2;[...word].forEach((ch,i)=>{const o=cut(ch),G=new THREE.Group(),a=new THREE.Mesh(o.g,[face,side]),b=new THREE.Mesh(o.b,plate),mid=o.wid/2;for(const m of [a,b]){m.position.set(-mid,-.5,0);G.add(m);m.frustumCulled=false;}b.position.z=-.16;a.castShadow=true;b.receiveShadow=true;
     const cx=x+w[i]/2-gap/2,u=(cx-x0)/(tot/2);G.scale.setScalar(size*(1+arc*.10*u*u));const home=V3(cx,y-arc*.20*u*u,0),rz=-arc*.075*u;G.position.copy(home);G.rotation.z=rz;root.add(G);U.letters.push({G,home,rz,s:G.scale.x,i:U.letters.length,r:[own()-.5,own()-.5,own()-.5]});x+=w[i];});return tot;};
  line('CREATURE',1.42,.92,0,1,.07);const w2=line('CATCH',1.72,-.86,-.95,0,.08);
  /* the capture cube: the explorer's own, taken out of his model */
  const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/web/chars/player-a/model.glb');let src;g.scene.traverse(o=>{if(o.isMesh&&/^cube/.test(o.name))src=o;});
  const G=new THREE.BufferGeometry();for(const k of ['position','normal','color'])if(src.geometry.attributes[k]){const a=src.geometry.attributes[k],n=a.itemSize,f=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)f[i*n+j]=a.getComponent(i,j);G.setAttribute(k,new THREE.BufferAttribute(f,n));}G.setIndex(src.geometry.index);G.computeBoundingBox();const bb=G.boundingBox,sz=bb.getSize(V3());G.center();G.scale(1/sz.x,1/sz.y,1/sz.z);G.computeVertexNormals();
  const cm=new THREE.MeshPhysicalMaterial({vertexColors:!!G.attributes.color,roughness:.55,clearcoat:.35,clearcoatRoughness:.15,envMapIntensity:.3});cm.onBeforeCompile=s=>{s.uniforms.uGl=U.glow;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGl;').replace('#include <opaque_fragment>','{float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);outgoingLight=min(outgoingLight*.45,vec3(.5))+vColor.rgb*(.42+1.5*uGl)+vec3(.55,.25,1.)*fr*.6;}\n#include <opaque_fragment>');};
  const cube=U.cube=new THREE.Mesh(G,cm);cube.frustumCulled=false;U.cubeHome=V3(-.95+w2/2+1.2,-.98,.25);root.add(cube);
  /* its glow, and the ring that runs out on the hit */
  const soft=(f,c)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{k:{value:0},r:{value:0},c:{value:new THREE.Color(c)}},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float k,r;uniform vec3 c;varying vec2 q;void main(){float d=length(q),a;${f}gl_FragColor=vec4(c*a*k,1.);}`}));m.frustumCulled=false;root.add(m);return m;};
  U.halo=soft('a=exp(-d*d*6.)*smoothstep(1.,.6,d);','#8a3cff');U.halo.position.copy(U.cubeHome).add(V3(0,0,-.7));U.halo.scale.setScalar(2.3);
  U.ring=soft('float w=.02+.10*r;a=exp(-pow((d-r*.92)/w,2.))*(1.-smoothstep(.8,1.,d));a+=.25*exp(-pow((d-r*.92+.06)/(w*2.5),2.));a*=smoothstep(1.,.85,d);','#ffb45a');U.ring.position.set(0,0,-.6);U.ring.scale.setScalar(9);
  /* sparks thrown out by the hit */
  const n=170,s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();const q=new THREE.PlaneGeometry(2,2),sg=new THREE.InstancedBufferGeometry();sg.index=q.index;sg.setAttribute('position',q.attributes.position);sg.setAttribute('s',new THREE.InstancedBufferAttribute(s,4));sg.instanceCount=n;
  U.burst=new THREE.Mesh(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{t:{value:-1}},vertexShader:'attribute vec4 s;uniform float t;varying vec2 q;varying float k,h;void main(){q=position.xy;h=s.w;float a=s.x*6.2832,e=1.-exp(-t*(1.6+2.*s.y));vec3 p=vec3(cos(a)*4.6,sin(a)*2.,.1)*(.55+.2*s.z)+vec3(cos(a)*(3.+4.*s.y),sin(a)*(2.+3.*s.y),(s.z-.3)*4.)*e*.8;p.y-=.35*t*t;float life=1.2+2.2*s.w;k=step(0.,t)*smoothstep(life,life*.3,t);vec4 c=modelViewMatrix*vec4(p,1.);c.xy+=q*(.02+.05*s.z*s.z);gl_Position=projectionMatrix*c;}',fragmentShader:'varying vec2 q;varying float k,h;void main(){float d=length(q);gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(.75,.5,1.),step(.68,h))*exp(-d*d*4.)*smoothstep(1.,.7,d)*k*2.2,1.);}'}));U.burst.frustumCulled=false;root.add(U.burst);
  U.set=T=>{const t=T-HIT;for(const l of U.letters){const u=cl((T-IN)/(HIT-IN)),k=fly(u),e=1-k;l.G.position.set(l.home.x*(1+.42*e)+l.r[0]*2.2*e,l.home.y*(1+.62*e)+l.r[1]*1.6*e,e*(3.8+2.4*l.r[2]));l.G.rotation.set(e*l.r[0]*1.9,e*l.r[1]*2.4,l.rz+e*l.r[2]*2.6);}
   const u=cl((T-IN)/(HIT-IN)),e=1-fly(u),p=beat(T);cube.position.copy(U.cubeHome).add(V3(3.2*e,1.4*e+.05*Math.sin(t*1.7)*ss(0,1,t),3*e));cube.scale.setScalar(1.24*(1+.10*p));cube.rotation.set(.42+.08*Math.sin(t*.9),.72+t*.55+4*e,0);U.halo.material.uniforms.k.value=(.55+1.1*p)*(1-e);
   U.glow.value=.02+.26*(t<0?.25*u*u:p)+.10*ss(0,2,t)*(.5+.5*Math.sin(t*1.4));U.sweep.value=t<1?mix(-7,7.5,ss(.25,1.55,t)):T<102.9?mix(-7,7.5,ss(.25,1.55,t)):mix(-7,7.5,ss(102.95,104.3,T));
   U.ring.material.uniforms.k.value=t<0?0:.9*Math.exp(-t*3.2);U.ring.material.uniforms.r.value=out(0,1.1,t);U.burst.material.uniforms.t.value=t;};U.set(IN);},
 each:(q,L,S)=>{S.dim(.9,.8);L.title.set(q.T);},
 cam:q=>{const t=q.T-HIT;return{pos:[mix(-.35,.45,ss(-.5,6,t)),2.05+.12*t/6,10.6-.55*ss(0,6,t)-.45*(t<0?0:Math.exp(-t*3))],aim:[0,1.93,0],fov:30,shake:t<0?0:.5*Math.exp(-t*4),focus:10.2};},
 sub:q=>q.T>=IN&&q.T<HIT+.01?8:1,
 look:{expo:1,con:.4,sat:1.18,bloom:q=>.42+.2*beat(q.T),shafts:q=>.45+.7*hit(q.T,HIT,.2,1.4),sun:[3.5,15,-100],shaftTint:[.62,.68,1],streak:q=>.10+.12*beat(q.T),streakTint:[.7,.5,1],flash:q=>.10*hit(q.T,HIT,.05,.28),flashTint:[1,.85,.65],ap:.55,sharp:.12,vig:.42,fade:q=>1-ss(105.06,105.7,q.T)},
 motes:[{n:150,kind:'spark',color:'#ffd9a0',color2:'#b08aff',size:.035,box:[12,7,8],ahead:7},{n:26,kind:'dust',color:'#9fb4ff',size:.16,box:[7,4,3],ahead:2.6,alpha:.22}],
 lights:[{type:'dir',color:'#ff9a48',power:q=>4*(1-ss(HIT-.12,HIT,q.T)),pos:[1,3,10],target:[0,2,0]},{type:'dir',color:'#ffd9a0',power:q=>1.6+2*beat(q.T),pos:[-4,5,8],target:[0,2,0]},{type:'point',color:'#9a4dff',power:q=>14+50*beat(q.T),range:7,pos:[3.2,1.6,1.6]}]});
const end=END;
S.WORDS.push({text:'THE FADING MOON',a:100.3,b:end,y:.822,size:.062,font:'Cinzel',weight:700,track:.34,power:1.7,fill:['#ffffff','#c9d4ff'],in:.9,out:.05,grow:.008});
S.WORDS.push({text:'NOIZY STUDIO PRODUCTIONS',a:102.6,b:end,y:.90,size:.040,font:'Cinzel',weight:700,track:.12,power:1.4,fill:['#ffe9bf'],in:.6,out:.05,grow:.004});
S.WORDS.push({text:'MUSIC: SILENCE BEFORE THE DROP BY NOIZ',a:102.65,b:end,y:.95,size:.034,font:'Cinzel',weight:700,track:.10,power:1.4,fill:['#d3dcff'],in:.45,out:.05,grow:.004});
};
