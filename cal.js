// Shared calendar screen (Rinat's app and the staff app): one day, a column per person, the appointments booked online.
(function(){
  const TZ='Asia/Jerusalem', PX=1.15, DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
  const COLORS={rinat:['#f3e2cf','#a8743f'],linoy:['#e3ecf7','#3d6fa8']}, MORE=[['#e6f1e6','#3f7d55'],['#f6e3ec','#a8456f'],['#efe7f7','#6e4fa3']];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dayOf=iso=>new Date(iso).toLocaleDateString('sv-SE',{timeZone:TZ});
  const minOf=iso=>{const p=new Date(iso).toLocaleTimeString('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).split(':');return +p[0]*60+ +p[1]};
  const hhmm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:TZ});
  const add=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400e3).toISOString().slice(0,10);
  const wd=d=>new Date(d+'T12:00:00Z').getUTCDay();
  const fmt=d=>{const [,m,dd]=d.split('-');return `${+dd}.${+m}`};
  let day=today(), open='', mv='', mvMsg='';
  const css=`.gc-nav{display:flex;align-items:center;gap:8px;margin-bottom:10px}.gc-nav b{flex:1;text-align:center;font-size:16px}
.gc-nav button,.gc-strip button{font:inherit;border:1.5px solid var(--ln);background:var(--card);border-radius:10px;padding:6px 12px;cursor:pointer;color:var(--ink)}
.gc-strip{display:flex;gap:6px;overflow-x:auto;margin:0 0 12px;scrollbar-width:none}.gc-strip::-webkit-scrollbar{display:none}
.gc-strip button{flex:1 0 54px;display:flex;flex-direction:column;align-items:center;padding:6px 4px;line-height:1.2;font-size:12px}
.gc-strip button b{font-size:15px}.gc-strip button i{font-style:normal;font-size:11px;color:var(--mu)}
.gc-strip button.on{background:var(--ink);color:#fff;border-color:var(--ink)}.gc-strip button.on i{color:#ddd}
.gc{display:grid;border:1.5px solid var(--ln);border-radius:14px;overflow:hidden;background:#fff}
.gc-h{font-weight:800;font-size:13px;text-align:center;padding:8px 4px;border-bottom:1.5px solid var(--ln);background:var(--card)}
.gc-t{position:relative;border-inline-start:1px solid var(--ln);font-size:11px;color:var(--mu)}
.gc-t span{position:absolute;inset-inline:0;text-align:center;transform:translateY(-50%)}
.gc-c{position:relative;border-inline-start:1px solid var(--ln)}
.gc-e{position:absolute;inset-inline:3px;border-radius:8px;padding:3px 6px;font-size:12px;line-height:1.25;overflow:hidden;cursor:pointer;border-inline-start:4px solid}
.gc-e b{display:block;font-size:12px}.gc-off{position:absolute;inset-inline:0;background:repeating-linear-gradient(45deg,#f4eee7,#f4eee7 6px,#fbf8f4 6px,#fbf8f4 12px)}
.gc-now{position:absolute;inset-inline:0;height:2px;background:#d0453a;z-index:2}
.gc-d{margin-top:10px}.gc-g{position:absolute;inset-inline:3px;border-radius:8px;background:#ece7f3;border-inline-start:4px solid #8d7bb0;color:#4f3f70;font-size:12px;line-height:1.25;padding:3px 6px;overflow:hidden}.gc-g b{font-size:12px}.gc-blk{position:absolute;inset-inline:0;text-align:center;font-size:11px;font-weight:700;color:#8a7868}`;
  function hoursOf(p,d){if(p.open_until&&d>p.open_until)return null;const h=(p.dates&&p.dates[d])||(p.dates_only?null:p.hours&&p.hours[wd(d)]);return h&&h.on?[toM(h.from),toM(h.to)]:null}
  function toM(s){const m=/^(\d+):(\d+)$/.exec(s||'');return m?+m[1]*60+ +m[2]:NaN}
  function render(el,o){
    if(!document.getElementById('gc-css')){const st=document.createElement('style');st.id='gc-css';st.textContent=css;document.head.appendChild(st)}
    const staff=o.staff, all=(o.bookings||[]).filter(b=>b.status==='confirmed');
    const list=all.filter(b=>dayOf(b.starts_at)===day);
    let lo=8*60, hi=20*60;
    for(const p of staff){const r=hoursOf(p,day);if(r){lo=Math.min(lo,r[0]);hi=Math.max(hi,r[1])}}
    for(const b of list){lo=Math.min(lo,Math.floor(minOf(b.starts_at)/60)*60);hi=Math.max(hi,Math.ceil((minOf(b.starts_at)+b.duration_min)/60)*60)}
    lo=Math.floor(lo/60)*60;hi=Math.ceil(hi/60)*60;const H=(hi-lo)*PX;
    const col=(p,i)=>COLORS[p.id]||MORE[i%MORE.length];
    let h=`<div class="gc-nav"><button data-gd="-1" aria-label="יום קודם">›</button><b>יום ${DAYS[wd(day)]} ${fmt(day)}${day===today()?' · היום':''}</b><button data-gd="1" aria-label="יום הבא">‹</button>${day!==today()?'<button data-gt="1">היום</button>':''}</div>`;
    h+=`<div class="gc-strip">${[...Array(7)].map((_,i)=>{const d=add(day,i-3),n=all.filter(b=>dayOf(b.starts_at)===d).length;return `<button data-gs="${d}" class="${d===day?'on':''}">${DAYS[wd(d)].slice(0,3)}<b>${fmt(d)}</b><i>${n?n+' תורים':'—'}</i></button>`}).join('')}</div>`;
    h+=`<div class="gc" style="grid-template-columns:44px repeat(${staff.length},1fr)"><div class="gc-h"></div>${staff.map((p,i)=>`<div class="gc-h" style="color:${col(p,i)[1]}">${esc(p.name)}</div>`).join('')}`;
    h+=`<div class="gc-t" style="height:${H}px">${[...Array((hi-lo)/60+1)].map((_,i)=>i&&i<(hi-lo)/60?`<span style="top:${i*60*PX}px">${hhmm(lo+i*60)}</span>`:'').join('')}</div>`;
    const nowM=day===today()?minOf(new Date().toISOString()):-1;
    staff.forEach((p,i)=>{const [bg,fg]=col(p,i), r=hoursOf(p,day);
      h+=`<div class="gc-c" style="height:${H}px;background:repeating-linear-gradient(to bottom,transparent 0,transparent ${60*PX-1}px,#f0e6da ${60*PX-1}px,#f0e6da ${60*PX}px)">`;
      if(!r) h+=`<div class="gc-off" style="top:0;height:${H}px"></div>`;
      else{ if(r[0]>lo)h+=`<div class="gc-off" style="top:0;height:${(r[0]-lo)*PX}px"></div>`; if(r[1]<hi)h+=`<div class="gc-off" style="top:${(r[1]-lo)*PX}px;height:${(hi-r[1])*PX}px"></div>`;
        // blocked time that day: one-off blocks and weekly breaks
        const bl=(p.blocks||[]).filter(b=>day>=b.from_date&&day<=b.to_date), wk=(p.weekly||[]).filter(b=>b.wd===wd(day));
        if(bl.some(b=>b.all_day)) h+=`<div class="gc-off" style="top:0;height:${H}px"></div><div class="gc-blk" style="top:${Math.max(0,(r[0]-lo)*PX)+6}px">חסום כל היום</div>`;
        else for(const b of [...bl,...wk]){const a=Math.max(lo,toM(b.from)),z=Math.min(hi,toM(b.to));if(!(z>a))continue;h+=`<div class="gc-off" style="top:${(a-lo)*PX}px;height:${(z-a)*PX}px"></div>`;if(z-a>=25)h+=`<div class="gc-blk" style="top:${(a-lo)*PX+2}px">חסום</div>`} }
      // busy in her own Google calendar (times only)
      for(const g of ((o.gbusy||{})[p.id]||[])){const gs=dayOf(g.s)===day?minOf(g.s):(dayOf(g.s)<day?0:null),ge=dayOf(g.e)===day?minOf(g.e):(dayOf(g.e)>day?1440:null);
        if(gs==null||ge==null)continue;const a=Math.max(lo,gs),z=Math.min(hi,ge);if(!(z>a))continue;
        h+=`<div class="gc-g" style="top:${(a-lo)*PX}px;height:${Math.max(18,(z-a)*PX-2)}px"><b>${hhmm(gs<lo?lo:gs)}</b> ${esc(g.t||'תפוס ביומן')}</div>`}
      for(const b of list.filter(b=>(b.staff||'rinat')===p.id)){const s=minOf(b.starts_at);
        h+=`<div class="gc-e" data-ge="${esc(b.id)}" style="top:${(s-lo)*PX}px;height:${Math.max(18,b.duration_min*PX-2)}px;background:${bg};border-color:${fg}"><b>${hhmm(s)} ${esc(b.name)}</b>${esc(b.service_name)}</div>`}
      if(nowM>=lo&&nowM<=hi)h+=`<div class="gc-now" style="top:${(nowM-lo)*PX}px"></div>`;
      h+=`</div>`});
    h+=`</div>`;
    const sel=list.find(b=>b.id===open);
    if(sel){const s=minOf(sel.starts_at),p=staff.find(x=>x.id===(sel.staff||'rinat'));
      const canMv=o.move&&(!o.canMove||o.canMove(sel));
      h+=`<div class="card gc-d"><h2>${esc(sel.name)}</h2><p class="h" style="margin:0">${esc(sel.service_name)} · <span dir="ltr">${hhmm(s)}–${hhmm(s+sel.duration_min)}</span>${p&&staff.length>1?' · אצל '+esc(p.name):''}${sel.phone?` · <a href="tel:${esc(sel.phone)}" dir="ltr">${esc(sel.phone)}</a>`:''}${sel.attend_confirmed_at?' · <span class="pill ok">אישרה הגעה</span>':''}</p>
      ${mvMsg?`<div style="margin-top:10px">${mvMsg}</div>`:''}
      ${canMv&&mv!==sel.id?`<button class="btn sm ghost" data-gmv="${esc(sel.id)}" style="margin-top:10px">🔁 הזזת התור</button>`:''}
      ${canMv&&mv===sel.id?`<div class="gc-mv" style="margin-top:12px"><b>להזיז ל:</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><input type="date" id="gmd" value="${day}" min="${today()}"><input type="time" id="gmt" step="300" value="${hhmm(s)}"></div><div id="gmerr"></div><button class="btn sm" id="gmgo">שמירה</button> <button class="btn sm ghost" id="gmx">ביטול</button></div>`:''}</div>`}
    else if(!list.length) h+=`<p class="muted" style="text-align:center;margin:12px 0">אין תורים ביום הזה.</p>`;
    else h+=`<p class="muted" style="text-align:center;font-size:13px;margin:10px 0">לחיצה על תור מציגה את הפרטים.</p>`;
    el.innerHTML=h;
    const re=()=>render(el,o);
    el.querySelectorAll('[data-gd]').forEach(b=>b.onclick=()=>{day=add(day,+b.dataset.gd);open='';re()});
    el.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{day=b.dataset.gs;open='';re()});
    el.querySelectorAll('[data-gt]').forEach(b=>b.onclick=()=>{day=today();open='';re()});
    el.querySelectorAll('[data-ge]').forEach(b=>b.onclick=()=>{open=open===b.dataset.ge?'':b.dataset.ge;mv='';mvMsg='';re()});
    el.querySelectorAll('[data-gmv]').forEach(b=>b.onclick=()=>{mv=b.dataset.gmv;mvMsg='';re()});
    const gx=el.querySelector('#gmx'); if(gx) gx.onclick=()=>{mv='';re()};
    const gg=el.querySelector('#gmgo'); if(gg){ let force=false; gg.onclick=async()=>{
      const dd=el.querySelector('#gmd').value, tt=el.querySelector('#gmt').value, er=el.querySelector('#gmerr'); if(!dd||!tt)return;
      gg.disabled=true; gg.textContent='מזיזה…';
      const j=await o.move(mv,dd+'T'+tt,force);
      if(j&&j.ok){ const id=mv; mv=''; day=dd; open=id;
        const ph=String(j.phone||'').replace(/\D/g,'').replace(/^0/,'972');
        const txt=`היי ${j.name} 💗\nהתור שלך ל${j.service} הוזז ל${j.when.replace(/^יום /,'יום ')}.\n\nלאישור הגעה:\n${j.link}`;
        mvMsg=`<div class="box ok" style="margin:0">הוזז ל${esc(j.when)} ✓${j.calendar?' · עודכן גם ביומן':''}</div>${ph?`<a class="btn sm" style="margin-top:8px;display:inline-block" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(txt)}">עדכון ללקוחה בווצאפ</a>`:''}`;
        if(o.reload) await o.reload(); else re(); return }
      gg.disabled=false; gg.textContent=force?'להזיז בכל זאת':'שמירה';
      const E={taken:'בשעה הזאת כבר יש תור אחר. בחרי שעה אחרת.',past:'אי אפשר להזיז לזמן שעבר.',bad_time:'תאריך או שעה לא תקינים.',forbidden:'אפשר להזיז רק תורים שלך.',not_found:'התור לא נמצא (אולי בוטל).'};
      const mc=j&&j.error==='machine'&&j.clash?`אי אפשר לקבוע בשעה הזאת: ל${esc(j.clash.who)} יש תור לייזר <span dir="ltr">${esc(j.clash.from)}–${esc(j.clash.to)}</span>, ויש מכשיר לייזר אחד. בחרי שעה אחרת.`:'';
      if(mc){er.innerHTML=`<div class="box bad" style="margin:0 0 8px" dir="rtl">${mc}</div>`;gg.disabled=false;gg.textContent='שמירה';force=false;return}
      if(j&&j.error==='busy'){force=true;gg.textContent='להזיז בכל זאת';er.innerHTML=`<div class="box warn" style="margin:0 0 8px">ביומן הגוגל יש באותו זמן ${j.clash&&j.clash.title?'"'+esc(j.clash.title)+'" ':''}(${j.clash?j.clash.from+'–'+j.clash.to:''}).</div>`}
      else er.innerHTML=`<div class="box bad" style="margin:0 0 8px">${E[j&&j.error]||'ההזזה נכשלה. נסי שוב.'}</div>`;
    }}
  }
  // open a specific appointment (from a list), optionally straight in the move form
  function focus(b,edit){day=dayOf(b.starts_at);open=b.id;mv=edit?b.id:'';mvMsg=''}
  window.GlowCal={render,focus};
})();

// Add an appointment by hand (phone / in person). o: {services:[{id,name,min,staff?}], staff:[{id,name}]|null (null = only herself),
// day, add(body)->json, reload()}
(function(){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'});
  let st={open:false,msg:'',force:false,v:{}};
  function render(el,o){
    if(!st.open){el.innerHTML=st.msg+`<button class="btn full" data-gaopen style="margin-bottom:12px">➕ הוספת תור (שנקבע בטלפון או פנים מול פנים)</button>`;
      el.querySelector('[data-gaopen]').onclick=()=>{st.open=true;st.msg='';st.force=false;st.v={date:o.day||today()};render(el,o)};return}
    const v=st.v, svc=o.services.find(x=>x.id===v.service)||null;
    const who=o.staff?o.staff.filter(p=>!svc||!svc.staff||svc.staff.includes(p.id)):null;
    const whoAll=o.staff||[];
    h=`<div class="card" style="border:1.5px solid var(--ac)"><h2>➕ תור חדש</h2>
      <label class="f">טיפול</label><select class="w" id="ga_s"><option value="">בחרי טיפול</option>${o.services.map(x=>`<option value="${esc(x.id)}" ${x.id===v.service?'selected':''}>${esc(x.name)} · ${x.min} דק׳</option>`).join('')}</select>
      ${o.staff?`<label class="f">אצל מי</label><select class="w" id="ga_p">${(who&&who.length?who:whoAll).map(p=>`<option value="${esc(p.id)}" ${p.id===v.staff?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}
      <div class="grid2"><div><label class="f">תאריך</label><input type="date" class="w" id="ga_d" value="${esc(v.date||'')}" min="${today()}"></div><div><label class="f">שעה</label><input type="time" class="w" id="ga_t" step="300" value="${esc(v.time||'')}"></div></div>
      <label class="f">משך (דקות)</label><input type="number" class="w" id="ga_m" min="5" max="600" step="5" value="${esc(v.min||(svc?svc.min:''))}">
      <label class="f">שם הלקוחה</label><input type="text" class="w" id="ga_n" maxlength="40" value="${esc(v.name||'')}">
      <label class="f">טלפון נייד</label><input type="tel" class="w" id="ga_ph" dir="ltr" style="text-align:right" maxlength="16" placeholder="050-1234567" value="${esc(v.phone||'')}">
      <div id="ga_err" style="margin-top:10px"></div>
      <button class="btn full" id="ga_go" style="margin-top:8px">${st.force?'להוסיף בכל זאת':'הוספת התור'}</button><button class="btn ghost full" id="ga_x" style="margin-top:8px">ביטול</button></div>`;
    el.innerHTML=h;
    const keep=()=>{v.service=el.querySelector('#ga_s').value;const p=el.querySelector('#ga_p');if(p)v.staff=p.value;v.date=el.querySelector('#ga_d').value;v.time=el.querySelector('#ga_t').value;v.min=el.querySelector('#ga_m').value;v.name=el.querySelector('#ga_n').value;v.phone=el.querySelector('#ga_ph').value};
    el.querySelectorAll('input').forEach(x=>x.addEventListener('input',keep));
    el.querySelector('#ga_s').onchange=()=>{keep();const x=o.services.find(y=>y.id===v.service);v.min=x?x.min:'';v.staff='';st.force=false;render(el,o)};
    ['#ga_d','#ga_t','#ga_p'].forEach(q=>{const x=el.querySelector(q);if(x)x.onchange=()=>{keep();st.force=false}});
    el.querySelector('#ga_x').onclick=()=>{st.open=false;render(el,o)};
    el.querySelector('#ga_go').onclick=async()=>{keep();const er=el.querySelector('#ga_err'),b=el.querySelector('#ga_go');
      if(!v.service||!v.date||!v.time||!v.name.trim()||!v.phone.trim()){er.innerHTML='<div class="box bad" style="margin:0">צריך למלא טיפול, תאריך, שעה, שם וטלפון.</div>';return}
      b.disabled=true;b.textContent='מוסיפה…';
      const j=await o.add({service:v.service,staff:v.staff||undefined,start:v.date+'T'+v.time,min:+v.min||undefined,name:v.name.trim(),phone:v.phone.replace(/\D/g,'').replace(/^972/,'0'),force:st.force});
      if(j&&j.ok){const ph=String(j.phone||'').replace(/\D/g,'').replace(/^0/,'972');
        const txt=window.GlowSend.text({name:j.name,service:j.service,when:j.when,staff:o.staff?j.staff:'',link:j.link,business:j.business,address:j.address});
        st={open:false,force:false,v:{},msg:`<div class="box ok">התור נוסף ✓ ${esc(j.name)} · ${esc(j.when)}${j.calendar?' · נכנס ליומן':''}<br><a class="btn sm" style="margin-top:8px;display:inline-block" target="_blank" rel="noopener" href="${window.GlowSend.url(j.phone,txt)}">📲 שליחת פרטי התור ללקוחה בווצאפ</a><div style="font-size:13px;margin-top:6px">היא תקבל את כל הפרטים וקישור שבו התור נשמר אצלה ואפשר להכניס אותו ליומן.</div></div>`};
        if(o.reload)await o.reload();else render(el,o);return}
      b.disabled=false;
      const E={taken:'בשעה הזאת כבר יש תור אחר אצלה. בחרי שעה אחרת.',past:'אי אפשר להוסיף תור בזמן שעבר.',bad_time:'תאריך או שעה לא תקינים.',name:'צריך שם (לפחות 2 אותיות).',phone:'מספר נייד לא תקין.',service:'בחרי טיפול.',staff:'בחרי אצל מי.'};
      const mc=j&&j.error==='machine'&&j.clash?`אי אפשר לקבוע בשעה הזאת: ל${esc(j.clash.who)} יש תור לייזר <span dir="ltr">${esc(j.clash.from)}–${esc(j.clash.to)}</span>, ויש מכשיר לייזר אחד. בחרי שעה אחרת.`:'';
      if(mc){er.innerHTML=`<div class="box bad" style="margin:0" dir="rtl">${mc}</div>`;b.disabled=false;b.textContent='הוספת התור';st.force=false;return}
      if(j&&j.error==='busy'){st.force=true;b.textContent='להוסיף בכל זאת';er.innerHTML=`<div class="box warn" style="margin:0">ביומן הגוגל יש באותו זמן ${j.clash&&j.clash.title?'"'+esc(j.clash.title)+'" ':''}(${j.clash?j.clash.from+'–'+j.clash.to:''}).</div>`}
      else{b.textContent='הוספת התור';er.innerHTML=`<div class="box bad" style="margin:0">${E[j&&j.error]||'ההוספה נכשלה. נסי שוב.'}</div>`}};
  }
  let h='';
  window.GlowAdd={render};
})();

// Confirmation message to the client (WhatsApp from Rinat's/Linoy's own phone): details + her personal link
// (on that page she sees the appointment, adds it to her calendar, confirms and can cancel).
(function(){
  const D=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
  const whenOf=iso=>{const d=new Date(iso),o={timeZone:'Asia/Jerusalem'};const wd=new Date(d.toLocaleString('en-US',o)).getDay();
    const dm=d.toLocaleDateString('he-IL',{...o,day:'numeric',month:'numeric'});const t=d.toLocaleTimeString('he-IL',{...o,hour:'2-digit',minute:'2-digit'});return `ביום ${D[wd]} ${dm} בשעה ${t}`};
  function text(b){
    const when=b.starts_at?whenOf(b.starts_at):String(b.when||'').replace(/^יום /,'ביום ');
    return `היי ${b.name} 💗\nהתור שלך ב-${b.business||'Glow House'} נקבע ✨\n\n🗓 ${when}\n💆‍♀️ ${b.service}${b.staff&&b.staff!=='רינת'?'\n👩 אצל '+b.staff:''}${b.address?'\n📍 '+b.address:''}\n\nבקישור הזה אפשר לראות את התור, להכניס אותו ליומן בטלפון, לאשר הגעה ולקבל תזכורות:\n${b.link}\n\nמחכות לך 🤍`;
  }
  const url=(phone,t)=>`https://wa.me/${String(phone||'').replace(/\D/g,'').replace(/^0/,'972')}?text=${encodeURIComponent(t)}`;
  window.GlowSend={text,url,whenOf};
})();
