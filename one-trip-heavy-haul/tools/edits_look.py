rep("function presentFrame(){\n const low=","function drawWorld(){\n const low=")
rep(" return {frame,tune,illuminate,profiles}"," return {frame,tune,illuminate,profiles,sunDir:()=>dome.sunD.value}")
# sun disc: bright enough to bloom and throw shafts
rep("c+=sunC*(disc*3.+.38*pow(facing,438.)+.71*pow(facing,2271.))*(1.-.93*opacity);","c+=sunC*(disc*7.+.38*pow(facing,438.)+1.1*pow(facing,2271.))*(1.-.93*opacity)*(1.-.75*night);")
rep("     c=c/(1.+.35*c);\n","     c=c/(1.+.16*c);\n")
# painted lamp colours are now set in one place (lampLevels)
rep(" truck.brakes.color.setHex(down('brake')?0xff563a:0x9f1018);\n","")
rep("trailerModel.brakes.color.setHex(brake?0xff6552:sceneTime()===2?0xff2718:0xb91b17);","")
# dust shader wrote display values: convert so it matches in both pipelines
rep("gl_FragColor=vec4(shade.rgb,a*a*shade.a*.26);}`","gl_FragColor=vec4(shade.rgb*shade.rgb,a*a*shade.a*.26);\n#include <colorspace_fragment>\n}`")
# wet road: film gathers in the wheel tracks and gutters, streaked along the road,
# instead of round cloudy blotches
rep(" float film=water*smoothstep(.53,.65,depression+.096*water);"," vec3 streak=texture2D(wearMap,rp*vec2(.19,.021)+.37).rgb;\n float film=water*smoothstep(.44,.74,.34*depression+.36*streak.r+.17*streak.b+.2*contact*smoothstep(.3,.7,streak.b)+.15*smoothstep(4.4,5.7,ax));")
rep("[['lite','Battery','Lower resolution and fewer moving shadows.'],['auto','Adaptive','Adjusts resolution as the drive gets busier.'],['max','Full detail','Sharper surfaces and moving shadows.']]","[['lite','Battery','Lower resolution, fewer shadows, no film effects.'],['auto','Adaptive','Bloom, contact shading and roadside shadows. Eases off if the drive gets busy.'],['max','Full detail','Everything on, at full sharpness.']]")

# --- second look: light from the side the sun is on, haze that sits behind the scenery, softer dust ---
rep('fogCol,.25-.11*l+.18*(1.-smoothstep(.0,.076,alt))','fogCol,.36-.03*l+.42*(1.-smoothstep(.0,.13,alt))')
rep('fogCol*.68,.31+p.b*.31)','fogCol*.94,.74+p.b*.2)')
rep('edge:[1.0,.593,.291],sun:[-.82,.33,.3]','edge:[1.0,.593,.291],sun:[.88,.38,-.27]')
rep('golden?.26:-.31,golden?.132:dark?.21:.55,-1','golden?.40:-.31,golden?.15:dark?.21:.55,-1')
rep('sun:[-.42,.7,.3]','sun:[-.6,.66,-.45]')
rep('(beam*fall*vec3(1.62,1.37,.91)+tail*vec3(1.4,.008,.003)','(beam*fall*vec3(1.62,1.37,.91)+tail*smoothstep(.3,1.,litRoad)*vec3(1.4,.008,.003)')
rep("scene.fog.density=which==='menu'?.012:","scene.fog.density=which==='menu'?(narrow?.0065:.0095):")
rep('attribute vec4 ink;uniform float scale;varying vec4 shade;','attribute vec4 ink;uniform float scale;varying vec4 shade;varying float seed;')
rep('void main(){shade=ink;vec4 p=modelViewMatrix','void main(){shade=ink;seed=floor(ink.a);shade.a=fract(ink.a);vec4 p=modelViewMatrix')
rep('particles.push({v,dx:','particles.push({v,seed:i%9,dx:')
rep('p.tone[2]*dark,1-p.age/p.life)','p.tone[2]*dark,p.seed+.995*(1-p.age/p.life))')
rep('gl_PointSize=clamp(scale*(.35+1.26*(1.-ink.a))/max(.1,-p.z),2.,158.)','gl_PointSize=clamp(scale*(.55+2.3*(1.-shade.a))/max(.1,-p.z),2.,300.)')
rep('fragmentShader:`varying vec4 shade;void main(){vec2 uv=gl_PointCoord-.5;float a=smoothstep(0.,1.,1.-dot(uv,uv)*4.);gl_FragColor=vec4(shade.rgb*shade.rgb,a*a*shade.a*.26);','fragmentShader:`varying vec4 shade;varying float seed;\n     float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n     float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}\n     void main(){vec2 uv=gl_PointCoord-.5;float t=seed+shade.a*.8;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*uv*4.+seed*7.;\n     float a=smoothstep(0.,1.,1.-dot(uv,uv)*4.),w=n(q)*.65+n(q*2.3)*.35;a*=smoothstep(.22,.85,w+a*.35);\n     gl_FragColor=vec4(shade.rgb*shade.rgb*(.75+.4*w),a*shade.a*.17);')
rep('#toast{position:absolute;left:50%;top:17%;','#toast{position:absolute;left:50%;top:max(19%,146px);')
# a fuller pool, so dust reads as one cloud; the dollar sign faces outward on both sides of a coin
rep("num=84","num=220"); rep("if(particles.length===84)particles.shift();","if(particles.length===220)particles.shift();")
rep("exhaust=Math.min(exhaust+dt*strength*83,10);","exhaust=Math.min(exhaust+dt*strength*(off>.28?190:105),12);")
rep("v=base.localToWorld(V(s*(t?1.28:.91),.135,t?1.81:1.99));","v=base.localToWorld(V(s*(t?1.28:.91)+(Math.random()-.5)*.3,.34,(t?1.81:1.99)+(Math.random()-.5)*.9));")
rep("box(g,0xfff379,-.129*j,1.12+j*.097,s*.098,.061,.2,.04)","box(g,0xfff379,-.129*j*s,1.12+j*.097,s*.098,.061,.2,.04)")
