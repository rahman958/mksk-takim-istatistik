import {advancedAnalyses,bindAdvanced} from './advanced-analyses.js?v=20261226-advanced-1';
import {openLinks} from './scouting-reports.js?v=20261226-special-1';
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const fmt=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:1});
const metrics=[['goals','Gol'],['assists','Asist'],['matches','Maç'],['man_of_match','Maçın adamı']];
const card=(title,body)=>'<details class="ra-card special-analysis" data-scout-section="special"><summary>'+title+'</summary>'+body+'</details>';
const table=(head,rows)=>'<div class="special-table"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((x,i)=>'<td data-label="'+esc(head[i])+'">'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
export function specialAnalyses({season,players,games,goalLinks,special,overview}){
 const matches=num(special?.team_matches),records=special?.records||[];
 const projection=matches>0?'<p>Şu anki takım maç hızına göre yaklaşık hesap. Oyuncuların sonraki maçlarda aynı katkı hızını sürdüreceği varsayılır.</p><label>Hedef toplam takım maçı <input type="number" data-special-target min="'+matches+'" max="999" step="1" value="'+(matches+5)+'"></label><div data-special-projection></div>':'<p>Sezon maç sayısı bulunamadı. Tahmin için takım maç sayısı gerekli.</p>';
 const recordRows=metrics.map(([key,label])=>{
   const prior=records.filter(r=>r.metric===key),current=players.map(p=>({name:p.full_name,value:num(p.season_stats?.[key])})).filter(p=>p.value!=null&&p.value>0).sort((a,b)=>b.value-a.value);
   const best=prior.length?num(prior[0].value):null,lead=current[0]?.value??0,leaders=current.filter(p=>p.value===lead).map(p=>p.name).join(' · ');
   return [label,leaders?leaders+' · '+fmt(lead):'Henüz katkı yok',best==null?'Geçmiş rekor yok':prior.map(r=>r.name+' ('+r.season+')').join(' · ')+' · '+fmt(best),best==null?'—':lead>best?'Geçildi':lead===best?'Eşitlendi · 1 daha gerekli':fmt(best-lead+1)+' daha gerekli'];
 });
 const names=new Map(players.map(p=>[p.id,p.full_name])),pairs=new Map();
 if(goalLinks)for(const g of games)for(const l of goalLinks[g.id]||[]){
  const count=num(l.count);if(!l.scorer_id||!l.assist_id||count==null||count<=0)continue;
  const key=l.scorer_id+'|'+l.assist_id,row=pairs.get(key)||{s:l.scorer_id,a:l.assist_id,n:0};row.n+=count;pairs.set(key,row);
 }
 const rows=[...pairs.values()].sort((a,b)=>b.n-a.n).map(p=>[names.get(p.s)||'Oyuncu kaydı yok',names.get(p.a)||'Oyuncu kaydı yok',fmt(p.n)]);
 return card('SEZON SONU TAHMİNİ',projection)+
 card('REKORA KALAN','<p>'+esc(season)+' · Önceki sezonların kayıtlı oyuncu istatistikleri ve yayımlanmış sezon ödülleri karşılaştırılır. Son sütun rekoru geçmek için gereken sayıdır.</p>'+(special?table(['Alan','Bu sezon lideri','Geçmiş rekor','Durum'],recordRows):'<p>Geçmiş rekor verisi yüklenemedi.</p>')+'<div data-record-tracker></div>')+
 card('GOL–ASİST BAĞLANTI HARİTASI','<p>Golcü ve asistçi eşleşmeleri yalnız kaydedilmiş maç bağlantılarından hesaplanır.</p>'+(!goalLinks?'<p>Eşleşmeler yüklenemedi.</p>':rows.length?table(['Golcü','Asistçi','Ortak gol'],rows):'<p>Henüz eşleşme kaydedilmedi.</p>')+'<div data-special-link-button></div>')+advancedAnalyses({players,games,overview,special});
}
export function bindSpecial(root,{players,games,goalLinks,canEdit,save,special}){
 bindAdvanced(root,{players,games,special});
 const target=root.querySelector('[data-special-target]'),out=root.querySelector('[data-special-projection]'),matches=num(special?.team_matches);
 if(target&&out&&matches>0){
  function draw(){
   const total=num(target.value);
   if(total==null||!Number.isInteger(total)||total<matches||total>999){out.textContent='Hedef, oynanan maç sayısından küçük olamaz.';return;}
   const rows=players.map(p=>({name:p.full_name,g:num(p.season_stats?.goals),a:num(p.season_stats?.assists),m:num(p.season_stats?.matches)}))
    .filter(p=>(p.g||0)+(p.a||0)>0).sort((a,b)=>(b.g||0)+(b.a||0)-(a.g||0)-(a.a||0))
    .map(p=>[p.name,...[p.m,p.g,p.a].map(v=>v==null?'—':fmt(v/matches*total))]);
   out.innerHTML='<p>Oynanan takım maçı '+fmt(matches)+' · Hedef '+fmt(total)+' · Yaklaşık oyuncu toplamları</p>'+(rows.length?table(['Oyuncu','Maç','Gol','Asist'],rows):'<p>Oyuncu verisi yok.</p>');
  }
  target.addEventListener('input',draw);draw();
 }
 const host=root.querySelector('[data-special-link-button]');
 if(host&&canEdit&&goalLinks&&games.length&&save){
  const b=document.createElement('button');b.type='button';b.textContent='MAÇTA GOL / ASİST EŞLEŞTİR';b.onclick=()=>openLinks(games,players,goalLinks,save);host.append(b);
 }
 if(!document.getElementById('special-analysis-style')){
  const s=document.createElement('style');s.id='special-analysis-style';s.textContent='.special-analysis{border-left:4px solid #17848c!important}.special-analysis label{display:block;margin:10px 0;font-weight:700}.special-analysis input{width:100px;max-width:100%;padding:8px;border:1px solid #86a7ba;border-radius:7px}.special-table{overflow-x:auto}.special-table table{border-collapse:collapse;width:100%;font-size:13px}.special-table th,.special-table td{padding:7px;text-align:left;border-bottom:1px solid #bdcdd9;overflow-wrap:anywhere}.special-analysis button{background:#205876;color:white;border:0;padding:10px;border-radius:8px;margin:8px 0;font-weight:700}@media(max-width:520px){.special-analysis .special-table table,.special-analysis .special-table tbody,.special-analysis .special-table tr,.special-analysis .special-table td{display:block;width:auto}.special-analysis .special-table thead{display:none}.special-analysis .special-table tr{border:1px solid #c4d7e1;border-radius:8px;margin:6px 0;padding:5px}.special-analysis .special-table td{display:grid;grid-template-columns:minmax(70px,38%) minmax(0,1fr);gap:5px;font-size:12px;padding:4px;overflow-wrap:anywhere}.special-analysis .special-table td:before{content:attr(data-label);font-weight:700;color:#405d70}}';document.head.append(s);
 }
}