const safeText=(node,value)=>{node.textContent=String(value??'');};
const logo=new URL('./güncel logo.jfif',import.meta.url).href;
function style(){
 if(document.getElementById('club-celebration-style'))return;
 const s=document.createElement('style');s.id='club-celebration-style';s.textContent=
 'dialog.celebration-dialog{width:min(480px,calc(100vw - 24px));max-height:90dvh;overflow:auto;box-sizing:border-box;border:1px solid #6babb5;border-radius:22px;padding:22px;background:#f5f9fd;color:#153655;box-shadow:0 20px 70px #071b35aa}'+
 'dialog.celebration-dialog::backdrop{background:#0a1935b8}'+
 '.celebration-dialog .celebration-logo{width:66px;height:66px;object-fit:contain;border-radius:50%;display:block;margin:0 auto 12px}'+
 '.celebration-dialog h2{font-size:22px!important;line-height:1.2;color:#123456!important;margin:8px 0 12px}'+
 '.celebration-dialog .celebration-card{text-align:center;border-top:5px solid #14a3a5;border-radius:14px;padding:15px 4px}'+
 '.celebration-dialog .celebration-body{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.6;color:#193c5d}'+
 '.celebration-dialog button{min-height:44px;border:0;border-radius:10px;padding:10px 14px;font-size:14px;font-weight:700;background:#136d78;color:white!important;cursor:pointer}'+
 '.celebration-dialog .secondary{background:#dce9f3;color:#163b5d!important}'+
 '.celebration-dialog .celebration-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}'+
 '.celebration-dialog label{display:block;font-weight:700;font-size:13px;margin:10px 0}'+
 '.celebration-dialog :is(input:not([type=checkbox]),textarea,select){box-sizing:border-box;width:100%;min-width:0;padding:10px;border:1px solid #91aabd;border-radius:9px;font:inherit;font-size:16px;background:#fff;color:#163653;margin-top:5px}'+
 '.celebration-dialog .celebration-people{max-height:210px;overflow:auto;border:1px solid #bed0df;border-radius:10px;padding:8px}'+
 '.celebration-dialog .celebration-people label{display:flex;align-items:center;gap:9px;font-weight:500;margin:0;padding:8px;border-bottom:1px solid #d4e0e9}'+
 '.celebration-dialog input[type=checkbox]{width:19px;height:19px;accent-color:#087c83;flex:none}'+
 '.celebration-dialog [role=status]{font-size:13px;overflow-wrap:anywhere}'+
 '.celebration-dialog .celebration-preview{border:1px solid #b5cbd9;border-radius:12px;padding:12px;margin:12px 0}'+
 '.celebration-dialog [hidden]{display:none!important}'+
 '@media(max-width:480px){dialog.celebration-dialog{padding:15px}.celebration-dialog .celebration-actions button{flex:1}}';
 s.textContent+=' .celebration-dialog .celebration-card h2{font-size:28px!important;font-weight:800;line-height:1.2}.celebration-dialog .celebration-body{font-size:19px!important;font-weight:600;line-height:1.45!important;margin:12px 0}.celebration-dialog .celebration-date{font-size:18px!important;font-weight:800;color:#fff!important;background:#08777e;padding:10px;border-radius:10px;overflow-wrap:anywhere}.celebration-dialog .celebration-logo{width:82px;height:82px}.celebration-dialog .celebration-ack{width:100%;font-size:16px!important}';
 document.head.appendChild(s);
}
function dialog(){
 style();const d=document.createElement('dialog');d.className='celebration-dialog';document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});return d;
}
function card(host,row){
 host.replaceChildren();const img=document.createElement('img');img.className='celebration-logo';img.src=logo;img.alt='MKSK logosu';
 const h=document.createElement('h2');safeText(h,row.title);host.append(img,h);
 const parts=String(row.body||'').split('\n\n');
 for(const part of parts){
  const p=document.createElement('p');
  p.className=/^(Doğum tarihi|Takıma giriş tarihi):/i.test(part)?'celebration-date':'celebration-body';
  safeText(p,part);host.append(p);
 }
}
export function installCelebrationDisplay({db,active}){
 let busy=false,stamp=0,waiting=false;
 async function check(force=false){
  if(!active()||!db()||busy||(!force&&Date.now()-stamp<30000))return;
  if(document.querySelector('dialog[open]')){if(!waiting){waiting=true;setTimeout(()=>{waiting=false;void check(true);},5000);}return;}
  busy=true;
  try{
   const r=await db().rpc('club_celebrations',{p_action:'pending'});if(r.error)throw r.error;
   stamp=Date.now();const rows=r.data||[];
   if(!rows.length||!active()||document.querySelector('dialog[open]'))return;
   const row=rows[rows.length-1],d=dialog();d.setAttribute('aria-label',row.title);
   d.innerHTML='<section class="celebration-card"></section><p role="status"></p><button type="button" class="celebration-ack">TEŞEKKÜRLER, OKUDUM</button>';
   card(d.querySelector('section'),row);
   d.addEventListener('cancel',e=>e.preventDefault());
   const button=d.querySelector('button'),status=d.querySelector('[role=status]');
   button.onclick=async()=>{
    button.disabled=true;status.textContent='Kaydediliyor…';
    try{const ack=await db().rpc('club_celebrations',{p_action:'ack',p_id:row.id});if(ack.error)throw ack.error;d.close();setTimeout(()=>void check(true),100);}
    catch(e){status.textContent='Onay kaydedilemedi. Tekrar dene.';button.disabled=false;}
   };
   d.showModal();
  }catch(e){console.warn('Kutlamalar alınamadı.',e.message);}
  finally{busy=false;}
 }
 setInterval(()=>void check(),60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check(true);});
 return check;
}
export function openCelebrationHistory({db}){
 const d=dialog();d.innerHTML='<header><h2>KUTLAMALARIM</h2></header><div class="celebration-history"></div><button type="button" class="secondary">KAPAT</button>';
 d.querySelector('button').onclick=()=>d.close();d.showModal();
 const host=d.querySelector('.celebration-history');host.textContent='Yükleniyor…';
 void (async()=>{try{const r=await db.rpc('club_celebrations',{p_action:'history'});if(r.error)throw r.error;host.replaceChildren();
  for(const row of r.data||[]){const box=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('p');safeText(summary,row.title+' · '+(row.acknowledged_at?'Okundu':'Onay bekliyor'));p.className='celebration-body';safeText(p,row.body);box.append(summary,p);host.append(box);}
  if(!host.children.length)host.textContent='Henüz kutlama yok.';
 }catch(e){host.textContent='Kutlamalar açılamadı.';}})();
}
export function openCelebrationComposer({db}){
 const d=dialog();d.style.width='min(620px,calc(100vw - 24px))';
 d.innerHTML='<header><h2>ÖZEL KUTLAMA GÖNDER</h2></header><p>Seçtiğin kişilerin ekranına düşer ve onlar Okudum diyene kadar kalır.</p>'+
 '<form><label>BAŞLIK<input name="title" maxlength="120" required placeholder="Örn. Tebrikler!"></label>'+
 '<label>YAZI<textarea name="body" rows="5" maxlength="4000" required placeholder="Sevgili {ad}, ..."></textarea></label>'+
 '<p>İsim için {ad}, kulüp adı için {kulup} yazabilirsin.</p>'+
 '<label>OYUNCU ARA<input name="search" type="search" placeholder="Ad soyad"></label>'+
 '<div class="celebration-actions"><button type="button" class="secondary select-all">TÜMÜNÜ SEÇ</button><button type="button" class="secondary clear-all">SEÇİMİ TEMİZLE</button></div>'+
 '<p class="selection-count" role="status"></p><div class="celebration-people">Yükleniyor…</div>'+
 '<div class="celebration-preview" hidden><strong>ÖNİZLEME</strong><div></div></div>'+
 '<div class="celebration-actions"><button type="button" class="secondary preview">ÖNİZLE</button><button type="submit" class="send">GÖNDER</button><button type="button" class="secondary close">KAPAT</button></div><p class="feedback" role="status"></p></form>';
 const form=d.querySelector('form'),list=d.querySelector('.celebration-people'),count=d.querySelector('.selection-count'),feedback=d.querySelector('.feedback'),preview=d.querySelector('.celebration-preview');
 let people=[],selected=new Set(),request=null,sending=false;
 const personalize=(value,name)=>value.replaceAll('{ad}',name).replaceAll('{kulup}','Mecidiye Karahisar Spor Kulübü');
 function draw(){
  list.replaceChildren();const q=form.elements.search.value.trim().toLocaleLowerCase('tr-TR');
  const rows=people.filter(p=>p.full_name.toLocaleLowerCase('tr-TR').includes(q));
  for(const p of rows){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=selected.has(p.id);
   check.onchange=()=>{if(check.checked)selected.add(p.id);else selected.delete(p.id);request=null;updateCount();preview.hidden=true;};
   label.append(check,document.createTextNode(p.full_name));list.append(label);}
  if(!rows.length)list.textContent='Sonuç yok.';updateCount();
 }
 function updateCount(){count.textContent=selected.size+' / '+people.length+' kişi seçildi';}
 form.elements.search.oninput=draw;
 form.elements.title.oninput=form.elements.body.oninput=()=>{request=null;preview.hidden=true;};
 d.querySelector('.select-all').onclick=()=>{selected=new Set(people.map(p=>p.id));request=null;preview.hidden=true;draw();};
 d.querySelector('.clear-all').onclick=()=>{selected.clear();request=null;preview.hidden=true;draw();};
 d.querySelector('.close').onclick=()=>{if(!sending)d.close();};
 d.addEventListener('cancel',e=>{if(sending)e.preventDefault();});
 d.querySelector('.preview').onclick=()=>{
  const person=people.find(p=>selected.has(p.id));if(!person){feedback.textContent='Önce en az bir kişi seç.';return;}
  if(!form.elements.title.value.trim()||!form.elements.body.value.trim()){feedback.textContent='Başlık ve yazı gir.';return;}
  const target=preview.querySelector('div');target.replaceChildren();const h=document.createElement('h3'),p=document.createElement('p');p.className='celebration-body';
  safeText(h,personalize(form.elements.title.value,person.full_name));safeText(p,personalize(form.elements.body.value,person.full_name));target.append(h,p);preview.hidden=false;feedback.textContent='';
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(sending||!form.reportValidity())return;
  if(!selected.size){feedback.textContent='En az bir kişi seç.';return;}
  if(!confirm(selected.size+' kişiye bu kutlama gönderilsin mi?'))return;
  sending=true;const button=d.querySelector('.send');button.disabled=true;feedback.textContent='Gönderiliyor…';
  request=request||crypto.randomUUID();
  try{const r=await db.rpc('club_send_celebration',{p_players:Array.from(selected),p_title:form.elements.title.value,p_body:form.elements.body.value,p_request:request});if(r.error)throw r.error;
   feedback.textContent='Gönderim tamamlandı. '+selected.size+' kişiye iletildi.';form.reset();selected.clear();request=null;preview.hidden=true;draw();
  }catch(error){feedback.textContent='Gönderim tamamlanamadı: '+error.message+' Tekrar deneyebilirsin.';}
  finally{sending=false;button.disabled=false;}
 };
 d.showModal();
 void (async()=>{try{const r=await db.rpc('club_celebration_recipients');if(r.error)throw r.error;people=r.data||[];draw();}catch(e){list.textContent='Oyuncular yüklenemedi: '+e.message;}})();
}
