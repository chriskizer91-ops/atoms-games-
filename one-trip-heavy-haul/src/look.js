// ---------------------------------------------------------------------------
// Film look. The world is drawn into a floating-point buffer; screen-space
// contact shading, bloom, sun shafts, a filmic curve, a grade per time of day,
// a little vignette and grain finish the frame. On the road the sun's shadow
// map covers the roadside. Battery mode and the low-power fallback skip it all.
// ---------------------------------------------------------------------------
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(','fogFactor=linearToOutputTexel(vec4(.5)).r>.6?fogFactor:pow(fogFactor,1.65);\n\tgl_FragColor.rgb = mix(');
const look={ok:null,size:new T.Vector2(),down:[],up:[],wide:null,seed:-1,texel:.01};
const LOOK_GRADES=[
 // exposure, bloom, shafts, warm, saturation, contrast, shadow tint, highlight tint
 {ex:1.04,bloom:.34,rays:.16,sat:1.1,con:.2,lo:[.95,.99,1.07],hi:[1.035,1.01,.955]},   // high noon
 {ex:1.12,bloom:.5,rays:.42,sat:1.09,con:.2,lo:[.93,.95,1.09],hi:[1.07,1.0,.9]},       // golden hour
 {ex:1.3,bloom:.78,rays:0,sat:1.06,con:.12,lo:[.86,.96,1.17],hi:[1.05,1.0,.94]}         // full moon
];
const LOOK_STUDIO={ex:1.02,bloom:.1,rays:0,sat:1.02,con:.1,lo:[1,1,1],hi:[1,1,1]};
const LOOK_VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function lookPass(frag,uniforms){return new T.ShaderMaterial({vertexShader:LOOK_VERT,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false,toneMapped:false})}
function lookSetup(){
 if(look.ok!==null)return look.ok;
 look.ok=false;
 try{
   if(!render.capabilities.isWebGL2)return false;
   if(!render.extensions.has('EXT_color_buffer_float')&&!render.extensions.has('EXT_color_buffer_half_float'))return false;
   look.scene=new T.Scene();look.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
   look.quad=new T.Mesh(new T.PlaneGeometry(2,2),null);look.quad.frustumCulled=false;look.scene.add(look.quad);
   const tex=()=>({value:null}),px=()=>({value:new T.Vector2()});
   // Bright pass at half size. Taps are weighted down by their own brightness so
   // a single glinting pixel on chrome cannot light up a halo by itself.
   look.bright=lookPass(`varying vec2 vUv;uniform sampler2D src;uniform vec2 px;
     void main(){
       vec3 c=vec3(0.);float n=0.;
       for(int i=0;i<4;i++){
         vec3 t=min(max(texture2D(src,vUv+px*(vec2(float(i-i/2*2),float(i/2))-.5)).rgb,0.),vec3(6.));
         float w=1./(1.+max(t.r,max(t.g,t.b)));c+=t*w;n+=w;
       }
       c/=n;
       float l=max(c.r,max(c.g,c.b)),soft=clamp(l-.68,0.,.7);soft=soft*soft/1.4;
       gl_FragColor=vec4(c*max(soft,l-1.02)/max(l,1e-4),1.);
     }`,{src:tex(),px:px()});
   look.half=lookPass(`varying vec2 vUv;uniform sampler2D src;uniform vec2 px;
     void main(){gl_FragColor=vec4((texture2D(src,vUv+px*vec2(-1.,-1.)).rgb+texture2D(src,vUv+px*vec2(1.,-1.)).rgb+texture2D(src,vUv+px*vec2(-1.,1.)).rgb+texture2D(src,vUv+px*vec2(1.,1.)).rgb)*.25,1.);}`,{src:tex(),px:px()});
   look.grow=lookPass(`varying vec2 vUv;uniform sampler2D src,add;uniform vec2 px;
     void main(){
       vec3 c=texture2D(src,vUv).rgb*4.;
       c+=(texture2D(src,vUv+px*vec2(1.,0.)).rgb+texture2D(src,vUv+px*vec2(-1.,0.)).rgb+texture2D(src,vUv+px*vec2(0.,1.)).rgb+texture2D(src,vUv+px*vec2(0.,-1.)).rgb)*2.;
       c+=texture2D(src,vUv+px).rgb+texture2D(src,vUv-px).rgb+texture2D(src,vUv+px*vec2(1.,-1.)).rgb+texture2D(src,vUv+px*vec2(-1.,1.)).rgb;
       gl_FragColor=vec4(c/16.+texture2D(add,vUv).rgb,1.);
     }`,{src:tex(),add:tex(),px:px()});
   // Contact shading from depth, at half size: darkens creases and the ground
   // under things. The normal comes from the depth itself.
   look.ao=lookPass(`varying vec2 vUv;uniform sampler2D depth;uniform vec2 px,proj,clip;uniform float radius,aspect;
     float z(vec2 u){float d=texture2D(depth,u).x*2.-1.;return 2.*clip.x*clip.y/(clip.y+clip.x-d*(clip.y-clip.x));}
     float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
     vec3 pos(vec2 u,float d){return vec3((u*2.-1.)*proj*d,-d);}
     void main(){
       float d=z(vUv);
       if(d>70.){gl_FragColor=vec4(1.,d,0.,1.);return;}
       vec3 p=pos(vUv,d);
       vec3 a=pos(vUv+vec2(px.x,0.),z(vUv+vec2(px.x,0.)))-p,b=p-pos(vUv-vec2(px.x,0.),z(vUv-vec2(px.x,0.)));
       vec3 e=pos(vUv+vec2(0.,px.y),z(vUv+vec2(0.,px.y)))-p,f=p-pos(vUv-vec2(0.,px.y),z(vUv-vec2(0.,px.y)));
       vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f));
       float spin=ign(gl_FragCoord.xy)*6.2831853,occ=0.;
       float r=clamp(radius/(d*proj.y*2.),px.y*2.,.11);
       for(int i=0;i<10;i++){
         float k=(float(i)+.5)/10.,t=spin+float(i)*2.39996;
         vec2 u=vUv+vec2(cos(t)/aspect,sin(t))*r*sqrt(k);
         vec3 v=pos(u,z(u))-p;float l2=dot(v,v);
         occ+=max(0.,dot(v,n)-.012*d*.12-.01)/(l2+.02)*max(0.,1.-l2/(radius*radius*1.7));
       }
       float k=clamp(1.-occ*.105*radius*2.2,0.,1.);
       gl_FragColor=vec4(mix(k,1.,smoothstep(38.,70.,d)),d,0.,1.);
     }`,{depth:tex(),px:px(),proj:{value:new T.Vector2()},clip:{value:new T.Vector2()},radius:{value:.62},aspect:{value:1}});
   look.aoBlur=lookPass(`varying vec2 vUv;uniform sampler2D src;uniform vec2 px;
     void main(){
       vec2 c=texture2D(src,vUv).rg;float s=c.r*1.2,w=1.2;
       for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
         if(x==0&&y==0)continue;
         vec2 t=texture2D(src,vUv+px*vec2(float(x),float(y))).rg;
         float k=exp(-abs(t.g-c.g)*9./(1.+c.g*.18));s+=t.r*k;w+=k;
       }
       gl_FragColor=vec4(s/w,c.g,0.,1.);
     }`,{src:tex(),px:px()});
   // Sun shafts: march the bright buffer towards the sun on screen.
   look.rays=lookPass(`varying vec2 vUv;uniform sampler2D src;uniform vec2 sun;uniform float power;
     float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
     void main(){
       vec2 step=(sun-vUv)*.72/22.,u=vUv+step*ign(gl_FragCoord.xy);vec3 c=vec3(0.);float k=1.;
       for(int i=0;i<22;i++){c+=min(texture2D(src,clamp(u,.001,.999)).rgb,vec3(2.))*k;u+=step;k*=.94;}
       gl_FragColor=vec4(c/22.*power,1.);
     }`,{src:tex(),sun:px(),power:{value:0}});
   look.final=lookPass(`varying vec2 vUv;uniform sampler2D src,glow,ao,rays;uniform vec2 px;
     uniform float exposure,bloom,sat,contrast,aspect,speed,time,aoK;uniform vec3 lo,hi;
     float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     // Straight up to the knee, then a shoulder that keeps hue: highlights roll
     // off instead of clipping channel by channel.
     vec3 film(vec3 x){
       float p=max(x.r,max(x.g,x.b));const float a=.58;
       float m=p<a?p:a+(1.-a)*(1.-exp(-(p-a)/(1.-a)));
       vec3 c=x*(m/max(p,1e-5));
       return mix(c,vec3(m),smoothstep(1.1,7.,p)*.72);
     }
     void main(){
       vec2 q=(vUv-.5)*vec2(aspect,1.);
       // At speed the far edges of the frame streak very slightly.
       vec2 pull=(vUv-.5)*speed*smoothstep(.34,.95,length(q));
       vec3 c=texture2D(src,vUv).rgb;
       if(texture2D(ao,vUv).g<60.){
         vec3 e0=texture2D(src,vUv+vec2(px.x,0.)).rgb,e1=texture2D(src,vUv-vec2(px.x,0.)).rgb,e2=texture2D(src,vUv+vec2(0.,px.y)).rgb,e3=texture2D(src,vUv-vec2(0.,px.y)).rgb;
         c=clamp(c,min(min(e0,e1),min(e2,e3))*.8,max(max(e0,e1),max(e2,e3))*1.25+.02);
       }
       vec3 blur=(texture2D(src,vUv+vec2(px.x,0.)).rgb+texture2D(src,vUv-vec2(px.x,0.)).rgb+texture2D(src,vUv+vec2(0.,px.y)).rgb+texture2D(src,vUv-vec2(0.,px.y)).rgb)*.25;
       c=max(c+clamp(c-blur,-.12,.12)*.24,0.);
       float streak=smoothstep(.4,1.6,length(pull/px));
       if(streak>0.){vec3 s=c;for(int i=1;i<5;i++)s+=texture2D(src,vUv-pull*float(i)).rgb;c=mix(c,s*.2,streak);}
       float shade=mix(1.,texture2D(ao,vUv).r,aoK);
       // lamps and the sun are light sources: contact shading must not dim them
       c*=mix(shade,1.,smoothstep(.7,1.4,max(c.r,max(c.g,c.b))));
       c+=texture2D(glow,vUv).rgb*bloom+texture2D(rays,vUv).rgb;
       c=film(c*exposure);
       float l=dot(c,vec3(.2126,.7152,.0722));
       c=mix(vec3(l),c,sat);
       c*=mix(lo,hi,smoothstep(.02,.62,l));
       c=mix(12.92*c,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
       c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),contrast);
       c*=1.-.24*smoothstep(.45,1.12,length(q));
       c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.011;
       gl_FragColor=vec4(c,1.);
     }`,{src:tex(),glow:tex(),ao:tex(),rays:tex(),px:px(),exposure:{value:1},bloom:{value:.4},sat:{value:1},contrast:{value:.1},aspect:{value:1},speed:{value:0},time:{value:0},aoK:{value:1},lo:{value:new T.Vector3()},hi:{value:new T.Vector3()}});
   look.black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);look.black.needsUpdate=true;
   look.ok=true
 }catch(e){console.warn('Film look unavailable',e);look.ok=false}
 return look.ok
}
function lookTarget(w,h){
 const t=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
 t.texture.minFilter=t.texture.magFilter=T.LinearFilter;t.texture.generateMipmaps=false;return t
}
function lookSize(){
 const v=render.getDrawingBufferSize(new T.Vector2());
 if(v.equals(look.size)&&look.hdr)return;
 look.size.copy(v);
 if(look.hdr){look.hdr.depthTexture?.dispose();for(const t of [look.hdr,look.occ,look.occ2,look.shaft,...look.down,...look.up])t.dispose()}
 look.hdr=new T.WebGLRenderTarget(v.x,v.y,{type:T.HalfFloatType,samples:4});
 look.hdr.texture.minFilter=look.hdr.texture.magFilter=T.LinearFilter;look.hdr.texture.generateMipmaps=false;
 look.hdr.depthTexture=new T.DepthTexture(v.x,v.y,T.UnsignedIntType);
 const hx=Math.max(2,v.x>>1),hy=Math.max(2,v.y>>1);
 look.occ=lookTarget(hx,hy);look.occ2=lookTarget(hx,hy);look.shaft=lookTarget(Math.max(2,v.x>>2),Math.max(2,v.y>>2));
 look.down=[];look.up=[];
 let w=v.x,h=v.y;
 for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);look.down.push(lookTarget(w,h));if(i<5)look.up.push(lookTarget(w,h))}
}
function lookDraw(mat,target){look.quad.material=mat;render.setRenderTarget(target);render.render(look.scene,look.cam)}
function denseShade(m){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a=1.-pow(1.-clamp(diffuseColor.a,0.,1.),linearToOutputTexel(vec4(.5)).r>.6?1.:2.2);')};m.customProgramCacheKey=()=>'dense';m.needsUpdate=true}
function lookFancy(){return !emergencyGPU&&!lite&&stats.quality!=='lite'&&lookSetup()}
const lookV=new T.Vector3();
function presentFrame(){
 const fancy=lookFancy();
 lookShadows(fancy);lampLevels(fancy);hoodGloss();
 if(!fancy){render.setRenderTarget(null);drawWorld();return}
 lookSize();
 render.setRenderTarget(look.hdr);drawWorld();
 // The full-screen passes must not redraw the shadow map.
 if(!look.dense){denseShade(shadow.material);look.dense=1}if(towShadow&&!look.dense2){denseShade(towShadow.material);look.dense2=1}if(studioShade&&!look.dense3){denseShade(studioShade.material);look.dense3=1}
 const auto=render.shadowMap.enabled;render.shadowMap.enabled=false;
 const set=(m,t)=>m.uniforms.px.value.set(1/t.width,1/t.height),d=look.down,u=look.up,g=mode==='studio'?LOOK_STUDIO:LOOK_GRADES[sceneTime()]||LOOK_GRADES[0];
 const a=look.ao.uniforms,tan=Math.tan(camera.fov*PI/360);
 a.depth.value=look.hdr.depthTexture;a.px.value.set(1/look.size.x,1/look.size.y);a.proj.value.set(tan*camera.aspect,tan);a.clip.value.set(camera.near,camera.far);a.aspect.value=camera.aspect;
 lookDraw(look.ao,look.occ);
 look.aoBlur.uniforms.src.value=look.occ.texture;set(look.aoBlur,look.occ);lookDraw(look.aoBlur,look.occ2);
 look.bright.uniforms.src.value=look.hdr.texture;set(look.bright,look.hdr);lookDraw(look.bright,d[0]);
 for(let i=1;i<d.length;i++){look.half.uniforms.src.value=d[i-1].texture;set(look.half,d[i-1]);lookDraw(look.half,d[i])}
 // Where is the sun on screen? Shafts fade out as it leaves the frame.
 let rays=0;
 if(g.rays&&mode!=='studio'){
   lookV.copy(countySky.sunDir()).multiplyScalar(100).add(camera.position).project(camera);
   const inFront=lookV.z<1,off=Math.max(Math.abs(lookV.x),Math.abs(lookV.y));
   rays=inFront?g.rays*clamp(1.7-off,0,1):0;
   look.rays.uniforms.sun.value.set(lookV.x*.5+.5,lookV.y*.5+.5)
 }
 if(rays>.004){look.rays.uniforms.src.value=d[1].texture;look.rays.uniforms.power.value=rays*2.2;lookDraw(look.rays,look.shaft)}
 let small=d[d.length-1];
 for(let i=u.length-1;i>=0;i--){look.grow.uniforms.src.value=small.texture;look.grow.uniforms.add.value=d[i].texture;set(look.grow,small);lookDraw(look.grow,u[i]);small=u[i]}
 const f=look.final.uniforms;
 f.src.value=look.hdr.texture;f.glow.value=small.texture;f.ao.value=look.occ2.texture;f.rays.value=rays>.004?look.shaft.texture:look.black;
 f.px.value.set(1/look.size.x,1/look.size.y);f.exposure.value=g.ex;f.bloom.value=g.bloom*.5;f.sat.value=g.sat;f.contrast.value=g.con;f.lo.value.fromArray(g.lo);f.hi.value.fromArray(g.hi);
 f.aspect.value=look.size.x/look.size.y;f.time.value=clock;f.aoK.value=mode==='studio'?.7:.9;
 f.speed.value=mode==='drive'&&!stats.calm&&!matchMedia('(prefers-reduced-motion: reduce)').matches?clamp((D.v-17)/20,0,1)*.0065:0;
 lookDraw(look.final,null);
 render.shadowMap.enabled=auto
}
function hoodGloss(){const h=mode==='drive'&&driveLook===3;if(look.hood===h)return;look.hood=h;for(const m of modelMaterials)if(m.isMeshPhysicalMaterial&&m.name==='Enamel'){m.clearcoat=h?.15:.95;m.clearcoatRoughness=h?.28:.115;if(m.userData.env===undefined)m.userData.env=m.envMapIntensity;m.envMapIntensity=m.userData.env*(h?.35:1)}}
// Lamps are given real brightness for the floating-point buffer, and plain
// colours when the picture is drawn straight to the screen.
function lampLevels(fancy){
 if(!truck)return;
 const on=mode==='drive'&&down('brake'),night=mode!=='studio'&&sceneTime()===2;
 truck.brakes.color.setHex(on?0xff3a20:night?0xc4130f:0x9f1018).multiplyScalar(fancy?(on?3.1:night?1.5:1):1);
 if(trailerModel)trailerModel.brakes.color.setHex(on?0xff3a24:night?0xff2718:0xb91b17).multiplyScalar(fancy?(on?2.8:night?1.3:1):1);
 for(const k in makeScenery.signs||{})makeScenery.signs[k].color.setScalar(fancy&&night?1.55:1);
 const hex={R:0xff2a1c,Y:0xffb400,G:0x1ee07a};
 for(const e of roadEvents)if(e.lamps){
   const lit=e.state==='red'?'R':e.state==='yellow'?'Y':'G';
   for(const k in e.lamps){const c=e.lamps[k].material.color.setHex(k===lit?hex[k]:0x1a1d22);if(k===lit&&fancy)c.multiplyScalar(2.7)}
 }
}
// On the road the sun's shadow map is widened to take in the roadside. It is
// centred ahead of the truck and stepped in whole texels so shadows stand still.
const lookAxis=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
function lookShadows(fancy){
 const wide=fancy&&mode==='drive'&&render.shadowMap.enabled;
 if(wide!==look.wide){
   look.wide=wide;
   const s=sun.shadow,phone=matchMedia('(pointer: coarse)').matches,size=wide?(phone||render.capabilities.maxTextureSize<8192?2048:4096):mode==='menu'||mode==='pack'?2048:1024,half=wide?34:6;
   Object.assign(s.camera,{left:-half,right:half,top:half,bottom:-half,near:wide?1:.1,far:wide?210:34});s.camera.updateProjectionMatrix();
   s.bias=wide?-.00028:-.00032;s.normalBias=wide?.05:.018;s.radius=wide?1.5:1.2;
   if(s.mapSize.x!==size){s.mapSize.set(size,size);if(s.map){s.map.dispose();s.map=null}}
   render.shadowMap.needsUpdate=true;look.seed=-1;look.texel=2*half/size
 }
 if(mode!=='drive')return;
 const key=seedRoad*2+(wide?1:0);
 if(look.seed!==key){
   // The painted blobs under scenery are only needed when it casts no real shadow.
   look.seed=key;highway.traverse(o=>{if(o.userData.shadowPatch)o.visible=!wide})
 }
 if(!wide)return;
 const dir=lookAxis[0].fromArray(countySky.profiles[sceneTime()].sun).normalize();
 const right=lookAxis[1].set(0,1,0).cross(dir).normalize(),up=lookAxis[2].copy(dir).cross(right),t=look.texel,yaw=vehicle.rotation.y;
 const p=sun.target.position.copy(vehicle.position);p.x-=Math.sin(yaw)*15;p.z-=Math.cos(yaw)*15;
 const a=Math.round(p.dot(right)/t)*t,b=Math.round(p.dot(up)/t)*t,c=p.dot(dir);
 p.set(0,0,0).addScaledVector(right,a).addScaledVector(up,b).addScaledVector(dir,c);
 sun.position.copy(p).addScaledVector(dir,105);sun.updateMatrixWorld();sun.target.updateMatrixWorld()
}
