const n=v=>v==null||v===''||typeof v==='boolean'||!Number.isFinite(Number(v))?null:Number(v);
const f=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const e=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const valid=(g,k)=>{const v=n(g[k]);return v!==null&&v>=0&&(k!=='points'||v<=10)?v:null;};
const award=g=>g.man_of_match===true?1:g.man_of_match===false?0:valid(g,'man_of_match');
const played=rows=>rows.filter(g=>g.status==='OYNADI');
const mean=(rows,key)=>avg(rows.map(g=>valid(g,key)).filter(v=>v!==null));
const completeMean=(rows,key)=>rows.length&&rows.every(g=>valid(g,key)!==null)?mean(rows,key):null;
const norm=s=>String(s||'').toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'I').replace(/[^A-Z]/g,'');
function role(position,keeper){
 const p=norm(position);
 if(keeper||['GK','KL','KALECI'].includes(p))return 'keeper';
 if(['STP','SGB','SLB','DEF','SAVUNMA','STOPER','SAGBEK','SOLBEK'].includes(p))return 'defense';
 if(['F','ST','SF','FORVET','SANTRFOR','CF'].includes(p))return 'forward';
 if(['OS','MO','CM','OOS','DOS','SGK','SLK','ORTASAHA','ORTA','MID','ONUMIYSA','ORTASAHА'].includes(p))return 'mid';
 return 'unknown';
}
const profiles={
 keeper:{label:'Kaleci',metrics:[['Yenilen gol / maç','goals_conceded'],['Maç puanı','points'],['Maçın adamı oranı','award']]},
 defense:{label:'Savunma',metrics:[['Maç puanı','points'],['Asist / maç','assists'],['Maçın adamı oranı','award']]},
 mid:{label:'Orta saha',metrics:[['Maç puanı','points'],['Asist / maç','assists'],['Gol / maç','goals']]},
 forward:{label:'Hücum',metrics:[['Gol / maç','goals'],['Asist / maç','assists'],['Maç puanı','points']]},
 unknown:{label:'Mevki belirtilmedi',metrics:[['Maç puanı','points'],['Gol / maç','goals'],['Asist / maç','assists']]}
};
function metric(rows,key){return key==='award'?avg(rows.map(award).filter(v=>v!==null).map(v=>v*100)):mean(rows,key);}
function detail(title,html){return '<details class="ra-card performance-detail"><summary>'+e(title)+'</summary>'+html+'</details>';}
function grid(items){return '<div class="performance-metrics">'+items.map(([label,value])=>'<div><small>'+e(label)+'</small><strong>'+e(value)+'</strong></div>').join('')+'</div>';}
function date(s){return /^\d{4}-\d{2}-\d{2}/.test(s||'')?s.slice(0,10).split('-').reverse().join('.'): '—';}
function month(s){return /^\d{4}-\d{2}$/.test(s||'')?new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s+'-01T00:00:00Z')):'—';}
function effect(rows,r){
 if(rows.length<3||r==='unknown')return null;
 const rating=completeMean(rows,'points'),awards=rows.map(award);
 if(rating===null||awards.some(v=>v===null))return null;
 const a=avg(awards),clip=v=>Math.max(0,Math.min(1,v));
 let components;
 if(r==='keeper'){
  const conceded=completeMean(rows,'goals_conceded');if(conceded===null)return null;
  components=[['Maç puanı',60,clip(rating/10)],['Yenilen gol',30,1/(1+conceded/2)],['Maçın adamı',10,clip(a)]];
 }else{
  const g=completeMean(rows,'goals'),ass=completeMean(rows,'assists');if(g===null||ass===null)return null;
  const weights=r==='forward'?[50,25,15,10,1,1]:r==='mid'?[50,15,25,10,1,1]:[60,10,20,10,1,1];
  components=[['Maç puanı',weights[0],clip(rating/10)],['Gol',weights[1],clip(g/weights[4])],['Asist',weights[2],clip(ass/weights[5])],['Maçın adamı',weights[3],clip(a)]];
 }
 return {score:Math.round(components.reduce((s,c)=>s+c[1]*c[2],0)),components};
}
function development(rows,previous,period){
 const groups=new Map();
 for(const g of rows){const key=String(g.match_date||'').slice(0,7);if(/^\d{4}-\d{2}$/.test(key)){if(!groups.has(key))groups.set(key,[]);groups.get(key).push(g);}}
 let periods=[...groups].sort((a,b)=>a[0].localeCompare(b[0]));
 if(period&&previous.length)periods=[['Önceki ay',previous],[month(period),rows]];
 else periods=periods.map(([k,v])=>[month(k),v]);
 if(!periods.length)return '<p>Kayıtlı maç bulunmuyor.</p>';
 return '<div class="performance-periods">'+periods.map(([label,rs])=>{
  const p=played(rs),points=mean(p,'points'),known=p.filter(g=>valid(g,'points')!==null).length;
  const sum=k=>{const vals=p.map(g=>valid(g,k)).filter(v=>v!==null);return vals.length===p.length&&p.length?vals.reduce((a,b)=>a+b,0):null;};
  return '<div><b>'+e(label)+'</b><p>'+p.length+' oynanan maç · '+f(sum('goals'))+' gol · '+f(sum('assists'))+' asist</p><small>Ortalama '+f(points)+' / 10 · '+known+' puanlı maç</small></div>';
 }).join('')+'</div><p>Yalnız tarihli maç kartları kullanılır. Eksik değerler çizgi ile gösterilir.</p>';
}
export function performanceCards(games,previous,player={},period=null){
 if(typeof document!=='undefined'&&!document.getElementById('performance-card-styles')){const style=document.createElement('style');style.id='performance-card-styles';style.textContent='.ra-performance-report{min-width:0;overflow-wrap:anywhere}.monthly-report .performance-detail{padding:14px!important}.performance-detail summary{cursor:pointer;font-weight:800;line-height:1.4;color:#173f62}.performance-detail[open] summary{margin-bottom:12px}.performance-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));gap:8px}.performance-metrics>div,.performance-periods>div{background:#e3f2f4;border:1px solid #afcbd5;border-radius:10px;padding:10px;min-width:0}.performance-metrics small,.performance-metrics strong{display:block}.performance-metrics strong{font-size:20px;color:#146d70}.performance-periods{display:grid;gap:8px}.performance-detail ul{padding-left:20px}.performance-detail li{margin:5px 0}';document.head.append(style);}
 const rows=played(games),r=role(player.position,player.keeper),profile=profiles[r],fx=effect(rows,r);
 const position=detail('MEVKİME GÖRE DEĞERLENDİRME','<p>Mevki · <b>'+e(profile.label)+'</b></p>'+grid(profile.metrics.map(([label,key])=>[label,f(metric(rows,key))+(key==='award'&&metric(rows,key)!==null?'%':'')]))+'<p>Mevkiye uygun göstergeler kendi maç kayıtlarından hesaplanır.</p>');
 const impact=detail('ETKİ PUANIM',fx?grid([['Etki endeksi',fx.score+' / 100']])+'<ul>'+fx.components.map(([label,weight,value])=>'<li>'+e(label)+' · '+f(weight*value)+' / '+weight+'</li>').join('')+'</ul><p>Maç puanı ve mevkiye göre gol, asist, ödül veya yenilen golün ağırlıklı endeksidir. Resmî maç puanını değiştirmez. Gol ve asist için maç başına 1 hedefi üst sınırdır. Kalecide yenilen gol azaldıkça katkı artar.</p>':'<p>Hesap için mevki ve en az 3 maçın gerekli puan, katkı ve ödül verileri gerekir. Eksik kayıt sıfır sayılmaz.</p>');
 const critical=rows.filter(g=>valid(g,'our_score')!==null&&valid(g,'opponent_score')!==null&&Math.abs(valid(g,'our_score')-valid(g,'opponent_score'))<=2);
 const crit=detail('KRİTİK MAÇ PERFORMANSIM','<p>Skor farkı en fazla 2 olan maçlar. Bu ölçüt maçın önemini tek başına göstermez.</p>'+grid([['Yakın skorlu maç',critical.length],['Ortalama puan',f(mean(critical,'points'))],['Gol / maç',f(mean(critical,'goals'))],['Asist / maç',f(mean(critical,'assists'))]])+
 (critical.length?'<ul>'+critical.map(g=>'<li>'+e(date(g.match_date))+' · '+e(g.opponent)+' · '+f(n(g.our_score))+'–'+f(n(g.opponent_score))+' · '+f(valid(g,'points'))+' puan</li>').join('')+'</ul>':'<p>Bu dönemde uygun skor kaydı yok.</p>'));
 const dev=detail('GELİŞİM KARNEM',development(games,previous,period));
 let notes=[];
 const rating=mean(rows,'points'),goals=completeMean(rows,'goals'),assists=completeMean(rows,'assists');
 if(rows.length)notes.push('Bu dönemde '+rows.length+' kayıtlı maçta oynadın.');
 if(rating!==null)notes.push('Puan girilen maçlardaki ortalaman '+f(rating)+' / 10.');
 if(goals!==null&&assists!==null)notes.push('Maç başına '+f(goals)+' gol ve '+f(assists)+' asist katkın var.');
 if(period&&rows.length>=2&&played(previous).length>=2){
  const old=mean(played(previous),'points');
  if(old!==null&&rating!==null){const delta=Math.round((rating-old)*100)/100;notes.push('Ortalama puanın önceki aya göre '+(delta===0?'aynı kaldı.':f(Math.abs(delta))+' puan '+(delta>0?'arttı.':'azaldı.')));}
 }
 if(!rows.length)notes=['Bu dönemde değerlendirme için kayıtlı maç yok.'];
 const comment=detail('OTOMATİK OYUNCU YORUMUM','<p>'+e(notes.join(' '))+'</p><small>Yorum yalnız kayıtlı verilere dayanır.</small>');
 return '<section class="ra-performance-report">'+position+impact+crit+dev+comment+'</section>';
}
