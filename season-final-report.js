import {installReportSharing} from './report-sharing.js?v=20261228-share-permission-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const month=v=>/^\d{4}-\d{2}$/.test(v||'')?new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'-01T12:00:00Z')):v;
const keeper=p=>['GK','KL','KALE','KALECI'].includes(String(p.position||'').toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'I').replace(/[^A-Z]/g,''));
const value=(label,v)=>'<div class="sf-metric"><b>'+esc(fmt(v))+'</b><span>'+esc(label)+'</span></div>';
const card=(title,body)=>'<section class="sf-card"><h3>'+esc(title)+'</h3>'+body+'</section>';
const line=(title,text)=>'<article class="sf-line"><h4>'+esc(title)+'</h4><p>'+esc(text)+'</p></article>';
const empty=t=>'<p class="sf-muted">'+esc(t)+'</p>';
const playerLine=p=>line(p.name||'Oyuncu',fmt(p.matches)+' maç · '+fmt(p.goals)+' gol · '+fmt(p.assists)+' asist · '+fmt(p.man_of_match)+' maçın adamı · Puan ort. '+fmt(p.average_rating)+' / 10 · Başarı '+fmt(p.success_rate)+'%');
function leaders(players,key,title){
 const list=players.filter(p=>num(p[key])!==null&&num(p[key])>0).sort((a,b)=>Number(b[key])-Number(a[key])||String(a.name).localeCompare(String(b.name),'tr'));
 return card(title,list.length?list.slice(0,5).map((p,i)=>line((i+1)+'. '+p.name,fmt(p[key]))).join(''):empty('Bu alanda kayıt yok.'));
}
function sections(r){
 const team=r.team||{},players=r.players||[],months=r.months||[],st=r.streaks||{},prev=r.previous;
 const quality=team.scored_cards<team.matches?empty('Skorlu maç kartı '+fmt(team.scored_cards)+' / '+fmt(team.matches)+'. Eksik tarihli kayıtlar nedeniyle bazı gol ve seri değerleri hesaplanamayabilir. Seri yalnız kayıtlı maçları kapsar.'):'';
 const summary=card('Takım özeti','<div class="sf-metrics">'+value('Maç',team.matches)+value('Galibiyet',team.wins)+value('Beraberlik',team.draws)+value('Mağlubiyet',team.losses)+value('Atılan gol',team.goals_for)+value('Yenilen gol',team.goals_against)+'</div><p>Galibiyet oranı · '+esc(team.matches?fmt(100*Number(team.wins||0)/team.matches)+'%':'—')+'</p>'+quality)+
 card('Seriler','<p>En uzun galibiyet serisi · '+esc(fmt(st.wins))+' maç</p><p>En uzun yenilmeme serisi · '+esc(fmt(st.unbeaten))+' maç</p><p>En uzun mağlubiyet serisi · '+esc(fmt(st.losses))+' maç</p>')+
 leaders(players,'goals','Gol krallığı')+leaders(players,'assists','Asist krallığı')+leaders(players,'man_of_match','Maçın adamı liderleri');
 const ps=card('Oyuncu sezon karneleri',players.length?players.slice().sort((a,b)=>(Number(b.matches)||0)-(Number(a.matches)||0)||(Number(b.goals)||0)-(Number(a.goals)||0)).map(playerLine).join(''):empty('Oyuncu kaydı yok.'));
 const keep=players.filter(keeper);
 const ks=card('Kaleci raporu',keep.length?keep.map(p=>line(p.name,fmt(p.matches)+' maç · '+fmt(p.goals_conceded)+' yenilen gol · '+(num(p.keeper_records)>0?fmt(p.clean_sheets)+' gol yemeden maç ('+fmt(p.keeper_records)+' kayıt)':'Gol yememe verisi yok')+' · Puan ort. '+fmt(p.average_rating))).join(''):empty('Kaleci kaydı yok.'));
 const ms=card('Ay ay karşılaştırma',months.length?months.map((m,i)=>{
  const prior=months[i-1],delta=(a,b)=>a==null||b==null?'—':(a-b>0?'+':'')+fmt(a-b);
  return line(month(m.month),fmt(m.matches)+' maç · '+fmt(m.wins)+' G / '+fmt(m.draws)+' B / '+fmt(m.losses)+' M · Gol '+fmt(m.goals)+' / '+fmt(m.against)+(prior?' · Önceki kayıtlı aya göre gol farkı '+delta(m.goals,prior.goals):''));
 }).join(''):empty('Tarihli maç kartı bulunamadı.'))+
 card('Oyuncuların aylık katkıları',months.length?months.map(m=>'<h4>'+esc(month(m.month))+'</h4>'+(m.players||[]).map(p=>{
  const person=players.find(x=>x.id===p.id);return line(person?.name||'Oyuncu',fmt(p.goals)+' gol · '+fmt(p.assists)+' asist · Puan ort. '+fmt(p.average_rating));
 }).join('')).join(''):empty('Aylık oyuncu kaydı yok.'));
 const awards=card('Yayımlanmış sezon ödülleri',(r.awards||[]).length?r.awards.map(a=>line(a.category,a.winner_name+(a.value==null?'':' · '+fmt(a.value)+' '+(a.unit||'')))).join(''):empty('Bu sezon için yayımlanmış ödül kaydı yok.'))+
 card('Kulüp rekorları',(r.club_records||[]).length?r.club_records.map(a=>line(a.title,fmt(a.value)+' '+a.unit+' · '+a.season)).join(''):empty('Bu sezon için kapanış rekor görüntüsü bulunmuyor.'));
 const comparison=card('Önceki sezonla karşılaştırma',prev?'<p>'+esc(prev.season)+' → '+esc(r.season)+'</p>'+line('Maç',fmt(prev.matches)+' → '+fmt(team.matches))+
 line('Oyuncu gol toplamı',fmt(prev.goals)+' → '+fmt(players.some(p=>p.goals!=null)?players.reduce((a,p)=>a+(num(p.goals)||0),0):null))+
 line('Asist toplamı',fmt(prev.assists)+' → '+fmt(players.some(p=>p.assists!=null)?players.reduce((a,p)=>a+(num(p.assists)||0),0):null)):empty('Önceki sezon arşivi yok.'));
 return {summary,players:ps,keepers:ks,months:ms,awards,comparison};
}
export async function openSeasonFinalReport(db,initialSeason=null){
 const d=document.createElement('dialog');d.className='sf-dialog';
 const style=document.createElement('style');style.textContent='.sf-dialog{width:min(760px,calc(100vw - 18px));max-width:calc(100vw - 18px);max-height:91dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border:1px solid #8cabbc;border-radius:16px;background:#eff5f9;color:#163b58;padding:14px}.sf-dialog::backdrop{background:#14304b99}.sf-dialog *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}.sf-dialog header{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#163b60;color:#fff;padding:11px;border-radius:10px}.sf-dialog h2,.sf-dialog h3,.sf-dialog h4{margin:4px 0;font-size:16px;line-height:1.35}.sf-dialog h4{font-size:14px}.sf-dialog p,.sf-dialog label{font-size:13px;line-height:1.5}.sf-dialog button,.sf-dialog select{font:inherit;font-size:14px;min-height:38px;border:1px solid #86a7ba;border-radius:8px;padding:8px;background:#205575;color:white;-webkit-text-fill-color:white;white-space:normal}.sf-dialog select{width:100%;background:white;color:#163b58;-webkit-text-fill-color:#163b58;margin:4px 0 8px}.sf-card,.sf-line{border:1px solid #bfd2dc;border-radius:9px;padding:9px;margin:8px 0;background:#fff}.sf-card>h3{color:#116975}.sf-line{background:#edf5f8;margin:5px 0;padding:7px}.sf-line p{margin:2px 0}.sf-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(85px,100%),1fr));gap:6px}.sf-metric{padding:8px 4px;text-align:center;background:#e0eef4;border-radius:8px}.sf-metric b,.sf-metric span{display:block}.sf-metric b{font-size:19px}.sf-metric span{font-size:11px}.sf-muted{color:#536b7d}.sf-dialog [data-share-controls] button{margin:3px}.sf-dialog .ra-export-pages img{max-width:100%}';
 d.innerHTML='<header><h2>Sezon sonu genel raporu</h2><button type="button" data-close>Kapat ×</button></header><div data-controls></div><p role="status" data-status>Yükleniyor…</p><div data-zone></div>';
 d.prepend(style);document.body.append(d);d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 const controls=d.querySelector('[data-controls]'),status=d.querySelector('[data-status]'),zone=d.querySelector('[data-zone]');let sharing=null,request=0,chosen=initialSeason;
 async function load(season){
  const id=++request;status.textContent='Yükleniyor…';try{
   const result=await db.rpc('club_read_season_final_report',{p_season:season||null});if(result.error)throw result.error;if(id!==request||!d.isConnected)return;
   const data=result.data||{},r=data.report;chosen=r?.season||null;sharing?.destroy();zone.replaceChildren();controls.replaceChildren();
   if(!r){status.textContent='Henüz kapanmış sezon yok.';return;}
   controls.innerHTML='<label>Sezon<select data-season>'+data.seasons.map(s=>'<option value="'+esc(s)+'" '+(s===chosen?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label><label>Göster / paylaş<select data-section><option value="all">Tüm rapor</option><option value="summary">Takım ve liderler</option><option value="players">Oyuncular</option><option value="keepers">Kaleciler</option><option value="months">Ay karşılaştırması</option><option value="awards">Ödüller ve rekorlar</option><option value="comparison">Sezon karşılaştırması</option></select></label>';
   controls.querySelector('[data-season]').onchange=e=>void load(e.target.value);
   const select=controls.querySelector('[data-section]'),parts=sections(r);
   function draw(){
    sharing?.destroy();zone.replaceChildren();
    const content=document.createElement('div');content.innerHTML='<h2>'+esc(r.season)+' · Sezon sonu</h2>'+ (select.value==='all'?Object.values(parts).join(''):parts[select.value]);zone.append(content);
    sharing=installReportSharing(zone,{content,title:()=> 'SEZON SONU RAPORU',subtitle:()=>r.season,status});
   }
   select.onchange=draw;draw();status.textContent=data.snapshot?'Sezon kapanışında kaydedilen rapor.':'Mevcut arşiv kayıtlarından oluşturuldu. Eksik geçmiş veriler gösterilmeyebilir.';
  }catch(e){status.textContent=e.message||'Rapor yüklenemedi.';}
 }
 d.addEventListener('close',()=>{request++;sharing?.destroy();},{once:true});await load(chosen);
}
