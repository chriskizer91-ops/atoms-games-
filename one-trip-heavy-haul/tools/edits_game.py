# --- results: one receipt for every kind of job --------------------------------
a=s.index("function finishJob(){\n if(dialog)return;\n if(!sandbox&&job.tow)return haulerReceipt();"); b=s.index("function gameStep(dt){",a); s=s[:a]+s[b:]
a=s.index("function haulerReceipt(){"); b=s.index("</script>",a); s=s[:a]+s[b:]
# --- trip log entries ------------------------------------------------------------
rep("SFX.play('lost');toast(items[p.id][0]+' fell out!',true,1650)","SFX.play('lost');toast(items[p.id][0]+' fell out!',true,1650);note('Lost the '+items[p.id][0].toLowerCase()+because(),-items[p.id][5],'lost')")
rep("function onImpact(p,n){toast(items[p.id][0]+' took '+n+'% damage',true,1300)}","function onImpact(p,n){toast(items[p.id][0]+' took '+n+'% damage',true,1300);const last=D.log?.at(-1),tag='hit'+p.num;if(last?.tag===tag&&D.seconds-last.t<3){last.n+=n;last.money-=items[p.id][5]*n/100;last.text=items[p.id][0]+' −'+last.n+'%'+last.why}else{const why=because();note(items[p.id][0]+' −'+n+'%'+why,-items[p.id][5]*n/100,'hit');Object.assign(D.log.at(-1),{tag,n,why})}}")
rep("if(!(p.told>D.seconds-2.5)){p.told=D.seconds;toast(items[p.id][0]+' is being crushed',true,1500)}","if(!(p.told>D.seconds-2.5)){p.told=D.seconds;toast(items[p.id][0]+' is being crushed',true,1500)}\n     if(!p.crushNote){note(items[p.id][0]+' crushed under '+Math.round(p.load)+' lb',0,'crush');p.crushNote=D.log.at(-1)}\n     if(p.crushNote)p.crushNote.money=(p.crushNote.money||0)-items[p.id][5]*n/100;")
rep("toast('A strap snapped!',true,1700);SFX.play('crash',.5)","toast('A strap snapped!',true,1700);SFX.play('crash',.5);if(mode==='drive')note('Strap snapped over the '+items[p.id][0].toLowerCase()+because(),0,'snap')")
rep("D.fees+=60;D.flash=.13;toast('Ran a red light  −$60',true,1500);","D.fees+=60;D.flash=.13;note('Ran a red light at '+Math.round(D.v*2.237)+' mph',-60,'fine');toast('Ran a red light  −$60',true,1500);")
rep("D.fees+=40;D.flash=.13;toast('Rolled a stop sign  −$40',true,1500);","D.fees+=40;D.flash=.13;note('Rolled a stop sign',-40,'fine');toast('Rolled a stop sign  −$40',true,1500);")
rep("       if(e.state==='red'){D.fees+=60;","       if(e.state==='red'&&D.v<2.4)e.state='go';\n       else if(e.state==='red'){D.fees+=60;")
rep("notice=setTimeout(()=>{m.className='';m.textContent=''},time)","notice=setTimeout(()=>{m.className=''},time)")
rep("function cancelToast(){clearTimeout(notice);$('toast').className='';$('toast').textContent=''}","function cancelToast(){clearTimeout(notice);$('toast').className=''}")
# --- pedals: a thumb on the glass gets the same half throttle as a key ------------------
rep("let steeringTouch=null,throttleTouch=null;","let steeringTouch=null,throttleTouch=null,brakeTouch=null;")
rep("throttleTouch={id:e.pointerId,y:e.clientY};D.pedal=1\n }","throttleTouch={id:e.pointerId,y:e.clientY};D.pedal=throttleTouch.from=performance.now()-(raceDown.up||-1e4)<330?1:.27\n }else if(k==='brake'){\n    brakeTouch={id:e.pointerId,y:e.clientY};D.foot=.6\n }")
rep("D.pedal=clamp(1-(throttleTouch.y-e.clientY)/113,.025,1)","{const up=throttleTouch.y-e.clientY;if(Math.abs(up)>8)throttleTouch.slid=true;if(throttleTouch.slid){D.floor=false;D.pedal=clamp(throttleTouch.from+up/90,.025,1)}}\n if(brakeTouch?.id===e.pointerId)D.foot=clamp(.6+(brakeTouch.y-e.clientY)/70,.15,1)")
rep("{D.pedal=null;throttleTouch=null}","{if(throttleTouch)raceDown.up=performance.now();D.pedal=null;throttleTouch=null}\n if(id==null||brakeTouch?.id===id){D.foot=null;brakeTouch=null}")
# --- Back from a panel opened on a break returns to the break -----------------------------
rep(" if(a==='steering')return steeringPanel();"," if(['steering','gfx','guide','lighting'].includes(a))onBreak=dialog==='pause';\n if(a==='steering')return steeringPanel();")
rep("function act(a,el){","let onBreak=false;\n// A panel opened on a break closes back to the break; everything else goes back to what you were doing.\nfunction closePanel(){if(onBreak&&['steering','graphics','help','lighting'].includes(dialog)){onBreak=false;pause()}else unpause()}\nfunction act(a,el){")
rep("case 'back':unpause();break;","case 'back':closePanel();break;")
rep("function displayScene(which){\n","function displayScene(which){\n if(which!=='drive'&&junk.length)clearJunk();document.body.classList.remove('signal');\n")
rep(" .drive .rail .hornbtn{display:none}\n","")
rep("function unpause(){redraw=true;","function unpause(){onBreak=false;redraw=true;")
# a second finger never makes a click: let it press the buttons while a thumb is on a pedal
rep("function pointerEnd(e){\n","function pointerEnd(e){\n if(e.type==='pointerup'&&mode==='drive'&&!dialog&&e.pointerType==='touch'&&!e.isPrimary)document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-act]')?.click();\n")
rep(" if($('alert').textContent!==warning)$('alert').textContent=warning;"," if($('alert').textContent!==warning)$('alert').textContent=warning;\n document.body.classList.toggle('signal',upcoming?.type==='light');")
rep("else if(dialog&&dialog!=='receipt')unpause();","else if(dialog&&dialog!=='receipt')closePanel();")
# --- the horn, and a warning about slow traffic ------------------------------------
rep("case 'horn':SFX.play('horn');break;","case 'horn':blowHorn();break;")
rep("if(mode==='drive'&&e.code==='KeyH')SFX.play('horn');","if(mode==='drive'&&e.code==='KeyH')blowHorn();")
rep(" if(D.air)warning='Airborne!';"," const ahead=carAhead(),room=ahead?ahead.d-ahead.len/2-D.s-2.9:99;\n if(ahead&&!wait&&room<Math.max(14,(D.v-ahead.v)*3.4)&&D.v>ahead.v-.6&&room>0)warning=(ahead.v<1?'Stopped ':'Slow ')+ahead.kind+' · '+Math.max(0,Math.round(room))+' m';\n if(D.air)warning='Airborne!';")
# --- HUD: the ride meter under the cargo count ---------------------------------------
rep("""'</b><b>'+cash(tipCash)+'</b>';""","""'</b><b>'+cash(tipCash)+'</b><em class="ride r'+(D.streak||0)+'" title="Smooth ride">'+'<u></u>'.repeat(5)+'</em>';""")
rep("D.coin=Math.max(0,(D.coin||0)-dt);","D.top=Math.max(D.top||0,D.v);D.coin=Math.max(0,(D.coin||0)-dt);")
rep(" const alive=liveParts().length,cargoText="," const alive=liveParts().length,key=alive+'|'+tipCash+'|'+(D.streak||0);\n if(key!==D.hudKey||!$('dollars').children.length){D.hudKey=key;const cargoText=")
rep(" if(lastCargo!==cargoText||!$('dollars').children.length){$('dollars').innerHTML=cargoText;lastCargo=cargoText}\n"," $('dollars').innerHTML=cargoText;lastCargo=cargoText}\n")
# --- career unlocks, stars on the job lists -------------------------------------------
rep("""'">'+j.name+'<span>'+(free?""","""'">'+j.name+(free?'':' '+(i in stats.results?starRow(stats.stars?.[i]||0):''))+'<span>'+(free?""") if s.count("""'">'+j.name+'<span>'+(free?""")==1 else rep("""'>'+j.name+'<span>'+(free?""","""'>'+j.name+(free||!(i in stats.results)?'':' '+starRow(stats.stars?.[i]||0))+'<span>'+(free?""")
rep("<small>'+(j.length/1000).toFixed(2)+' km · Deliver '+j.need+' of '+j.ids.length+'</small></span>","<small>'+(j.length/1000).toFixed(2)+' km · Deliver '+j.need+' of '+j.ids.length+'</small>'+(done?starRow(stats.stars?.[j.index]||0):'')+'</span>")
rep("""cash(stats.bank)+' · '+n+'/12 · <u>Truck parts</u></div>'""","""cash(stats.bank)+' · ★ '+starCount()+'/36 · '+rank()+' · <u>Truck parts</u></div>'""")
rep("""formatClock(job.par)+' bonus time</b>""","""formatClock(parTime())+' on time</b>""")
rep("Beat the clock for an extra $150.</p>'","Three stars: everything arrives, 93% intact, on time.</p>'")
rep("job.tow&&!sandbox?(D.seconds>job.par?'Bonus expired':formatClock(job.par-D.seconds)+' bonus')","!sandbox?(D.seconds>parTime()?'Running late':formatClock(parTime()-D.seconds)+' to be on time')")
# --- parts worth saving for --------------------------------------------------------------
a=s.index("const PARTS=["); b=s.index("];",a)+2
s=s[:a]+"""const PARTS=[
 ['straps','Extra ratchet strap','One more strap in the toolbox.',3,n=>[180,340,560][n]],
 ['shocks','Gas shock absorbers','Settles the truck after a bump instead of bouncing the load.',2,n=>[380,820][n]],
 ['liner','Rubber bed liner','Half again as much grip on both bed floors.',1,()=>320],
 ['blankets','Moving blankets','Knocks do a third less damage.',1,()=>430],
 ['springs','Helper springs','Carries weight level. Less lean and less sag with a tall load.',1,()=>640],
 ['hd','Heavy-duty straps','Hold twice the pull before they snap.',1,()=>520],
 ['tires','All-terrain tires','More grip, and a lot more of it in the wet.',1,()=>780],
 ['tow','Sway control and trailer brakes','Damps trailer sway and stops the trailer pushing.',1,()=>960],
 ['engine','Rebuilt V8','A third more pull under load.',1,()=>1250]
];"""+s[b:]
rep("Your first paycheck counts in full. On replays you earn the increase over your best. Parts stay on the truck.","First deliveries pay in full. Replays pay whatever you add to your best.")
# --- help ----------------------------------------------------------------------------------
a=s.index("function help(){"); b=s.index("document.addEventListener('pointerdown',()=>SFX.unlock(),true);",a)
s=s[:a]+"""function help(){
 openOverlay('<h2>Moving 101</h2>'+[
  ['box','<b>Load.</b> Tap an item, or drag it where you want it. Pieces have their real shape and weight, so a box fits between the arms of a sofa. Heavy things low and over the axle.'],
  ['strap','<b>Strap.</b> A strap runs rail to rail and holds everything under it. Drag a strapped piece to slide its strap. Tighter grips harder, but a cranked strap or a heavy pile crushes fragile things. Try a shake test.'],
  ['wheel','<b>Drive.</b> The truck has real weight. Brake early, ease into bends, and slow down before the bend rather than in it. Tall loads lean and can tip. Wet roads are slick. Stuck? Hold the brake to back up. Bend assist in Steering helps you hold the road.'],
  ['tow','<b>Tow.</b> Keep the heavy pieces ahead of the trailer axle. If the trailer starts to sway, come off the gas and hold the wheel straight. Braking hard in a bend can fold it up.'],
  ['sound','<b>Traffic.</b> Cars brake, change lanes and stop for lights. The horn asks slow ones to move over.'],
  ['cash','<b>Get paid.</b> Clients pay for what arrives intact. Every 100 m of smooth driving adds to your tip. Earn stars for bringing everything, keeping it intact and being on time.']
 ].map(([i,t])=>'<div class="tip">'+icon(i)+'<p>'+t+'</p></div>').join('')+button('back','Got it','check','btn primary'),'help')
}
"""+s[b:]
rep("</style></head>","""body.signal .drive~#toast,body.signal #toast{top:auto;bottom:max(24%,150px);max-width:calc(100vw - 60px)}
.stars{color:#f0a312;letter-spacing:.08em;font-size:20px;line-height:1;text-shadow:0 1px 0 #7d4b06}.stars i{font-style:normal;color:#cdbd9c;text-shadow:none}
.receipt .stars{display:block;font-size:34px;margin:6px 0 2px}.contracts button .stars{display:inline-block;font-size:14px}.contracts button .stars i{display:inline}.modal.parts .tieList{max-height:min(56vh,600px)!important}.routes .stars{font-size:15px;margin-left:8px}
.goals{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0 4px}.goals span{font:700 13px Barlow,sans-serif;padding:4px 9px;border-radius:20px;background:#e4d7bb;color:#7a6b50}.goals .on{background:#0b7a64;color:#fffbe9}.goals .on:before{content:'✓ '}
.receipt .says{font-style:italic;font-size:15px}.receipt .says b{font-style:normal;white-space:nowrap}.receipt .says b:before{content:'— '}
.trip{border-top:2px dashed #bcaa88;padding:7px 0 2px;font-size:14px}.trip summary{font-weight:800;cursor:pointer;min-height:26px}.trip div{display:flex;gap:9px;margin:4px 0}.trip i{font-style:normal;color:#8a7a5d;font-variant-numeric:tabular-nums}.trip span{flex:1}.trip b{color:#ac3922;white-space:nowrap}
.dollars .ride{display:flex;gap:2px;align-items:flex-end}.ride u{width:5px;height:15px;border-radius:2px;background:#ffffff2e;text-decoration:none;transition:background .2s}
.ride.r1 u:nth-child(-n+1),.ride.r2 u:nth-child(-n+2),.ride.r3 u:nth-child(-n+3),.ride.r4 u:nth-child(-n+4),.ride.r5 u{background:#5fe0b4}
</style></head>""")
rep("<title>One Trip, Guaranteed! · Heavy Haul</title>","<title>One Trip, Guaranteed! · Heavy Haul</title><meta name=\"claude:search\" content=\"Truck and trailer moving game: load real-weight furniture, strap it down, drive it across Redline County in one trip.\">")
