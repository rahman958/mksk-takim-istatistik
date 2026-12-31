// Leave notices are shown without changing a player's read state in staff preview.
const escText=(el,value)=>{el.textContent=value??'';return el;};
const nameKey=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').trim().replace(/\s+/g,' ');
const fmt=d=>String(d||'').split('-').reverse().join('.');
const statusTitle=s=>s==='injured'?'Sakatlık durumun güncellendi':s==='frozen'?'Kaydı donuk durumun güncellendi':'İzin durumun güncellendi';
let dialog=null,loading=false,previewId=null;
function display(item,preview=false,playerName=''){
 if(dialog?.open)return;
 const d=document.createElement('dialog');dialog=d;
 d.style.cssText='width:min(420px,calc(100vw - 28px));max-height:85dvh;overflow:auto;box-sizing:border-box;border:1px solid #6d9ca9;border-radius:16px;padding:0;background:#f1f7fb;color:#163650;box-shadow:0 12px 40px #10263855';
 const head=escText(document.createElement('header'),item.title);
 head.style.cssText='background:#086c73;color:white;font-weight:800;padding:16px;font-size:17px;overflow-wrap:anywhere';
 const body=document.createElement('section');body.style.cssText='padding:16px;overflow-wrap:anywhere';
 if(preview){const badge=escText(document.createElement('small'),'YÖNETİCİ ÖNİZLEMESİ · '+playerName);badge.style.cssText='display:block;color:#35616c;margin-bottom:10px';body.append(badge);}
 const p=escText(document.createElement('p'),item.detail);p.style.cssText='line-height:1.6;white-space:pre-line;margin:8px 0 18px';
 const b=escText(document.createElement('button'),preview?'ÖNİZLEMEYİ KAPAT':'OKUDUM');
 b.type='button';b.style.cssText='width:100%;min-height:44px;border:0;border-radius:10px;background:#08777c;color:white;font-weight:800';
 const err=document.createElement('p');err.setAttribute('role','status');
 body.append(p,b,err);d.append(head,body);document.body.append(d);
 b.onclick=async()=>{if(preview){d.close();return;}b.disabled=true;try{const r=await window.MKSK_DB.from('club_player_notifications').update({read_at:new Date().toISOString()}).eq('id',item.id).is('read_at',null);if(r.error)throw r.error;d.close();}catch{err.textContent='Okundu bilgisi kaydedilemedi. Tekrar dene.';b.disabled=false;}};
 d.oncancel=e=>e.preventDefault();d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};d.showModal();
}
async function check(){
 const db=window.MKSK_DB;
 if(!db||loading||window.MKSK_PLAYER_PREVIEW||document.hidden||document.querySelector('dialog[open]')||document.querySelector('#player-view')?.classList.contains('hidden'))return;
 loading=true;try{const r=await db.from('club_player_notifications').select('id,title,detail').eq('kind','leave').is('read_at',null).order('created_at',{ascending:true}).limit(1);if(!r.error&&r.data?.[0]&&!window.MKSK_PLAYER_PREVIEW&&!document.querySelector('dialog[open]'))display(r.data[0]);}finally{loading=false;}
}
function installPreview(){
 const original=window.MKSK_OPEN_PLAYER_PREVIEW;if(!original||original.leavePreviewWrapped)return;
 const wrapped=async function(id){await original(id);previewId=id;const db=window.MKSK_DB;if(!db)return;
 try{const [p,l]=await Promise.all([db.from('players').select('full_name').eq('id',id).single(),db.from('club_leave_periods').select('person_name,starts_on,ends_on,public_reason,attendance_status').eq('person_kind','player').eq('enabled',true).order('starts_on',{ascending:false})]);if(p.error||l.error||!window.MKSK_PLAYER_PREVIEW||previewId!==id)return;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
 const row=l.data.find(x=>nameKey(x.person_name)===nameKey(p.data.full_name)&&x.ends_on>=today);
 if(row&&!document.querySelector('dialog[open]'))display({title:statusTitle(row.attendance_status),detail:'Başlangıç: '+fmt(row.starts_on)+'\nBitiş: '+fmt(row.ends_on)+(row.public_reason?'\nNeden: '+row.public_reason:'')},true,p.data.full_name);
 }catch(e){console.warn('İzin önizlemesi yüklenemedi',e);}
 };wrapped.leavePreviewWrapped=true;window.MKSK_OPEN_PLAYER_PREVIEW=wrapped;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installPreview,{once:true});else installPreview();
setInterval(()=>{installPreview();void check();},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check();});

function mountSelectedPreview(){
 if(!window.MKSK_PREVIEW_SELECTED||window.MKSK_PLAYER_PREVIEW)return;
 document.querySelectorAll('h4').forEach(h=>{
  if(nameKey(h.textContent)!==nameKey('OYUNCU İŞLEMLERİ'))return;
  const card=h.closest('article');if(!card||card.querySelector('.leave-preview-button'))return;
  const heading=card.querySelector('h3');if(!heading)return;
  const b=document.createElement('button');b.type='button';b.className='leave-preview-button';b.textContent='OYUNCU GÖRÜNÜMÜNÜ ÖNİZLE';
  b.style.cssText='margin:8px 0;min-height:42px;background:#315784;color:white;border:0;border-radius:9px;padding:8px 12px;font-weight:700';
  h.after(b);
  b.onclick=async()=>{b.disabled=true;try{
   const name=Array.from(heading.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
   const r=await window.MKSK_DB.from('players').select('id,full_name').is('archived_at',null).is('team_left_on',null);
   if(r.error)throw r.error;const matches=r.data.filter(p=>nameKey(p.full_name)===nameKey(name));if(matches.length!==1)throw Error('Oyuncu kaydı eşleştirilemedi.');
   const d=card.closest('dialog');if(d?.open)d.close();
   await window.MKSK_PREVIEW_SELECTED(matches[0].id,matches[0].full_name);
  }catch(e){b.textContent='AÇILAMADI · TEKRAR DENE';console.warn(e);}finally{b.disabled=false;}};
 });
}
new MutationObserver(mountSelectedPreview).observe(document.body,{childList:true,subtree:true});
mountSelectedPreview();
