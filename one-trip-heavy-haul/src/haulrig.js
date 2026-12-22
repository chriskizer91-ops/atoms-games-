/* ---- hauling: a rigid body whose mass, balance and inertia follow its cargo ---- */
const v3set=(o,a,b,c)=>{o[0]=a;o[1]=b;o[2]=c;return o};
/* Combine an empty body {m,cg,I} with pieces [{m,x,y,z,ix,iy,iz}] given in the body's own frame,
   measured from its origin O (on the ground, between the axles). */
function massOf(base,load){
  let m=base.m,x=base.m*base.cg[0],y=base.m*base.cg[1],z=base.m*base.cg[2];
  for(const p of load){m+=p.m;x+=p.m*p.x;y+=p.m*p.y;z+=p.m*p.z}
  x/=m;y/=m;z/=m;
  const I=[0,0,0],put=(k,dx,dy,dz,i)=>{I[0]+=i[0]+k*(dy*dy+dz*dz);I[1]+=i[1]+k*(dx*dx+dz*dz);I[2]+=i[2]+k*(dx*dx+dy*dy)};
  put(base.m,base.cg[0]-x,base.cg[1]-y,base.cg[2]-z,base.I);
  for(const p of load)put(p.m,p.x-x,p.y-y,p.z-z,[p.ix,p.iy,p.iz]);
  return {m,cg:[x,y,z],I}
}
/* Move a body onto new mass properties without disturbing where it is or how it is moving. */
function reload(b,mp){
  const M=qToM(b.M,b.q),d=[mp.cg[0]-b.cg[0],mp.cg[1]-b.cg[1],mp.cg[2]-b.cg[2]],w=b.w;
  const D=m3va([0,0,0],M,d);
  for(let k=0;k<3;k++)b.p[k]+=D[k];
  b.v[0]+=w[1]*D[2]-w[2]*D[1];b.v[1]+=w[2]*D[0]-w[0]*D[2];b.v[2]+=w[0]*D[1]-w[1]*D[0];
  b.m=mp.m;b.cg=mp.cg.slice();b.I.set(mp.I);
  for(const wh of b.wheels){wh.hp[0]-=d[0];wh.hp[1]-=d[1];wh.hp[2]-=d[2]}
  for(const h of b.hull){h[0]-=d[0];h[1]-=d[1];h[2]-=d[2]}
}
/* A single-axle trailer: one rigid body, two sprung wheels, and nothing holding its nose up but the hitch. */
class Trailer{
  constructor(world,o){
    this.world=world;this.o=o;this.base=o.base;this.m=o.base.m;this.cg=o.base.cg.slice();this.I=Float64Array.from(o.base.I);
    this.p=F3();this.q=Float64Array.of(0,0,0,1);this.v=F3();this.w=F3();this.M=new Float64Array(9);qToM(this.M,this.q);
    this.tyre=Object.assign({},TYRE_DEFAULT,o.tyre);const c0=o.static/o.k;
    this.wheels=[-1,1].map((s,i)=>({i,hp:Float64Array.of(o.axle-this.cg[0],o.R+o.rest-c0-this.cg[1],s*o.track/2-this.cg[2]),R:o.R,w:0,ang:0,comp:c0,len:o.rest-c0,Fz:0,contact:false,cp:F3(),n:Float64Array.of(0,1,0),hpW:F3(),f:F3(),r:F3(),Kd:0,sg:0,Fx:0,Fy:0,surf:'asphalt',hit:mkHit(),cv:0,FyB:0,slipV:0}));
    this.hull=o.hull.map(h=>Float64Array.of(h[0]-this.cg[0],h[1]-this.cg[1],h[2]-this.cg[2]));
    this.ev={wall:0,land:0,scrape:0,ground:0,gscr:0};this.plus=null;this.sim=null;this.air=false;this.airT=0;this.speed=0;
    for(const k of ['_F','_T','_r','_vr','_J','_x','_y','_t1','_t2','_t3','_fw','_push','_vb','_wb'])this[k]=F3();
    this._g={y:0,n:F3(),surf:''};this._wl={pen:0,n:F3()};this._ti={Fz:0,kap:0,tanA:0,mu:0};this.TY={fx:0,fy:0,dk:0,sg:0}
  }
  /* brake: 0..1 of the trailer's own brakes (0 when it has none) */
  step(dt,brake){
    const o=this.o,M=qToM(this.M,this.q),p=this.p,v=this.v,w=this.w,U=[M[1],M[4],M[7]],dn=[-U[0],-U[1],-U[2]],F=this._F,T=this._T,W=this.wheels;
    this.speed=hyp3(v[0],v[1],v[2]);v3set(F,0,-this.m*G,0);T.fill(0);const fw=[M[0],M[3],M[6]];let n=0;
    for(const wh of W){
      const h=m3va(wh.hpW,M,wh.hp);h[0]+=p[0];h[1]+=p[1];h[2]+=p[2];
      const got=this.world.contact(h,dn,fw,wh.R,o.rest+wh.R+.3,wh.hit),comp=got&&U[1]>.3?o.rest-(wh.hit.t-wh.R):-1;
      if(comp<=0){wh.contact=false;wh.ta=0;wh.Fz=wh.comp=wh.Kd=wh.sg=wh.Fx=wh.Fy=wh.FyB=wh.slipV=0;wh.len=o.rest;continue}
      const rate=clamp((comp-wh.comp)/dt,-4,4);wh.cv=Math.max(wh.cv,rate);
      let Fs=o.k*comp+(rate>0?o.cb:o.cr)*rate;const ex=comp-o.travel;if(ex>0)Fs+=ex*o.k*12+Math.max(0,rate)*o.cb*2;
      wh.Fz=Math.max(0,Fs);wh.comp=comp;wh.len=o.rest-comp;wh.contact=true;wh.cp.set(wh.hit.p);wh.n.set(wh.hit.n);wh.surf=wh.hit.surf;n++
    }
    /* leaf-spring axle: its roll stiffness, and the links' share of side load */
    if(W[0].contact&&W[1].contact){const f=o.arb*(W[0].comp-W[1].comp);W[0].Fz=Math.max(0,W[0].Fz+f);W[1].Fz=Math.max(0,W[1].Fz-f)}
    if(n)this.airT=0;else this.airT+=dt;this.air=n===0;
    for(const wh of W){
      if(!wh.contact)continue;
      const N=wh.n,fn=fw[0]*N[0]+fw[1]*N[1]+fw[2]*N[2],f=v3norm(wh.f,[fw[0]-N[0]*fn,fw[1]-N[1]*fn,fw[2]-N[2]*fn]),r=v3cross(wh.r,f,N),cp=wh.cp;
      const rx=cp[0]-p[0],ry=cp[1]-p[1],rz=cp[2]-p[2],vx=v[0]+w[1]*rz-w[2]*ry,vy=v[1]+w[2]*rx-w[0]*rz,vz=v[2]+w[0]*ry-w[1]*rx;
      const vl=vx*f[0]+vy*f[1]+vz*f[2],vt=vx*r[0]+vy*r[1]+vz*r[2],vn=Math.max(Math.abs(vl),2.5),kap=(wh.w*wh.R-vl)/vn,ti=this._ti,TY=this.TY;
      /* side force builds over about half a metre of rolling: the lag that lets a badly loaded trailer hunt */
      wh.ta=(wh.ta||0)+(vt/vn-(wh.ta||0))*Math.min(1,dt*Math.max(Math.abs(vl),1.5)/o.relax);
      ti.Fz=wh.Fz;ti.kap=kap;ti.tanA=wh.ta;ti.mu=(o.surfMu[wh.surf]??.8)*(this.world.grip?this.world.grip[wh.surf]??1:1);
      tyreForce(this.tyre,ti,TY);wh.Fx=TY.fx;wh.Fy=TY.fy;wh.Kd=TY.dk*wh.R/vn;wh.sg=TY.sg;wh.slipV=hyp2(wh.w*wh.R-vl,vt);
      let Tb=brake*o.brake/2;if(kap<-.12)Tb*=clamp(1-(-kap-.12)*5,.25,1);Tb+=(o.surfRR[wh.surf]??.015)*wh.Fz*wh.R;
      wh.w+=dt*(-wh.Fx*wh.R)/(o.Iw+dt*wh.R*wh.Kd);const dw=dt*Tb/(o.Iw+dt*wh.R*wh.Kd);wh.w=Math.abs(wh.w)<=dw?0:wh.w-sgn(wh.w)*dw;
      this._apply([U[0]*wh.Fz,U[1]*wh.Fz,U[2]*wh.Fz],wh.hpW);
      this._apply([f[0]*wh.Fx,f[1]*wh.Fx,f[2]*wh.Fx],cp);
      this._apply([r[0]*wh.Fy,r[1]*wh.Fy,r[2]*wh.Fy],[cp[0]+N[0]*o.rcH,cp[1]+N[1]*o.rcH,cp[2]+N[2]*o.rcH])
    }
    const dr=.5*RHO*o.cdA*this.speed;for(let k=0;k<3;k++)F[k]-=v[k]*dr;
    for(let k=0;k<3;k++)v[k]+=F[k]/this.m*dt;
    const wb=m3tva(this._wb,M,w),tb=m3tva(this._t1,M,T),I=this.I,i0=I[0]*wb[0],i1=I[1]*wb[1],i2=I[2]*wb[2];
    const a0=(tb[0]-(wb[1]*i2-wb[2]*i1))/I[0],a1=(tb[1]-(wb[2]*i0-wb[0]*i2))/I[1],a2=(tb[2]-(wb[0]*i1-wb[1]*i0))/I[2];
    wb[0]+=dt*a0;wb[1]+=dt*a1;wb[2]+=dt*a2;const l=hyp3(wb[0],wb[1],wb[2]);if(l>12)for(let k=0;k<3;k++)wb[k]*=12/l;
    m3va(w,M,wb);for(let k=0;k<3;k++)p[k]+=v[k]*dt;qStep(this.q,w,dt);for(const wh of W)wh.ang+=wh.w*dt;this._collide(dt)
  }
}
for(const k of ['_apply','invI','_impulse'])Trailer.prototype[k]=Vehicle.prototype[k];
/* Redline settles hull contacts one point at a time, so a square hit turns the body towards whichever corner
   is first in the list. Here every touching point is answered from the same motion and they share the work. */
function collideEven(dt){
  const M=qToM(this.M,this.q),p=this.p,world=this.world,g=this._g,wl=this._wl,push=this._push,hits=this._hits||(this._hits=[]);let n=0;push.fill(0);
  const add=(P,N,e,mu,kind,pen)=>{const h=hits[n]||(hits[n]={P:F3(),N:F3()});n++;h.P.set(P);h.N.set(N);h.e=e;h.mu=mu;h.kind=kind;for(let k=0;k<3;k++)push[k]+=N[k]*pen};
  for(const hp of this.hull){
    const P=m3va(this._x,M,hp);P[0]+=p[0];P[1]+=p[1];P[2]+=p[2];
    if(world.wall(P,wl)&&wl.pen>0)add(P,wl.n,this.plus?.04:.18,this.plus?.05:.28,'wall',wl.pen);
    world.ground(P[0],P[2],g);const pen=(g.y-P[1])*g.n[1];
    if(pen>0){add(P,g.n,.05,this.sim&&this.sim.f.body?(SIM_BODYMU[g.surf]??.55):.55,'ground',pen);this.ev.gsurf=g.surf}
  }
  if(!n)return;
  const v=this.v,w=this.w,v0=[0,0,0],w0=[0,0,0],dv=[0,0,0],dw=[0,0,0];
  for(let pass=0;pass<(n>1?5:1);pass++){
    for(let k=0;k<3;k++){v0[k]=v[k];w0[k]=w[k];dv[k]=dw[k]=0}
    let m=0;
    for(let i=0;i<n;i++){const h=hits[i];this._impulse(M,h.P,h.N,pass?0:h.e,h.mu,h.kind);let moved=false;for(let k=0;k<3;k++){const a=v[k]-v0[k],b=w[k]-w0[k];if(a||b)moved=true;dv[k]+=a;dw[k]+=b;v[k]=v0[k];w[k]=w0[k]}if(moved)m++}
    if(!m)break;for(let k=0;k<3;k++){v[k]=v0[k]+dv[k]/m;w[k]=w0[k]+dw[k]/m}
  }
  for(let k=0;k<3;k++)p[k]+=push[k]/n
}
Trailer.prototype._collide=collideEven;
/* 3x3 solve for the hitch */
function solve3(A,b,o){
  const [a,c,d,e,f,g,h,i,j]=A,D=a*(f*j-g*i)-c*(e*j-g*h)+d*(e*i-f*h);
  o[0]=(b[0]*(f*j-g*i)-c*(b[1]*j-g*b[2])+d*(b[1]*i-f*b[2]))/D;o[1]=(a*(b[1]*j-g*b[2])-b[0]*(e*j-g*h)+d*(e*b[2]-b[1]*h))/D;o[2]=(a*(f*b[2]-b[1]*i)-c*(e*b[2]-b[1]*h)+b[0]*(e*i-f*h))/D;return o
}
class HaulRig{
  /* opt: tow, shocks 0..2, springs, tires, engine, swayBar, traction 1|1.5|2, wet 0..1, ground(x,z,out), wall(P,out) */
  constructor(opt){
    this.opt=opt;const P=JSON.parse(JSON.stringify(PARAMS.pickup)),c=P.chassis,e=P.engine;
    /* the longbed's own wheels and stance on the pickup's running gear */
    c.wb=3.56;c.trackF=c.trackR=1.83;c.R=c.Rr=e.R=.44;c.body={L:5.75,W:2.06,H:1.98};c.wf=.57;
    const damp=[1,1.32,1.68][opt.shocks||0],s=c.susp;s.cbF*=damp;s.cbR*=damp;s.crF*=damp;s.crR*=damp;
    if(opt.springs){s.kR*=1.42;s.cbR*=1.16;s.crR*=1.16;s.arbF*=1.3;s.arbR+=15000}
    if(opt.engine)e.tq*=1.32;
    const T=opt.traction||1,k=T<1.25?.62:T<1.75?.8:1;
    /* Redline is driven at doubled traction. Doubling its tyre curve does two things: sharper response, and
       grip no road tyre has. At 1 we keep the response and leave the grip real. */
    c.tyre.aPk*=k;c.tyre.kPk*=k;if(opt.tires)c.tyre.mu*=1.1;
    const hull=[];for(const x of [2.84,1.2,-1.2,-2.86])for(const z of [-.98,.98]){hull.push([x,.42,z*(Math.abs(x)>2?.93:1)]);hull.push([x,1.12,z])}
    for(const x of [1.3,0])for(const z of [-.78,.78])hull.push([x,2.12,z]);
    c.hull=hull.map(h=>[h[0],h[1]-c.hcg,h[2]]);
    const world=this.world=new GroundWorld(opt.ground,null,1e9);world.wall=opt.wall||(()=>false);
    SIMDEV.edge=0;SIMSET.wx='dry';SIMSET.air='road';
    const V=this.truck=new Vehicle(c,e,world);V._collide=collideEven;V.low=V.locked=false;V.pt.lo=1;V.pt.partShift=true;V.tune={rear:1,slide:1,steer:1};
    /* Redline's Realistic level at full traction, its Sim level (all of the weight transfer) on real grip */
    V.setAssists(T>1.75?'real':'sim');V.applyTune();
    /* what the surface gives: rain takes a third of the grip, better tyres give some of it back */
    const wetK=1-(opt.tires?.2:.33)*(opt.wet||0);world.grip={asphalt:T*wetK,concrete:T*wetK,gravel:Math.min(T,1.3),dirt:Math.min(T,1.3),grass:Math.min(T,1.3)};
    V.pt.st='run';V.pt.we=V.pt.e.idle*TAU/60;
    const cx=c.wb/2-V.a;V.cg=[cx,c.hcg,0];this.base={m:V.m,cg:[cx,c.hcg,0],I:Array.from(V.I)};
    /* wheel and hull positions are about the centre of gravity; O is on the ground between the axles */
    for(const h of V.hull)h[0]-=cx;
    this.hubY=V.wheels.map(w=>w.hp[1]+c.hcg);
    this.ball=[-3.12,.49,0];this.jerk=0;
    if(opt.tow){
      const m=410,L=4.1,W=2.25,H=.9;
      /* trailer frame: O on the ground under the front of its deck, 1.42 m behind the ball */
      this.trailer=new Trailer(world,{base:{m,cg:[-1.38,.66,0],I:[m*(W*W+H*H)/12,m*(L*L+W*W)/12,m*(L*L+H*H)/12]},axle:-1.65,track:opt.track||2.32,R:.374,rest:.2,travel:.19,static:m*G*.94/2,k:52000,cb:2300*damp,cr:3500*damp,arb:26000,rcH:.3,
        relax:.55,tyre:{mu:.98,kPk:.12,aPk:.215,slide:.82,slideW:.65,loadSens:.24,fz0:4200},surfMu:c.surfMu,surfRR:c.surfRR,Iw:1.5,brake:opt.swayBar?5200:0,cdA:1.1,
        hull:[[-.02,.55,-1],[-.02,.55,1],[-2.9,.55,-1.02],[-2.9,.55,1.02],[-2.9,1.4,-1],[-2.9,1.4,1],[-1.65,.6,-1.28],[-1.65,.6,1.28]]});
      this.hitch=[1.42,.49,0]
    }
    this.F=[0,0,0];this.field={g:[0,-G,0],w:[0,0,0],a:[0,0,0]};this.fieldT={g:[0,-G,0],w:[0,0,0],a:[0,0,0]};
    this.carry=[0,0,0];this.carryT=[0,0,0];this.felt=[0,0,0];this.feltT=[0,0,0];this.t=0
  }
  place(x,z,yaw){
    const V=this.truck;qFromAxis(V.q,[0,1,0],yaw);qToM(V.M,V.q);const o=m3va([0,0,0],V.M,V.cg);v3set(V.p,x+o[0],o[1],z+o[2]);V.v.fill(0);V.w.fill(0);
    for(const w of V.wheels)w.w=0;const T=this.trailer;
    if(T){T.q.set(V.q);qToM(T.M,T.q);const b=this.at(V,this.ball),h=m3va([0,0,0],T.M,[this.hitch[0]-T.cg[0],this.hitch[1]-T.cg[1],0]);for(let k=0;k<3;k++)T.p[k]=b[k]-h[k];T.v.fill(0);T.w.fill(0)}
  }
  /* world position of a point given in a body's own frame */
  at(b,pt){const M=b.M,o=m3va([0,0,0],M,[pt[0]-b.cg[0],pt[1]-b.cg[1],pt[2]-b.cg[2]]);return [o[0]+b.p[0],o[1]+b.p[1],o[2]+b.p[2]]}
  setLoad(truckLoad,trailerLoad){
    reload(this.truck,massOf(this.base,truckLoad));const V=this.truck;V.a=this.truck.c.wb/2-V.cg[0];V.b=this.truck.c.wb/2+V.cg[0];
    if(this.trailer)reload(this.trailer,massOf(this.trailer.base,trailerLoad))
  }
  get mass(){return this.truck.m+(this.trailer?this.trailer.m:0)}
  /* a sudden change of velocity, in the body's own axes: forward, right, and yaw rate (right +) */
  hit(dvF,dvR,yaw,towed){
    const V=this.truck,T=this.trailer,b=towed&&T?T:V,M=b.M,v0=[V.v[0],V.v[1],V.v[2]],t0=T?[T.v[0],T.v[1],T.v[2]]:null;
    /* dvF is the change asked of the whole rig: the struck body takes the impulse, and the hitch shares it out at once */
    const f=dvF*this.mass/b.m;for(let k=0;k<3;k++)b.v[k]+=M[k*3]*f+M[k*3+2]*dvR;
    b.w[1]-=yaw;if(T)this.hitchSolve(1/240);
    /* this happens between ticks, so tell the cargo about it */
    for(const [q,was,c] of T?[[V,v0,this.carry],[T,t0,this.carryT]]:[[V,v0,this.carry]]){const d=m3tva([0,0,0],q.M,[q.v[0]-was[0],q.v[1]-was[1],q.v[2]-was[2]]);for(let k=0;k<3;k++)c[k]+=d[k]}
  }
  hitchSolve(dt){
    const A=this.truck,B=this.trailer;qToM(A.M,A.q);qToM(B.M,B.q);
    const ra=m3va([0,0,0],A.M,[this.ball[0]-A.cg[0],this.ball[1]-A.cg[1],-A.cg[2]]),rb=m3va([0,0,0],B.M,[this.hitch[0]-B.cg[0],this.hitch[1]-B.cg[1],-B.cg[2]]);
    const K=[0,0,0,0,0,0,0,0,0],im=1/A.m+1/B.m,x=[0,0,0],y=[0,0,0];
    for(let j=0;j<3;j++){
      const e=[0,0,0];e[j]=1;const c1=v3cross([0,0,0],A.invI(x,A.M,v3cross(y,ra,e)),ra),c2=v3cross([0,0,0],B.invI(x,B.M,v3cross(y,rb,e)),rb);
      for(let i=0;i<3;i++)K[i*3+j]=(i===j?im:0)+c1[i]+c2[i]
    }
    const va=v3cross([0,0,0],A.w,ra),vb=v3cross([0,0,0],B.w,rb),rhs=[0,0,0],J=[0,0,0];
    for(let k=0;k<3;k++){const err=A.p[k]+ra[k]-B.p[k]-rb[k];rhs[k]=-(A.v[k]+va[k]-B.v[k]-vb[k]+clamp(.18*err/dt,-2,2))}
    solve3(K,rhs,J);
    for(let k=0;k<3;k++){A.v[k]+=J[k]/A.m;B.v[k]-=J[k]/B.m;this.F[k]=J[k]/dt}
    const da=A.invI(x,A.M,v3cross(y,ra,J));for(let k=0;k<3;k++)A.w[k]+=da[k];
    const db=B.invI(x,B.M,v3cross(y,rb,J));for(let k=0;k<3;k++)B.w[k]-=db[k];
    /* the ball turns against a little grease, a friction sway bar holds harder, and the frame meets the bumper past 65 degrees */
    const rel=this.fold(),rate=B.w[1]-A.w[1],I=1/(1/A.I[1]+1/B.I[1]);
    let tq=-clamp(rate*3000,-1,1)*(this.opt.swayBar?1150:55);if(Math.abs(rel)>1.13)tq-=(Math.abs(rel)-1.13)*sgn(rel)*4e5+rate*2e4;
    const j=clamp(tq*dt,-Math.abs(rate)*I-Math.max(0,Math.abs(rel)-1.13)*4e5*dt,Math.abs(rate)*I+Math.max(0,Math.abs(rel)-1.13)*4e5*dt);
    B.w[1]+=j/B.I[1];A.w[1]-=j/A.I[1]
  }
  /* angle of the trailer against the truck, left + */
  fold(){const A=this.truck.M,B=this.trailer.M;let d=Math.atan2(-B[6],B[0])-Math.atan2(-A[6],A[0]);while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d}
  /* one game tick of n substeps, then what each bed felt over it */
  tick(dt,n,inp){
    const V=this.truck,T=this.trailer,h=dt/n;this.t+=dt;
    const v0=[V.v[0],V.v[1],V.v[2]],w0=m3tva([0,0,0],qToM(V.M,V.q),V.w),t0=T?[T.v[0],T.v[1],T.v[2]]:null,wt0=T?m3tva([0,0,0],qToM(T.M,T.q),T.w):null;
    for(let i=0;i<n;i++){V.step(h,inp);if(T){T.step(h,inp.brk*(this.opt.swayBar?1:0));this.hitchSolve(h)}}
    this.sense(V,v0,w0,dt,this.field,this.carry,this.felt,[0,0,0]);if(T)this.sense(T,t0,wt0,dt,this.fieldT,this.carryT,this.feltT,[0,0,0])
  }
  sense(b,v0,w0,dt,f,carry,felt,O){
    const M=qToM(b.M,b.q),w=m3tva([0,0,0],M,b.w),dv=m3tva([0,0,0],M,[b.v[0]-v0[0],b.v[1]-v0[1],b.v[2]-v0[2]]);
    const al=[(w[0]-w0[0])/dt,(w[1]-w0[1])/dt,(w[2]-w0[2])/dt];for(let k=0;k<3;k++)al[k]=clamp(al[k],-40,40);
    const r=[O[0]-b.cg[0],O[1]-b.cg[1],O[2]-b.cg[2]],c1=v3cross([0,0,0],al,r),c2=v3cross([0,0,0],w,v3cross([0,0,0],w,r)),g=m3tva([0,0,0],M,[0,-G,0]);
    for(let k=0;k<3;k++){
      /* bodywork gives: a crash is felt over several hundredths of a second, never all in one step */
      let a=dv[k]/dt+carry[k]/dt;const top=60,cut=clamp(a,-top,top);carry[k]=(a-cut)*dt;a=cut+c1[k]+c2[k];
      f.g[k]=g[k]-a;felt[k]=a;f.w[k]=w[k];f.a[k]=al[k]
    }
  }
}
