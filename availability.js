// Shared, date-aware player availability. No private reasons are requested.
const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim().replace(/\s+/g,' ');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
const labels={leave:'İZİNLİ',injured:'SAKAT',frozen:'KAYDI DONUK'};
let periods=[],revision=0;
function legacy(s){const t=norm(s);return /donuk|frozen/.test(t)?labels.frozen:/sakat|injur/.test(t)?labels.injured:/izinli|on leave/.test(t)?labels.leave:null;}
export function availabilityLabel(p){const day=today(),name=norm(p.full_name||p.name),matches=periods.filter(r=>norm(r.person_name)===name&&r.starts_on<=day&&r.ends_on>=day);
 const priority={frozen:3,injured:2,leave:1};matches.sort((a,b)=>(priority[b.attendance_status]||0)-(priority[a.attendance_status]||0)||b.starts_on.localeCompare(a.starts_on));
 return matches.length?labels[matches[0].attendance_status]||null:legacy(p.status);
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function availabilityMarkup(p,showDefault=false){const label=availabilityLabel(p)||(showDefault?(p.status||'Aktif'):''),name=p.full_name||p.name||'';
 return '<span class="mksk-availability" data-availability-name="'+esc(name)+'" data-availability-status="'+esc(p.status||'')+'" data-availability-default="'+(showDefault?'1':'0')+'"'+(label?'':' hidden')+'>'+esc(label)+'</span>';
}
export function installAvailability(getDb,isActive){
 const paint=root=>{const nodes=[...(root.matches?.('[data-availability-name]')?[root]:[]),...(root.querySelectorAll?.('[data-availability-name]')||[])];for(const n of nodes){const p={full_name:n.dataset.availabilityName,status:n.dataset.availabilityStatus},v=availabilityLabel(p)||(n.dataset.availabilityDefault==='1'?(p.status||'Aktif'):'');if(n.textContent!==v)n.textContent=v;n.hidden=!v;}};
 const refresh=async()=>{const db=getDb();if(!db||!isActive())return;const ticket=++revision,day=today();try{const r=await db.from('club_leave_periods').select('person_name,attendance_status,starts_on,ends_on').eq('person_kind','player').eq('enabled',true).lte('starts_on',day).gte('ends_on',day);if(r.error||ticket!==revision||!isActive())return;periods=r.data||[];paint(document);}catch{}};
 const style=document.createElement('style');style.textContent='.mksk-availability:not([hidden]){display:inline-block;font-size:11px;font-weight:750;line-height:1.35;padding:4px 8px;border:1px solid #8ea7c4;border-radius:7px;background:#e2eafa;color:#273f70;white-space:normal;overflow-wrap:anywhere}.mksk-availability[hidden]{display:none!important}';document.head.append(style);
 new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1&&(node.matches('[data-availability-name]')||node.querySelector('[data-availability-name]')))paint(node);}).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('mksk-leaves-updated',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 setInterval(()=>{if(!document.hidden)void refresh();},60000);void refresh();return refresh;
}

export function displayPlayerName(p){const name=String(p.full_name||p.name||'');const info=String(p.status||'')+' '+String(p.group_name||'');return info.toLocaleUpperCase('tr-TR').includes('ÜNİVERSİTE')&&!name.toLocaleUpperCase('tr-TR').includes('(ÜNİVERSİTE)')?name+' (ÜNİVERSİTE)':name;}
