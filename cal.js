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
  function hoursOf(p,d){const h=(p.dates&&p.dates[d])||(p.dates_only?null:p.hours&&p.hours[wd(d)]);return h&&h.on?[toM(h.from),toM(h.to)]:null}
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
      if(j&&j.error==='busy'){force=true;gg.textContent='להזיז בכל זאת';er.innerHTML=`<div class="box warn" style="margin:0 0 8px">ביומן הגוגל יש באותו זמן ${j.clash&&j.clash.title?'"'+esc(j.clash.title)+'" ':''}(${j.clash?j.clash.from+'–'+j.clash.to:''}).</div>`}
      else er.innerHTML=`<div class="box bad" style="margin:0 0 8px">${E[j&&j.error]||'ההזזה נכשלה. נסי שוב.'}</div>`;
    }}
  }
  // open a specific appointment (from a list), optionally straight in the move form
  function focus(b,edit){day=dayOf(b.starts_at);open=b.id;mv=edit?b.id:'';mvMsg=''}
  window.GlowCal={render,focus};
})();
