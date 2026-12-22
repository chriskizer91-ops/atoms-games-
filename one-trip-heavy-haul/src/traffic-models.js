// ---------------------------------------------------------------------------
// County traffic. Five period vehicles lofted from forming stations: a lower
// shell with cut wheel arches, a glasshouse with rounded posts and set-in
// glass, a rolled roof, then trim, cabin, driver and lamps. Every part of a
// kind is welded into five shared geometries (shell, glass, lenses, two axles)
// plus a soft ground shadow. Only paint and lamp levels belong to an instance.
// ---------------------------------------------------------------------------
const trafficGarage=(()=>{
 const {abs,sin,cos,pow,sqrt,hypot,max,min,floor,exp}=Math,mx=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
 const kinds={
  sedan:{len:5.25,wid:1.96,hgt:1.42},wagon:{len:5.32,wid:2,hgt:1.63},van:{len:4.95,wid:2.02,hgt:2.55},
  pickup:{len:5.2,wid:2.02,hgt:1.75},bus:{len:9.6,wid:2.46,hgt:3.02}};

 // ---- finishes: colour, roughness, metalness, paint slot (1 body, 2 second tone) ----
 const tint=new T.Color();
 function fin(hex,ro=.5,me=0,pt=0){tint.setHex(hex);return {r:tint.r,g:tint.g,b:tint.b,ro,me,pt}}
 const PA=fin(0xffffff,.25,.14,1),PB=fin(0xffffff,.27,.1,2),PD=fin(0x8d8d8d,.4,.1,1),VINYL=fin(0xffffff,.62,0,2),PLATE=fin(0xffffff,.5,.1,3),
  CHROME=fin(0xe9e7e3,.15,.93),ALLOY=fin(0xc3c7ca,.27,.78),STEEL=fin(0x85868a,.38,.7),DARK=fin(0x15161a,.7),RUBBER=fin(0x1b1c1f,.78),TYRE=fin(0x242427,.86),TREAD=fin(0x1d1d1f,.9),
  WHITEWALL=fin(0xe9e2d2,.7),WELL=fin(0x0d0d10,.95),SEAM=fin(0x100d0e,.8),FRAME=fin(0x2b2d32,.55,.35),TAN=fin(0x8c5b36,.72),TAN2=fin(0x6f4427,.76),MAROON=fin(0x6a2a26,.7),GREEN=fin(0x4b5e46,.72),
  SKIN=fin(0xc88a63,.65),SKIN2=fin(0x8a5636,.65),GOLD=fin(0xd2ab62,.35,.5),CREAM=fin(0xf4e6c4,.35,.05),WOOD=fin(0xffffff,.42,.02),PALE=fin(0xd9b679,.45,.02),
  STRAW=fin(0xd2a548,.95),STRAW2=fin(0xb7862f,.95),TWINE=fin(0x8a4a24,.9),BLACK=fin(0x16171a,.42,.1),RED=fin(0xb82218,.35,.05),MIRROR=fin(0xaebfca,.06,.95);
 const LENS={head:fin(0xf3ecd9,.12,.1),red:fin(0xb01512,.16,.02),amber:fin(0xf08a1a,.18,.02),clear:fin(0xe2ded2,.16,.1)};

 // ---- a small welder: everything lands in one of these buffers ----
 let B,G,L,flip=1,xf=null;
 const pv=new T.Vector3,nv=new T.Vector3;
 const buf=()=>({p:[],n:[],c:[],f:[],u:[],i:[],l:[]});
 function put(b,x,y,z,nx,ny,nz,s,u=0,v=0,ao=1){
  if(xf){pv.set(x,y,z).applyMatrix4(xf);nv.set(nx,ny,nz).transformDirection(xf);x=pv.x;y=pv.y;z=pv.z;nx=nv.x;ny=nv.y;nz=nv.z}
  const k=b.p.length/3;
  b.p.push(x*flip,y,z);b.n.push(nx*flip,ny,nz);b.c.push(s.r,s.g,s.b);b.f.push(s.ro,s.me,ao,(b.gear&&!s.pt?4:s.pt)/5);b.u.push(u,v);b.l.push(b.lamp||0);return k
 }
 function tri(b,a,c,d){flip<0?b.i.push(a,d,c):b.i.push(a,c,d)}
 function quad(b,a,c,d,e){tri(b,a,c,d);tri(b,a,d,e)}
 function both(fn){for(const s of [1,-1]){flip=s;fn(s)}flip=1}
 function at(x,y,z,rx,ry,rz,fn){
  const old=xf,m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
  xf=old?old.clone().multiply(m):m;fn();xf=old
 }
 // Parametric sheet with its own smooth normals. o.dir gives the outward side;
 // ghost cells shape the normals along a join but are not drawn.
 function sheet(b,nu,nv,f,s,o={}){
  const P=[],w=nu+1,N=new Float64Array(w*(nv+1)*3);let tx=0,ty=0,tz=0;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(o.wrap&&i===nu?P[j*w]:f(i/nu,j/nv,i,j));
  const quads=[];
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
   if(o.skip&&o.skip(i,j))continue;
   const a=j*w+i,c=a+1,d=c+w,e=a+w,A=P[a],C=P[c],D=P[d],E=P[e];
   const ux=D[0]-A[0],uy=D[1]-A[1],uz=D[2]-A[2],vx=E[0]-C[0],vy=E[1]-C[1],vz=E[2]-C[2];
   const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   for(const k of [a,c,d,e]){N[k*3]+=x;N[k*3+1]+=y;N[k*3+2]+=z}
   if(o.ref){const q=o.ref;tx+=x*((A[0]+D[0])/2-q[0])+y*((A[1]+D[1])/2-q[1])+z*((A[2]+D[2])/2-q[2])}else{tx+=x;ty+=y;tz+=z}
   if(!o.ghost||!o.ghost(i,j))quads.push(a,c,d,e)
  }
  const sg=(o.ref?tx:tx*o.dir[0]+ty*o.dir[1]+tz*o.dir[2])<0?-1:1,id=[];
  if(o.wrap)for(let j=0;j<=nv;j++)for(let k=0;k<3;k++){const a=j*w*3+k,c=a+nu*3,t=N[a]+N[c];N[a]=N[c]=t}
  const st=typeof s==='function';
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const k=j*w+i,p=P[k],t=o.uv?o.uv(i/nu,j/nv):[0,0];let x=N[k*3]*sg,y=N[k*3+1]*sg,z=N[k*3+2]*sg,l=hypot(x,y,z);
   if(l<1e-13){[x,y,z]=o.dir||p.map((v,a)=>v-o.ref[a]);l=hypot(x,y,z)||1} // collapsed corner: any outward normal, never zero
   id.push(put(b,p[0],p[1],p[2],x/l,y/l,z/l,st?s(i/nu,j/nv,i,j):s,t[0],t[1],o.ao===undefined?1:typeof o.ao==='function'?o.ao(p):o.ao))
  }
  for(let q=0;q<quads.length;q+=4){const [a,c,d,e]=[0,1,2,3].map(k=>id[quads[q+k]]);sg>0?quad(b,a,c,d,e):quad(b,a,e,d,c)}
 }
 // Box with a rolled edge (44 triangles), or a plain one when r is 0 (12).
 function rbox(b,s,x,y,z,w,h,d,r=0,o={}){
  if(o.rx||o.ry||o.rz){const {rx=0,ry=0,rz=0}=o;return at(x,y,z,rx,ry,rz,()=>rbox(b,s,0,0,0,w,h,d,r,{ao:o.ao,uv:o.uv,art:o.art}))}
  const H=[w/2,h/2,d/2],A=o.art&&box2uv(ART[o.art]);r=min(r,H[0]*.96,H[1]*.96,H[2]*.96);if(r<.011)r=0;
  const id={},ao=o.ao??1,U=o.uv;
  for(let c=0;c<8;c++)for(let k=0;k<3;k++){
   const g=[c&1?1:-1,c&2?1:-1,c&4?1:-1],p=[0,1,2].map(a=>g[a]*(a===k?H[a]:H[a]-r)),n=[0,0,0];n[k]=g[k];
   const u=U==='x'?p[2]/H[2]:p[0]/H[0];
   if(A){const q=k===0?[p[2]/H[2]*.5,p[1]/H[1]]:k===1?[p[0]/H[0],p[2]/H[2]]:[p[0]/H[0],p[1]/H[1]];id[c*3+k]=put(b,x+p[0],y+p[1],z+p[2],n[0],n[1],n[2],s,mx(A[0],A[2],q[0]*.5+.5),mx(A[1],A[3],q[1]*.5+.5),ao);continue}
   id[c*3+k]=put(b,x+p[0],y+p[1],z+p[2],n[0],n[1],n[2],s,U?u:0,U?p[1]/H[1]:0,ao)
  }
  // join rolled corners facing away from the middle of the box
  const loc=i=>{const c=floor(i/3),k=i%3;return [0,1,2].map(a=>((c>>a&1)*2-1)*(a===k?H[a]:H[a]-r))};
  const facet=(...q)=>{const [A,C,D]=q.map(loc),u=C.map((v,i)=>v-A[i]),v=D.map((w,i)=>w-A[i]);
   if((u[1]*v[2]-u[2]*v[1])*(A[0]+D[0])+(u[2]*v[0]-u[0]*v[2])*(A[1]+D[1])+(u[0]*v[1]-u[1]*v[0])*(A[2]+D[2])<0)q.reverse();
   const i=q.map(k=>id[k]);q.length>3?quad(b,...i):tri(b,...i)};
  const face=(k,...c)=>quad(b,...c.map(q=>id[q*3+k]));
  face(0,1,3,7,5);face(0,0,4,6,2);face(1,2,6,7,3);face(1,0,1,5,4);face(2,4,5,7,6);face(2,0,2,3,1);
  if(!r)return;
  for(let k=0;k<3;k++){ // edges along axis k join the faces of the other two
   const a=(k+1)%3,e=(k+2)%3;
   for(const sa of [0,1])for(const se of [0,1]){
    const c0=(sa<<a)|(se<<e),c1=c0|(1<<k);facet(c0*3+a,c1*3+a,c1*3+e,c0*3+e)
   }
  }
  for(let c=0;c<8;c++)facet(c*3,c*3+1,c*3+2)
 }
 // Turned part. Profile rows: [along axis, radius, finish, sharp?].
 function turn(b,prof,n,o,axis,opt={}){
  const a=new T.Vector3(...axis).normalize(),e1=abs(a.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
  e1.addScaledVector(a,-e1.dot(a)).normalize();const e2=new T.Vector3().crossVectors(a,e1);
  const nn=[],R=max(...prof.map(q=>q[1]));
  for(let j=0;j<prof.length-1;j++){const x=prof[j+1][0]-prof[j][0],y=prof[j+1][1]-prof[j][1],l=hypot(x,y)||1;nn.push([-y/l,x/l])}
  for(let j=0;j<nn.length;j++){
   const s=prof[j][2]||opt.s,rows=[];
   for(const k of [j,j+1]){
    let [ax,ra]=nn[j];const m=k===j?j-1:j+1;
    if(nn[m]&&!prof[k][3]){ax+=nn[m][0];ra+=nn[m][1];const l=hypot(ax,ra)||1;ax/=l;ra/=l}
    const row=[];
    for(let i=0;i<=n;i++){
     const t=i/n*PI*2+(opt.phase||0),c=cos(t),d=sin(t),x=e1.x*c+e2.x*d,y=e1.y*c+e2.y*d,z=e1.z*c+e2.z*d,r=prof[k][1];
     row.push(put(b,o[0]+a.x*prof[k][0]+x*r,o[1]+a.y*prof[k][0]+y*r,o[2]+a.z*prof[k][0]+z*r,a.x*ax+x*ra,a.y*ax+y*ra,a.z*ax+z*ra,s,opt.lens?c*r/R:0,opt.lens?d*r/R:0,opt.ao??1))
    }
    rows.push(row)
   }
   for(let i=0;i<n;i++){
    const [p,q]=rows;
    if(prof[j][1]>1e-5)tri(b,p[i],p[i+1],q[i+1]);if(prof[j+1][1]>1e-5)tri(b,p[i],q[i+1],q[i])
   }
  }
 }
 function rod(b,s,p,q,r,n=6,cap=false){
  const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=hypot(...d);
  turn(b,cap?[[0,0,s,1],[0,r,s,1],[l,r,s,1],[l,0,s,1]]:[[0,r,s],[l,r,s]],n,p,d)
 }
 // Swept moulding: plan path [x,z] with a section of [out, up] points.
 function sweep(b,path,sec,y,s,o={}){
  const n=path.length,N=path.map((p,i)=>{const a=path[max(0,i-1)],c=path[min(n-1,i+1)],x=c[0]-a[0],z=c[1]-a[1],l=hypot(x,z)||1;return [z/l,-x/l]});
  sheet(b,n-1,sec.length-1,(u,v,i,j)=>[path[i][0]+N[i][0]*sec[j][0]*(o.k||1),y+sec[j][1],path[i][1]+N[i][1]*sec[j][0]*(o.k||1)],s,{ref:o.ref||[0,y,0],...o})
 }
 // Monotone cubic through [position, value] knots.
 function curve(K){
  const n=K.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return z=>{
   if(z<=K[0][0])return K[0][1];if(z>=K[n-1][0])return K[n-1][1];
   let i=0;while(z>K[i+1][0])i++;
   const h=K[i+1][0]-K[i][0],t=(z-K[i][0])/h,q=t*t,c=q*t;
   return (2*c-3*q+1)*K[i][1]+(c-2*q+t)*h*m[i]+(3*q-2*c)*K[i+1][1]+(c-q)*h*m[i+1]
  }
 }

 // ---- lower body: rocker, wheel cuts, character line, rolled shoulder, deck ----
 function shell(o){
  const {z0,z1,yM,arches,rE=.07,rB=.06,roll=.035,lean=.1,under=.06,crease=.009}=o;
  const w=curve(o.w),b=curve(o.b),rock=curve(o.rock),crown=o.crown||(()=>.03),bulge=o.bulge||(()=>0);
  const end=z=>{const e=max(0,(z0+rE-z)/rE,(z-z1+rE)/rE);return 1-sqrt(max(0,1-min(1,e)**2))};
  const W=z=>w(z)-rE*end(z),H=z=>b(z)-rB*end(z);
  const flare=(y,z)=>{let f=0;for(const a of arches){const q=hypot((z-a.z)/a.R,max(0,y-a.y)/a.H);f=max(f,(a.flare??.018)*exp(-(((q-1.04)/.17)**2))*(y>a.y-.12?1:0)*ss(yM+.1,yM-.02,y))}return f};
  const side=(y,z)=>W(z)-(y<yM?under*((yM-y)/(yM-.25))**2:lean*(y-yM))+crease*exp(-(((y-yM)/.022)**2))+flare(y,z);
  const xs=z=>side(H(z)-roll,z)-roll*.9;
  const deck=(x,z)=>{const t=min(1,abs(x)/xs(z));return H(z)+crown(z)*(1-t*t)+bulge(abs(x)/xs(z),z)};
  const S=[];
  const inside=z=>arches.some(a=>z>a.z-a.R-.02&&z<a.z+a.R+.02);
  for(const z of o.zs)if(!inside(z))S.push([z,rock(z)]);
  for(const f of [0,.4,.8,1]){S.push([z0+rE*(1-f),0],[z1-rE*(1-f),0])}
  const n=o.arcs||10;
  for(const a of arches){
   S.push([a.z-a.R-.0004,rock(a.z-a.R)],[a.z+a.R+.0004,rock(a.z+a.R)]);
   for(let i=0;i<=n;i++){const t=i/n*PI,q=cos(t);S.push([a.z-a.R*Math.sign(q)*pow(abs(q),a.sq||.9),a.y+a.H*pow(max(0,sin(t)),a.sq||.9)])}
  }
  for(const q of S)if(!q[1])q[1]=rock(q[0]);
  S.sort((a,c)=>a[0]-c[0]||0);
  const low=[0,.14,.55],deckX=o.deckX||[.84,.56,.5,0];
  const mid=crease?[-.03,0,.03]:[0],rows=low.length+1+mid.length+3+deckX.length,cut=o.cut||[9,9],cutRow=rows-deckX.length+1;
  const point=(j,i)=>{
   const [z,yb]=S[i],h=H(z);
   if(j===0)return [side(yb,z)-.05,yb,z];
   j--;if(j<low.length){const y=mx(yb,yM-.04,low[j]);return [side(y,z),y,z]}
   j-=low.length;if(j<mid.length){const y=yM+mid[j];return [side(y,z),y,z]}
   j-=mid.length;const x=side(h-roll,z);
   if(j===0)return [x,h-roll,z];if(j===1)return [x-roll*.28,h-roll*.3,z];if(j===2)return [x-roll*.9,h-roll*.02,z];
   const q=xs(z)*deckX[j-3];return [q,deck(q,z),z]
  };
  const aoS=p=>mx(.5,1,ss(.12,.62,(p[1]-rock(0))/(yM-rock(0))+.15));
  both(()=>{
   const opt={ref:[0,yM-.35,(z0+z1)/2],ao:aoS},join=low.length+1+mid.length;
   sheet(B,S.length-1,join+1,(u,v,i,j)=>point(j,i),o.style||PA,{...opt,ghost:(i,j)=>j===join||!!o.hide&&j>2&&j<6&&S[i][0]>=o.hide[0]&&S[i+1][0]<=o.hide[1]});
   // the shoulder and deck are nearly straight, so they skip the wheel-cut stations
   const top=S.map((q,i)=>i).filter(i=>{const z=S[i][0];return !arches.some(a=>abs(z-a.z)<a.R-.01&&abs(z-a.z)>.03)&&!(i&&abs(z-S[i-1][0])<.003)});
   sheet(B,top.length-1,rows-join,(u,v,i,j)=>point(j+join-1,top[i]),o.style||PA,{...opt,ghost:(i,j)=>j===0,skip:(i,j)=>j+join-1>=cutRow&&S[top[i]][0]>=cut[0]-.001&&S[top[i+1]][0]<=cut[1]+.001});
   for(const e of [0,S.length-1]){ // blunt ends
    const k=[];for(let j=1;j<rows;j++)k.push(point(j,e));
    sheet(B,2,k.length-1,(u,v,i,j)=>[k[j][0]*(1-u),k[j][1],k[j][2]],o.style||PA,{dir:[0,0,e?1:-1]});
    sheet(B,deckX.length,2,(u,v,i,j)=>{const p=point(rows-deckX.length-1+i,e);return [p[0],p[1]-(j>1?.014:0),p[2]+(j?1:0)*(e?.0018:-.0018)]},o.style||PA,{dir:[0,.01,e?1:-1]})
   }
   for(const a of arches){
    const arc=(t,d)=>{const q=cos(t);return [a.y+(a.H+d)*pow(max(0,sin(t)),a.sq||.9),a.z-(a.R+d)*Math.sign(q)*pow(abs(q),a.sq||.9)]};
    const inn=o.inner||.6;
    sheet(B,n,1,(u,v)=>{const [y,z]=arc(u*PI,.004);return [mx(inn-.02,side(y,z)-.012,v),y,z]},WELL,{dir:[0,-1,0],ao:.4});
    if(a.lip){ // rolled moulding round the opening
     const pr=[[-.012,-.004],[-.008,.014],[.024,.013],[.034,-.003]];
     sheet(B,n,3,(u,v,i,j)=>{const [y,z]=arc(u*PI,pr[j][0]);return [side(y,z)+pr[j][1],y,z]},a.lip,{dir:[1,0,0]})
    }
   }
  });
  // floor pan, dark, so nothing shows daylight from low angles
  const inn=o.inner||.6;
  rbox(B,WELL,0,(rock(0)+yM)/2-.02,(z0+z1)/2,inn*2,yM-rock(0)-.02,z1-z0-.16,0,{ao:.5});
  return {side,deck,xs,W,H,zs:S.map(q=>q[0]),S,rock,z0,z1,yM}
 }
 // Lines and mouldings that follow the shell.
 const sideCut=(K,zf,y0,y1,w=.01,s=SEAM,n=6,up=.0045)=>sheet(B,1,n,(u,v)=>{const y=mx(y0,y1,v),z=(typeof zf==='function'?zf(y):zf)+(u-.5)*w;return [K.side(y,z)+up,y,z]},s,{dir:[1,0,0]});
 const spear=(K,y,h,a,c,out,s,n=6)=>sheet(B,n,3,(u,v,i,j)=>{const z=mx(a,c,u),q=y+h*[-.5,-.3,.3,.5][j];return [K.side(q,z)+[-.002,out,out,-.002][j],q,z]},s,{dir:[1,0,0]});
 function deckCut(K,pts,w=.01,s=SEAM,lift=.0045){
  const P=[];for(let i=0;i<pts.length-1;i++){const n=max(1,Math.ceil(hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1])/.4));for(let k=0;k<n;k++)P.push([mx(pts[i][0],pts[i+1][0],k/n),mx(pts[i][1],pts[i+1][1],k/n)])}P.push(pts[pts.length-1]);
  sheet(B,P.length-1,1,(u,v,i)=>{const a=P[max(0,i-1)],c=P[min(P.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],l=hypot(dx,dz)||1,x=P[i][0]-dz/l*(v-.5)*w,z=P[i][1]+dx/l*(v-.5)*w;return [x,K.deck(x,z)+lift,z]},s,{dir:[0,1,0]})
 }

 // ---- glasshouse ----
 function loop(r,ru,rv,m,nu,nv){
  const P=[],[u0,v0,u1,v1]=r;
  const corner=(cu,cv,a)=>{for(let i=0;i<=m;i++){const t=a+i/m*PI/2;P.push([cu+cos(t)*ru,cv+sin(t)*rv])}};
  const run=(a,b,n)=>{for(let i=1;i<n;i++)P.push([mx(a[0],b[0],i/n),mx(a[1],b[1],i/n)])};
  corner(u1-ru,v0+rv,-PI/2);run([u1,v0+rv],[u1,v1-rv],nv);corner(u1-ru,v1-rv,0);run([u1-ru,v1],[u0+ru,v1],nu);
  corner(u0+ru,v1-rv,PI/2);run([u0,v1-rv],[u0,v0+rv],nv);corner(u0+ru,v0+rv,PI);run([u0+ru,v0],[u1-ru,v0],nu);
  P.push(P[0]);return P
 }
 // f(u,v) is the skin; edge = [left,right,bottom,top] frame widths in metres.
 function pane(f,wid,hgt,edge,dir,o={}){
  const frame=o.frame||PA,bright=o.bright===undefined?CHROME:o.bright,m=o.m||2,nu=o.nu||1,nv=o.nv||1,rc=o.rc??.05;
  const E=1e-3,norm=(u,v)=>{const a=f(u-E,v),b=f(u+E,v),c=f(u,v-E),d=f(u,v+E),p=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
   let n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];const l=hypot(...n)*((n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2])<0?-1:1)||1;return n.map(x=>x/l)};
  const rect=d=>[(edge[0]+d)/wid,(edge[2]+d)/hgt,1-(edge[1]+d)/wid,1-(edge[3]+d)/hgt];
  const ring=d=>loop(rect(d),max(.004,rc-d*.6)/wid,max(.004,rc-d*.6)/hgt,m,nu,nv);
  const pt=(q,k)=>{const p=f(q[0],q[1]);if(!k)return p;const n=norm(q[0],q[1]);return [p[0]+n[0]*k,p[1]+n[1]*k,p[2]+n[2]*k]};
  const band=(rows,s,ao)=>{const R=rows.map(([l,k])=>(l.length?l:ring(l)).map(q=>pt(q,k)));sheet(B,R[0].length-1,rows.length-1,(u,v,i,j)=>R[j][i],s,{dir,wrap:true,ao})};
  const outer=loop([0,0,1,1],1e-5,1e-5,m,nu,nv);
  if(!o.bare)band([[outer,0],[ring(0),0]],frame);
  let d=0;
  if(bright){band([[ring(-.004),-.001],[ring(.001),.011],[ring(.015),.009]],bright);d=.015}
  band([[ring(d-.001),bright?.006:.001],[ring(d+(o.seal||.014)),-.008]],o.sealS||RUBBER);
  const a=ring(d+(o.seal||.014)-.003),c=a.reduce((t,q)=>[t[0]+q[0]/a.length,t[1]+q[1]/a.length],[0,0]),R=(o.flat?[1,0]:[1,.6,0]).map(k=>a.map(q=>[mx(c[0],q[0],k),mx(c[1],q[1],k)]));
  const id=R.map(r=>r.map(q=>{const p=pt(q,-.006),n=norm(q[0],q[1]);return put(G,p[0],p[1],p[2],n[0],n[1],n[2],o.glass||GLASS)}));
  for(let j=0;j<R.length-1;j++)for(let i=0;i<a.length-1;i++){
   const q=[id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]],P=k=>[G.p[k*3]*flip,G.p[k*3+1],G.p[k*3+2]],A=P(q[0]),C=P(q[1]),D=P(q[j<R.length-2?3:2]);
   const x=(C[1]-A[1])*(D[2]-A[2])-(C[2]-A[2])*(D[1]-A[1]),y=(C[2]-A[2])*(D[0]-A[0])-(C[0]-A[0])*(D[2]-A[2]),z=(C[0]-A[0])*(D[1]-A[1])-(C[1]-A[1])*(D[0]-A[0]);
   const s=x*dir[0]+y*dir[1]+z*dir[2]<0;
   if(j<R.length-2)s?quad(G,q[0],q[3],q[2],q[1]):quad(G,q[0],q[1],q[2],q[3]);else s?tri(G,q[0],q[2],q[1]):tri(G,q[0],q[1],q[2])
  }
  return {pt:(u,v,k=0)=>{const r=rect(d+.014);return pt([mx(r[0],r[2],u),mx(r[1],r[3],v)],k)}}
 }
 const GLASS=fin(0x35525c,.09,.18);
 function house(o){
  const {y0,y1,b0,b1,zf,zr,rf=.07,rr=.08,bowF=.08,bowR=.03,swell=.012}=o,hx=v=>mx(b0,b1,v)+swell*sin(PI*v),yy=v=>mx(y0,y1,v),F=v=>mx(zf[0],zf[1],v),R=v=>mx(zr[0],zr[1],v);
  const S=(z,v)=>[hx(v),yy(v),z];
  const front=(u,v)=>{const t=2*u-1;return [t*(hx(v)-rf),yy(v),F(v)-bowF*(1-t*t)]},back=(u,v)=>{const t=2*u-1;return [t*(hx(v)-rr),yy(v),R(v)+bowR*(1-t*t)]};
  const H=y1-y0,frame=o.frame||PA,out={S,front,back,hx,yy,F,R,side:[]};
  both(s=>{
   const cells=typeof o.cells==='function'?o.cells(s):o.cells;
   for(const c of cells){
    const f=(u,v)=>S(mx(mx(c.b[0],c.b[1],u),mx(c.t[0],c.t[1],u),v),v),wid=(abs(c.b[1]-c.b[0])+abs(c.t[1]-c.t[0]))/2;
    if(c.open)out.side.push(pane(f,wid,hypot(H,b0-b1),c.open,[1,0,0],{frame:c.frame||frame,flat:true,nv:2,...o.paneO,...c.o}));
    else sheet(B,c.n||1,2,(u,v)=>f(u,v),c.frame||frame,{dir:[1,0,0]})
   }
   for(const [r,E,sg] of [[rf,F,-1],[rr,R,1]])sheet(B,3,2,(u,v)=>{
    const a=[hx(v),E(v)-sg*r],c=[hx(v),E(v)],e=[hx(v)-r,E(v)],q=1-u;return [q*q*a[0]+2*q*u*c[0]+u*u*e[0],yy(v),q*q*a[1]+2*q*u*c[1]+u*u*e[1]]
   },frame,{dir:[1,0,sg]})
  });
  out.wind=pane(front,2*((b0+b1)/2-rf),hypot(H,zf[1]-zf[0]),o.frontOpen,[0,.2,-1],{frame,nu:o.nuF||6,nv:2,rc:.07,...o.paneO,...o.frontO});
  if(o.rear)o.rear(back,out);else out.rearP=pane(back,2*((b0+b1)/2-rr),hypot(H,zr[1]-zr[0]),o.rearOpen,[0,.2,1],{frame,nu:4,nv:2,rc:.07,...o.paneO,...o.rearO});
  // roof: gutter, rolled edge and crown over the plan outline
  const P=[],bx=hx(1),nf=5,ns=3,zc=(F(1)+R(1))/2,lz=(R(1)-F(1))/2;
  const c3=(a,c,e)=>{for(const u of [.33,.67]){const q=1-u;P.push([q*q*a[0]+2*q*u*c[0]+u*u*e[0],q*q*a[1]+2*q*u*c[1]+u*u*e[1]])}};
  for(let i=0;i<=nf;i++){const p=front(i/nf,1);P.push([p[0],p[2]])}c3([bx-rf,F(1)],[bx,F(1)],[bx,F(1)+rf]);
  for(let i=0;i<=ns;i++)P.push([bx,mx(F(1)+rf,R(1)-rr,i/ns)]);c3([bx,R(1)-rr],[bx,R(1)],[bx-rr,R(1)]);
  for(let i=0;i<=nf;i++){const p=back(1-i/nf,1);P.push([p[0],p[2]])}c3([rr-bx,R(1)],[-bx,R(1)],[-bx,R(1)-rr]);
  for(let i=0;i<=ns;i++)P.push([-bx,mx(R(1)-rr,F(1)+rf,i/ns)]);c3([-bx,F(1)+rf],[-bx,F(1)],[rf-bx,F(1)]);P.push(P[0]);
  const ringed=(rows,s)=>sheet(B,P.length-1,rows.length-1,(u,v,i,j)=>{
   const [d,h]=rows[j],[x,z]=P[i]; return [x*(1-min(d,bx)/bx),y1+h,zc+(z-zc)*max(.1,1-d/lz)]
  },s,{dir:[0,1,0],wrap:true});
  ringed([[.0,-.016],[-.017,-.012],[-.015,.003],[.0,.006]],o.gutter||CHROME);
  ringed(o.roof||[[-.004,.002],[.004,.022],[.03,.043],[.1,.057],[.26,.066],[bx,.07]],o.roofS||PB);
  out.top=(x,z)=>y1+(o.crownH||.066);
  return out
 }
 function wipers(h,s=RUBBER){for(const u of [.09,.5]){const a=h.wind.pt(u+.03,.02,.022),b=h.wind.pt(u+.33,.13,.02),c=h.wind.pt(u+.2,-.03,.02);rod(B,s,a,b,.007,4);rod(B,FRAME,c,[mx(a[0],b[0],.5),mx(a[1],b[1],.5),mx(a[2],b[2],.5)],.006,4)}}

 // ---- lamps ----
 const LA={head:0,tail:1,left:2,right:3,park:4,off:5,mark:6};
 function lens(id,s,x,y,z,w,h,d,r=.008,uv='z'){L.lamp=id;rbox(L,s,x,y,z,w,h,d,r,{uv})}
 function eye(id,s,x,y,z,r,dz,bez=CHROME,n=14){ // round lamp facing dz along Z
  turn(B,[[.0,r*1.22,bez],[.018,r*1.14,bez],[.004,r*1.0,bez]],n,[x,y,z],[0,0,dz]);
  L.lamp=id;turn(L,[[.002,r*1.02,s],[.014,r*.7,s],[.02,0,s]],n,[x,y,z],[0,0,dz],{lens:true})
 }

 // ---- wheels, one mesh per axle ----
 function axle(o){
  const b=buf(),{r,w,track,n=18}=o,q=w/2,wall=o.wall||TYRE;
  flip=1;xf=null;b.gear=1;
  const wheel=(cx,full)=>{
   turn(b,[[-q+.02,r*.58,TYRE],[-q+.035,r*.985,TREAD]],n,[cx,0,0],[1,0,0],{ao:.7});
   { // tread, one block pitch per segment
    const uv=box2uv(ART.tread),m=n;
    for(let i=0;i<m;i++){const id=[];for(const [x,ry] of [[-q+.035,.985],[-q*.45,1],[q*.45,1],[q-.035,.985]])for(const k of [0,1]){const t=(i+k)/m*PI*2;id.push(put(b,cx+x,cos(t)*r*ry,sin(t)*r*ry,0,cos(t),sin(t),TREAD,mx(uv[0],uv[2],k),mx(uv[1],uv[3],(x+q)/w)))}
     for(let j=0;j<3;j++){const a=j*2;quad(b,id[a],id[a+1],id[a+3],id[a+2])}}
   }
   if(!full)return;
   turn(b,[[q-.035,r*.985,TREAD],[q-.001,r*.835,wall],[q+.001,r*.735,TYRE,1],[q-.014,r*.64,TYRE]],n,[cx,0,0],[1,0,0]);
   const c=o.rim||ALLOY,h=o.cap||CHROME;
   turn(b,o.style==='steel'?
     [[q-.012,r*.645,c],[q-.066,r*.54,c],[q-.064,r*.42,c],[q-.028,r*.31,h,1],[q-.008,r*.24,h],[q+.008,0,h]]:
     [[q-.008,r*.645,h],[q-.03,r*.54,h],[q-.026,r*.36,h],[q-.002,r*.26,h],[q+.016,0,h]],n,[cx,0,0],[1,0,0]);
   const m=o.holes||12,r0=r*(o.style==='steel'?.445:.38),r1=r*.52,x0=o.style==='steel'?q-.063:q-.0225;
   for(let i=0;i<m;i++){const t=i/m*PI*2,g=(o.slot||.3)/m*PI,id=[[r0,-g*.8],[r1,-g],[r1,g],[r0,g*.8]].map(([R,a])=>put(b,cx+x0,cos(t+a)*R,sin(t+a)*R,1,0,0,WELL));quad(b,...id)}
   if(o.style==='steel')for(let i=0;i<5;i++){const t=(i+.5)/5*PI*2;turn(b,[[0,.016,STEEL],[.018,0,STEEL]],3,[cx+q-.045,cos(t)*r*.385,sin(t)*r*.385],[1,0,0])}
  };
  both(()=>{wheel(track,true);if(o.dual)wheel(track-w-.05,false)});
  turn(b,[[-track,.045,FRAME],[-.13,.05,FRAME],[0,.13,FRAME],[.13,.05,FRAME],[track,.045,FRAME]],5,[0,0,0],[1,0,0],{ao:.6});
  return weld(b)
 }

 // ---- people and cabin fittings ----
 function driver(x,y,z,shirt,skin,hat){
  rbox(B,shirt,x,y+.2,z,.4,.44,.23,.08);rbox(B,skin,x,y+.45,z-.005,.11,.1,.11,.03);
  turn(B,[[0,.055,skin],[.035,.085,skin],[.1,.1,skin],[.17,.092,skin],[.215,.05,skin],[.225,0,skin]],9,[x,y+.47,z-.015],[0,1,0]);
  const hair=fin(0x2f2018,.9);
  if(hat){turn(B,hat==='cap'?[[.13,.104,RED],[.19,.104,RED],[.235,.06,RED],[.245,0,RED]]:[[.125,.2,PALE,1],[.138,.205,PALE,1],[.14,.105,PALE],[.24,.09,PALE],[.262,.045,PALE],[.25,0,PALE]],10,[x,y+.47,z-.01],[0,1,0]);
   if(hat==='cap')rbox(B,RED,x,y+.625,z-.13,.13,.012,.11,.005)
  }else turn(B,[[.1,.108,hair],[.17,.106,hair],[.22,.065,hair],[.24,0,hair]],9,[x,y+.47,z+.012],[0,1,0]);
  for(const s of [-1,1]){rod(B,shirt,[x+s*.2,y+.34,z],[x+s*.23,y+.14,z-.2],.05,6);rod(B,skin,[x+s*.23,y+.14,z-.2],[x+s*.13,y+.24,z-.42],.036,6)}
 }
 function wheelAt(x,y,z,r=.18){
  at(x,y,z,-.95,0,0,()=>{
   sheet(B,12,2,(u,v,i,j)=>{const a=u*PI*2,k=[-.014,0,.014][j];return [cos(a)*(r+k),j===1?.013:0,sin(a)*(r+k)]},DARK,{wrap:true,dir:[0,1,0]});
   rbox(B,DARK,0,-.005,0,r*1.9,.02,.035);rod(B,DARK,[0,-.25,0],[0,.01,0],.025,6)})
 }
 function bench(s,s2,z,y,hw,h,o={}){ // seat back with rolled top, squab, head rests
  rbox(B,s2,0,y,z-.24,hw*2,.16,.5);
  rbox(B,s,0,y+h/2+.02,z+.03,hw*2,h,.14,.05,{rx:.14});
  
  if(o.rests)for(const k of [-.5,.5])rbox(B,s,k*hw*1.05,y+h+.12,z+.1,.27,.15,.1,.04)
 }
 function tub(hw,y0,y1,z0,z1,s=DARK){
  sheet(B,1,1,(u,v)=>[(u-.5)*2*hw,y0,mx(z0,z1,v)],s,{dir:[0,1,0],ao:.5});
  both(()=>sheet(B,1,1,(u,v)=>[hw,mx(y0,y1,v),mx(z0,z1,u)],s,{dir:[-1,0,0],ao:.6}));
  for(const [z,d] of [[z0,1],[z1,-1]])sheet(B,1,1,(u,v)=>[(u-.5)*2*hw,mx(y0,y1,v),z],s,{dir:[0,0,d],ao:.6})
 }
 function mirror(x,y,z,s=CHROME,w=.17,h=.1){
  rod(B,s,[x-.09,y-.07,z+.03],[x+.035,y-.01,z],.011,5);rbox(B,s,x+.08,y+.01,z,w,h,.065,.028);rbox(B,MIRROR,x+.08,y+.01,z+.034,w-.03,h-.028,.006)
 }
 function handle(K,y,z,s=CHROME){const x=K.side(y,z);rbox(B,SEAM,x+.001,y,z,.012,.045,.16,.004);rbox(B,s,x+.018,y+.004,z,.022,.026,.17,.009)}
 function plate(y,z,d,w=.33,h=.165){
  rbox(B,CHROME,0,y,z,w+.03,h+.03,.014,.005);const r=box2uv(ART.plate);
  sheet(B,1,1,(u,v)=>[d*(u-.5)*w,y+(.5-v)*h,z+d*.0095],PLATE,{dir:[0,0,d],uv:(u,v)=>[mx(r[0],r[2],u),mx(r[1],r[3],v)]})
 }
 function decal(name,f,nu,nv,s,dir){const r=box2uv(ART[name]);sheet(B,nu,nv,f,s,{dir,uv:(u,v)=>[mx(r[0],r[2],u),mx(r[1],r[3],v)]})}

 // ---- artwork: one 1024 sheet; clear pixels show the paint underneath ----
 const ART={straw:[6,174,250,98],tread:[70,6,48,52],plate:[8,72,176,88],wood:[0,280,1024,184],dairy:[4,480,1016,300],county:[4,800,1016,66],school:[4,884,470,92],stop:[490,880,128,128],unit:[634,886,120,56],exit:[634,952,250,34],feed:[270,172,320,104],sticker:[904,956,116,40]};
 const box2uv=([x,y,w,h])=>[x/1024,1-y/1024,(x+w)/1024,1-(y+h)/1024];
 let atlas=null;
 function artwork(){
  if(atlas)return atlas;
  const cv=document.createElement('canvas');cv.width=cv.height=1024;const c=cv.getContext('2d',{willReadFrequently:true});
  const rnd=randGen(417);
  const txt=(s,x,y,w,h,col,o={})=>{
   c.save();c.font=(o.font||'400 100px Anton, "Arial Black", sans-serif');c.textAlign='center';c.textBaseline='alphabetic';const m=c.measureText(s),a=m.actualBoundingBoxAscent||78;
   c.translate(x,y);c.transform(1,0,-(o.skew||0),1,0,0);c.scale(w/m.width,h/a);c.lineJoin='round';
   if(o.edge){c.strokeStyle=o.edge;c.lineWidth=o.ew||16;c.strokeText(s,0,0)}c.fillStyle=col;c.fillText(s,0,0);c.restore()};
  // tread pitch
  c.fillStyle='#434345';c.fillRect(64,0,60,64);c.fillStyle='#0b0b0c';for(const y of [19,31,43])c.fillRect(64,y,60,3);for(const k of [0,24]){c.fillRect(74+k,4,4,16);c.fillRect(84+k,21,4,23);c.fillRect(74+k,45,4,16)}
  // county plates
  const code=['RC 41-207','RC 88-613','DUST 77','RC 19-054','MESA 06'],ink=['#123b42','#8c2a1c','#123b42','#6a3b16','#8c2a1c'];
  for(let i=0;i<5;i++){
   const x=i*200;c.fillStyle='#f4e8cb';c.fillRect(x+2,66,190,100);c.strokeStyle=ink[i];c.lineWidth=4;c.strokeRect(x+13,77,166,78);
   txt('REDLINE COUNTY',x+96,96,112,12,ink[i]);txt(code[i],x+96,144,142,38,ink[i])
  }
  // station-wagon timber: planks, figure and pale battens
  {const [x,y,w,h]=ART.wood;c.save();c.beginPath();c.rect(x,y-8,w,h+16);c.clip();
   const pl=4;for(let k=-1;k<=pl;k++){c.fillStyle=['#7d4a26','#865029','#744421','#80502c'][(k+4)%4];c.fillRect(x,y+k*h/pl,w,h/pl+1)}
   for(let i=0;i<420;i++){const yy=y+rnd()*h,xx=rnd()*w,l=60+rnd()*260;c.strokeStyle=i%3?'rgba(56,26,10,'+(.12+rnd()*.2)+')':'rgba(206,140,82,.2)';c.lineWidth=.7+rnd()*1.6;c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+l*.3,yy+rnd()*7-3,xx+l*.6,yy+rnd()*7-3,xx+l,yy+rnd()*3);c.stroke()}
   for(let i=0;i<16;i++){const xx=rnd()*w,yy=y+rnd()*h;for(let r=1;r<5;r++){c.strokeStyle='rgba(50,22,8,.28)';c.lineWidth=1.3;c.beginPath();c.ellipse(xx,yy,r*7,r*2.4,0,0,7);c.stroke()}}
   for(let k=1;k<pl;k++){c.fillStyle='rgba(30,12,5,.75)';c.fillRect(x,y+k*h/pl-1.5,w,3);c.fillStyle='rgba(230,170,110,.25)';c.fillRect(x,y+k*h/pl+1.5,w,1.5)}
   c.restore()}
  // COYOTE DAIRY: moon, howling coyote, script and flash
  {const X=512,Y=480;
   c.fillStyle='#1c5b63';c.beginPath();c.arc(152,Y+146,134,0,7);c.fill();c.fillStyle='#f7e7bd';c.beginPath();c.arc(152,Y+146,120,0,7);c.fill();
   c.fillStyle='#e9a035';c.beginPath();c.arc(186,Y+104,60,0,7);c.fill();
   c.fillStyle='#a6402a';c.beginPath();c.moveTo(38,Y+190);c.quadraticCurveTo(92,Y+150,152,Y+176);c.quadraticCurveTo(214,Y+196,266,Y+180);c.arc(152,Y+146,120,.29,2.76);c.fill();
   c.fillStyle='#33201d';c.beginPath(); // coyote, nose to the moon
   for(const [a,b] of [[96,214],[92,176],[100,150],[116,132],[124,112],[118,92],[130,98],[140,88],[150,68],[163,44],[170,50],[166,66],[172,80],[168,96],[158,112],[160,136],[166,164],[168,214],[156,214],[152,180],[144,172],[136,214],[120,214],[116,196],[104,216],[72,224],[60,212],[84,208]])c.lineTo(a,Y+b+8);c.fill();
   txt('COYOTE',Math.round(X+136),Y+136,640,118,'#1c5b63',{skew:.13,edge:'#f7e7bd',ew:9});
   c.fillStyle='#a6402a';c.beginPath();c.moveTo(326,Y+156);c.lineTo(1006,Y+156);c.lineTo(976,Y+236);c.lineTo(302,Y+236);c.fill();
   txt('DAIRY',500,Y+222,270,54,'#f7e7bd',{skew:.13});txt('FRESH BEFORE SUNUP',800,Y+211,290,31,'#f7e7bd',{skew:.13});
   txt('REDLINE COUNTY  ·  PHONE 4-1177',640,Y+280,600,27,'#1c5b63')}
  txt('REDLINE COUNTY SCHOOLS',512,861,900,54,'#17181b');
  txt('SCHOOL BUS',239,966,440,72,'#17181b');
  {const [x,y,w]=ART.stop,q=w/2;const oct=(r,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<8;i++){const t=(i+.5)*PI/4;c.lineTo(x+q+cos(t)*r,y+q+sin(t)*r)}c.fill()};oct(68,'#f5efe0');oct(60,'#b81f17');txt('STOP',x+q,y+q+19,88,38,'#f5efe0')}
  txt('27',694,938,62,46,'#17181b');txt('EMERGENCY DOOR',759,982,230,25,'#17181b');
  {const [x,y,w,h]=ART.feed;const oval=(d,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x+d,y+d,w-2*d,h-2*d,30-d);c.fill()};oval(1,'#f3e4bd');oval(5,'#123b42');oval(9,'#f3e4bd');
   txt('SAGEBRUSH',x+w/2+8,y+54,236,34,'#8c2a1c',{skew:.12});c.fillStyle='#e0a231';c.fillRect(x+34,y+61,w-68,4);txt('FEED & SEED CO.',x+w/2,y+87,200,18,'#123b42')}
  {const [x,y,w,h]=ART.straw;c.save();c.beginPath();c.rect(x-6,y-6,w+12,h+12);c.clip();c.fillStyle='#b98a32';c.fillRect(x-6,y-6,w+12,h+12);
   for(let i=0;i<1500;i++){const a=(rnd()-.5)*1.1+(rnd()<.2?1.2:0),l=8+rnd()*26,X=x+rnd()*w,Y=y+rnd()*h;c.strokeStyle=['#e8c468','#d5a744','#8a5f1d','#f3d98c','#a87a28','#6f4a16'][i%6];c.lineWidth=.8+rnd()*1.1;c.beginPath();c.moveTo(X,Y);c.lineTo(X+cos(a)*l,Y+sin(a)*l);c.stroke()}
   c.restore()}
  c.fillStyle='#e8a22c';c.fillRect(902,954,120,44);txt('SEE THE GREAT DUNE',962,983,104,17,'#5c2417');
  const im=c.getImageData(0,0,1024,1024),d=im.data;
  // clear pixels borrow the ink colour so distant mip levels do not darken
  const bleed=([x,y,w,h],r,g,b)=>{for(let j=max(0,y-6);j<min(1024,y+h+6);j++)for(let i=max(0,x-6);i<min(1024,x+w+6);i++){const k=(j*1024+i)*4;if(d[k+3]<6){d[k]=r;d[k+1]=g;d[k+2]=b}}};
  bleed(ART.dairy,60,90,92);bleed(ART.county,23,24,27);bleed(ART.school,23,24,27);bleed(ART.unit,23,24,27);bleed(ART.exit,23,24,27);bleed(ART.feed,243,228,189);bleed(ART.stop,240,232,215);
  const t=new T.DataTexture(new Uint8Array(d.buffer),1024,1024,T.RGBAFormat);
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.flipY=true;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
  return atlas=t
 }

 function weld(b,bend){
  if(bend)for(let i=0;i<b.p.length;i+=3){const g=bend(b.p[i],b.p[i+1],b.p[i+2]),h=bend(b.p[i]+.01,b.p[i+1],b.p[i+2]),v=bend(b.p[i],b.p[i+1]+.01,b.p[i+2]);
   const nx=b.n[i]-(h-g)*100*b.n[i+2],ny=b.n[i+1]-(v-g)*100*b.n[i+2],nz=b.n[i+2],l=hypot(nx,ny,nz)||1;b.p[i+2]+=g;b.n[i]=nx/l;b.n[i+1]=ny/l;b.n[i+2]=nz/l}
  const g=new T.BufferGeometry(),n=b.p.length/3;
  // drop collapsed triangles left by square corners
  const ix=[],P=b.p,same=(a,c)=>abs(P[a*3]-P[c*3])+abs(P[a*3+1]-P[c*3+1])+abs(P[a*3+2]-P[c*3+2])<4e-5;
  for(let i=0;i<b.i.length;i+=3){const [a,c,d]=[b.i[i],b.i[i+1],b.i[i+2]];if(!same(a,c)&&!same(c,d)&&!same(a,d))ix.push(a,c,d)}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.BufferAttribute(Int16Array.from(b.n,v=>Math.round(cl(v,-1,1)*32767)),3,true));
  g.setAttribute('color',new T.BufferAttribute(Uint16Array.from(b.c,v=>Math.round(cl(v)*65535)),3,true));
  g.setAttribute('finish',new T.BufferAttribute(Uint8Array.from(b.f,v=>Math.round(cl(v)*255)),4,true));
  g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
  if(b.l.some(v=>v))g.setAttribute('lamp',new T.BufferAttribute(Uint8Array.from(b.l),1));
  g.setIndex(n>65535?new T.Uint32BufferAttribute(ix,1):new T.Uint16BufferAttribute(ix,1));
  g.computeBoundingSphere();return g
 }
 // Bumper bar wrapping round the corners. d is -1 front, +1 rear.
 function bumper(z,y,h,out,hw,d,s,o={}){
  const w=o.wrap||.34,c=.07,e=d*z,path=[[-hw,-w],[-hw,-w*.5],[-hw,-c],[-hw+c*.3,-c*.3],[-hw+c,0],[-hw*.55,.0],[-hw*.2,0],[hw*.2,0],[hw*.55,0],[hw-c,0],[hw-c*.3,-c*.3],[hw,-c],[hw,-w*.5],[hw,-w]].map(([x,q])=>[x,d*(e+q)]);
  if(d<0)path.reverse();
  const k=[[-.05,-h*.44],[out*.62,-h*.5],[out*.98,-h*.2],[out,h*.18],[out*.66,h*.5],[-.05,h*.47]];
  const sg=-1;sweep(B,path,k,y,s,{ref:[0,y,z-d*.6],k:sg});
  if(o.strip)sweep(B,path.slice(1,-1),[[out*.96,-h*.12],[out+.016,-h*.1],[out+.016,h*.12],[out*.96,h*.14]],y+h*.03,RUBBER,{ref:[0,y,z-d*.6],k:sg});
  if(o.guards)for(const x of [-o.guards,o.guards]){rbox(B,CHROME,x,y+.005,z+d*(out*.7),.075,h*1.35,out*.9,.025);rbox(B,RUBBER,x,y+.02,z+d*(out*1.2),.045,h*.95,.03)}
 }

 // ---- the five bodies ----
 const FOLD=(z,front,rear,bf=.07,br=.05,rf=0,rr=0)=>(x,y,zz)=>{
  const a=ss(front+.95,front,zz),b=ss(rear-.95,rear,zz),t=min(1.15,abs(x)/z);
  return a*(bf*pow(t,2.6)+rf*(y-.6))+b*(-br*pow(t,2.6)+rr*(y-.6))};

 function saloon(long){ // sedan and station wagon share the front half
  const r=.335,F=-1.56,R=1.42,z0=-2.5,z1=long?2.56:2.5;
  const K=shell({z0,z1,yM:.735,roll:.034,lean:.13,
   w:[[-2.5,.9],[-1.9,.937],[-.9,.95],[.6,.952],[1.5,.94],[z1,long?.93:.892]],
   b:long?[[-2.5,.862],[-1.7,.905],[-.95,.93],[0,.93],[2.6,.945]]:[[-2.5,.862],[-1.7,.905],[-.95,.93],[.2,.925],[.95,.945],[1.5,.95],[2.5,.905]],
   rock:[[-2.5,.36],[-2.1,.27],[-1.2,.225],[1.1,.225],[2,.29],[2.6,.38]],
   zs:[-2.38,-2.1,-1.02,-.62,.03,.95,long?2.02:1.93,long?2.2:2.12,2.3,2.42],
   arches:[{z:F,R:.405,H:.385,y:r,lip:CHROME,flare:long?0:.018},{z:R,R:.4,H:.33,y:r,lip:CHROME,flare:long?0:.018}],
   crown:z=>z<0?.034:.02,bulge:(t,z)=>.017*ss(.565,.49,t)*(z<-.9?ss(-.9,-1.15,z):!long&&z>1.7?.45*ss(1.6,1.85,z):0),
   cut:[-1.02,long?2.42:1.5],style:PA,hide:long?[-2.1,2.4]:null});
  const y0=.915,h=house({y0,y1:long?1.375:1.345,b0:.8,b1:.655,zf:[-1.0,-.36],zr:long?[2.43,2.13]:[1.6,1.08],rf:.06,rr:long?.09:.07,bowF:.1,bowR:long?.03:.06,
   cells:long?[{b:[-.94,.16],t:[-.3,.17],open:[.055,.03,.045,.04]},{b:[.16,1.06],t:[.17,1.04],open:[.03,.035,.045,.04]},{b:[1.06,2.34],t:[1.04,2.04],open:[.04,.1,.045,.04],o:{rc:.07}}]
    :[{b:[-.94,.14],t:[-.3,.16],open:[.055,.03,.045,.04]},{b:[.14,1.08],t:[.16,.8],open:[.03,.05,.045,.04]},{b:[1.08,1.53],t:[.8,1.01],open:null}],
   frontOpen:[.035,.035,.03,.05],rearOpen:long?[.03,.03,.05,.07]:[.05,.05,.05,.05],roofS:long?PB:VINYL,frame:PA});
  // cabin
  tub(.77,.56,.93,-1.0,long?2.4:1.5);
  rbox(B,DARK,0,.88,-.83,1.5,.13,.34,.05);rbox(B,FRAME,-.37,.955,-.76,.42,.06,.2,.025);wheelAt(-.37,.965,-.5);
  bench(MAROON,MAROON,.17,.62,.7,.42,{rests:true});bench(MAROON,MAROON,1.02,.62,.7,.4);
  if(long){rbox(B,TAN,.3,1.0,1.75,.5,.3,.42,.03);rbox(B,GREEN,-.28,.95,1.85,.42,.2,.6)}
  driver(-.37,.595,-.02,long?fin(0xd9b23c,.8):fin(0x3f6f9a,.8),SKIN,long?null:'cap');
  rbox(B,DARK,0,1.27,-.5,.24,.06,.03);
  wipers(h);
  // sheet-metal joints
  deckCut(K,[[-.79,-1.12],[-.795,-2.36]]);deckCut(K,[[.79,-1.12],[.795,-2.36]]);deckCut(K,[[-.79,-1.12],[0,-1.17],[.79,-1.12]],.012);
  sheet(B,8,1,(u,v)=>{const x=(u-.5)*1.36,z=mx(-1.1,-1.04,v)-.09*(1-(x/.68)**2);return [x,K.deck(x,z)+.005,z]},WELL,{dir:[0,1,0]});
  if(!long)deckCut(K,[[-.77,1.7],[-.765,2.42],[0,2.42],[.765,2.42],[.77,1.7],[0,1.695],[-.77,1.7]]);
  both(s=>{
   const rear=long?1.06:1.0;
   sideCut(K,-.93,.25,.9);sideCut(K,.15,.25,.9);sideCut(K,y=>y<.72?mx(.93,1.03,cl((y-.42)/.3)):rear+.03,.25,.9);
   sheet(B,8,1,(u,v)=>{const z=mx(-.93,.93,u),y=.262+v*.008;return [K.side(y,z)+.004,y,z]},SEAM,{dir:[1,0,0]});
   handle(K,.8,-.0);handle(K,.8,rear-.12);
   // belt bright-work, rocker strip and a spear along the character line
   sheet(B,8,2,(u,v,i,j)=>{const z=mx(-1.0,long?2.36:1.55,u);return [h.hx(0)+[.004,.018,.022][j],[.94,.945,.922][j]+(K.deck(.8,z)-.945)*.9,z]},CHROME,{dir:[1,.6,0]});
   if(!long){spear(K,.655,.034,-1.1,.98,.013,CHROME,10);spear(K,.655,.014,-1.09,.97,.0165,RUBBER,10);spear(K,.655,.034,1.86,2.4,.013,CHROME,4);spear(K,.655,.034,-2.38,-2.02,.013,CHROME,3)}
   spear(K,.262-.012,.03,-1.12,.98,.012,CHROME,6);
   mirror(K.side(.88,-.72)+.06,.995,-.72,CHROME);
   for(const a of [F,R])rbox(B,WELL,.6,.42,a+.44,.3,.26,.02,0);
   // side marker lights
   for(const [z,id,l] of [[-2.23,LA.park,LENS.amber],[long?2.38:2.3,LA.mark,LENS.red]]){const x=K.side(.55,z);rbox(B,CHROME,x+.003,.55,z,.016,.06,.17,.006);lens(id,l,x+.011,.55,z,.012,.036,.142,.005,'x')}
   // face: twin round lamps in a bright bezel
   rbox(B,CHROME,.62,.675,z0-.012,.5,.235,.05,.022);rbox(B,WELL,.62,.675,z0-.026,.462,.2,.035);
   eye(LA.head,LENS.head,.735,.677,z0-.036,.082,-1);eye(LA.head,LENS.head,.515,.677,z0-.036,.082,-1);
   lens(s<0?LA.left:LA.right,LENS.amber,.62,.482,z0-.075,.2,.06,.03,.008);
  });
  // grille
  rbox(B,CHROME,0,.675,z0-.006,.78,.235,.04,.018);rbox(B,WELL,0,.675,z0-.018,.735,.2,.03,.008);
  if(long)for(let j=0;j<6;j++)rbox(B,CHROME,0,.594+j*.0325,z0-.034,.73,.012,.018,.004);
  else{for(let j=0;j<3;j++)rbox(B,ALLOY,0,.625+j*.05,z0-.03,.73,.009,.014);for(let i=-7;i<=7;i++)rbox(B,CHROME,i*.0494,.675,z0-.035,.013,.195,.016)}
  rbox(B,CHROME,0,.675,z0-.043,long?.09:.035,long?.09:.21,.02,.008);if(long)rbox(B,RED,0,.675,z0-.054,.06,.06,.01,.004);
  if(!long){rbox(B,CHROME,0,.925,z0+.1,.018,.045,.07,.007)} // hood ornament
  sheet(B,10,1,(u,v)=>{const x=(u-.5)*1.72,z=z0+.055+v*.03;return [x,K.deck(x,z)+.007,z]},CHROME,{dir:[0,1,-.4]});
  bumper(z0-.03,.45,.15,.075,.9,-1,CHROME,{strip:true,guards:.36});
  rbox(B,DARK,0,.33,z0+.07,1.5,.14,.08);plate(.445,z0-.118,-1,.3,.15);
  bumper(z1+.02,long?.47:.455,.155,.075,long?.92:.885,1,CHROME,{strip:true,guards:.4});
  rbox(B,DARK,0,.36,z1-.06,1.5,.14,.08);
  for(const s of [.42])turn(B,[[0,.026,STEEL],[.2,.026,STEEL,1],[.19,.019,WELL],[.02,.019,WELL]],9,[s,.28,z1-.1],[0,-.1,1]);
  if(!long){
   // tail: full-width bright panel, three-segment lamps
   rbox(B,CHROME,0,.708,z1+.004,1.66,.225,.03,.014);rbox(B,ALLOY,0,.708,z1+.014,.56,.19,.02,.006);for(let j=0;j<6;j++)rbox(B,STEEL,0,.635+j*.029,z1+.026,.55,.005,.004);
   both(s=>{
    rbox(B,WELL,.545,.708,z1+.012,.5,.192,.026,.008);
    for(let i=0;i<3;i++){const x=.37+i*.163;lens(i===1?(s<0?LA.left:LA.right):LA.tail,i===1?LENS.amber:LENS.red,x,.708,z1+.026,.15,.172,.026,.012)}
    for(let j=0;j<3;j++)rbox(B,CHROME,.535,.665+j*.043,z1+.0405,.48,.005,.004);
   });
   plate(.715,z1+.028,1,.31,.155);
   rbox(B,CHROME,0,.853,z1+.004,.09,.026,.014,.006);
   decal('sticker',(u,v)=>[-.83+.33*u,.512-.09*v,z1+.114],1,1,PA,[0,0,1]);
   for(let i=0;i<5;i++)rbox(B,CHROME,.42+i*.05,.858,z1-.004,.034,.02,.012,.005,{rz:-.2});
  }else{
   // timber sides with pale battens, following the wheel cuts
   const edge=K.S.filter(q=>q[0]>=-2.11&&q[0]<=2.43),lo=q=>max(.375,q[1]+(q[1]>.33&&q[1]>K.rock(q[0])+.02?.052:0));
   both(()=>{
    const Y=q=>[lo(q),.7,.735,.77,.835];
    const Q=edge.filter(q=>q[1]!==0);
    // keep the panel clear of the bright wheel lips
    const zz=q=>{for(const [c,Rz] of [[F,.405],[R,.4]]){const d=q[0]-c;if(abs(d)<=Rz+.01)return c+d*1.125}return q[0]};
    const plank=(st,j0,j1)=>{
     const n=B.u.length/2,b=box2uv(ART.wood),m=j1-j0;sheet(B,st.length-1,m,(u,v,i,j)=>{const y=Y(st[i])[j+j0],z=zz(st[i]);return [K.side(y,z)+.0065,y,z]},WOOD,{dir:[1,0,0]});
     for(let j=0;j<=m;j++)for(let i=0;i<st.length;i++){const k=n+j*st.length+i;B.u[k*2]=mx(b[0],b[2],(zz(st[i])+2.11)/4.56);B.u[k*2+1]=mx(b[3],b[1],(Y(st[i])[j+j0]-.36)/.5)}};
    plank(Q,0,1);plank(Q.filter((q,i)=>i%5===0||i===Q.length-1||abs(q[0]-F)<.05||abs(q[0]-R)<.05),1,4);
    // battens
    spear(K,.842,.03,-2.1,2.42,.018,PALE,10);
    for(const [a,c] of [[-1.1,.965],[1.88,2.42],[-2.1,-2.01]])spear(K,.372,.03,a,c,.018,PALE,6);
    for(const [c,Rz,Rh] of [[F,.405,.385],[R,.4,.33]])sheet(B,10,3,(u,v,i,j)=>{const t=u*PI,q=cos(t),d=.036+[0,.006,.024,.03][j],y=r+(Rh+d)*pow(sin(t),.9),z=c-(Rz+d)*Math.sign(q)*pow(abs(q),.9);return [K.side(y,z)+[.004,.017,.017,.004][j],max(y,r),z]},PALE,{dir:[1,0,0]});
    for(const z of [-2.1,2.415])sheet(B,3,3,(u,v,i,j)=>{const y=mx(z<0?.375:.37,.84,v),q=z+[-.016,-.01,.01,.016][i];return [K.side(y,q)+[.002,.018,.018,.002][i],y,q]},PALE,{dir:[1,0,0]});
    for(const z of [-.93,.15,1.09])sideCut(K,z,z>1?.8:.38,.83,.011,SEAM,6,.0105);
    handle(K,.8,-.0);handle(K,.8,.94);
    // tall corner lamps
    rbox(B,CHROME,.845,.745,z1+.006,.125,.34,.045,.018);
   });
   both(s=>{lens(LA.tail,LENS.red,.845,.795,z1+.026,.095,.2,.03,.012);lens(s<0?LA.left:LA.right,LENS.amber,.845,.654,z1+.026,.095,.07,.03,.01);lens(LA.off,LENS.clear,.845,.602,z1+.024,.095,.026,.026,.006)});
   // timber tailgate
   const b=box2uv(ART.wood);sheet(B,2,2,(u,v)=>[(u-.5)*1.5,mx(.87,.585,v),z1+.007],WOOD,{dir:[0,0,1],uv:(u,v)=>[mx(b[0],b[2],.1+u*.34),mx(b[1],b[3],v)]});
   for(const y of [.875,.58])rbox(B,PALE,0,y,z1+.012,1.54,.028,.022,.007);for(const x of [-.758,.758])rbox(B,PALE,x,.727,z1+.012,.028,.3,.022,.007);
   rbox(B,CHROME,0,.82,z1+.022,.3,.03,.026,.01);plate(.7,z1+.016,1,.31,.155);
   rbox(B,SEAM,0,.915,z1-.008,1.44,.01,.03);
   for(let i=0;i<6;i++)rbox(B,CHROME,.44+i*.04,.828,z1+.02,.027,.018,.01,.004,{rz:-.2});
   // roof rack
   const yr=1.44;both(()=>{rod(B,CHROME,[.52,yr+.055,.1],[.52,yr+.055,1.98],.013,4);for(const z of [.12,.74,1.36,1.96])rod(B,CHROME,[.525,yr-.045,z],[.52,yr+.055,z],.011,3);rbox(B,CHROME,.36,yr-.0,1.05,.02,.012,1.7);rbox(B,CHROME,.12,yr+.004,1.05,.02,.012,1.7)});
   for(const z of [.12,1.96])rod(B,CHROME,[-.52,yr+.055,z],[.52,yr+.055,z],.013,4);
   // luggage: two cases and a bedroll
   rbox(B,TAN,-.2,yr+.1,.62,.62,.17,.44,.035);rbox(B,TAN2,-.38,yr+.1,.62,.03,.178,.448);rbox(B,TAN2,-.02,yr+.1,.62,.03,.178,.448);
   rbox(B,fin(0x2d6e70,.6),.02,yr+.09,1.18,.74,.15,.5,.04);rbox(B,GOLD,.02,yr+.09,.935,.1,.03,.02,.005);
   turn(B,[[-.42,0,STRAW2],[-.42,.09,STRAW2],[-.4,.1,GREEN],[.4,.1,GREEN],[.42,.09,STRAW2],[.42,0,STRAW2]],10,[0,yr+.1,1.68],[1,0,0]);for(const x of [-.25,.25])turn(B,[[-.015,.104,TAN2],[.015,.104,TAN2]],10,[x,yr+.1,1.68],[1,0,0]);
  }
  // whip aerial
  rod(B,STEEL,[.84,K.deck(.84,-1.25)-.01,-1.25],[.86,1.62,-1.12],.004,4);
  return {r,axles:[F,R],w:.2,track:.775,wall:long?TYRE:WHITEWALL,bend:FOLD(.93,z0,z1,.085,.02,.05,0)}
 }

 function pickup(){ // older farm truck: round lamps, two-tone, bales in the bed
  const r=.385,F=-1.62,R=1.5,z0=-2.47,z1=2.46;
  const K=shell({z0,z1,yM:.93,roll:.05,rE:.1,rB:.1,lean:.16,under:.05,crease:.012,
   w:[[-2.47,.93],[-1.8,.965],[-.8,.968],[2,.968],[2.46,.955]],b:[[-2.47,1.09],[-1.6,1.135],[-.8,1.155],[2.46,1.155]],
   rock:[[-2.47,.56],[-2.1,.47],[-1.1,.4],[1,.4],[2,.47],[2.46,.53]],zs:[-2.3,-2.1,-1.02,-.9,-.3,.44,1.02,2.0,2.4],
   arches:[{z:F,R:.47,H:.43,y:r,lip:PA,flare:.026},{z:R,R:.47,H:.43,y:r,lip:PA,flare:.026}],
   crown:z=>z<-.8?.07:.0,bulge:(t,z)=>z<-.85?.022*ss(.6,.44,t)*ss(-.85,-1.1,z):0,deckX:[.84,.6,.45,0],cut:[-.9,2.4]});
  const h=house({y0:1.135,y1:1.665,b0:.85,b1:.735,zf:[-.92,-.5],zr:[.45,.36],rf:.08,rr:.1,bowF:.09,bowR:.02,
   cells:[{b:[-.84,.35],t:[-.42,.26],open:[.075,.05,.05,.055],o:{rc:.07}}],frontOpen:[.05,.05,.04,.06],rearOpen:[.09,.09,.08,.09],roofS:PB,frame:PA,gutter:PB,
   roof:[[-.004,.002],[.004,.026],[.032,.052],[.1,.072],[.26,.084],[2,.09]]});
  tub(.8,.72,1.15,-.9,.42);
  rbox(B,PD,0,1.1,-.76,1.6,.13,.3,.05);rbox(B,FRAME,-.38,1.17,-.68,.4,.06,.16,.02);wheelAt(-.38,1.16,-.42,.195);
  bench(TAN,TAN2,.2,.82,.72,.42);driver(-.38,.86,.02,fin(0xb5432c,.85),SKIN2,'hat');
  rod(B,FRAME,[.25,1.2,.38],[.25,1.6,.33],.006,4);wipers(h);
  for(const [x,y] of [[-.45,1.36],[.45,1.36]])rbox(B,FRAME,x,y,.352,.02,.02,.05);
  // empty rifle-rack bars in the back glass
  for(const y of [1.33,1.47])rbox(B,TAN2,0,y,.33,.95,.018,.018);
  // bed
  tub(.83,.75,1.12,.56,2.38,FRAME);
  for(let i=-2;i<=2;i++)rbox(B,STEEL,i*.32,.755,1.47,.05,.014,1.8,.004,{ao:.7});
  rbox(B,PA,0,1.13,.53,1.72,.07,.05,.015);
  both(()=>{
   rbox(B,PA,.875,1.158,1.44,.115,.03,1.86,.012);for(const z of [.7,1.45,2.2])rbox(B,SEAM,.875,1.1745,z,.05,.003,.09);
   rbox(B,FRAME,.77,.83,R,.13,.2,.86);
   sideCut(K,.49,.42,1.13,.016);sideCut(K,-.87,.42,1.13,.011);sideCut(K,.37,.42,1.13,.011);
   sheet(B,6,1,(u,v)=>{const z=mx(-.87,.37,u),y=.47+v*.01;return [K.side(y,z)+.0045,y,z]},SEAM,{dir:[1,0,0]});
   handle(K,1.04,.23);
   // second tone between two bright strips
   const Q=[-2.34,-2.05,-1.62,-1.19,-.87,-.2,.49,1.1,1.5,1.9,2.36];
   sheet(B,Q.length-1,3,(u,v,i,j)=>{const y=[.905,.93,.96,1.0][j];return [K.side(y,Q[i])+.005,y,Q[i]]},PB,{dir:[1,0,0]});
   for(const y of [.9,1.005])spear(K,y,.016,-2.35,2.37,.011,CHROME,8);
   for(const z of [-.87,.37,.49])sideCut(K,z,.9,1.01,z>.4?.017:.012);
   // running board and step pads
   rbox(B,PD,.93,.44,-.28,.24,.05,1.36,.02);for(let i=0;i<4;i++)rbox(B,RUBBER,.89+i*.04,.468,-.28,.018,.008,1.24);
   for(const a of [F,R])rbox(B,RUBBER,.82,.36,a+.53,.26,.32,.018,.006);
   const xm=K.side(1.05,-.72);rod(B,CHROME,[xm,1.12,-.66],[xm+.17,1.36,-.72],.011,5);rod(B,CHROME,[xm,1.05,-.72],[xm+.17,1.24,-.72],.011,5);rbox(B,CHROME,xm+.18,1.32,-.72,.15,.23,.05,.02);rbox(B,MIRROR,xm+.18,1.32,-.692,.125,.2,.006);
   for(const [z,id,l] of [[-2.22,LA.park,LENS.amber],[2.3,LA.mark,LENS.red]]){const x=K.side(.76,z);rbox(B,CHROME,x+.002,.76,z,.016,.05,.13,.006);lens(id,l,x+.01,.76,z,.012,.03,.105,.005,'x')}
   // single round lamps in deep painted eyelids
   turn(B,[[-.04,.158,PB],[.04,.15,PB],[.05,.138,CHROME],[.03,.122,CHROME]],16,[.7,.895,z0-.008],[0,0,-1]);
  });
  both(s=>{
   eye(LA.head,LENS.head,.7,.895,z0-.034,.104,-1,CHROME,16);
   rbox(B,CHROME,.7,.7,z0-.006,.23,.085,.03,.014);lens(s<0?LA.left:LA.right,LENS.amber,.7,.7,z0-.02,.2,.056,.022,.01);
   // round tail lamps on the bed corners
   rbox(B,CHROME,.852,.86,z1+.006,.13,.3,.03,.02);
   turn(B,[[0,.062,CHROME],[.022,.06,CHROME],[.022,.05,CHROME]],14,[.852,.925,z1+.016],[0,0,1]);L.lamp=LA.tail;turn(L,[[.0,.052,LENS.red],[.02,.036,LENS.red],[.026,0,LENS.red]],14,[.852,.925,z1+.03],[0,0,1],{lens:true});
   turn(B,[[0,.05,CHROME],[.02,.048,CHROME],[.02,.04,CHROME]],12,[.852,.793,z1+.016],[0,0,1]);L.lamp=s<0?LA.left:LA.right;turn(L,[[.0,.042,LENS.amber],[.018,.028,LENS.amber],[.022,0,LENS.amber]],12,[.852,.793,z1+.028],[0,0,1],{lens:true});
   rbox(B,STEEL,.77,1.06,z1+.018,.03,.05,.03,.008);
   decal('feed',(u,v)=>{const z=-.25-s*(u-.5)*.86,y=.865-.27*v;return [K.side(y,z)+.006,y,z]},4,4,PA,[1,0,0]);
  });
  // grille: painted shell with pressed slots
  rbox(B,PB,0,.88,z0-.008,1.12,.36,.06,.05);rbox(B,WELL,0,.88,z0-.024,1.03,.28,.045,.03);
  for(let j=0;j<4;j++)rbox(B,PB,0,.781+j*.066,z0-.042,1.0,.03,.028);for(const x of [-.25,0,.25])rbox(B,PB,x,.88,z0-.036,.022,.27,.02,.006);
  rbox(B,PA,0,1.075,z0+.0,.5,.05,.03,.012);for(let i=-3;i<=3;i++)rbox(B,CHROME,i*.056,1.075,z0-.018,.034,.024,.012,.005);
  deckCut(K,[[-.78,-1.02],[-.76,-2.3]],.012);deckCut(K,[[.78,-1.02],[.76,-2.3]],.012);deckCut(K,[[-.78,-1.02],[0,-1.06],[.78,-1.02]],.014);
  for(let i=-7;i<=7;i++)if(i)sheet(B,1,1,(u,v)=>{const x=i*.062+(u-.5)*.034,z=-.995+(v-.5)*.06;return [x,K.deck(x,z)+.0055,z]},WELL,{dir:[0,1,0]});
  // tailgate, pressed panel and chains
  both(()=>sheet(B,1,1,(u,v)=>[.783+(u-.5)*.011,mx(.7,1.15,v),z1+.0045],SEAM,{dir:[0,0,1]}));sheet(B,1,1,(u,v)=>[(u-.5)*1.58,.7+(v-.5)*.011,z1+.0045],SEAM,{dir:[0,0,1]});
  { // one pressed panel with a sloped edge, second tone in the recess
   const press=(w,h,d,r,s)=>{const R=[[w,h,.0],[w-.03,h-.03,d],[w-.045,h-.045,d]].map(([a,b,z])=>loop([-a/2,.925-b/2,a/2,.925+b/2],r,r,2,1,1).map(q=>[q[0],q[1],z1+.001+z]));sheet(B,R[0].length-1,2,(u,v,i,j)=>R[j][i],s,{dir:[0,0,1],wrap:true});sheet(B,1,1,(u,v)=>[(u-.5)*(w-.06),.925+(v-.5)*(h-.06),z1+.001+d],s,{dir:[0,0,1]})};
   press(1.42,.33,.018,.04,PA);
   const q=loop([-.62,.815,.62,1.035],.03,.03,2,1,1),c=q.map(p=>[p[0]*.985,.925+(p[1]-.925)*.92]);sheet(B,q.length-1,1,(u,v,i,j)=>[...(j?c:q)[i],z1+.0205],PB,{dir:[0,0,1],wrap:true});
   sheet(B,1,1,(u,v)=>[(u-.5)*1.2,.925+(v-.5)*.19,z1+.0208],PB,{dir:[0,0,1]});for(const x of [-.51,-.45,.45,.51])rbox(B,PA,x,.925,z1+.022,.024,.14,.01);
  }
  rbox(B,CHROME,0,1.095,z1+.022,.2,.03,.025,.01);
  sheet(B,1,1,(u,v)=>[(u-.5)*1.56,mx(.72,1.15,v),2.42],FRAME,{dir:[0,0,-1],ao:.6});
  // white working bumpers
  bumper(z0-.02,.56,.15,.07,.92,-1,PB,{wrap:.3});plate(.57,z0-.098,-1,.3,.15);
  bumper(z1+.03,.54,.15,.07,.925,1,PB,{wrap:.22});plate(.665,z1+.075,1,.3,.15);rbox(B,FRAME,0,.6,z1+.05,.1,.12,.03);
  rbox(B,CHROME,0,.77,z1+.045,.12,.02,.05,.006);turn(B,[[0,.03,CHROME],[.05,.035,CHROME],[.07,0,CHROME]],8,[0,.545,z1+.13],[0,1,0]);
  turn(B,[[0,.03,STEEL],[.3,.03,STEEL,1],[.29,.022,WELL],[.02,.022,WELL]],9,[.5,.38,z1-.25],[.1,-.06,1]);
  // hay
  const bale=(x,y,z,ry,s=STRAW)=>at(x,y,z,0,ry,0,()=>{
   rbox(B,s,0,0,0,.94,.36,.46,.022,{art:'straw'});
   for(const q of [-.24,.24]){rbox(B,TWINE,q,0,0,.014,.368,.468,.01)}
   for(let i=0;i<3;i++){const a=(i*.37)%1,c=(i*.71)%1;rbox(B,i%2?STRAW2:STRAW,(a-.5)*.9,.18+.004*(i%3),(c-.5)*.42,.13,.012,.012,0,{ry:i*1.3})}
   for(let i=0;i<2;i++){const a=(i*.43)%1,c=(i*.61)%1;rbox(B,STRAW2,(a-.5)*.86,(c-.5)*.3,.231,.1,.01,.01,0,{rz:(i%5-2)*.35})}
  });
  bale(-.02,.95,.94,.03);bale(.05,.95,1.5,-.05,STRAW2);bale(.02,1.31,1.2,.1);
  rbox(B,fin(0x2d5f73,.55),-.52,.89,2.06,.36,.24,.3,.02);rbox(B,STEEL,-.52,1.015,2.06,.37,.02,.31,.008);
  turn(B,[[0,.12,fin(0xa83a26,.5)],[.26,.12,fin(0xa83a26,.5),1],[.28,.06,STEEL],[.33,.05,STEEL],[.33,0,STEEL]],10,[.5,.77,2.08],[0,1,0]);
  return {r,axles:[F,R],w:.23,track:.79,style:'steel',rim:CREAM,holes:8,slot:.42,bend:FOLD(.95,z0,z1,.075,0)}
 }

 function van(){ // dairy delivery van
  const r=.35,F=-1.5,R=1.42,z0=-2.36,z1=2.36;
  const K=shell({z0,z1,yM:.8,roll:.03,rE:.13,rB:.13,lean:.05,under:.05,crease:.008,
   w:[[-2.36,.94],[-1.9,.985],[-1,.995],[1.8,.995],[2.36,.985]],b:[[-2.36,1.02],[-2.1,1.1],[-1.86,1.14],[-1.5,1.15],[2.36,1.15]],
   rock:[[-2.36,.42],[-2,.34],[-1,.31],[1,.31],[2,.36],[2.36,.42]],zs:[-2.2,-2.05,-1.02,-.8,-.4,0,.4,.8,.98,1.86,2.1],
   arches:[{z:F,R:.42,H:.395,y:r,lip:PD},{z:R,R:.42,H:.395,y:r,lip:PD}],crown:()=>.05,cut:[-2.05,2.23]});
  const h=house({y0:1.14,y1:1.96,b0:.962,b1:.86,zf:[-2.07,-1.55],zr:[2.35,2.27],rf:.1,rr:.13,bowF:.11,bowR:.0,swell:.014,
   cells:[{b:[-1.97,-.92],t:[-1.45,-.92],open:[.09,.05,.06,.16],o:{rc:.08}},{b:[-.92,2.22],t:[-.92,2.14],n:2,frame:PB}],
   frontOpen:[.05,.05,.04,.12],roofS:PB,frame:PB,gutter:CHROME,roof:[[-.004,.002],[.004,.03],[.03,.066],[.1,.1],[.3,.126],[2,.135]],
   rear:(back)=>{for(const s of [-1,1]){const f=(u,v)=>back(s<0?u*.5:.5+u*.5,v);pane(f,.8,.82,s<0?[.08,.1,.14,.2]:[.1,.08,.14,.2],[0,0,1],{frame:PB,bright:null,rc:.07,nv:2})}}});
  // cabin with a bulkhead of bottle crates
  tub(.93,.6,1.14,-2.0,-.55);rbox(B,FRAME,0,1.5,-.5,1.72,.9,.03);
  rbox(B,DARK,0,1.1,-1.8,1.76,.14,.42,.05);rbox(B,FRAME,-.42,1.19,-1.72,.4,.06,.2,.02);wheelAt(-.42,1.19,-1.42,.2);
  for(const x of [-.42,.42])at(x,0,-1.0,0,0,0,()=>bench(TAN,TAN2,.05,.82,.26,.6));
 
  // crates of bottles behind the bulkhead, seen through the back glass
  for(const [x,y,z] of [[-.55,1.29,1.62],[-.08,1.29,1.7],[.5,1.29,1.45],[-.5,1.56,1.6]]){rbox(B,TAN,x,y,z,.42,.24,.34);for(const [a,c] of [[-.12,0],[0,.02],[.12,-.01]])turn(B,[[0,.045,CREAM],[.07,.03,CREAM],[.075,0,RED]],5,[x+a,y+.115,z+c],[0,1,0])}
  driver(-.42,.9,-1.12,CREAM,SKIN,'cap');wipers(h);
  both(s=>{
   // sliding-door joints and rail
   const top=v=>h.S(-.92,v);
   sideCut(K,-1.94,.8,1.13,.012);sideCut(K,-.9,.34,1.15,.012);
   sheet(B,1,6,(u,v)=>{const q=h.S(-.9+(u-.5)*.012,v);return [q[0]+.004,q[1],q[2]]},SEAM,{dir:[1,0,0]});
   sheet(B,6,1,(u,v)=>{const z=mx(-1.08,-.9,u),y=.365+v*.01;return [K.side(y,z)+.0045,y,z]},SEAM,{dir:[1,0,0]});
   for(const v of [.86])sheet(B,1,3,(u,w,i,j)=>{const q=h.S(mx(-.9,1.0,u),v+[-.018,-.01,.01,.018][j]);return [q[0]+[0,.018,.018,0][j],q[1],q[2]]},ALLOY,{dir:[1,0,0]});
   handle(K,1.02,-1.02);
   // belt strip, second strip on the character line
   sheet(B,6,3,(u,v,i,j)=>{const z=mx(-1.98,2.23,u);return [.965+[.0,.026,.026,.0][j],1.148+[-.02,-.012,.012,.02][j],z]},CHROME,{dir:[1,0,0]});
   spear(K,.8,.026,-2.24,-1.98,.013,CHROME,3);spear(K,.8,.026,-1.02,.94,.013,CHROME,6);spear(K,.8,.026,1.9,2.26,.013,CHROME,3);
   decal('dairy',(u,v)=>{const z=.68-s*(u-.5)*2.42,t=mx(.875,.07,v),q=h.S(z,t);return [q[0]+.007,q[1],q[2]]},2,4,PB,[1,0,0]);
   rod(B,CHROME,[.97,1.24,-1.72],[1.12,1.42,-1.78],.011,5);rod(B,CHROME,[.93,1.62,-1.5],[1.12,1.52,-1.78],.011,5);rbox(B,CHROME,1.13,1.46,-1.78,.15,.25,.05,.02);rbox(B,MIRROR,1.13,1.46,-1.752,.125,.215,.006);
   for(const a of [F,R])rbox(B,RUBBER,.8,.3,a+.47,.24,.26,.018,.006);
   for(const [z,id,l] of [[-2.1,LA.park,LENS.amber],[2.16,LA.mark,LENS.red]]){const x=K.side(.64,z);rbox(B,CHROME,x+.002,.64,z,.016,.06,.14,.006);lens(id,l,x+.01,.64,z,.012,.036,.112,.005,'x')}
   rbox(B,PD,.95,.36,-.0+.0,.09,.045,1.0,.018);
   // face
   turn(B,[[-.03,.155,PB],[.03,.148,PB],[.036,.13,CHROME]],16,[.66,.8,z0-.004],[0,0,-1]);
   eye(LA.head,LENS.head,.66,.8,z0-.026,.1,-1,CHROME,16);
   lens(s<0?LA.left:LA.right,LENS.amber,.66,.592,z0-.024,.17,.055,.03,.012);rbox(B,CHROME,.66,.592,z0-.006,.2,.082,.03,.014);
   // tail lamps
   rbox(B,CHROME,.865,.9,z1+.004,.12,.38,.03,.02);lens(LA.tail,LENS.red,.865,.97,z1+.02,.088,.19,.026,.012);lens(s<0?LA.left:LA.right,LENS.amber,.865,.828,z1+.02,.088,.075,.026,.01);lens(LA.off,LENS.clear,.865,.757,z1+.018,.088,.045,.024,.008);
   // hinges and drip hood
   for(const y of [.62,1.05])rbox(B,PD,.775,y,z1+.008,.05,.07,.02,.008);
   L.lamp=LA.park;lens(LA.park,LENS.amber,.62,2.04,-1.415,.09,.035,.05,.012);
  });
  // rear doors
  const lift=(y)=>y>1.14?h.R((y-1.14)/.82):z1;
  sheet(B,1,8,(u,v)=>{const y=mx(.5,1.93,v);return [(u-.5)*.013,y,(y>1.14?h.R((y-1.14)/.82):z1)+.0045]},SEAM,{dir:[0,0,1]});
  for(const x of [-.79,.79])sheet(B,1,4,(u,v)=>[x+(u-.5)*.011,mx(.5,1.1,v),z1+.0045],SEAM,{dir:[0,0,1]});
  sheet(B,1,1,(u,v)=>[(u-.5)*1.58,.5+(v-.5)*.012,z1+.0045],SEAM,{dir:[0,0,1]});
  sheet(B,8,3,(u,v,i,j)=>[(u-.5)*1.66,1.148+[-.02,-.012,.012,.02][j],z1+[-.02,.016,.016,-.03][j]],CHROME,{dir:[0,0,1]});
  rbox(B,CHROME,.09,1.03,z1+.022,.025,.15,.03,.01);rbox(B,CHROME,-.09,1.03,z1+.022,.025,.15,.03,.01);
  plate(.86,z1+.012,1,.31,.155);rbox(B,CHROME,0,.965,z1+.03,.16,.022,.045,.008);
  both(()=>rbox(B,PB,.42,.72,z1+.006,.56,.04,.012,.005));
  // face: bright grille with round emblem
  rbox(B,PB,0,.8,z0-.004,.86,.27,.05,.05);rbox(B,WELL,0,.8,z0-.018,.8,.21,.04,.03);for(let j=0;j<5;j++)rbox(B,CHROME,0,.725+j*.0375,z0-.036,.78,.014,.018,.005);
  turn(B,[[0,.09,CHROME],[.02,.086,CHROME],[.022,.074,fin(0xa6402a,.35),1],[.03,0,fin(0xa6402a,.35)]],18,[0,.8,z0-.04],[0,0,-1]);rbox(B,CREAM,0,.8,z0-.071,.03,.085,.006,.003);rbox(B,CREAM,0,.835,z0-.071,.018,.035,.007);
  deckCut(K,[[-.72,-2.05],[-.7,-2.22],[0,-2.235],[.7,-2.22],[.72,-2.05]],.011);
  bumper(z0-.02,.47,.16,.07,.93,-1,CHROME,{strip:true});plate(.475,z0-.115,-1,.3,.15);
  bumper(z1+.02,.45,.16,.075,.935,1,CHROME,{strip:true});rbox(B,RUBBER,0,.535,z1+.06,1.3,.012,.09,.005);
  both(()=>rbox(B,DARK,.5,.36,z0+.1,.6,.12,.1,.03));
  turn(B,[[0,.026,STEEL],[.2,.026,STEEL,1],[.19,.019,WELL],[.02,.019,WELL]],9,[-.55,.32,z1-.1],[0,-.1,1]);
  // fibreglass milk bottle on the roof
  const y=h.top(0,0)+.045,MILK=fin(0xf6f1e4,.2,.03),CAPR=fin(0xc0392a,.3,.1);
  rbox(B,FRAME,0,y+.005,.1,.36,.05,.62,.02);
  turn(B,[[.02,.0,MILK],[.02,.14,MILK],[.045,.165,MILK],[.27,.165,MILK],[.33,.13,MILK],[.375,.085,MILK],[.42,.078,MILK],[.425,.09,CAPR],[.46,.09,CAPR],[.472,.07,CAPR],[.474,0,CAPR]],16,[0,y,.1],[0,1,0]);
  turn(B,[[.13,.167,CAPR],[.2,.167,CAPR]],16,[0,y,.1],[0,1,0]);
  // roof vent
  rbox(B,ALLOY,0,h.top(0,0)+.07,1.5,.4,.08,.46,.025);
  return {r,axles:[F,R],w:.2,track:.83,style:'steel',rim:CREAM,holes:10,slot:.36,bend:FOLD(.97,z0,z1,.1,0)}
 }

 function bus(){
  const r=.48,F=-3.3,R=2.45,z0=-4.62,z1=4.68,BL=BLACK;
  const bodyF=-2.62;
  const K=shell({z0,z1,yM:1.06,roll:.03,rE:.12,rB:.1,lean:.02,under:.03,crease:.0,inner:.72,arcs:12,
   w:[[-4.62,.9],[-4.2,.93],[-3.2,.96],[-2.8,1.0],[-2.72,1.04],[bodyF,1.15],[-2.5,1.185],[-2.2,1.19],[4.3,1.19],[4.68,1.18]],
   b:[[-4.62,1.42],[-3.6,1.5],[-2.75,1.54],[-2.5,1.54],[4.68,1.54]],
   rock:[[-4.62,.68],[-4.1,.6],[-2.6,.52],[3,.52],[4.68,.58]],zs:[-4.4,-4.1,-2.72,bodyF,-2.56,-2.5,-2.2,-1.5,-.5,.5,1.5,3.3,4,4.4],
   arches:[{z:F,R:.57,H:.53,y:r,lip:BL,flare:.07},{z:R,R:.56,H:.5,y:r,lip:BL,flare:.0}],
   crown:z=>.1*ss(-2.5,-2.8,z),bulge:(t,z)=>.03*ss(.62,.45,t)*ss(-2.6,-2.9,z),cut:[-2.62,4.56]});
  const n=9,za=-1.62,zb=4.5,wz=(zb-za)/n,Y0=1.53,Y1=2.6,edge=[.035,.035,.03,.36];
  const wins=Array.from({length:n},(_,i)=>({b:[za+i*wz,za+(i+1)*wz],t:[za+i*wz,za+(i+1)*wz],open:edge,o:{m:1,nv:1,rc:.035,bright:null,seal:.02,sealS:BL}}));
  const h=house({y0:Y0,y1:Y1,b0:1.176,b1:1.12,zf:[-2.6,-2.36],zr:[4.67,4.63],rf:.1,rr:.13,bowF:.07,bowR:0,swell:0,gutter:PB,
   cells:s=>[{b:[-2.5,za],t:[-2.26,za],open:s<0?[.07,.06,.04,.34]:[.07,.06,.02,.34],o:{m:2,rc:.05,bright:null,sealS:BL}},...wins],
   frontOpen:[.05,.05,.03,.36],frontO:{bright:null,sealS:BL},roofS:PB,
   roof:[[-.004,.0],[.01,.06],[.06,.16],[.17,.26],[.36,.335],[.65,.375],[2,.39]],crownH:.385,
   rear:back=>{
    for(const s of [-1,1]){const f=(u,v)=>back(s<0?u*.33:.67+u*.33,v);pane(f,.69,1.07,s<0?[.03,.05,.08,.4]:[.05,.03,.08,.4],[0,0,1],{bright:null,sealS:BL,m:2,rc:.05})}
    pane((u,v)=>back(.33+u*.34,v),.71,1.07,[.09,.09,.05,.36],[0,0,1],{bright:null,sealS:BL,m:2,rc:.05})
   }});
  // saloon
  tub(1.13,1.0,1.54,-2.55,4.55,fin(0x3a3d38,.8));
  rbox(B,DARK,0,1.48,-2.36,2.1,.16,.42,.05);wheelAt(-.62,1.56,-2.0,.23);driver(-.62,1.22,-1.55,fin(0x6d7f8c,.8),SKIN2,'cap');rbox(B,GREEN,-.62,1.5,-1.32,.44,.75,.1,.04);
  for(let i=0;i<9;i++)for(const s of [-1,1])rbox(B,i%3?GREEN:fin(0x5a3a2c,.72),s*.66,1.52,-.92+i*wz,.82,.52,.11,i>6?.04:0,{rx:.1});
  const head=(x,z,sk,hr)=>{turn(B,[[0,.05,sk],[.04,.085,sk],[.12,.09,sk],[.19,.05,hr],[.2,0,hr]],7,[x,1.8,z],[0,1,0]);rbox(B,hr,x,1.935,z+.035,.17,.09,.15);rbox(B,[RED,TAN,STRAW,fin(0x2d6e70,.7)][floor(abs(z*3+x))%4],x,1.68,z,.3,.24,.17)};
  const H1=fin(0x3a2416,.9),H2=fin(0x8a5a2a,.9),H3=fin(0x17110f,.9);
  head(-.8,-1.1,SKIN,H2);head(.78,-.42,SKIN2,H3);head(-.5,.95,SKIN2,H1);head(.8,1.62,SKIN,H1);head(-.82,2.3,SKIN,H2);head(.5,3.0,SKIN2,H3);
  wipers(h);
  both(s=>{
   // rub rails and joints
   for(const [y,hh] of [[1.5,.05],[1.06,.05],[.74,.045]]){
    if(y>.95){spear(K,y,hh,-2.48,-2.2,.022,BL,1);spear(K,y,hh,-2.2,4.3,.022,BL,1);spear(K,y,hh,4.3,4.52,.022,BL,1)}else{spear(K,y,hh,-2.48,-2.2,.022,BL,1);spear(K,y,hh,-2.2,1.82,.022,BL,1);spear(K,y,hh,3.08,4.52,.022,BL,2)}
   }
   for(let i=0;i<=n;i++){const z=za+i*wz;if(i&&i<n)sheet(B,1,3,(u,v)=>{const q=h.S(z+(u-.5)*.009,mx(.69,.99,v));return [q[0]+.003,q[1],q[2]]},SEAM,{dir:[1,0,0]})
    if(i%2===0&&abs(z-R)>.65&&i)sideCut(K,z,.56,1.52,.009,SEAM,6)}
   for(const c of wins){const zm=(c.b[0]+c.b[1])/2,q=h.S(zm,.37);rbox(B,ALLOY,q[0]+.004,q[1],zm,.02,.022,wz-.1);}
   // a full-length moulding above the windows
   sheet(B,1,3,(u,v,i,j)=>{const q=h.S(mx(-2.2,4.46,u),.675+[-.022,-.012,.012,.022][j]);return [q[0]+[0,.018,.018,0][j],q[1],q[2]]},BL,{dir:[1,0,0]});
   decal('county',(u,v)=>{const q=h.S(1.42-s*(u-.5)*3.5,mx(.945,.725,v));return [q[0]+.005,q[1],q[2]]},1,2,PA,[1,0,0]);
   decal('unit',(u,v)=>{const z=-2.0-s*(u-.5)*.46,y=1.34-.21*v;return [K.side(y,z)+.005,y,z]},2,2,PA,[1,0,0]);
   for(const a of [F,R])rbox(B,RUBBER,a<0?.86:.93,.42,a+.64,.34,.42,.02,.006);
   for(const [z,id,l] of [[-2.42,LA.park,LENS.amber],[4.46,LA.mark,LENS.red]]){const x=h.S(z,.86)[0];rbox(B,BL,x+.003,2.45,z,.02,.055,.12,.008);lens(id,l,x+.014,2.45,z,.016,.034,.09,.006,'x')}
   // hood sides: louvres and catches
   for(let i=0;i<7;i++)rbox(B,WELL,K.side(1.34,-3.62+i*.07)+.004,1.33,-3.62+i*.07,.03,.12,.028);
   sideCut(K,-2.74,.9,1.5,.012);
   deckCut(K,[[.8,-2.78],[.76,-4.4]],.012);
   // mirrors: tall driving glass plus a round cross-view on the fender
   rod(B,BL,[1.1,1.72,-2.5],[1.42,1.86,-2.62],.013,5);rod(B,BL,[1.06,2.34,-2.36],[1.42,2.22,-2.62],.013,5);rod(B,BL,[1.42,1.82,-2.62],[1.42,2.26,-2.62],.012,5);rbox(B,BL,1.43,2.05,-2.63,.19,.32,.055,.022);rbox(B,MIRROR,1.43,2.05,-2.6,.16,.285,.006);
   rod(B,BL,[.84,1.4,-4.1],[.92,1.78,-4.28],.012,5);turn(B,[[0,.0,BL],[.0,.085,BL],[.03,.1,BL,1],[.03,.095,MIRROR],[.055,.06,MIRROR],[.062,0,MIRROR]],12,[.92,1.83,-4.3],[0,-.25,1]);
   // face
   turn(B,[[-.05,.15,BL],[.03,.146,BL],[.036,.128,CHROME]],18,[.68,1.13,z0-.006],[0,0,-1]);eye(LA.head,LENS.head,.68,1.13,z0-.028,.1,-1,CHROME,16);
   rbox(B,BL,.68,.915,z0-.004,.22,.1,.03,.014);lens(s<0?LA.left:LA.right,LENS.amber,.68,.915,z0-.018,.19,.066,.024,.012);
   // roof warning lamps front and rear, hooded
   for(const [d,z] of [[-1,h.F(.86)-.0],[1,h.R(.86)+.0]])for(const [x,id,l] of [[.86,LA.off,LENS.red],[.62,LA.off,LENS.amber]]){
    const zz=d<0?h.front(.5+x/2/1.04,.83)[2]-.012:4.635;
    turn(B,[[-.02,.098,BL],[.035,.094,BL],[.008,.078,BL]],11,[x,2.44,zz],[0,0,d]);L.lamp=id;turn(L,[[.008,.079,l],[.03,.048,l],[.036,0,l]],11,[x,2.44,zz],[0,0,d],{lens:true})
   }
   // tail lamps
   turn(B,[[0,.105,BL],[.022,.1,BL],[.02,.086,BL]],14,[.98,1.3,z1+.004],[0,0,1]);L.lamp=LA.tail;turn(L,[[.012,.088,LENS.red],[.034,.055,LENS.red],[.04,0,LENS.red]],14,[.98,1.3,z1+.004],[0,0,1],{lens:true});
   turn(B,[[0,.085,BL],[.02,.08,BL],[.02,.068,BL]],14,[.76,1.3,z1+.004],[0,0,1]);L.lamp=s<0?LA.left:LA.right;turn(L,[[.012,.07,LENS.amber],[.03,.045,LENS.amber],[.036,0,LENS.amber]],14,[.76,1.3,z1+.004],[0,0,1],{lens:true});
   rbox(B,BL,.98,1.13,z1+.004,.15,.09,.02,.01);lens(LA.off,LENS.clear,.98,1.13,z1+.012,.12,.062,.018,.008);
  });
  // folding door on the right-hand side
  flip=1;
  for(const z of [-2.42,-2.06,-1.7])sideCut(K,z,.58,1.52,.014);
  for(const z of [-2.24,-1.88]){sheet(G,1,3,(u,v)=>{const y=mx(.98,1.42,v),q=z+(u-.5)*.25;return [K.side(y,q)+.012,y,q]},GLASS,{dir:[1,0,0]});
   sheet(B,1,3,(u,v)=>{const y=mx(.95,1.45,v),q=z+(u-.5)*.3;return [K.side(y,q)+.006,y,q]},RUBBER,{dir:[1,0,0]})}
  rbox(B,BL,1.17,.56,-2.06,.12,.05,.74,.015);
  // stop arm, folded against the left side
  flip=-1;
  rbox(B,BL,K.side(1.3,-1.28)+.02,1.28,-1.47,.03,.1,.05,.01);{const z=-1.22,x=K.side(1.28,z)+.032;turn(B,[[-.012,.225,ALLOY],[0,.225,ALLOY]],8,[x,1.28,z],[1,0,0],{phase:PI/8});decal('stop',(u,v)=>[x+.002,1.28+.24-.48*v,z+(u-.5)*.48],1,1,fin(0xb81f17,.45),[1,0,0]);
   }
  flip=1;
  // name boards over both ends
  {const zz=h.front(.5,.83)[2]-.035;rbox(B,PA,0,2.445,zz+.03,.98,.23,.07,.03);decal('school',(u,v)=>[-(u-.5)*.92,2.545-.2*v,zz-.0075],1,1,PA,[0,0,-1]);
   decal('school',(u,v)=>[(u-.5)*.92,2.545-.2*v,4.643],1,1,PA,[0,0,1]);}
  // emergency door
  for(const x of [-.36,.36])sheet(B,1,8,(u,v)=>{const y=mx(.66,2.27,v);return [x+(u-.5)*.013,y,(y>Y0?h.R((y-Y0)/(Y1-Y0)):z1)+.005]},SEAM,{dir:[0,0,1]});
  for(const y of [.66,2.27])rbox(B,SEAM,0,y,y<1?z1+.002:4.641,.733,.013,.006);
  decal('exit',(u,v)=>[(u-.5)*.6,1.5-.075*v,z1+.0055],1,1,PA,[0,0,1]);
  rbox(B,CHROME,.24,1.2,z1+.03,.16,.03,.03,.01);for(const y of [.85,1.4])rbox(B,BL,-.37,y,z1+.012,.09,.05,.02,.008);
  for(const x of [-.78,.78]){rbox(B,BL,x,1.485,z1+.006,.72,.045,.02,.008);rbox(B,BL,x,1.035,z1+.006,.72,.045,.02,.008);rbox(B,BL,x,.74,z1+.006,.72,.045,.02,.008)}
  plate(.885,z1+.012,1,.32,.16);
  // hood stripe, grille
  sheet(B,4,10,(u,v)=>{const x=(u-.5)*.5,z=mx(-4.5,-2.76,v);return [x,K.deck(x,z)+.006,z]},BL,{dir:[0,1,0]});
  rbox(B,CHROME,0,1.12,z0-.004,.96,.44,.05,.05);rbox(B,WELL,0,1.12,z0-.018,.88,.37,.045,.04);for(let j=0;j<6;j++)rbox(B,CHROME,0,.985+j*.054,z0-.038,.86,.018,.02,.007);
  rbox(B,BL,0,1.365,z0-.0,.42,.05,.03,.012);for(let i=-2;i<=2;i++)rbox(B,CHROME,i*.066,1.365,z0-.017,.042,.024,.012,.005);
  bumper(z0-.06,.68,.24,.08,1.0,-1,BL,{wrap:.42});plate(.69,z0-.152,-1,.32,.16);
  bumper(z1+.02,.62,.23,.08,1.14,1,BL,{wrap:.3});
  turn(B,[[0,.045,STEEL],[.3,.045,STEEL,1],[.29,.034,WELL],[.02,.034,WELL]],9,[-.6,.47,z1-.16],[0,-.05,1]);
  // roof hatch and ribs
  rbox(B,PB,0,h.top(0,0)+.01,2.6,.62,.04,.62,.015);
  return {r,axles:[F,R],w:.26,track:.98,track2:1.02,dual:true,style:'steel',rim:BLACK,cap:ALLOY,holes:8,slot:.5,bend:FOLD(.95,z0,z1,.1,.0)}
 }

 // ---- paint ----
 const TONE={cream:0xefe0ba,mustard:0xd8991f,teal:0x1c8781,blue:0x5f92ae,brown:0x7a4426,brick:0xa83a24,avocado:0x79813a,white:0xf1ede2,black:0x201c1b,tan:0xc19a63,choc:0x3d2519,yellow:0xf2a50c,sky:0x9cc3cc};
 const PAINTS={
  sedan:[['teal','cream'],['mustard','choc'],['blue','white'],['avocado','cream'],['brick','cream'],['cream','brown'],['brown','tan'],['white','black']],
  wagon:[['cream','cream'],['avocado','avocado'],['blue','white'],['mustard','cream'],['teal','white'],['brown','tan'],['brick','cream'],['white','white']],
  pickup:[['blue','white'],['mustard','cream'],['avocado','cream'],['teal','white'],['brown','cream'],['white','teal'],['cream','brown']],
  van:[['teal','cream'],['brick','cream'],['blue','white'],['mustard','cream']],
  bus:[['yellow','white']]};

 // ---- materials ----
 function finish(m,paints){
  const U=paints||{paintA:{value:new T.Color(1,1,1)},paintB:{value:new T.Color(1,1,1)},tag:{value:0}};
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader='attribute vec4 finish;varying vec4 vFin;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFin=finish;vAt=position;');
   s.fragmentShader='varying vec4 vFin;varying vec3 vAt;uniform vec3 paintA,paintB;uniform float tag;\n'+s.fragmentShader
    .replace('#include <map_fragment>','').replace('#include <opaque_fragment>','diffuseColor.rgb*=1.-.72*vFin.y;\n#include <opaque_fragment>')
    .replace('#include <color_fragment>',`#include <color_fragment>
     float slot=vFin.w*5.;
     float plated=step(2.5,slot)*step(slot,3.5);
     diffuseColor.rgb*=slot<.5?vec3(1.):slot<1.5?paintA:slot<2.5?paintB:vec3(1.);
     #ifdef USE_MAP
      vec4 art=texture2D(map,vMapUv+vec2(plated*tag*.1953125,0.));
      diffuseColor.rgb=mix(diffuseColor.rgb,art.rgb,art.a);
     #endif
     // road dust settles low on the panels and thins out upwards
     float grit=smoothstep(.95,.18,vAt.y)*(.5+.25*sin(vAt.z*7.3+sin(vAt.y*11.)*1.7)+.25*sin(vAt.z*17.+vAt.y*9.));
     grit=slot>3.5?.14:grit*.42;grit*=1.-.75*vFin.y;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.185,.095),grit*(slot>.5?1.:.45));`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vFin.x+grit*.6,0.,1.);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vFin.y*(1.-grit);')
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
     reflectedLight.indirectDiffuse*=vFin.z;reflectedLight.indirectSpecular*=vFin.z*vFin.z;
     reflectedLight.directDiffuse*=.5+.5*vFin.z;reflectedLight.directSpecular*=.4+.6*vFin.z;`)
  };
  m.customProgramCacheKey=()=>'county-traffic';
 }
 function enrol(m){m.envMap=readProbe('day');m.envMapIntensity=typeof countySky!=='undefined'?countySky.profiles[sceneTime()].env:.94;modelMaterials.add(m);return m}
 const coats=new Map;
 function coat(kind,k){ // body finish shared by every vehicle of the same colour
  const key=kind+k;if(coats.has(key))return coats.get(key);
  const [a,b]=PAINTS[kind][k].map(n=>new T.Color(TONE[n])),m=new T.MeshStandardMaterial({vertexColors:true,map:artwork(),side:T.DoubleSide,shadowSide:T.BackSide});
  m.name='County enamel';finish(m,{paintA:{value:a},paintB:{value:b},tag:{value:kind==='bus'?3:(k*2+kind.length)%5}});
  if(typeof countySky!=='undefined')countySky.illuminate(m);
  coats.set(key,enrol(m));return m
 }
 let glassMat=null,shade=null;
 function glazing(){
  if(!glassMat){glassMat=enrol(new T.MeshStandardMaterial({color:0x2f4a55,roughness:.08,metalness:.25,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}));glassMat.forceSinglePass=true;glassMat.name='County glass'}
  return glassMat
 }
 function groundShade(){
  if(shade)return shade;
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const c=cv.getContext('2d',{willReadFrequently:true}),im=c.createImageData(64,128);
  for(let y=0;y<128;y++)for(let x=0;x<64;x++){
   const dx=max(0,abs(x-31.5)/32-.38)/.62,dz=max(0,abs(y-63.5)/64-.66)/.34,d=cl(1-hypot(dx,dz)),k=(y*64+x)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*(d*d*(3-2*d))*.86}
  c.putImageData(im,0,0);const t=new T.DataTexture(new Uint8Array(im.data.buffer),64,128,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  shade=new T.MeshBasicMaterial({map:t,color:0x15121c,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});return shade
 }
 // Lens colour from the vertices, light level from this instance's lampLevel.
 function lampMat(level){
  const m=enrol(new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.05}));m.name='County lenses';
  m.onBeforeCompile=s=>{
   s.uniforms.lampLevel=level;
   s.vertexShader='attribute float lamp;varying float vLamp;varying vec2 vLens;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLamp=lamp;vLens=uv;');
   s.fragmentShader='varying float vLamp;varying vec2 vLens;uniform vec3 lampLevel[7];\n'+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat rib=.8+.2*sin(vLens.x*34.);diffuseColor.rgb*=rib*(.72+.28*vLens.y*vLens.y);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=lampLevel[int(vLamp+.5)]*(.7+.45*exp(-2.2*dot(vLens,vLens)))*rib;`)
  };
  m.customProgramCacheKey=()=>'county-lenses';return m
 }

 // ---- assembly ----
 const makers={sedan:()=>saloon(false),wagon:()=>saloon(true),pickup,van,bus},stock={};
 function pattern(kind){
  if(stock[kind])return stock[kind];
  B=buf();G=buf();L=buf();flip=1;xf=null;
  const o=makers[kind](),body=weld(B,o.bend),glass=weld(G,o.bend),lamps=weld(L,o.bend),front=axle(o),rear=o.dual?axle({...o,track:o.track2}):front;
  B=G=L=null;
  return stock[kind]={o,body,glass,lamps,front,rear}
 }
 const LEVEL={head:[1.1,.92,.66],tail:[1,.014,.005],amber:[1,.31,.018]};
 const pick=(s,n)=>{s=Math.imul(s+7^0x5bd1,0x9E3779B1);s^=s>>>15;s=Math.imul(s,0x85EBCA6B);s^=s>>>13;return (s>>>0)%n};
 function build(kind,seed=0){
  if(!makers[kind])kind='sedan';
  const p=pattern(kind),n=PAINTS[kind].length,k=pick(seed|0,n),skin=coat(kind,k),size=kinds[kind],g=new T.Group;
  const mesh=(geo,mat,name,cast=true)=>{const m=new T.Mesh(geo,mat);m.name=kind+' '+name;m.castShadow=cast;m.receiveShadow=true;g.add(m);return m};
  const level={value:new Float32Array(21)},lens=lampMat(level);
  mesh(p.body,skin,'body');mesh(p.lamps,lens,'lamps',false);
  const wheels=[p.front,p.rear].map((w,i)=>{const m=mesh(w,skin,i?'rear axle':'front axle');m.position.set(0,p.o.r,p.o.axles[i]);return m});
  mesh(p.glass,glazing(),'glass',false).renderOrder=2;
  const floor=mesh(unitPlane(),groundShade(),'shade',false);floor.scale.set(size.wid*1.5,1,size.len*1.17);floor.position.y=.012;floor.receiveShadow=false;floor.renderOrder=-1;
  let last=-1;
  const set=(i,c,q)=>{level.value[i*3]=c[0]*q;level.value[i*3+1]=c[1]*q;level.value[i*3+2]=c[2]*q};
  const setLights=({brake=false,night=false,hdr=false,turn=0,blink=false}={})=>{
   const key=(brake?1:0)|(night?2:0)|(hdr?4:0)|(blink?8:0)|(turn+1)<<4;if(key===last)return;last=key;
   const q=hdr?2.5:1;
   set(0,LEVEL.head,night?1*q:.05);set(1,LEVEL.tail,brake?.74*q:night?.36*q:.05);
   set(2,LEVEL.amber,turn<0&&blink?.9*q:night?.1*q:.03);set(3,LEVEL.amber,turn>0&&blink?.9*q:night?.1*q:.03);
   set(4,LEVEL.amber,night?.4*q:.03);set(5,LEVEL.head,.02);set(6,LEVEL.tail,night?.42*q:.04)
  };
  setLights();
  g.name='traffic '+kind;
  Object.assign(g.userData,{kind,seed,wheels,radius:p.o.r,setLights,dispose(){modelMaterials.delete(lens);lens.dispose()}});
  return g
 }
 let plane=null;function unitPlane(){if(!plane){plane=new T.PlaneGeometry(1,1);plane.rotateX(-PI/2)}return plane}
 return {kinds,build}
})();
