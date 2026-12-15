// Availability by date (Rinat's app and the staff app): each date in the coming weeks — open or closed and its
// hours; everything outside those hours is closed. A date without its own setting follows the fixed weekly hours (unless "only dates
// I opened" is on). Edits change the object W in place and call onChange.
(function(){
  const TZ='Asia/Jerusalem', DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:TZ});
  const add=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400e3).toISOString().slice(0,10);
  const wd=d=>new Date(d+'T12:00:00Z').getUTCDay();
  const fmt=d=>{const [,m,dd]=d.split('-');return `${+dd}.${+m}`};
  const uid=()=>Math.random().toString(36).slice(2,10);
  let open='', shown=21;
  const css=`.av-day{border-top:1px solid var(--ln);padding:10px 0}.av-day:first-of-type{border-top:0}
.av-h{display:flex;align-items:center;gap:8px;cursor:pointer}.av-h .g{flex:1;min-width:0}.av-h b{display:block}
.av-h small{color:var(--mu);font-size:13px}.av-st{font-size:13px;font-weight:700;border-radius:99px;padding:3px 10px;white-space:nowrap}
.av-on{background:#dcefe2;color:#3f7d55}.av-off{background:#efe6dc;color:#8a7868}.av-mod{color:#a8743f;font-size:11px;font-weight:700}
.av-chip{display:inline-block;background:#fbe9e4;color:#b2452f;border-radius:8px;padding:1px 7px;font-size:12px;margin:3px 0 0 4px}
.av-ed{background:var(--soft);border-radius:12px;padding:10px 12px;margin-top:8px}.av-ed .r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}
.av-wk{font-size:12px;font-weight:800;letter-spacing:1px;color:var(--ac);margin:14px 2px 4px}`;
  function eff(W,d){const x=W.dates&&W.dates[d];if(x)return {...x,own:true};if(W.dates_only)return {on:false,from:'09:00',to:'19:00',own:false};const h=W.hours[wd(d)]||{};return {on:!!h.on,from:h.from||'09:00',to:h.to||'19:00',own:false}}
  const blocksOn=(W,d)=>(W.blocks||[]).filter(b=>d>=b.from_date&&d<=b.to_date);
  function render(el,W,o){
    if(!document.getElementById('av-css')){const st=document.createElement('style');st.id='av-css';st.textContent=css;document.head.appendChild(st)}
    W.dates=W.dates||{};W.blocks=W.blocks||[];
    const t=today(), roll=Math.min(o.horizon||30,90);
    const untilDays=W.open_until?Math.round((Date.parse(W.open_until+'T12:00:00Z')-Date.parse(t+'T12:00:00Z'))/86400e3)+1:0;
    const horizon=W.open_until?Math.max(1,Math.min(untilDays,180)):roll, n=Math.min(shown,horizon);
    let h=`<div class="row" style="border-top:0;flex-wrap:wrap"><div class="g"><b>היומן פתוח לקביעה עד</b><small>${W.open_until?(W.open_until<t?'⚠️ התאריך עבר — כרגע אי אפשר לקבוע אצלך תורים.':`לקוחות יכולות לקבוע עד ${fmt(W.open_until)} (כולל).`):`כל הזמן ${roll} ימים קדימה. אפשר לבחור תאריך אחרון.`}</small></div><span style="display:flex;gap:6px;align-items:center"><input type="date" data-avuntil value="${W.open_until||''}" min="${t}">${W.open_until?'<button class="btn sm ghost" data-avroll>ביטול</button>':''}</span></div>
    <div class="row"><div class="g"><b>לפתוח רק תאריכים שאני מסמנת</b><small>${W.dates_only?'פעיל: לקוחות רואות רק תאריכים שפתחת כאן. כל השאר סגור.':'כבוי: כל יום פתוח לפי השעות הקבועות (למטה), ואפשר לשנות כל תאריך כאן.'}</small></div><label class="sw"><input type="checkbox" data-avonly ${W.dates_only?'checked':''}><i></i></label></div>`;
    for(let i=0;i<n;i++){const d=add(t,i), e=eff(W,d), bl=blocksOn(W,d), allDay=bl.some(b=>b.all_day);
      if(i===0||wd(d)===0) h+=`<div class="av-wk">${i===0?'השבוע':'שבוע מ-'+fmt(d)}</div>`;
      const st=allDay||!e.on?'<span class="av-st av-off">סגור</span>':`<span class="av-st av-on" dir="ltr">${e.from}–${e.to}</span>`;
      h+=`<div class="av-day"><div class="av-h" data-avd="${d}"><div class="g"><b>${d===t?'היום · ':''}יום ${DAYS[wd(d)]} ${fmt(d)} ${e.own?'<span class="av-mod">· לפי תאריך</span>':''}</b>${bl.filter(b=>!b.all_day).map(b=>`<span class="av-chip">חסום <span dir="ltr">${b.from}–${b.to}</span></span>`).join('')}${allDay?`<span class="av-chip">חסום כל היום${bl.find(b=>b.all_day&&b.note)?' · '+esc(bl.find(b=>b.all_day&&b.note).note):''}</span>`:''}</div>${st}<span aria-hidden="true">${open===d?'▴':'▾'}</span></div>`;
      if(open===d){
        h+=`<div class="av-ed"><div class="r"><label class="sw"><input type="checkbox" data-avon="${d}" ${e.on?'checked':''}><i></i></label><b>${e.on?'פתוח':'סגור'} ביום הזה</b></div>
        ${e.on?`<div class="r">משעה <input type="time" data-avf="${d}" value="${e.from}"> עד <input type="time" data-avt="${d}" value="${e.to}"></div>`:''}
        ${e.on?'<p class="muted" style="font-size:13px;margin:2px 0 6px">מחוץ לשעות האלה היום סגור.</p>':''}${bl.map(b=>`<div class="r"><span class="av-chip" style="margin:0">חסום ${b.all_day?'כל היום':b.from+'–'+b.to}${b.from_date!==b.to_date?' ('+fmt(b.from_date)+'–'+fmt(b.to_date)+')':''}</span>${b.from_date===b.to_date?`<button class="btn del" data-avdel="${b.id}">הסרה</button>`:'<small class="muted">חסימה של כמה ימים — עורכים בלשונית "חסימות"</small>'}</div>`).join('')}
        ${e.own?`<button class="btn sm ghost" data-avreset="${d}">${W.dates_only?'ביטול הפתיחה של התאריך':'חזרה לשעות הקבועות'}</button>`:''}</div>`;
      }
      h+=`</div>`;
    }
    if(n<horizon) h+=`<button class="btn ghost full" data-avmore style="margin-top:10px">עוד תאריכים</button>`;
    el.innerHTML=h;
    const re=()=>render(el,W,o), ch=()=>{o.onChange&&o.onChange();re()};
    const setD=(d,p)=>{W.dates[d]={...eff(W,d),...p};delete W.dates[d].own};
    el.querySelectorAll('[data-avd]').forEach(x=>x.onclick=()=>{open=open===x.dataset.avd?'':x.dataset.avd;re()});
    el.querySelectorAll('[data-avuntil]').forEach(x=>x.onchange=()=>{W.open_until=x.value||'';ch()});
    el.querySelectorAll('[data-avroll]').forEach(x=>x.onclick=()=>{W.open_until='';ch()});
    el.querySelectorAll('[data-avonly]').forEach(x=>x.onchange=()=>{W.dates_only=x.checked;ch()});
    el.querySelectorAll('[data-avon]').forEach(x=>x.onchange=()=>{const d=x.dataset.avon;setD(d,{on:x.checked});
      if(x.checked) W.blocks=W.blocks.filter(b=>!(b.all_day&&b.from_date===d&&b.to_date===d)); ch()});
    el.querySelectorAll('[data-avf]').forEach(x=>x.onchange=()=>{setD(x.dataset.avf,{from:x.value});ch()});
    el.querySelectorAll('[data-avt]').forEach(x=>x.onchange=()=>{setD(x.dataset.avt,{to:x.value});ch()});
    el.querySelectorAll('[data-avreset]').forEach(x=>x.onclick=()=>{delete W.dates[x.dataset.avreset];ch()});
    el.querySelectorAll('[data-avdel]').forEach(x=>x.onclick=()=>{W.blocks=W.blocks.filter(b=>b.id!==x.dataset.avdel);ch()});
    el.querySelectorAll('[data-avbadd]').forEach(x=>x.onclick=()=>{const d=x.dataset.avbadd,f=el.querySelector(`[data-avbf="${d}"]`).value,tt=el.querySelector(`[data-avbt="${d}"]`).value;if(!f||!tt||tt<=f)return;W.blocks.push({id:uid(),from_date:d,to_date:d,all_day:false,from:f,to:tt,note:''});ch()});
    el.querySelectorAll('[data-avmore]').forEach(x=>x.onclick=()=>{shown+=21;re()});
  }
  window.GlowAvail={render, eff};
})();
