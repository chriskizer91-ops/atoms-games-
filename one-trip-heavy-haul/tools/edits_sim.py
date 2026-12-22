# --- the old lane-following dynamics make way for the real vehicle ---------------
a=s.index("<script>\n// Redline County's pedal, engine torque and combined-slip curves"); b=s.index("</script>",a)
core=open(R+'core.gen.js',encoding='utf-8').read(); assert '</script' not in core
s=s[:a]+"<script>\n"+core+s[b:]
def cut(start,end,keep=''):
    global s
    a=s.index(start); b=s.index(end,a); s=s[:a]+keep+s[b:]
cut("function initDrive(){","function onLost(p){")   # initDrive, tapSteer, roadKick, jumpStep, roadStep, updateRoad
rep(" const m=p.view;scene.attach(m);junk.push({view:m,t:0,v:V(p.b.velocity.x,2.45,-D.v*.41)});\n"," throwPiece(p);\n")
cut("function initialTow(){","</script>")                                          # initialTow, towJolt, stepTow, syncTow
cut("function driveCamera(dt){","function dash(){")
rep(" const tick=1/90;accum+=dt;"," const tick=1/120;accum+=dt;if(accum>.09)accum=.09;")
rep("let current=D.v<.16?'N':D.gear+'';","let current=D.rev?'R':D.v<.16?'N':D.gear+'';")
rep("const tow=job.tow&&D.tow,loose=tow&&(Math.abs(D.towAngle)>.385||Math.abs(tow.sway)>.19);","const tow=job.tow&&D.tow,loose=tow&&(Math.abs(D.towAngle)>.52||Math.abs(tow.sway)>.3&&D.v>13);")
rep("stats.manual?'Direct':''","''")
rep("case 'cruise':D.cruise=!D.cruise;break;","case 'cruise':D.cruise=!D.cruise;D.cruiseV=Math.max(9,D.v);break;")
rep("lines.reduce((a,b)=>a+b.fee,0)+bonus+tipCash-D.fees","lines.reduce((a,b)=>a+b.fee,0)+bonus+tipCash-D.fees")
rep("D.v<.35&&!down('gas')&&!D.cruise?'<b>Hold Gas</b> to move or tap Cruise':D.s<53?(stats.manual?'<b>Direct steering</b> · Steer through bends':'Follow the coins. <b>Steer around hazards.</b>')","D.rev?'Backing up · <b>Gas</b> to pull forward':D.v<.4&&D.s>3&&(Math.abs(D.turn)>.5||Math.abs(D.lane)>5.2)?'<b>Hold Brake</b> to back up':D.v<.35&&!down('gas')&&!D.cruise?(fingers()?'<b>Hold Gas</b> to roll · slide up for more':'<b>Hold Gas</b> to roll'+(job.index?' · tap it twice for full throttle':'')):D.s<53?(stats.guide?'Follow the coins. <b>Steer around hazards.</b>':'<b>Steer through the bends</b> · Bend assist is in Steering')")
# --- the bump you see is the bump you feel -------------------------------------------
rep("i*.6,-.169,0);m.rotation.z=PI/2;m.scale.z=2","i*.6,-.262,0);m.rotation.z=PI/2;m.scale.z=3.5")
# --- steering and grip settings ---------------------------------------------------------
a=s.index("function steeringPanel(){"); b=s.index("</script>",a)
s=s[:a]+"""const fingers=()=>matchMedia('(pointer: coarse)').matches;
function steeringPanel(){
 const g=stats.traction||1,opt=(act,on,name,text)=>button(act,'<b>'+name+'</b><span>'+text+'</span>','',on?'primary':'');
 openOverlay('<div class="kicker">Driver settings</div><h2>Steering and grip</h2><div class="modes">'+opt('guideOff',!stats.guide,'Hands on','You steer every bend, as in Redline County.')+opt('guideOn',!!stats.guide,'Bend assist','The truck follows the road. You pick the lane.')+'</div><div class="kicker" style="margin-top:14px">Tire grip</div><div class="modes">'+opt('grip1',g===1,'Real road','Redline steering response on the grip a loaded truck really has.')+opt('grip2',g===2,'Redline 200%','Doubled traction, the way Redline County starts out. Corners faster, throws and tips the load sooner.')+'</div><p>Drag across the road to steer, or use the arrows. Gas is half throttle. '+(fingers()?'Slide your thumb up for more, down for less. The brake works the same way.':'Tap it twice for the floor.')+'</p>'+button('back','Back','left'),'steering')
}
"""+s[b:]
rep("""   stats.manual=a==='guideOff';saveStats();unpause();redraw=true;
   toast(stats.manual?'Direct steering · steer through bends':'Bend assist on',false,1350);return""","""   stats.guide=a==='guideOn';saveStats();steeringPanel();return""")
rep(" if(a==='lighting')return lightChoices();"," if(a==='grip1'||a==='grip2'){stats.traction=+a.at(-1);saveStats();steeringPanel();if(mode==='drive')toast('Grip changes on your next drive');return}\n if(a==='lighting')return lightChoices();")
