/* act 4, 51.3-59.8: THEY GROW, then the light fails.
   Nine half seconds, one drum each: three families of three. Inside a family the head stays at the same place in the picture and looks the same way,
   every stage is larger and seen from lower down. On the drum the creature is a dark shape in front of a burst of its own colour, then the light opens on it. */
import {B} from '../silence_before_the_drop.js';
import {nod} from './act3.js';
export default async S=>{const {V3,ss,mix,io,out,cl,THREE}=S,D=Math.PI/180;
const C=k=>B(24,3+k);                                  // the nine cuts: 51.3, 51.8 ... 55.8
/* puts the head at x,y of the picture (-1..1), seen from yaw/pitch at d metres */
const face=(q,o)=>{const tn=Math.tan((o.fov||30)/2*D),aim=q.bone(o.bone||'head',o.off).lerp(V3(...o.rest),o.calm??.5);return{aim,dist:o.d,yaw:o.yaw,pitch:o.pitch,fov:o.fov||30,roll:o.roll||0,pan:Math.atan(o.x*tn*S.W/S.H)/D,tilt:-Math.atan(o.y*tn)/D,shake:o.shake,minY:o.minY??.06};};
/* the burst of evolving light behind the creature: rays and a ring in the family's colour; and the background behind it goes dark, so that both stand out */
const burst=(L,{a,b,dark})=>{const u={k:{value:0},r:{value:0},T:{value:0},dk:{value:0},A:{value:new THREE.Color(a)},Bc:{value:new THREE.Color(b)},N:{value:new THREE.Color(dark)}},m=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:'varying vec2 q;varying float h;void main(){q=position.xy;vec4 w=modelMatrix*vec4(position,1.);h=w.y/length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float k,r,T,dk;uniform vec3 A,Bc,N;varying vec2 q;varying float h;void main(){float l=length(q),an=atan(q.y,q.x);float ry=pow(.5+.5*sin(an*11.+T*2.2+sin(an*3.-T)*1.6),2.5)*.7+pow(.5+.5*sin(an*17.-T*3.1),4.)*.5;float glow=exp(-l*l*3.2)*1.15+ry*exp(-l*1.7)*.85;float ring=smoothstep(.05,.0,abs(l-r))+.35*smoothstep(.22,.0,r-l)*step(l,r);ring*=smoothstep(1.7,.5,r);float up=smoothstep(.0,.45,h);vec3 c=mix(A,Bc,smoothstep(.05,.8,l))*glow*k+Bc*ring*k*.9;float al=dk*up;gl_FragColor=vec4(c*up+N*al,al);}`}));
 m.frustumCulled=false;m.renderOrder=-1;L.scene.add(m);L.act4={m,u};};
/* fire: a photosensitive eye must not see the whole width go dark - red - dark on every drum. Its burst is golden, small, close behind the creature, and between the drums it keeps glowing (low, swing, pre = the swell before a cut) */
const FAM={fire:{a:'#ffdc88',b:'#ffb048',rim:'#ff9a40',flash:[1,.72,.36],dark:'#140a05',size:.60,low:.62,swing:.42,streak:.12,pre:.25},storm:{a:'#9affff',b:'#1c7cff',rim:'#4ad8ff',flash:[.35,.8,1],dark:'#020c22'},wood:{a:'#ffec80',b:'#7ce020',rim:'#e4ff70',flash:[.7,1,.35],dark:'#061204'}};
/* one stage. n = which of the nine cuts, o = the creature and its camera at the start (c0) and end (c1) of the half second */
const stage=(n,id,fam,o)=>{const F=FAM[fam],a=C(n),b=C(n+1),st=n%3,pulse=q=>Math.max(1-ss(0,.34,q.t),(F.pre??.75)*ss(.13,0,q.left));
 const side=o.side||1;
 S.add('act4-'+id,a,b,{hero:id,idle:o.idle,clips:o.clips,sub:1,cfg:o.cfg,show:o.show,
  cam:q=>{const k=.55*out(0,.5,q.t)+.45*q.u,m=(x,y)=>mix(x,y,k);return face(q,{fov:o.fov,x:-.34*side,y:o.y??.12,off:o.off,rest:o.rest,calm:o.calm,yaw:m(o.yaw,o.yaw+(o.turn??5)),pitch:m(o.pitch,o.pitch-(o.sink??2)),d:o.d*m(1.10,.90),minY:o.minY,roll:side*m(-1.2,.8),shake:(.12+.1*st)*Math.exp(-q.t*7)});},
  lights:[{type:'dir',color:F.rim,pos:[-3*side,2.6,-4],target:[0,.3,0],power:q=>(o.rim??5)*(.35+1.3*pulse(q))},{type:'dir',color:F.rim,pos:[4*side,1.2,-2.5],target:[0,.3,0],power:q=>(o.rim??5)*.8*pulse(q)}],
  setup:L=>burst(L,F),
  each:(q,L)=>{const p=pulse(q),{m,u}=L.act4;const cd=S.camera.getWorldDirection(V3()),h=face(q,{...o,x:0,y:0}).aim;m.quaternion.copy(S.camera.quaternion);m.position.copy(h).addScaledVector(cd,o.back??o.size*.7).addScaledVector(V3(cd.z,0,-cd.x),-side*o.size*.12);m.scale.setScalar(o.size*(F.size??.8));u.dk.value=o.dk??.55;u.k.value=(o.glow??1)*((F.low??.22)+(F.swing??1)*p);u.r.value=.12+out(0,.5,q.t)*.95;u.T.value=q.T;const open=mix(.42,1,ss(.0,.15,q.t))*mix(.7,1,ss(0,.07,q.left));S.dim(open*(o.key??1),open*(o.env??1));},
  look:{expo:o.expo??1,con:.42,sat:1.16,bloom:q=>.5+.3*pulse(q),streak:q=>.15+(F.streak??.35)*pulse(q),streakTint:F.flash,vig:.4,ap:.7,flash:q=>st===0?(fam==='fire'?.05:.10)*Math.exp(-q.t*16):0,flashTint:F.flash,ca:.0006,...o.look},motes:o.motes});};
const ember={n:150,kind:'ember',color:'#ffb050',color2:'#ff5a18',size:.012,box:[3,2,3],vel:[.1,.9,.1],ahead:1.6,power:1.6},drop={n:130,kind:'bubble',color:'#c8f6ff',color2:'#50c8ff',size:.014,box:[3,2,3],vel:[.05,.7,.0],ahead:1.6},leaf={n:90,kind:'leaf',color:'#c8f060',color2:'#5cb82a',size:.02,box:[3.4,2.2,3.4],vel:[.35,.5,.1],ahead:1.8};
const FIRE={size:1.1,expo:.76,rim:2.4,key:.85,look:{sat:1.04,con:.34},motes:ember},WOOD={key:.72,env:.55,expo:.86,dk:.82,glow:1.35,rim:6,look:{sat:1.1,con:.52},motes:leaf},SEA={side:-1,turn:-5,motes:drop};
stage(0,'embroak','fire',{...FIRE,clips:[['EmberLash',{on:C(0)+.38,hit:.95}]],rest:[0,.36,.18],yaw:30,pitch:3,d:1.6});
stage(1,'cinderfrog','fire',{...FIRE,clips:[['EmberLash',{on:C(1)+.41,hit:.95}]],rest:[0,.5,.25],yaw:30,pitch:-2,d:1.65,size:1.6});
stage(2,'infernotoad','fire',{...FIRE,clips:[['MagmaSlam',{on:C(3),hit:1.15}]],rest:[0,.78,.35],yaw:30,pitch:-7,d:1.9,fov:36,size:2.4});
stage(3,'drizzlon','storm',{...SEA,clips:[['DrizzleDart',{on:C(3)+.2,hit:.95}]],rest:[0,.42,.1],yaw:-20,pitch:3,d:1.32,size:1.2});
stage(4,'rapidrake','storm',{...SEA,clips:[['DrizzleDart',{on:C(4)+.2,hit:1.0}]],rest:[0,.62,.25],yaw:-22,pitch:-3,d:1.1,size:1.7});
stage(5,'tsunadrake','storm',{...SEA,clips:[['StormCall',{on:C(5)+.2,hit:1.68}]],rest:[0,.8,.3],yaw:-20,pitch:-8,d:1.08,fov:36,calm:.3,size:2.4,look:{ap:.25}});
stage(6,'mossback','wood',{...WOOD,idle:{clip:'Idle',from:3.6},rest:[0,.2,.35],yaw:28,pitch:4,d:1.5,size:1.3});
stage(7,'thornshell','wood',{...WOOD,clips:[['Happy',{on:C(7)+.2,hit:.6}]],rest:[0,.35,.6],yaw:28,pitch:-1,d:1.95,size:2.1});
stage(8,'elderoak','wood',{...WOOD,clips:[['Stomp',{on:C(9)+.09,hit:1.14}]],rest:[0,.72,.8],yaw:28,pitch:-9,d:1.85,fov:42,size:3.6});
/* takes whole columns out of the temple: gone(x,z) of the middle of each piece, in metres of the finished place */
const clear=(L,gone)=>{L.set.scene.updateMatrixWorld(true);L.set.scene.traverse(o=>{if(!o.isMesh||!/temple/.test(o.name))return;const g=o.geometry,p=g.attributes.position,ix=g.index,n=p.count,up=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;},same=new Map(),box=new Map(),v=V3();
 for(let i=0;i<n;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(4)).join();if(same.has(k))up[f(i)]=f(same.get(k));else same.set(k,i);}for(let i=0;i<ix.count;i+=3){up[f(ix.getX(i+1))]=f(ix.getX(i));up[f(ix.getX(i+2))]=f(ix.getX(i));}
 for(let i=0;i<n;i++){const r=f(i);if(!box.has(r))box.set(r,new THREE.Box3());box.get(r).expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));}
 const keep=[];for(let i=0;i<ix.count;i+=3){const b=box.get(f(ix.getX(i)));if(!gone((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2))keep.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2));}g.setIndex(keep);});};
/* ---- 55.8-57.8 the sun lion: everything is gold, for the last time. The sun stands exactly behind its head when the camera comes past yaw 27 */
S.add('act4-solarion',C(9),B(28),{hero:'solarion',cfg:{dawn:{sun:1.5,aura:.2},sky:{top:'#1d2f7c',horizon:'#b85a50'},place:{turn:71,sunSize:.075,sun:[-.40,.13,-.8],glow:'#ff9a30',clouds:['#ffc070','#7a3048']}},clips:[['Roar',{on:56.95,hit:1.2}]],idle:{clip:'Fly',from:.2},setup:L=>clear(L,(x,z)=>z>1.2),
 cam:q=>({yaw:mix(6,30,io(0,1,q.u)),pitch:mix(-4,-5,q.u),dist:mix(10.5,7.9,io(0,1,q.u)),focus:mix(9.7,7.0,io(0,1,q.u)),aim:[0,mix(2.0,2.35,q.u),0],fov:32,shake:.35*S.hit(q.T,56.95,.1,1.2)}),
 lights:[{type:'dir',color:'#ffb050',pos:[-3,1.6,-6],target:[0,1.5,0],power:q=>4+1*ss(56.7,57.5,q.T)}],each:q=>{const k=ss(56.5,57.1,q.T),B1=q.hero.bones;nod(S,B1.neck,[1,0,0],6*k);nod(S,B1.head,[1,0,0],12*k);nod(S,B1.jaw,[1,0,0],-7*k);S.dim(mix(.66,.46,k),mix(.72,.56,k));},
 look:{expo:.84,con:.56,shafts:q=>.16-.10*ss(56.4,57.2,q.T),sun:[-40,13,-80],bloom:.34,streak:q=>.2+.3*ss(56.7,57.6,q.T),streakTint:[1,.6,.25],vig:.4},motes:{n:200,kind:'ember',color:'#ffd070',color2:'#ff9030',size:.028,box:[9,5,9],vel:[.4,.9,.3],ahead:5}});
/* ---- 57.8-59.8 the moon is eaten: a shadow slides over it, the last bead of light goes out, then a violet ring, then almost nothing */
const MOON=[.40,.245,-.87],MR=.187,eat=T=>ss(57.72,59.28,T);
S.add('act4-eclipse',B(28),B(29),{hero:'lunarion',cfg:{wisps:null,place:{sun:MOON,sunSize:MR,turn:-24,disc:'#cfcfc4'}},clips:[['Bow',{on:58.3,hit:.2,from:.2,rate:.12,fade:.5}]],
 cam:q=>({yaw:mix(-27,-23,q.u),pitch:mix(-7,-10.5,io(0,1,q.u)),dist:mix(7.2,5.2,io(0,1,q.u)),focus:mix(6.8,4.65,io(0,1,q.u)),aim:[-.1,mix(1.84,1.84,q.u),.2],fov:mix(35,33,q.u),roll:mix(0,-1.5,q.u)}),
 setup:L=>{clear(L,(x,z)=>x>-1&&x<4&&z<-2);L.eyes=[];L.hero.root.traverse(o=>{if(o.isMesh&&o.material.emissiveMap&&/eye/.test(o.name+o.material.name))L.eyes.push(o.material);});const u={k:{value:0},T:{value:0},on:{value:1}},m=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float k,T,on;varying vec2 q;void main(){float r=length(q),aa=fwidth(r)*1.2;vec2 way=normalize(vec2(-.90,-.44));float s=length(q-way*(1.-k)*2.12);float sh=smoothstep(1.045,.965,s),disc=smoothstep(1.018+aa,1.008,r);
   vec3 c=vec3(.012,.006,.030)+vec3(.10,.03,.16)*smoothstep(.55,1.03,s)*(1.-smoothstep(.9,1.,k));float a=sh*disc*.985;vec3 o=c*a;
   float an=atan(q.y,q.x),fl=.7+.3*sin(an*5.+T*.7)+.25*sin(an*11.-T*1.3)+.15*sin(an*23.+T);float full=smoothstep(.86,1.,k);
   float cor=exp(-max(r-1.,0.)*(3.6+1.5*fl))*fl*step(1.,r+aa);o+=(vec3(.42,.13,1.)*cor*1.5+vec3(1.,.72,1.)*exp(-pow((r-1.012)/.016,2.))*1.3)*full*on;
   vec2 bd=q+way*1.0;float bead=smoothstep(.80,.94,k)*(1.-smoothstep(.97,1.,k));o+=vec3(.95,.92,1.)*(exp(-dot(bd,bd)*90.)*5.+exp(-dot(bd,bd)*9.)*.55)*bead;gl_FragColor=vec4(o,a);}`}));m.frustumCulled=false;m.renderOrder=1;L.scene.add(m);L.moon={m,u};},
 each:(q,L)=>{const k=eat(q.T),d=V3(...MOON).normalize(),{m,u}=L.moon,g=L.hero.fx.legend;m.position.copy(S.camera.position).addScaledVector(d,95);m.scale.setScalar(95*Math.tan(MR));m.lookAt(S.camera.position);u.k.value=k;u.T.value=q.T;u.on.value=1;
  const light=1-ss(.25,.97,k);S.dim(mix(.05,1,light),mix(.10,1,light));g.uniforms.uD.value=mix(-.62,1,light);g.uniforms.sC.value.set('#5468bc').lerp(new THREE.Color('#6a2ad8'),1-light);g.gold(light);g.stars(mix(.25,1,light));g.mark(mix(.75,1.2,light));for(const m of L.eyes)m.emissiveIntensity=mix(1.6,.6,light);},
 lights:[{type:'dir',color:'#8a48ff',pos:[3,3,-7.4],target:[0,.9,0],power:q=>13*ss(.6,1,eat(q.T))},{type:'dir',color:'#a86cff',pos:[-4,2.4,-5],target:[0,1,0],power:q=>5*ss(.6,1,eat(q.T))},{type:'dir',color:'#8f9cff',pos:[-3.2,1.2,5],target:[0,1.3,0],power:q=>.55*ss(.4,.9,eat(q.T))}],
 look:{expo:1.02,con:.42,sat:q=>mix(1.12,.88,ss(.3,1,eat(q.T))),haze:q=>mix(.02,.06,eat(q.T)),hazeTint:[q=>mix(.12,.07,eat(q.T)),q=>mix(.18,.02,eat(q.T)),q=>mix(.42,.16,eat(q.T))],hazeTop:1.6,shafts:q=>.25*(1-eat(q.T)),sun:[40,27,-87],shaftTint:[.6,.75,1],streak:q=>.2+.7*ss(.8,.93,eat(q.T))*(1-ss(.97,1,eat(q.T))),bloom:.5,vig:q=>mix(.35,.6,q.u),fade:q=>1-.97*ss(59.46,59.78,q.T)},
 motes:{n:120,kind:'spark',color:'#cfe0ff',color2:'#9a70ff',size:.022,box:[8,5,8],vel:[.05,-.12,.05],ahead:4}});
};
