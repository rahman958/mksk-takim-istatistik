const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?String(v).slice(0,10).split('-').reverse().join('.'):'—';
export async function mountClubRecords({db,host}){
 let data={records:[],candidates:[]},audit=[],editing=null,disposed=false;
 host.innerHTML='<section class="cr-center"><header><h3>🏆 Rekor yönetimi</h3><button type="button" data-add>+ Rekor ekle</button></header><p>Rekorlar sezon kapanınca silinmez. Yeni rekor önerilerini onaylayabilir, eski değişiklikleri inceleyebilirsin.</p><p role="status" data-status></p><div data-content></div><div data-form></div><details><summary>Rekor değişiklik geçmişi</summary><div data-audit></div></details></section>';
 const style=document.createElement('style');style.textContent='.cr-center{background:#e3eff4;border:1px solid #a3c0cd;border-radius:12px;padding:10px;margin:8px 0;overflow-wrap:anywhere}.cr-center header{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.cr-center .cr-card{background:#f8fbfd;border:1px solid #aac4ce;border-radius:9px;padding:9px;margin:7px 0}.cr-center .cr-value{font-size:18px;font-weight:800;color:#126779}.cr-center .cr-pending{background:#fff2d8;border-color:#d2ae64}.cr-center button{margin:3px 2px}.cr-center label{display:block}.cr-center textarea{resize:vertical}.cr-center [data-status]:empty{display:none}.cr-center details{padding:8px;background:#f3f8fa}.cr-center input,.cr-center textarea{max-width:100%}';host.append(style);
 const root=host.querySelector('.cr-center'),status=root.querySelector('[data-status]'),content=root.querySelector('[data-content]'),form=root.querySelector('[data-form]');
 function msg(t){status.textContent=t||'';}
 function render(){
  content.innerHTML=(data.candidates||[]).map(c=>'<article class="cr-card cr-pending"><strong>Rekor adayı · '+esc(c.value)+' maç</strong><p>'+esc(c.season)+' · '+date(c.end_date)+'</p><button data-approve="'+esc(c.id)+'">Onayla</button><button data-dismiss="'+esc(c.id)+'">Reddet</button></article>').join('')+
  (data.records||[]).map(r=>'<article class="cr-card"><small>'+esc(r.season)+'</small><h4>'+esc(r.title)+'</h4><div class="cr-value">'+esc(r.value)+' '+esc(r.unit)+'</div><p>'+esc(r.description)+'</p><button data-edit="'+esc(r.record_key)+'">Düzenle</button></article>').join('');
  root.querySelector('[data-audit]').innerHTML=audit.length?audit.map(a=>'<div class="cr-card"><strong>'+esc(a.new_value?.title)+'</strong><p>'+date(a.changed_at)+' · '+(a.previous_value?esc(a.previous_value.value)+' → ':'')+esc(a.new_value?.value)+' '+esc(a.new_value?.unit)+' · '+esc(a.new_value?.season)+'</p></div>').join(''):'<p>Değişiklik kaydı yok.</p>';
 }
 async function load(){
  const r=await db.rpc('club_record_review',{p_action:'list',p_data:{}});if(r.error)throw r.error;data=r.data||{};
  const a=await db.from('club_record_audit').select('*').order('changed_at',{ascending:false}).limit(100);if(a.error)throw a.error;audit=a.data||[];render();
 }
 function edit(key){
  editing=key||null;const r=data.records.find(x=>x.record_key===key)||{};
  form.innerHTML='<form class="cr-card"><h4>'+ (key?'Rekoru düzenle':'Yeni rekor')+'</h4><label>Rekor adı<input name="title" required maxlength="100" value="'+esc(r.title||'')+'"></label><label>Sezon<input name="season" required pattern="[0-9]{4}-[0-9]{4}" placeholder="2026-2027" value="'+esc(r.season||'')+'"></label><label>Değer<input name="value" type="number" min="0" max="999999" required value="'+esc(r.value??'')+'"></label><label>Birim<input name="unit" required maxlength="20" placeholder="maç, gol, asist" value="'+esc(r.unit||'')+'"></label><label>Açıklama<textarea name="description" rows="3" maxlength="2000">'+esc(r.description||'')+'</textarea></label><button type="submit">Kaydet</button><button type="button" data-cancel>Vazgeç</button></form>';
  form.scrollIntoView({block:'nearest'});form.querySelector('input').focus();
  form.querySelector('form').onsubmit=async e=>{e.preventDefault();const p=Object.fromEntries(new FormData(e.currentTarget));p.key=editing;await act('save',p);};
  form.querySelector('[data-cancel]').onclick=()=>{form.innerHTML='';editing=null;};
 }
 async function act(action,p){
  msg('İşleniyor…');try{const r=await db.rpc('club_record_review',{p_action:action,p_data:p});if(r.error)throw r.error;form.innerHTML='';editing=null;await load();msg('Kaydedildi.');}catch(e){msg(e.message||'İşlem yapılamadı.');}
 }
 root.querySelector('[data-add]').onclick=()=>edit(null);
 content.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.edit)edit(b.dataset.edit);else if(b.dataset.approve&&confirm('Bu rekor önerisi onaylansın mı?'))void act('approve',{id:b.dataset.approve});else if(b.dataset.dismiss&&confirm('Bu öneri reddedilsin mi?'))void act('dismiss',{id:b.dataset.dismiss});};
 try{await load();}catch(e){msg(e.message||'Rekorlar yüklenemedi.');}
}
