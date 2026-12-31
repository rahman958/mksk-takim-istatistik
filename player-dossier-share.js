import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';

const club='MECİDİYE KARAHİSAR SPOR KULÜBÜ';
const val=v=>v==null||v===''?'—':String(v);
const num=v=>v==null||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const fmt=v=>num(v)==null?'—':num(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const day=v=>/^\d{4}-\d{2}-\d{2}/.test(String(v||''))?String(v).slice(0,10).split('-').reverse().join('.'):val(v);
const norm=v=>String(v||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
const keeper=p=>/^(kaleci|kaleci\s*\(.*\)|gk|kl|k|kale)$/.test(norm(p.position));
const award=v=>v==null?'—':v===true||Number(v)>0?'Evet':'Hayır';
const node=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n;};
async function pages(query){
 const out=[];
 for(let n=0;;n+=500){const r=await query().range(n,n+499);if(r.error)throw r.error;out.push(...(r.data||[]));if((r.data||[]).length<500)return out;}
}
function styles(){
 if(document.getElementById('mksk-dossier-export-style'))return;
 const s=node('style');s.id='mksk-dossier-export-style';s.textContent=
 '.mde-launch,.mde button{border:1px solid #6593a4;border-radius:9px;background:#116d74;color:#fff!important;-webkit-text-fill-color:#fff!important;font:700 14px/1.3 Arial;padding:10px 13px;min-height:42px;white-space:normal;overflow-wrap:anywhere;cursor:pointer;max-width:100%}'+
 '.mde-launch{display:block;margin:10px 0;width:100%}.mde{box-sizing:border-box;width:min(760px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:90dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #91afbf;border-radius:16px;padding:14px;background:#f2f7fa;color:#173953;font:15px/1.45 Arial}'+
 '.mde::backdrop{background:#10273eaa}.mde *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}.mde h2,.mde h3,.mde p{margin:7px 0}.mde header{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#123452;color:#fff;border-radius:10px;padding:10px}.mde header h2{font:700 17px Arial;color:white!important}.mde label{display:block;margin:9px 0;font-weight:700}.mde select{width:100%;font:16px Arial;border:1px solid #8ba9b9;border-radius:8px;background:white;color:#173953;padding:9px}.mde .mde-check{display:flex;align-items:flex-start;gap:8px;font-weight:400}.mde input[type=checkbox]{width:18px;height:18px;flex:none}.mde .mde-actions{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0}.mde .mde-actions button{flex:1 1 115px}.mde canvas{display:block;width:100%;height:auto;background:white;border:1px solid #b5cbd5;border-radius:8px}.mde .mde-note{font-size:13px;color:#36566a}.mde [hidden]{display:none!important}@media(max-width:420px){.mde{padding:9px}.mde header{padding:7px}.mde header h2{font-size:15px}.mde button{padding:8px;min-height:39px}}';
 s.textContent+=' .mde .mde-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0}.mde .mde-nav button{flex:1 1 0;min-width:0}.mde .mde-nav button:disabled{opacity:.45;cursor:default}.mde .mde-nav span{font:700 14px Arial;white-space:nowrap;color:#173953}';
 document.head.append(s);
}
async function collect(db,p,can,scope,privateFields){
 const stats=await pages(()=>db.from('player_season_stats').select('*').eq('player_id',p.id).order('season'));
 const cards=await pages(()=>db.from('club_match_entries').select('id,season,match_date,opponent,our_score,opponent_score,player_entries').is('cancelled_at',null).order('match_date').order('id'));
 let old=[],legacyError=false;
 try{old=await pages(()=>db.from('player_match_history').select('id,season,match_date,opponent,points,goals,assists,goals_conceded').eq('player_id',p.id).or('cancelled.is.null,cancelled.eq.false').order('match_date').order('id'));}catch{legacyError=true;}
 const rows=[];
 for(const c of cards){const e=(Array.isArray(c.player_entries)?c.player_entries:[]).find(x=>x?.player_id===p.id&&x.played!==false);if(e)rows.push({season:c.season,date:c.match_date,opponent:c.opponent,score:c.our_score==null||c.opponent_score==null?'—':c.our_score+'–'+c.opponent_score,goals:e.goals,assists:e.assists,points:e.points,conceded:e.goals_conceded,award:e.man_of_match,source:'Maç kartı'});}
 for(const h of old){const same=rows.filter(r=>r.season===h.season&&r.date===h.match_date);if(same.some(r=>norm(r.opponent)===norm(h.opponent)))continue;rows.push({season:h.season,date:h.match_date,opponent:h.opponent,score:'—',goals:h.goals,assists:h.assists,points:h.points,conceded:h.goals_conceded,source:'Eski maç kaydı'});}
 const relevant=r=>scope==='all'||r.season===scope;
 const matches=rows.filter(relevant).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const teamGoals=new Map();for(const c of cards){if(num(c.our_score)!=null)teamGoals.set(c.season,(teamGoals.get(c.season)||0)+num(c.our_score));}
 const ranks=new Map();
 try{
  const allStats=await pages(()=>db.from('player_season_stats').select('player_id,season,goals,assists,man_of_match').order('season').order('player_id'));
  for(const s of stats){const same=allStats.filter(x=>x.season===s.season);const rank=k=>num(s[k])==null?'—':String(1+same.filter(x=>num(x[k])!=null&&num(x[k])>num(s[k])).length)+'.';ranks.set(s.season,[rank('goals'),rank('assists'),rank('man_of_match')]);}
 }catch{/* Rankings remain unavailable when season totals are restricted. */}
 const seasons=[...new Set([...stats.map(r=>r.season),...matches.map(r=>r.season)].filter(Boolean))].filter(s=>scope==='all'||s===scope).sort().reverse();
 let lineups=[];if(can('lineup'))try{lineups=await pages(()=>db.from('match_lineups').select('id,season,match_date,opponent,positions').order('match_date').order('id'));}catch{}
 let personalRecords=[];if(can('history'))try{
  const r=await db.rpc('club_record_review',{p_action:'list',p_data:{}});if(!r.error){
   const name=norm(p.full_name);personalRecords=(r.data?.records||[]).filter(x=>name&&(norm(x.title).includes(name)||norm(x.description).includes(name)));
  }
 }catch{}
 const ratings=new Map();
 for(const season of seasons){try{const r=await db.rpc('club_dashboard_totals',{p_season:season});if(!r.error&&r.data?.players?.[p.id])ratings.set(season,r.data.players[p.id]);}catch{}}
 const sections=[];
 const add=(title,lines)=>sections.push({title,lines:lines.length?lines:['Kayıt yok.']});
 add('OYUNCU BİLGİLERİ',['Mevki: '+val(p.position),'Forma: '+val(p.jersey_number),'Yönetim görevi: '+val(p.management_role),'Takıma giriş: '+(p.joined_at?day(p.joined_at):val(p.join_year)),'Durum: '+val(p.status)]);
 for(const season of seasons){
  const s=stats.find(r=>r.season===season),r=ratings.get(season),ms=matches.filter(x=>x.season===season),rated=ms.filter(x=>num(x.points)!=null),conceded=ms.filter(x=>num(x.conceded)!=null);
  const previous=stats.filter(x=>String(x.season)<season).sort((a,b)=>String(b.season).localeCompare(String(a.season)))[0];
  if(previous&&s)add('SEZON KARŞILAŞTIRMASI · '+season,[
   'Önceki sezon: '+previous.season,
   'Maç: '+fmt(previous.matches)+' → '+fmt(s.matches)+' · Gol: '+fmt(previous.goals)+' → '+fmt(s.goals),
   'Asist: '+fmt(previous.assists)+' → '+fmt(s.assists)+' · Maçın adamı: '+fmt(previous.man_of_match)+' → '+fmt(s.man_of_match),
   ...(keeper(p)?['Yenilen gol: '+fmt(previous.goals_conceded)+' → '+fmt(s.goals_conceded)]:[])
  ]);
  add('SEZON ÖZETİ · '+season,[
   'Maç: '+fmt(s?.matches)+' · Gol: '+fmt(s?.goals)+' · Asist: '+fmt(s?.assists),
   'Maçın adamı: '+fmt(s?.man_of_match)+' · Puan ortalaması: '+fmt(r?.average_rating)+' / 10',
   'Son maç puanı: '+fmt(r?.last_match_rating)+' · Kaçırdığı maç: '+fmt(r?.missed_matches),
   'Katılım: '+(num(r?.participation_percent)==null?'—':fmt(r.participation_percent)+'%')+' · İlk sayılacak maç: '+fmt(r?.join_first_match),
   ...(r?.participation_warning?[String(r.participation_warning)]:[]),
   ...(keeper(p)?['Yenilen gol: '+fmt(s?.goals_conceded)]:[])
  ]);

  add('İSTİKRAR VE SERİLER · '+season,[
   'Son 5 kayıtlı puan: '+(ms.slice(0,5).reverse().map(m=>fmt(m.points)).join(' → ')||'—'),
   'Puanlı maç: '+rated.length+' · Puan ortalaması: '+(rated.length?fmt(rated.reduce((a,m)=>a+num(m.points),0)/rated.length):'—'),
   'Katılım ve kaçırılan maç bilgileri sezon özetindedir.',
   'Kayıtlı maçlarda üst üste gol serisi: '+longest(ms,'goals')+' · Asist serisi: '+longest(ms,'assists')
  ]);
  sections[sections.length-1].chart=ms.slice(0,5).reverse().map(m=>num(m.points));
  if(rated.length>=2){const ordered=[...rated].reverse(),mid=Math.floor(ordered.length/2),avg=a=>fmt(a.reduce((n,m)=>n+num(m.points),0)/a.length);
   add('GELİŞİM KARNESİ · '+season,['İlk bölüm puan ortalaması: '+avg(ordered.slice(0,mid))+' · Son bölüm: '+avg(ordered.slice(mid))]);
  }
  add('OTOMATİK DEĞERLENDİRME · '+season,[
   ms.length+' tarihli maç kaydı var. Bu kayıtlarda '+fmt(ms.reduce((n,m)=>n+(num(m.goals)||0),0))+' gol ve '+fmt(ms.reduce((n,m)=>n+(num(m.assists)||0),0))+' asist görünüyor.',
   rated.length?'Puanı girilmiş '+rated.length+' maç üzerinden değerlendirme yapılabilir.':'Maç puanı kaydı olmadığı için puan değerlendirmesi yapılamadı.'
  ]);
  const rank=ranks.get(season);
  add('TAKIMA KATKI / SIRALAMA · '+season,[
   'Gol sırası: '+(rank?.[0]||'—')+' · Asist sırası: '+(rank?.[1]||'—')+' · Maçın adamı sırası: '+(rank?.[2]||'—'),
   'Tarihli takım maçlarında gol payı: '+(teamGoals.get(season)>0?fmt(ms.filter(m=>m.source==='Maç kartı').reduce((a,m)=>a+(num(m.goals)||0),0)/teamGoals.get(season)*100)+'%':'—')
  ]);
  for(const [label,test] of [['GALİBİYET',n=>n>0],['BERABERLİK',n=>n===0],['MAĞLUBİYET',n=>n<0]]){
   const subset=ms.filter(m=>{const a=String(m.score).split('–').map(Number);return a.length===2&&test(a[0]-a[1]);});
   const pr=subset.map(m=>num(m.points)).filter(n=>n!=null);
   add(label+' PERFORMANSI · '+season,['Kayıtlı maç: '+subset.length+' · Gol: '+fmt(subset.reduce((a,m)=>a+(num(m.goals)||0),0))+' · Asist: '+fmt(subset.reduce((a,m)=>a+(num(m.assists)||0),0))+' · Puan ort.: '+(pr.length?fmt(pr.reduce((a,b)=>a+b,0)/pr.length):'—')]);
  }
  const max=(k)=>{const ns=ms.map(m=>num(m[k])).filter(n=>n!=null);return ns.length?fmt(Math.max(...ns)):'—';};
  add('KİŞİSEL REKORLAR · '+season,['Kayıtlı maçlarda en çok gol: '+max('goals'),'En çok asist: '+max('assists'),'En yüksek puan: '+max('points')]);
  if(personalRecords.length&&s){
   const targets=personalRecords.map(record=>{
    const unit=norm(record.unit),key=unit==='gol'?'goals':unit==='asist'?'assists':null;
    if(!key||num(record.value)==null||num(s[key])==null)return null;
    const left=Math.max(0,num(record.value)-num(s[key]));
    return val(record.title)+' · '+val(record.season)+' · Rekor '+fmt(record.value)+' '+val(record.unit)+' · Bu sezon '+fmt(s[key])+' · Eşitlemeye '+fmt(left)+' kaldı';
   }).filter(Boolean);
   if(targets.length)add('REKOR TAKİBİ · '+season,targets);
  }
  add('EN İYİ 3 MAÇ · '+season,[...rated].sort((a,b)=>num(b.points)-num(a.points)||String(b.date).localeCompare(String(a.date))).slice(0,3).map((m,i)=>(i+1)+'. '+day(m.date)+' · '+val(m.opponent)+' · '+fmt(m.points)+' / 10 · '+fmt(m.goals)+' gol · '+fmt(m.assists)+' asist'));
  if(can('lineup')){
   const roles=ms.map(m=>{
    const positions=lineups.filter(l=>l.season===season&&l.match_date===m.date&&norm(l.opponent)===norm(m.opponent)).flatMap(l=>(Array.isArray(l.positions)?l.positions:[]).filter(slot=>slot.player_id===p.id&&slot.role).map(slot=>slot.role));
    return {date:m.date,opponent:m.opponent,role:[...new Set(positions)].join(' / ')};
   }).filter(m=>m.role);
   add('KADRODA YAZILAN MEVKİLER · '+season,roles.length?roles.map(m=>day(m.date)+' · '+val(m.opponent)+' · '+m.role):['Eşleşen tarihli kadroda mevki kaydı yok. Kadro görevleri oynanan mevkiyi kesinleştirmez.']);
   sections[sections.length-1].roles=roles;
  }
  const missing=ms.filter(m=>num(m.points)==null||num(m.goals)==null||num(m.assists)==null||m.score==='—');
  add('VERİ KONTROLÜ · '+season,[
   'Sezon toplamı: '+fmt(s?.matches)+' maç · Tarihli oyuncu kaydı: '+ms.length,
   ...(num(s?.matches)!=null&&num(s.matches)!==ms.length?['Toplu sezon toplamı ile tarihli kayıt sayısı farklı. Eski toplu kayıtlar ayrıca kontrol edilmeli.']:[]),
   ...(missing.length?missing.map(m=>day(m.date)+' · '+val(m.opponent)+' · '+[num(m.points)==null?'puan eksik':'',num(m.goals)==null?'gol bilgisi eksik':'',num(m.assists)==null?'asist bilgisi eksik':'',m.score==='—'?'skor yok':''].filter(Boolean).join(', ')):['Tarihli oyuncu kayıtlarında bu alanlarda eksik bulunmadı.'])
  ]);
  if(can('puantaj')||can('statistics')){
   try{
    const a=await db.rpc('club_player_match_status',{p_player:p.id,p_season:season});if(a.error)throw a.error;
    const calendar=(a.data||[]).map(m=>{
     const raw=String(m.status||'').toLocaleUpperCase('tr-TR'),n=norm(raw);
     const sensitive=/izin|sakat|donuk|ceza|injur|leave|frozen|suspend/.test(n);
     const permitted=privateFields.length>0&&(can('puantaj')||(/ceza|suspend/.test(n)?can('penalties'):can('leaves')));
     const status=sensitive&&!permitted?'ÖZEL DURUM':raw||'VERİ YOK';
     return {date:m.match_date,opponent:m.opponent,status};
    }).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    add('KATILIM TAKVİMİ · '+season,calendar.map(m=>day(m.date)+' · '+val(m.opponent)+' · '+m.status));
    sections[sections.length-1].calendar=calendar;
   }catch{add('KATILIM TAKVİMİ · '+season,['Katılım kayıtları yüklenemedi.']);}
  }

  if(keeper(p))add('KALECİ RAPORU · '+season,[
   'Yenilen gol: '+fmt(s?.goals_conceded)+' · Maç başı: '+(num(s?.matches)>0&&num(s?.goals_conceded)!=null?fmt(num(s.goals_conceded)/num(s.matches)):'—'),
   'Tarihli kayıtlarda gol yemeden bitirilen maç: '+conceded.filter(m=>num(m.conceded)===0).length+' · Gol bilgisi bulunan maç: '+conceded.length
  ]);
  add('MAÇ GEÇMİŞİ · '+season,ms.map(m=>day(m.date)+' · '+val(m.opponent)+' · Skor '+val(m.score)+'\nGol '+fmt(m.goals)+' · Asist '+fmt(m.assists)+' · Puan '+fmt(m.points)+' · Maçın adamı '+award(m.award)+(keeper(p)||num(m.conceded)>0?' · Yenilen gol '+fmt(m.conceded):'')+' · '+m.source));
  sections[sections.length-1].matches=ms;
 }
 if(can('archives')){
  try{const awardSection=privateSections(db,p,scope).find(x=>x[1]==='archives');add('SEZON ÖDÜLLERİ',await awardSection[2]());}catch{add('SEZON ÖDÜLLERİ',['Ödüller yüklenemedi.']);}
 }
 if(legacyError)add('VERİ NOTU',['Eski maç geçmişi yüklenemedi. Görünen tarihli kayıtlar eksik olabilir.']);
 for(const [title,area,fn] of privateFields){
  if(!can(area))continue;
  try{const lines=await fn();add(title,lines);}catch{add(title,['Bu bölüm yüklenemedi.']);}
 }
 const selectedStats=stats.filter(relevant);
 const total=k=>selectedStats.length&&selectedStats.every(r=>num(r[k])!=null)?selectedStats.reduce((a,r)=>a+num(r[k]),0):null;
 const scored=matches.filter(m=>/^\d+–\d+$/.test(String(m.score)));
 const outcome=m=>{const [a,b]=m.score.split('–').map(Number);return Math.sign(a-b);};
 sections.dossierSummary={matches:total('matches'),goals:total('goals'),assists:total('assists'),awards:total('man_of_match'),
  recorded:matches.length,scored:scored.length,wins:scored.filter(m=>outcome(m)>0).length,draws:scored.filter(m=>outcome(m)===0).length,losses:scored.filter(m=>outcome(m)<0).length,
  records:sections.filter(s=>s.title.startsWith('KİŞİSEL REKORLAR')),privateIncluded:privateFields.length>0};
 return sections;
}
function longest(matches,key){let best=0,run=0;for(const m of [...matches].reverse()){run=num(m[key])>0?run+1:0;best=Math.max(best,run);}return best;}

function privateSections(db,p,scope){
 const inScope=r=>scope==='all'||r.season===scope;
 return [
  ['DİSİPLİN CEZALARI','penalties',async()=>{
   const r=await db.from('player_penalties').select('id,season,reason,given_on,total_matches,served_matches').eq('player_id',p.id).eq('cancelled',false).order('given_on',{ascending:false});if(r.error)throw r.error;
   const s=await db.rpc('club_penalty_service',{p_season:null,p_player:p.id});if(s.error)throw s.error;
   return (r.data||[]).filter(inScope).map(x=>day(x.given_on)+' · '+val(x.reason)+' · Kalan '+Math.max(0,(num(x.total_matches)||0)-(x.served_matches||[]).length-(s.data||[]).filter(y=>y.penalty_id===x.id).length)+' maç');
  }],
  ['UYARILAR','penalties',async()=>{
   const r=await db.rpc('club_warnings',{p_action:'list',p_data:{season:scope==='all'?null:scope,player_id:p.id}});if(r.error)throw r.error;
   return (r.data?.items||[]).filter(x=>x.player_id===p.id).map(x=>day(x.given_on)+' · '+val(x.reason));
  }],
  ['İZİN / SAĞLIK DURUMU','leaves',async()=>{
   const r=await db.from('club_leave_periods').select('person_name,starts_on,ends_on,public_reason').order('starts_on',{ascending:false});if(r.error)throw r.error;
   return (r.data||[]).filter(x=>norm(x.person_name)===norm(p.full_name)).map(x=>day(x.starts_on)+' – '+day(x.ends_on)+' · '+val(x.public_reason));
  }],
  ['GELİŞİM / YÖNETİM RAPORLARI','reports',async()=>{
   const r=await db.from('player_report_history').select('body,created_at,author_name').eq('player_id',p.id).is('deleted_at',null).order('created_at',{ascending:false});if(r.error)throw r.error;
   return (r.data||[]).map(x=>day(x.created_at)+' · '+val(x.author_name)+' · '+val(x.body));
  }],
  ['SEZON ÖDÜLLERİ','archives',async()=>{
   const r=await db.rpc('club_read_season_awards',{p_player:p.id});if(r.error)throw r.error;
   return (r.data?.awards||[]).filter(x=>x.mine===true&&inScope(x)).map(x=>val(x.season)+' · '+val(x.category||x.title||x.award_name));
  }]
 ];
}
function loadLogo(){
 return new Promise(resolve=>{const image=new Image();let done=false;const finish=()=>{if(done)return;done=true;resolve(image.complete&&image.naturalWidth?image:null);};image.onload=finish;image.onerror=finish;image.src=new URL('./güncel logo.jfif',import.meta.url).href;setTimeout(finish,5000);});
}
function wrap(ctx,text,width){
 const result=[];for(const para of String(text).split('\n')){let line='';for(const word of para.split(/\s+/)){if(!word)continue;let part='';for(const char of word){if(ctx.measureText(part+char).width>width&&part){if(line){result.push(line);line='';}result.push(part);part='';}part+=char;}
  const next=line?line+' '+part:part;if(line&&ctx.measureText(next).width>width){result.push(line);line=part;}else line=next;
 }result.push(line);}return result;
}
function renderPages(p,scope,sections,logo){
 const W=900,H=1200,M=42,ink='#102c48',navy='#092942',teal='#00bcb3',muted='#38566b',paper='#f5f8fa',line='#b6cbd6',pages=[];
 let c,x,y;
 const round=(a,b,w,h,r,fill,stroke)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();if(fill){x.fillStyle=fill;x.fill();}if(stroke){x.strokeStyle=stroke;x.lineWidth=2;x.stroke();}};
 const text=(t,a,b,size=22,bold=false,color=ink)=>{x.font=(bold?'bold ':'')+size+'px Arial';x.fillStyle=color;x.fillText(String(t),a,b);};
 const lines=(t,width,size=22,bold=false)=>{x.font=(bold?'bold ':'')+size+'px Arial';return wrap(x,String(t),width);};
 const print=(t,a,b,w,size=22,bold=false,color=ink)=>{const ls=lines(t,w,size,bold);ls.forEach((l,i)=>text(l,a,b+i*(size+5),size,bold,color));return ls.length*(size+5);};
 const paths={
  match:'M4 5h16v14H4z M12 5v14 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  trophy:'M8 3h8v6a4 4 0 0 1-8 0z M8 5H4v3a4 4 0 0 0 4 4 M16 5h4v3a4 4 0 0 1-4 4 M12 13v6 M8 21h8',
  shield:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z',
  health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  chart:'M4 20h16 M7 16v-5 M12 16V7 M17 16V4',
  star:'M12 2l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z'
 };
 const icon=(k,a,b,sz,color)=>{if(typeof Path2D==='undefined')return;x.save();x.translate(a,b);x.scale(sz/24,sz/24);x.strokeStyle=color;x.lineWidth=1.8;x.lineCap='round';x.lineJoin='round';x.stroke(new Path2D(paths[k]||paths.chart));x.restore();};
 function start(first=false){
  c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');if(!x)throw Error('Görsel hazırlanamadı.');pages.push(c);
  x.fillStyle=paper;x.fillRect(0,0,W,H);
  x.fillStyle=navy;x.fillRect(0,0,W,155);
  x.beginPath();x.moveTo(0,144);x.bezierCurveTo(280,105,570,146,W,195);x.lineTo(W,0);x.lineTo(0,0);x.closePath();x.fill();
  x.fillStyle=teal;x.beginPath();x.moveTo(0,148);x.bezierCurveTo(280,109,570,150,W,199);x.lineTo(W,187);x.bezierCurveTo(570,138,280,97,0,136);x.closePath();x.fill();
  x.beginPath();x.moveTo(690,150);x.lineTo(W,63);x.lineTo(W,89);x.lineTo(746,157);x.closePath();x.fill();
  if(logo){x.save();x.beginPath();x.arc(84,72,42,0,Math.PI*2);x.clip();x.drawImage(logo,42,30,84,84);x.restore();}
  const left=logo?148:M;
  text('MECİDİYE KARAHİSAR',left,58,29,true,'#ffffff');text('SPOR KULÜBÜ',left,94,29,true,'#ffffff');
  text('OYUNCU GENEL DOSYASI · '+(scope==='all'?'TÜM SEZONLAR':scope),M,222,19,true,muted);
  if(!first){text(String(p.full_name||'').toLocaleUpperCase('tr-TR'),M,265,29,true);y=295;}
 }
 const summary=sections.dossierSummary||{};
 start(true);
 let name=String(p.full_name||'').toLocaleUpperCase('tr-TR'),ny=274;
 x.fillStyle=teal;x.fillRect(M,244,9,52);
 const nl=lines(name,W-2*M-25,38,true);nl.forEach((l,i)=>text(l,M+24,ny+i*43,38,true));y=ny+(nl.length-1)*43+23;
 function band(label,value){
  const ls=lines(value,570,23,true),h=Math.max(50,ls.length*28+18);
  round(M,y,W-2*M,h,10,'#dce9ef');round(M,y,250,h,10,navy);
  text(label,M+14,y+32,19,true,'#ffffff');ls.forEach((l,i)=>text(l,M+265,y+32+i*28,23,true));y+=h+12;
 }
 band('YÖNETİM GÖREVİ',p.management_role||'—');
 band('MEVKİ',String(p.position||'—').toLocaleUpperCase('tr-TR')+'  ·  #'+(p.jersey_number??'—'));
 band('TAKIMA GİRİŞ',p.joined_at?day(p.joined_at):p.join_year||'—');
 const labels=[['MAÇ',summary.matches,'match'],['GOL',summary.goals,'star'],['ASİST',summary.assists,'chart'],['MAÇIN ADAMI',summary.awards,'trophy']];
 const sw=(W-2*M)/4,sy=y;
 round(M,sy,W-2*M,112,12,'#e5eef3',line);
 labels.forEach(([label,v,k],i)=>{
  const a=M+i*sw;x.fillStyle=navy;x.fillRect(a+1,sy+1,sw-2,48);
  icon(k,a+13,sy+11,25,'#ffffff');text(label,a+44,sy+31,label.length>9?15:19,true,'#ffffff');
  text(v==null?'—':fmt(v),a+sw/2-12,sy+91,31,true);
  if(i){x.strokeStyle=line;x.beginPath();x.moveTo(a,sy);x.lineTo(a,sy+112);x.stroke();}
 });y=sy+132;
 function row(label,value,k){
  let ls=lines(value,W-2*M-285,22,false);if(ls.length>2)ls=[ls[0],ls[1].slice(0,-2)+'…'];const h=Math.max(60,ls.length*27+18);
  round(M,y,W-2*M,h,9,'#ffffff',line);round(M+1,y+1,62,h-2,8,navy);icon(k,M+17,y+17,28,'#ffffff');
  text(label,M+74,y+32,18,true);ls.forEach((l,i)=>text(l,M+275,y+31+i*27,22));y+=h+10;
 }
 const matchText=summary.scored?summary.recorded+' tarihli maç ('+summary.wins+'G / '+summary.draws+'B / '+summary.losses+'M) · '+summary.scored+' skor kayıtlı':summary.recorded==null?'—':summary.recorded+' tarihli maç';
 row('MAÇ GEÇMİŞİ',matchText,'match');
 const rec=summary.records?.[0]?.lines||[];row('KİŞİSEL REKORLAR',rec.length?rec.slice(0,2).join(' · '):'Kayıt yok','trophy');
 const compact=(title)=>{const a=sections.find(s=>s.title===title);if(!a)return 'Paylaşıma eklenmedi';return (a.lines||[]).join(' · ')||'Kayıt yok';};
 row('DİSİPLİN',compact('DİSİPLİN CEZALARI'),'shield');
 row('İZİN / SAĞLIK',compact('İZİN / SAĞLIK DURUMU'),'health');
 if(y+48<H-70){round(M,y,W-2*M,44,9,'#dce9ef');text('DİĞER ANALİZLER VE MAÇLAR SONRAKİ SAYFALARDA',M+13,y+29,17,true,muted);}
 // Each detail is laid out as a readable table, with continuation pages for long values.
 const limit=H-70;
 function heading(t,continued=false){
  const ls=lines(t+(continued?' · DEVAM':''),W-2*M-28,22,true),h=ls.length*27+20;
  if(y+h+55>limit){start();}round(M,y,W-2*M,h,9,norm(t).startsWith('en iyi 3 mac')?'#176c72':navy);ls.forEach((l,i)=>text(l,M+14,y+29+i*27,22,true,'#ffffff'));y+=h+8;
 }
 function detailRow(label,value,title,rank=0){
  let rest=lines(value,W-2*M-180,21),first=true;
  while(rest.length){
   if(y+52>limit){start();heading(title,true);}
   const max=Math.max(1,Math.floor((limit-y-18)/26)),part=rest.splice(0,max),h=Math.max(48,part.length*26+18);
   round(M,y,W-2*M,h,7,'#ffffff',line);round(M+1,y+1,148,h-2,6,rank===1?'#f9e6b6':rank===2?'#dce5ed':rank===3?'#f0d8c5':'#deebf0');
   const ll=lines(first?label:'DEVAM',132,17,true);ll.slice(0,Math.floor((h-8)/20)).forEach((l,i)=>text(l,M+8,y+24+i*20,17,true,muted));
   part.forEach((l,i)=>text(l,M+163,y+26+i*26,21));y+=h+7;first=false;
   if(rest.length){start();heading(title,true);}
  }
 }
 function ensure(h,title){if(y+h>limit){start();heading(title,true);}}
 function pair(left,right,title){
  const l=lines(left,520,20,true),r=lines(right,260,20,true),h=Math.max(45,Math.max(l.length,r.length)*25+14);
  if(h>700){detailRow('KAYIT',left+' · '+right,title);return;}
  ensure(h+7,title);round(M,y,W-2*M,h,7,'#ffffff',line);round(M+1,y+1,552,h-2,6,'#e3edf2');
  l.forEach((v,i)=>text(v,M+12,y+25+i*25,20,true));r.forEach((v,i)=>text(v,M+566,y+25+i*25,20,true,'#126b70'));y+=h+7;
 }
 function calendarGrid(items,title){
  const w=(W-2*M-9)/2;
  for(let i=0;i<items.length;i+=2){
   const cells=items.slice(i,i+2).map(m=>({date:day(m.date),name:lines(val(m.opponent),w-22,18,true),status:lines(val(m.status),w-22,16)}));
   const h=Math.max(...cells.map(c=>40+c.name.length*22+c.status.length*20));
   if(h>700){for(const m of items.slice(i,i+2))detailRow(day(m.date),val(m.opponent)+' · '+val(m.status),title);continue;}
   ensure(h+8,title);
   cells.forEach((c,j)=>{
    const a=M+j*(w+9);round(a,y,w,h,8,'#ffffff',line);text(c.date,a+10,y+21,17,true,'#126b70');
    c.name.forEach((v,k)=>text(v,a+10,y+43+k*22,18,true));
    c.status.forEach((v,k)=>text(v,a+10,y+45+c.name.length*22+k*20,16,false,muted));
   });y+=h+8;
  }
 }
 function matchRows(items,title){
  for(const m of items){
   const top=lines(day(m.date)+' · '+val(m.opponent)+' · '+val(m.score),W-2*M-24,20,true);
   const info=lines('Gol '+fmt(m.goals)+' · Asist '+fmt(m.assists)+' · Puan '+fmt(m.points)+(m.conceded!=null?' · Yenilen gol '+fmt(m.conceded):'')+' · Maçın adamı '+award(m.award)+' · '+m.source,W-2*M-24,18);
   const h=18+top.length*25+info.length*23;
   if(h>700){detailRow(day(m.date),val(m.opponent)+' · '+val(m.score)+' · '+info.join(' '),title);continue;}
   ensure(h+8,title);round(M,y,W-2*M,h,8,'#ffffff',line);
   top.forEach((v,i)=>text(v,M+12,y+24+i*25,20,true));info.forEach((v,i)=>text(v,M+12,y+26+top.length*25+i*23,18,false,muted));y+=h+8;
  }
 }
 start();
 for(const section of sections){
  heading(section.title);
  if(section.calendar?.length){calendarGrid(section.calendar,section.title);continue;}
  if(section.roles?.length){for(const r of section.roles)pair(day(r.date)+' · '+val(r.opponent),r.role,section.title);continue;}
  if(section.matches?.length){matchRows(section.matches,section.title);continue;}
  if(norm(section.title).startsWith('en iyi 3 mac')&&section.lines?.length){
   section.lines.forEach((v,i)=>detailRow((i+1)+'. MAÇ',v,section.title,i+1));continue;
  }
  if(section.chart?.some(n=>n!=null&&n>=0&&n<=10)){
   const base=y+112,span=W-2*M-36,step=span/section.chart.length;
   section.chart.forEach((v,i)=>{const a=M+18+i*step;if(v!=null&&v>=0&&v<=10){const h=Math.max(3,v*9);round(a,base-h,Math.min(64,step-8),h,5,'#078c88');text(fmt(v),a,base-h-5,16,true,muted);}});
   y=base+22;
  }
  for(const item of section.lines||[]){
   const parts=String(item).split('\n');
   if(parts.length>1){detailRow('MAÇ',parts.shift(),section.title);detailRow('İSTATİSTİK',parts.join(' · '),section.title);continue;}
   const fields=parts[0].split(' · ');for(const field of fields){const split=field.indexOf(': ');if(split>0&&split<45)detailRow(field.slice(0,split),field.slice(split+2),section.title);else detailRow('KAYIT',field,section.title);}
  }
 }
 pages.forEach((page,i)=>{const ctx=page.getContext('2d');ctx.fillStyle=line;ctx.fillRect(M,H-49,W-2*M,2);ctx.font='18px Arial';ctx.fillStyle=muted;ctx.fillText('MKSK 2008 · '+(i+1)+' / '+pages.length,M,H-20);});
 return pages;
}

// A single uncompressed ZIP keeps every PNG together on mobile browsers.
async function zipFiles(files){
 const enc=new TextEncoder(),locals=[],central=[];let offset=0,centralSize=0;
 const table=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0;}
 const crc32=b=>{let c=0xffffffff;for(const v of b)c=table[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
 const block=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)];};
 const now=new Date(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),date=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 if(files.length>65535)throw Error('Çok fazla sayfa.');
 for(const file of files){
  const name=enc.encode(file.name),data=new Uint8Array(await file.arrayBuffer()),crc=crc32(data);
  if(name.length>65535||offset+30+name.length+data.length>0xffffffff)throw Error('Dosya boyutu sınırı aşıldı.');
  const [local,l]=block(30);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(10,time,true);l.setUint16(12,date,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);
  const [entry,e]=block(46);e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x800,true);e.setUint16(12,time,true);e.setUint16(14,date,true);e.setUint32(16,crc,true);e.setUint32(20,data.length,true);e.setUint32(24,data.length,true);e.setUint16(28,name.length,true);e.setUint32(42,offset,true);
  locals.push(local,name,data);central.push(entry,name);offset+=30+name.length+data.length;centralSize+=46+name.length;
 }
 if(offset+centralSize>0xffffffff)throw Error('Dosya boyutu sınırı aşıldı.');
 const [end,e]=block(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 return new Blob([...locals,...central,end],{type:'application/zip'});
}

function asBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Görsel hazırlanamadı.')),'image/png'));}
function download(blob,name){const a=node('a');const url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function mountPlayerDossierShare(host,{db,player,can,season}){
 host?.closest('.hub-dossier')?.querySelector(':scope > .mksk-export-launch')?.remove();
 if(!host||!canReportShare()||!can('statistics'))return;
 styles();const button=node('button','PAYLAŞ / İNDİR','mde-launch');button.type='button';button.dataset.exportUi='true';button.dataset.reportShare='true';host.after(button);
 button.onclick=()=>openDossier({db,p:player,can,season});
}
export async function loadPlayerDossierSections(db,p,can,scope,includePrivate=false){
 if(!can('statistics'))throw Error('İstatistik yetkisi gerekli.');
 return collect(db,p,can,scope,includePrivate?privateSections(db,p,scope).filter(x=>x[1]!=='archives'):[]);
}
export {openDossier as openPlayerDossierShare};
async function openDossier({db,p,can,season,initialScope=season}){
 styles();
 if(!canReportShare()||!can('statistics')||document.querySelector('.mde[open]'))return;
 const d=node('dialog',null,'mde');d.dataset.exportUi='true';d.innerHTML=
  '<header><h2>OYUNCU DOSYASI · PAYLAŞ / İNDİR</h2><button type="button" data-close>KAPAT ×</button></header>'+
  '<p class="mde-note">Tüm kayıtlı maçlar ve sezon özetleri seçilen döneme göre hazırlanır.</p>'+
  '<label>DÖNEM<select data-scope></select></label>'+
  '<label class="mde-check"><input type="checkbox" data-private><span>Yetkim olan özel bölümleri de ekle (ceza, izin, gelişim raporu ve ödüller). Paylaşmadan önce kontrol et.</span></label>'+
  '<div class="mde-actions"><button type="button" data-build>GÖRSELİ HAZIRLA</button></div>'+
  '<p role="status" class="mde-note"></p><div data-result hidden><div class="mde-nav" data-nav-top><button type="button" data-prev aria-label="Önceki sayfa">← ÖNCEKİ</button><span data-counter aria-live="polite"></span><button type="button" data-next aria-label="Sonraki sayfa">SONRAKİ →</button></div><label>GÖRSEL SAYFASI<select data-page></select></label><canvas></canvas><div class="mde-nav"><button type="button" data-prev aria-label="Önceki sayfa">← ÖNCEKİ</button><span data-counter aria-live="polite"></span><button type="button" data-next aria-label="Sonraki sayfa">SONRAKİ →</button></div>'+
  '<div class="mde-actions"><button type="button" data-share>TÜM SAYFALARI PAYLAŞ</button><button type="button" data-download>TÜM SAYFALARI İNDİR</button><button type="button" data-single>BU SAYFAYI İNDİR</button></div></div>';
 document.body.append(d);const q=s=>d.querySelector(s),scope=q('[data-scope]'),priv=q('[data-private]'),status=q('[role=status]'),build=q('[data-build]'),result=q('[data-result]'),page=q('[data-page]');
 scope.append(new Option(season,season),new Option('Tüm sezonlar','all'));if(initialScope&&![season,'all'].includes(initialScope))scope.insertBefore(new Option(initialScope,initialScope),scope.lastChild);scope.value=initialScope||season;let canvases=[],files=[],ticket=0;
 const invalidate=()=>{ticket++;canvases=[];files=[];result.hidden=true;status.textContent='';};
 scope.onchange=invalidate;priv.onchange=invalidate;q('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 if(can('visits')){
  const area=node('section');area.innerHTML='<div class="mde-actions"><button type="button" data-usage>YÖNETİCİYE ÖZEL · AKTİF KULLANIM</button></div><div data-usage-data hidden></div>';
  q('[data-build]').closest('.mde-actions').before(area);
  area.querySelector('button').onclick=async()=>{
   const out=area.querySelector('[data-usage-data]');out.hidden=!out.hidden;if(out.hidden||out.dataset.loaded)return;
   out.textContent='Girişler yükleniyor…';
   try{
    const [visits,events]=await Promise.all([
     pages(()=>db.from('player_visit_sessions').select('player_id,started_at,last_seen,active_seconds').eq('player_id',p.id).order('started_at',{ascending:false})),
     pages(()=>db.from('club_section_visits').select('player_id,section,opened_at').eq('player_id',p.id).order('opened_at',{ascending:false}))
    ]);
    if(!can('visits')||!canReportShare())return;
    out.replaceChildren(node('p','Yalnızca yöneticiye görünür. Paylaşım görseline eklenmez.','mde-note'),node('p','Toplam giriş: '+visits.length+' · Son giriş: '+(visits[0]?.started_at?new Date(visits[0].started_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'—')));
    const counts=new Map();for(const e of events)counts.set(e.section,(counts.get(e.section)||0)+1);
    for(const [section,count] of counts)out.append(node('p',val(section)+' · '+count+' açılış'));
    out.dataset.loaded='1';
   }catch{out.textContent='Kullanım bilgisi yüklenemedi.';}
  };
 }
 try{const r=await pages(()=>db.from('player_season_stats').select('season').eq('player_id',p.id).order('season'));if(d.isConnected){const current=scope.value;for(const s of [...new Set(r.map(x=>x.season).filter(Boolean))].sort().reverse())if(![...scope.options].some(o=>o.value===s))scope.insertBefore(new Option(s,s),scope.lastChild);scope.value=current;}}catch{status.textContent='Sezon listesi tam yüklenemedi.';}
 function paint(){
  const i=Number(page.value),src=canvases[i];if(!src)return;
  const dst=q('canvas');dst.width=src.width;dst.height=src.height;dst.getContext('2d').drawImage(src,0,0);
  d.querySelectorAll('[data-counter]').forEach(n=>n.textContent=(i+1)+' / '+canvases.length);
  d.querySelectorAll('[data-prev]').forEach(b=>b.disabled=i===0);
  d.querySelectorAll('[data-next]').forEach(b=>b.disabled=i>=canvases.length-1);
 }
 function move(delta){
  const next=Number(page.value)+delta;if(next<0||next>=canvases.length)return;
  page.value=String(next);paint();
  q('[data-nav-top]').scrollIntoView({block:'start',behavior:'auto'});
 }
 d.querySelectorAll('[data-prev]').forEach(b=>b.onclick=()=>move(-1));
 d.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>move(1));
 page.onchange=()=>{paint();q('[data-nav-top]').scrollIntoView({block:'start',behavior:'auto'});};
 build.onclick=async()=>{
  if(!canReportShare()||!can('statistics'))return;
  const version=++ticket,selected=scope.value,include=priv.checked;build.disabled=true;scope.disabled=true;priv.disabled=true;result.hidden=true;status.textContent='Dosya hazırlanıyor…';
  try{
   const [sections,logo]=await Promise.all([collect(db,p,can,selected,include?privateSections(db,p,selected).filter(x=>x[1]!=='archives'):[]),loadLogo()]);
   if(!d.isConnected||version!==ticket||!canReportShare()||!can('statistics'))return;
   canvases=renderPages(p,selected,sections,logo);
   files=await Promise.all(canvases.map(async(c,i)=>new File([await asBlob(c)],filename(i),{type:'image/png'})));
   if(!d.isConnected||version!==ticket||!canReportShare()||!can('statistics'))return;
   page.replaceChildren(...canvases.map((_,i)=>new Option((i+1)+' / '+canvases.length,String(i))));paint();result.hidden=false;status.textContent=canvases.length+' görsel sayfası hazır.'+(logo?'':' Logo yüklenemedi.');
  }catch(e){status.textContent='Dosya hazırlanamadı. Bağlantıyı kontrol edip yeniden dene.';}
  finally{build.disabled=false;scope.disabled=false;priv.disabled=false;}
 };
 const filename=i=>'MKSK-'+norm(p.full_name).replace(/[^a-z0-9]+/g,'-')+'-'+String(scope.value).replace(/[^a-z0-9-]/gi,'')+'-'+(i+1)+'.png';
 q('[data-single]').onclick=async()=>{try{if(!canReportShare()||!can('statistics')||!files.length)return;const i=Number(page.value);download(files[i],filename(i));status.textContent='Seçili sayfa indirilmeye hazırlandı.';}catch{status.textContent='Sayfa indirilemedi.';}};
 q('[data-download]').onclick=async()=>{
  if(!canReportShare()||!can('statistics')||!files.length)return;
  const button=q('[data-download]'),version=ticket,ready=files.slice();button.disabled=true;status.textContent='Tüm sayfalar hazırlanıyor…';
  try{
   const blob=ready.length===1?ready[0]:await zipFiles(ready);
   if(!d.isConnected||version!==ticket||!canReportShare()||!can('statistics'))return;
   download(blob,ready.length===1?filename(0):filename(0).replace(/-1\.png$/,'-TUM-SAYFALAR.zip'));
   status.textContent=ready.length===1?'Görsel indirilmeye hazırlandı.':ready.length+' sayfa tek ZIP dosyasında indirilmeye hazırlandı.';
  }catch{status.textContent='Dosya indirilemedi. Tek sayfa indirme seçeneğini de kullanabilirsin.';}finally{button.disabled=false;}
 };
 q('[data-share]').onclick=async()=>{
  if(!canReportShare()||!can('statistics')||!files.length)return;
  if(priv.checked&&!confirm('Özel bilgiler paylaşılacak. Alıcıları kontrol ettin mi?'))return;
  try{
   if(navigator.canShare?.({files})){await navigator.share({files,title:'MKSK Oyuncu Dosyası'});status.textContent='Paylaşım tamamlandı.';}
   else status.textContent='Bu tarayıcı tüm sayfaları birlikte paylaşamıyor. Sayfaları seçip indirerek paylaşabilirsin.';
  }catch(e){if(e.name!=='AbortError')status.textContent='Paylaşılamadı. Sayfaları indirerek paylaşabilirsin.';}
 };
}