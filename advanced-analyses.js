const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const f=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:1});
const card=(title,body)=>'<details class="ra-card special-analysis" data-scout-section="special"><summary>'+title+'</summary>'+body+'</details>';
const rows=items=>'<div class="adv-rows">'+items.map(([label,value,sub])=>'<div class="adv-row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>').join('')+'</div>';
const metrics=[['goals','Gol'],['assists','Asist'],['matches','Maç'],['man_of_match','Maçın adamı']];
const groupNames=['Kaleci','Savunma','Orta saha','Hücum','Mevki belirsiz'];
function group(pos){
 const p=String(pos||'').toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'I').replace(/[^A-Z]/g,'');
 if(['GK','KL','KALECI','GOLKEEPER'].includes(p))return 0;
 if(['STP','STOPER','SGB','SLB','SAGB','SOLB','SAGBEK','SOLBEK','BEK','DEF','CB','RB','LB','SAVUNMA','DC','DR','DL'].includes(p))return 1;
 if(['OS','DOS','OOS','SGK','SLK','MO','CM','CDM','CAM','ORTASAHA','MID','RM','LM','RW','LW','KANAT'].includes(p))return 2;
 if(['F','ST','CF','SF','FORVET','SANTRFOR','HUCUM','FW','SS','FWD'].includes(p))return 3;
 return 4;
}
function gamesWithScore(games){return games.filter(g=>n(g.our_score)!=null&&n(g.opponent_score)!=null&&n(g.our_score)>=0&&n(g.opponent_score)>=0);}
function dateNumber(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s)))return null;const v=Date.parse(s+'T00:00:00Z');return Number.isFinite(v)?v:null;}
function stats(gs){const scores=gamesWithScore(gs),w=scores.filter(g=>+g.our_score>+g.opponent_score).length,d=scores.filter(g=>+g.our_score===+g.opponent_score).length;
 return [scores.length+' maç',scores.length?w+' G / '+d+' B / '+(scores.length-w-d)+' M · '+f(w*100/scores.length)+'% galibiyet · Gol ort. '+f(scores.reduce((a,g)=>a+Number(g.our_score),0)/scores.length):'Veri yok'];}
export function advancedAnalyses({players,games,overview,special}){
 const total=players.reduce((a,p)=>a+(n(p.season_stats?.goals)||0),0);
 const top=players.map(p=>[p.full_name,n(p.season_stats?.goals)||0]).filter(p=>p[1]>0).sort((a,b)=>b[1]-a[1]);
 const top3=top.slice(0,3).reduce((a,p)=>a+p[1],0);
 const dep=total?'<p>Oyunculara yazılmış '+f(total)+' gol içindeki paylar.</p>'+rows([
  ['En çok gol atan',top[0][0],f(top[0][1]*100/total)+'% · '+top[0][1]+' gol'],
  ['İlk 3 oyuncu',f(top3*100/total)+'%',top3+' gol'],
  ...top.map(([name,g])=>[name,f(g*100/total)+'%',g+' gol'])
 ]):'<p>Sezon gol kaydı bulunamadı.</p>';
 const scored=gamesWithScore(games),bins=[['1 farkla galibiyet',g=>+g.our_score-+g.opponent_score===1],['2 farkla galibiyet',g=>+g.our_score-+g.opponent_score===2],['3+ farkla galibiyet',g=>+g.our_score-+g.opponent_score>=3],['Beraberlik',g=>+g.our_score===+g.opponent_score],['1 farkla mağlubiyet',g=>+g.opponent_score-+g.our_score===1],['2+ farkla mağlubiyet',g=>+g.opponent_score-+g.our_score>=2]];
 const margin=scored.length?'<p>Skoru kayıtlı '+scored.length+' maç üzerinden.</p>'+rows(bins.map(([label,test])=>{const count=scored.filter(test).length;return[label,count+' maç',f(count*100/scored.length)+'%'];})):'<p>Skorlu maç kaydı yok.</p>';
 const ordered=games.map(g=>({g,t:dateNumber(g.match_date)})).filter(x=>x.t!=null).sort((a,b)=>a.t-b.t||String(a.g.created_at||a.g.id).localeCompare(String(b.g.created_at||b.g.id)));
 const intervals=ordered.slice(1).map((x,i)=>({g:x.g,days:(x.t-ordered[i].t)/86400000}));
 const frequency='<p>Bir önceki kayıtlı maça göre dinlenme aralığı. İlk maç karşılaştırmaya katılmaz.</p><label>Yoğun maç aralığı (gün) <input type="number" data-gap-days min="0" max="90" step="1" value="7"></label><div data-frequency-output></div>';
 const depth='<p>Aktif listedeki mevkiler. Hedefleri değiştirerek eksik ve fazla sayısını hesaplayabilirsin. Sakatlık ve izin durumları hesaba katılmaz.</p><p>Başlangıç hedefleri örnektir.</p><div class="adv-depth">'+groupNames.slice(0,4).map((label,i)=>'<div><strong>'+label+'</strong><label>Hedef <input type="number" min="0" max="99" step="1" data-depth-target="'+i+'" value="'+[1,3,3,1][i]+'"></label><small data-depth-result="'+i+'"></small></div>').join('')+'</div><div data-unknown-positions></div>';
 const cmp=special?.comparison,prev=cmp?.summary||{},cur=overview||{};
 const teamMetrics=[['Maç','matches'],['Galibiyet','wins'],['Beraberlik','draws'],['Mağlubiyet','losses'],['Atılan gol','goals'],['Yenilen gol','goals_conceded']];
 const currentVal=k=>n(k==='goals_conceded'?cur.conceded:cur[k]);
 const prevVal=k=>n(prev[k]);
 const rate=(v,m,mult=1)=>v!=null&&m!=null&&m>0?f(v*mult/m):'—';
 const team=cmp?.season?'<p>'+esc(cmp.season)+' → seçili sezon. Eksik değerler boş bırakılır.</p>'+rows([...teamMetrics.map(([label,k])=>[label,f(prevVal(k))+' → '+f(currentVal(k))]),['Galibiyet oranı',rate(prevVal('wins'),prevVal('matches'),100)+'% → '+rate(currentVal('wins'),currentVal('matches'),100)+'%'],['Maç başına gol',rate(prevVal('goals'),prevVal('matches'))+' → '+rate(currentVal('goals'),currentVal('matches'))]]):'<p>Önceki sezon kaydı bulunamadı.</p>';
 const previous=cmp?.players||[],byId=new Map(previous.filter(p=>p.id).map(p=>[p.id,p])),byName=new Map(previous.filter(p=>!p.id).map(p=>[String(p.name).trim().toLocaleUpperCase('tr-TR'),p]));
 const comparisons=players.map(p=>{const old=byId.get(p.id)||byName.get(String(p.full_name).trim().toLocaleUpperCase('tr-TR'));return old?[p,old]:null;}).filter(Boolean);
 const playerRows=comparisons.map(([p,old])=>[p.full_name,['matches','goals','assists'].map(k=>f(n(old[k]))+' → '+f(n(p.season_stats?.[k]))).join(' · '), 'Maç · Gol · Asist | Gol/maç '+rate(n(old.goals),n(old.matches))+' → '+rate(n(p.season_stats?.goals),n(p.season_stats?.matches))+' | Asist/maç '+rate(n(old.assists),n(old.matches))+' → '+rate(n(p.season_stats?.assists),n(p.season_stats?.matches))]);
 const seasonCompare=team+(playerRows.length?'<h4>Oyuncu karşılaştırması</h4>'+rows(playerRows):'<p>Eşleşen oyuncu sezon kaydı yok.</p>');
 return card('KADRO DERİNLİĞİ',depth)+card('GOL YÜKÜ VE BAĞIMLILIK',dep)+card('SKOR FARKI ANALİZİ',margin)+card('MAÇ SIKLIĞI ANALİZİ',frequency)+card('SEZONLAR ARASI GELİŞİM',seasonCompare);
}
export function bindAdvanced(root,{players,games,special}){
 const depth=root.querySelector('.adv-depth');
 if(depth){
  const counts=[0,0,0,0,0];players.forEach(p=>counts[group(p.position)]++);
  const update=()=>{depth.querySelectorAll('[data-depth-target]').forEach(input=>{const i=Number(input.dataset.depthTarget),target=n(input.value),out=depth.querySelector('[data-depth-result="'+i+'"]');
   if(target==null||!Number.isInteger(target)||target<0||target>99){out.textContent='Geçerli hedef gir';return;}
   const diff=counts[i]-target;out.textContent=counts[i]+' oyuncu · '+(diff===0?'Hedefte':diff>0?diff+' fazla':-diff+' eksik');
  });};depth.addEventListener('input',update);update();
  const unknown=root.querySelector('[data-unknown-positions]');if(unknown&&counts[4])unknown.textContent='Mevki belirsiz: '+counts[4]+' · '+players.filter(p=>group(p.position)===4).map(p=>p.full_name).join(', ');
 }
 const gap=root.querySelector('[data-gap-days]'),freq=root.querySelector('[data-frequency-output]');
 if(gap&&freq){
  const ordered=games.map(g=>({g,t:dateNumber(g.match_date)})).filter(x=>x.t!=null).sort((a,b)=>a.t-b.t||String(a.g.created_at||a.g.id).localeCompare(String(b.g.created_at||b.g.id)));
  const intervals=ordered.slice(1).map((x,i)=>({g:x.g,days:(x.t-ordered[i].t)/86400000}));
  const update=()=>{const limit=n(gap.value);if(limit==null||limit<0||limit>90||!Number.isInteger(limit)){freq.textContent='0–90 arasında gün gir.';return;}
   freq.innerHTML=intervals.length?rows([['Yoğun aralık',...stats(intervals.filter(x=>x.days<=limit).map(x=>x.g))],['Uzun aralık',...stats(intervals.filter(x=>x.days>limit).map(x=>x.g))]])+'<details><summary>Maç aralıkları</summary>'+rows(intervals.map(x=>[x.g.opponent||'Rakip belirtilmedi',x.days+' gün',String(x.g.match_date).split('-').reverse().join('.')]))+'</details>':'<p>En az iki tarihli maç gerekli.</p>';
  };gap.addEventListener('input',update);update();
 }
 const tracker=root.querySelector('[data-record-tracker]');
 if(tracker&&special?.records?.length){
  tracker.innerHTML='<label>Oyuncu bazında rekor takibi <select data-record-metric>'+metrics.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select></label><div data-record-output></div>';
  const select=tracker.querySelector('select'),out=tracker.querySelector('[data-record-output]');
  const draw=()=>{const key=select.value,record=special.records.find(r=>r.metric===key),best=n(record?.value);
   if(best==null){out.textContent='Bu alanda geçmiş rekor kaydı yok.';return;}
   const values=players.map(p=>[p.full_name,n(p.season_stats?.[key])]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
   out.innerHTML='<p>Rekor: '+esc(record.name)+' · '+esc(record.season)+' · '+f(best)+'</p>'+rows(values.map(([name,value])=>[name,f(value),value>best?'Rekor geçildi':value===best?'Rekor eşitlendi':f(best-value+1)+' daha gerekli']));
  };select.onchange=draw;draw();
 }
 const s=document.createElement('style');if(!document.getElementById('advanced-report-style')){
  s.id='advanced-report-style';s.textContent='.monthly-report .special-analysis{min-width:0;max-width:100%;box-sizing:border-box}.monthly-report .special-analysis>summary{font-size:14px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere;padding:9px 11px!important}.monthly-report .special-analysis p,.monthly-report .special-analysis label,.monthly-report .special-analysis small{font-size:12px!important;line-height:1.45!important;overflow-wrap:anywhere}.adv-rows{display:grid;gap:5px;margin:8px 0}.adv-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:center;background:#edf5f8;border:1px solid #c4d7e1;border-radius:8px;padding:7px 9px;font-size:12px;min-width:0}.adv-row span,.adv-row strong,.adv-row small{overflow-wrap:anywhere;min-width:0}.adv-row strong{font-size:12px!important;text-align:right}.adv-row small{grid-column:1/-1;color:#405d70}.adv-depth{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.adv-depth>div{background:#edf5f8;border-radius:8px;padding:8px;min-width:0;font-size:12px}.adv-depth label{display:flex;align-items:center;gap:4px;flex-wrap:wrap}.monthly-report .special-analysis input,.monthly-report .special-analysis select{box-sizing:border-box;max-width:100%;font-size:13px!important;padding:6px!important}.monthly-report .special-analysis input{width:70px!important}.monthly-report .special-analysis h4{font-size:14px!important}@media(max-width:380px){.adv-depth{grid-template-columns:1fr}.adv-row{grid-template-columns:minmax(0,1fr) minmax(0,auto)}}';document.head.append(s);
 }
}