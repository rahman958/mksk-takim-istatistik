const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const fmt=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const dated=s=>String(s||'').slice(0,10).split('-').reverse().join('.')||'—';
const entries=g=>Array.isArray(g.player_entries)?g.player_entries:[];
const entry=(g,id)=>entries(g).find(p=>p.player_id===id);
const scored=g=>num(g.our_score)!==null&&num(g.opponent_score)!==null;
const won=g=>scored(g)&&num(g.our_score)>num(g.opponent_score);
const rate=(v,total)=>total?fmt(100*v/total)+'%':'—';
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const role=p=>{const v=String(p?.position||'').toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z]/g,'');if(['GK','KL','KALECI'].includes(v))return 'Kaleci';if(['STP','SGB','SLB','STOPER','SAVUNMA','DEF'].includes(v))return 'Savunma';if(['OS','DOS','OOS','MO','SGK','SLK','ORTASAHA','CM'].includes(v))return 'Orta saha';if(['F','ST','CF','SF','FORVET','SANTRFOR'].includes(v))return 'Hücum';return null;};
function tab(head,rows){return '<div class="scout-scroll"><table><thead><tr>'+head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function card(key,title,body){return '<details class="ra-card scout-card" data-scout-section="'+key+'"><summary>'+title+'</summary>'+body+'</details>';}
const options=(players)=>players.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+'</option>').join('');
function result(rows){const known=rows.filter(scored),w=known.filter(won).length,d=known.filter(g=>num(g.our_score)===num(g.opponent_score)).length;return [known.length,w,d,known.length-w-d,rate(w,known.length)];}
export function scoutingReports(games,players,opts={}){
 const all=opts.allPlayers||players, names=new Map(all.map(p=>[p.id,p.full_name])),ids=new Set(players.map(p=>p.id)),links=opts.goalLinks;
 const pairs=new Map();
 for(const g of games){const ps=[...new Set(entries(g).map(p=>p.player_id))].filter(id=>names.has(id)).sort();
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  const a=ps[i],b=ps[j];if(!ids.has(a)&&!ids.has(b))continue;
  const key=a+'|'+b,row=pairs.get(key)||{a,b,games:[]};row.games.push(g);pairs.set(key,row);
 }}
 const pairRows=[...pairs.values()].sort((a,b)=>b.games.length-a.games.length).map(p=>[names.get(p.a)+' + '+names.get(p.b),p.games.length,...result(p.games).slice(1)]);
 const chemistry=card('chemistry','OYUNCU UYUM HARİTASI', '<p>Aynı maçta oynayan ikililerin sonuçları. En az 3 ortak maç olanlar daha anlamlıdır. Sonuçlar tek başına uyum kanıtı değildir.</p>'+
 (pairRows.length?tab(['İkili','Ortak maç','G','B','M','Galibiyet'],pairRows):'<p>Ortak maç kaydı yok.</p>'));
 const lineup=card('alternatives','ALTERNATİF KADRO ADAYLARI','<p>Bir oyuncu seç. Aynı mevki grubundaki adayları kayıtlı maç puanlarına göre incele. Güncel sakatlık, ceza ve müsaitliği ayrıca kontrol et.</p><label>Değiştirilecek oyuncu<select data-scout-player="lineup">'+options(players)+'</select></label><div data-scout-output="lineup"></div>');
 const dep=card('dependency','KADROYA BAĞIMLILIK','<p>Oyuncu varken ve doğrulanmış yokluğunda takım sonuçlarını karşılaştır.</p><label>Oyuncu<select data-scout-player="dependency">'+options(players)+'</select></label><div data-scout-output="dependency"></div><p>Katılımı belirsiz maçlar dışarıda kalır. Az sayıdaki maçtan kesin sonuç çıkarılmaz.</p>');
 const linkRows=[];
 if(links)for(const g of games)for(const l of links[g.id]||[]){if(!ids.has(l.scorer_id)&&!ids.has(l.assist_id))continue;linkRows.push({g,l});}
 const sums=new Map();for(const {l} of linkRows){const k=l.scorer_id+'|'+l.assist_id;const a=sums.get(k)||{s:l.scorer_id,a:l.assist_id,n:0};a.n+=num(l.count)||0;sums.set(k,a);}
 const goal=card('goal_links','GOL KATKI ORTAKLIĞI','<p>Golü atan ve asisti yapan kişi maç bazında eşleştirilir. Yalnız doğrulanmış elle girilmiş eşleşmeler gösterilir.</p>'+
 (!links?'<p>Eşleşmeler yüklenemedi.</p>':sums.size?tab(['Golcü','Asistçi','Ortak gol'],[...sums.values()].sort((a,b)=>b.n-a.n).map(x=>[names.get(x.s)||'Eski oyuncu',names.get(x.a)||'Eski oyuncu',x.n])):'<p>Henüz gol–asist eşleşmesi kaydedilmedi. Toplam gol ve asist sayılarından eşleşme çıkarılamaz.</p>')+
 (opts.canEdit&&links&&games.length?'<button type="button" data-edit-links>GOL / ASİST EŞLEŞTİR</button>':''));
 const opponents=new Map();for(const g of games){const key=String(g.opponent||'').trim().toLocaleUpperCase('tr-TR');if(!key)continue;if(!opponents.has(key))opponents.set(key,[]);opponents.get(key).push(g);}
 const oppRows=[...opponents].map(([name,rs])=>{const valid=rs.filter(scored);return [name,rs.length,...result(rs).slice(1,4),valid.length===rs.length?rs.reduce((s,g)=>s+num(g.our_score),0)+'–'+rs.reduce((s,g)=>s+num(g.opponent_score),0):'Skor eksik'];});
 const opp=card('opponents','MAÇ ÖNCESİ RAKİP DOSYASI','<p>Kaydedilen rakip adına göre geçmiş sonuçlar ve oyuncu katkıları.</p>'+
 (oppRows.length?tab(['Rakip','Maç','G','B','M','Toplam skor'],oppRows):'<p>Rakip kaydı yok.</p>')+
 [...opponents].map(([name,rs])=>{const stats=players.map(p=>{const es=rs.map(g=>entry(g,p.id)).filter(Boolean);const sum=k=>es.length&&es.every(v=>num(v[k])!==null)?es.reduce((s,v)=>s+num(v[k]),0):null;return [p.full_name,es.length,sum('goals'),sum('assists'),mean(es.map(v=>num(v.points)).filter(v=>v!==null&&v>=0&&v<=10))];}).filter(r=>r[1]>0);return '<details><summary>'+esc(name)+' · oyuncu katkıları</summary>'+tab(['Oyuncu','Maç','Gol','Asist','Ort. puan'],stats.map(r=>[r[0],r[1],fmt(r[2]),fmt(r[3]),fmt(r[4])]))+'</details>';}).join(''));
 return chemistry+lineup+dep+(opts.specialGoalLinks?'':goal)+opp;
}
function updateSelection(root,games,players,all){
 const lineup=root.querySelector('[data-scout-player=lineup]'),dep=root.querySelector('[data-scout-player=dependency]');
 if(lineup){const p=players.find(x=>x.id===lineup.value),r=role(p);
 const rows=r?all.filter(x=>x.id!==p?.id&&role(x)===r).map(x=>{const ps=games.map(g=>entry(g,x.id)).filter(Boolean),points=ps.map(v=>num(v.points)).filter(v=>v!==null&&v>=0&&v<=10);return [x.full_name,ps.length,mean(points),points.length];}).sort((a,b)=>(b[2]??-1)-(a[2]??-1)||b[3]-a[3]):[];
 root.querySelector('[data-scout-output=lineup]').innerHTML=rows.length?tab(['Aday','Maç','Ort. puan','Puanlı maç'],rows.map(r=>[r[0],r[1],fmt(r[2]),r[3]])):'<p>Aynı mevki grubunda kayıtlı aday yok.</p>';
 }
 if(dep){const id=dep.value,withP=games.filter(g=>entry(g,id)),without=games.filter(g=>!entry(g,id)&&Array.isArray(g.match_roster)&&g.match_roster.includes(id));
 root.querySelector('[data-scout-output=dependency]').innerHTML=tab(['Durum','Skorlu maç','G','B','M','Galibiyet'],[['Oynadı',...result(withP)],['Doğrulanmış yok',...result(without)]])+'<p>'+Math.max(0,games.length-withP.length-without.length)+' maçta katılım belirsiz.</p>';
 }
}
export function openLinks(games,players,links,save){
 const dialog=document.createElement('dialog');dialog.className='scout-editor';dialog.innerHTML='<header><h2>GOL / ASİST EŞLEŞTİR</h2><button type="button" data-close>Kapat ×</button></header><p>Maçı seçip golcü ve asistçiyi eşleştir. Aynı ikilinin kaç gol ürettiğini yaz.</p><label>Maç<select data-match></select></label><div data-rows></div><button type="button" data-add>+ Eşleşme ekle</button><button type="button" data-save>Kaydet</button><p role="status"></p>';
 const select=dialog.querySelector('[data-match]'),rows=dialog.querySelector('[data-rows]'),status=dialog.querySelector('[role=status]');
 const sorted=games.slice().sort((a,b)=>String(b.match_date).localeCompare(String(a.match_date)));
 sorted.forEach(g=>select.add(new Option(dated(g.match_date)+' · '+g.opponent,g.id)));
 let current=select.value,dirty=false;
 function add(l={}){const g=sorted.find(x=>x.id===current),ids=new Set(entries(g||{}).map(p=>p.player_id));const row=document.createElement('div');row.className='scout-edit-row';row.innerHTML='<label>Golcü<select data-scorer>'+options(players.filter(p=>ids.has(p.id)))+'</select></label><label>Asistçi<select data-assist>'+options(players.filter(p=>ids.has(p.id)))+'</select></label><label>Adet<input data-count type="number" min="1" max="100" value="1"></label><button type="button" data-remove>Sil</button>';
 if(l.scorer_id)row.querySelector('[data-scorer]').value=l.scorer_id;if(l.assist_id)row.querySelector('[data-assist]').value=l.assist_id;row.querySelector('[data-count]').value=l.count||1;row.querySelector('[data-remove]').onclick=()=>{row.remove();dirty=true;};rows.append(row);}
 function fill(){rows.replaceChildren();for(const l of links?.[current]||[])add(l);dirty=false;}
 select.onchange=()=>{if(dirty&&!confirm('Kaydedilmemiş eşleşmeler bırakılsın mı?')){select.value=current;return;}current=select.value;fill();};
 rows.onchange=()=>{dirty=true;};dialog.querySelector('[data-add]').onclick=()=>{add();dirty=true;};
 dialog.querySelector('[data-close]').onclick=()=>{if(!dirty||confirm('Kaydedilmemiş eşleşmeler bırakılsın mı?'))dialog.close();};
 dialog.addEventListener('cancel',event=>{if(dirty&&!confirm('Kaydedilmemiş eşleşmeler bırakılsın mı?'))event.preventDefault();});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.querySelector('[data-save]').onclick=async()=>{
  const values=[...rows.children].map(row=>({scorer_id:row.querySelector('[data-scorer]').value,assist_id:row.querySelector('[data-assist]').value,count:Number(row.querySelector('[data-count]').value)}));
  if(!current||values.some(v=>!v.scorer_id||!v.assist_id||v.scorer_id===v.assist_id||!Number.isInteger(v.count)||v.count<1||v.count>100)){status.textContent='Farklı golcü ve asistçi ile geçerli adet seç.';return;}
  const b=dialog.querySelector('[data-save]');b.disabled=true;try{await save(current,values);dirty=false;dialog.close();}catch(error){status.textContent=error.message||'Eşleşmeler kaydedilemedi.';}finally{b.disabled=false;}
 };
 document.body.append(dialog);fill();dialog.showModal();
}
export function bindScouting(root,{games,players,allPlayers=players,goalLinks,save}){
 if(!document.getElementById('scout-styles')){const s=document.createElement('style');s.id='scout-styles';s.textContent='.scout-scroll{overflow:auto}.scout-scroll table{width:100%;border-collapse:collapse;font-size:13px}.scout-scroll td,.scout-scroll th{padding:8px;text-align:left;border-bottom:1px solid #c4d5e0;overflow-wrap:anywhere}.scout-card label,.scout-editor label{display:block;font-weight:700;margin:8px 0}.scout-card select,.scout-editor select,.scout-editor input{display:block;box-sizing:border-box;width:100%;max-width:100%;padding:10px;border:1px solid #9db9cc;border-radius:8px;background:white;color:#18364f;font:inherit}.scout-editor{width:min(95vw,540px);max-height:90dvh;overflow:auto;box-sizing:border-box;border:1px solid #95b7cd;border-radius:16px;padding:16px;background:#f0f7fc;color:#173957}.scout-editor header{display:flex;justify-content:space-between;align-items:center;gap:8px}.scout-edit-row{background:#e1eff3;border-radius:10px;padding:10px;margin:10px 0}.scout-editor button,.scout-card button{padding:10px 14px;border-radius:9px;background:#205876;color:white;border:0;margin:4px;font-weight:700}';document.head.append(s);}
 root.onchange=event=>{if(event.target.matches('[data-scout-player]'))updateSelection(root,games,players,allPlayers);};
 root.onclick=event=>{if(event.target.closest('[data-edit-links]')&&save)openLinks(games,allPlayers,goalLinks||{},save);};
 updateSelection(root,games,players,allPlayers);
}
