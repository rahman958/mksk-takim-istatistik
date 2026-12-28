export function installMonthlyPopup({db,active,openPuantaj,openGeneral,season}){
 let dialog=null,busy=false,opening=false;
 const style=document.createElement('style');style.textContent=
 '.mksk-monthly-popup{box-sizing:border-box;width:min(370px,calc(100vw - 28px));max-height:75dvh;overflow:auto;border:1px solid #7a9eaf;border-radius:15px;background:#eef5fa;color:#163954;padding:16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 10px 40px #122c4540}'+
 '.mksk-monthly-popup::backdrop{background:#162b4260}.mksk-monthly-popup h2{font-size:17px;margin:0 0 7px}.mksk-monthly-popup p{margin:5px 0 12px;overflow-wrap:anywhere}.mksk-monthly-popup footer{display:flex;gap:8px;flex-wrap:wrap}.mksk-monthly-popup button{font:700 13px system-ui;border:0;border-radius:8px;padding:9px 13px;background:#224d70;color:white;cursor:pointer}.mksk-monthly-popup button:last-child{background:#087c78}';
 document.head.append(style);
 async function check(){
  if(busy||!active()||document.hidden||dialog?.open||document.querySelector('dialog[open]'))return;
  busy=true;
  try{
   const client=db();if(!client)return;
   const r=await client.from('club_admin_notifications').select('id,kind,title,detail,source_key,created_at').is('read_at',null).in('kind',['monthly_archive','puantaj']).order('created_at',{ascending:false}).limit(30);
   if(r.error||!active()||document.hidden||document.querySelector('dialog[open]'))return;
   const item=(r.data||[]).find(x=>x.kind==='monthly_archive'||(x.kind==='puantaj'&&/aylık/i.test(x.title||'')));
   if(!item)return;
   dialog=document.createElement('dialog');dialog.className='mksk-monthly-popup';
   const h=document.createElement('h2'),p=document.createElement('p'),foot=document.createElement('footer'),open=document.createElement('button'),ack=document.createElement('button'),msg=document.createElement('p');
   h.textContent=item.kind==='puantaj'?'Aylık MKSK Puantaj hazır':'Aylık genel rapor hazır';p.textContent=item.detail||'Aylık raporun hazır.';
   open.textContent='Raporu aç';ack.textContent='Okudum';msg.setAttribute('role','status');msg.style.margin='0';
   foot.append(open,ack);dialog.append(h,p,foot,msg);document.body.append(dialog);
   dialog.addEventListener('cancel',e=>e.preventDefault());
   const close=()=>{dialog.close();dialog.remove();dialog=null;};
   open.onclick=()=>{let key=String(item.source_key||''),match=key.match(/(\d{4}-\d{2})(?:-\d{2})?$/),m=match?match[1]+'-01':null,ss=key.includes(':')?key.split(':')[0]:season();close();try{if(item.kind==='puantaj')openPuantaj(m,ss);else openGeneral(m,ss);}catch{}};
   ack.onclick=async()=>{ack.disabled=true;try{const w=await client.from('club_admin_notifications').update({read_at:new Date().toISOString()}).eq('id',item.id).is('read_at',null);if(w.error)throw w.error;close();setTimeout(()=>void check(),200);}catch{msg.textContent='Okundu bilgisi kaydedilemedi. Tekrar dene.';ack.disabled=false;}};
   dialog.showModal();
  }catch{}finally{busy=false;}
 }
 const onVisible=()=>{if(!document.hidden)void check();};
 document.addEventListener('visibilitychange',onVisible);setInterval(()=>void check(),30000);void check();return check;
}