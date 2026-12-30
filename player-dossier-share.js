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
  add('MAÇ GEÇMİŞİ · '+season,ms.map(m=>day(m.date)+' · '+val(m.opponent)+' · Skor '+val(m.score)+'\nGol '+fmt(m.goals)+' · Asist '+fmt(m.assists)+' · Puan '+fmt(m.points)+' · Maçın adamı '+award(m.award)+(keeper(p)||num(m.conceded)>0?' · Yenilen gol '+fmt(m.conceded):'')+' · '+m.source));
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
   const roles=ms.flatMap(m=>lineups.filter(l=>l.season===season&&l.match_date===m.date&&norm(l.opponent)===norm(m.opponent)).flatMap(l=>(Array.isArray(l.positions)?l.positions:[]).filter(slot=>slot.player_id===p.id&&slot.role).map(slot=>day(m.date)+' · '+val(m.opponent)+' · '+slot.role)));
   add('KADRODA YAZILAN MEVKİLER · '+season,roles.length?[...new Set(roles)]:['Eşleşen tarihli kadroda mevki kaydı yok. Kadro görevleri oynanan mevkiyi kesinleştirmez.']);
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
  const opponents=new Map();for(const m of ms){const k=val(m.opponent);if(!opponents.has(k))opponents.set(k,[]);opponents.get(k).push(m);}
  add('RAKİBE GÖRE PERFORMANS · '+season,[...opponents].map(([name,list])=>{const total=k=>list.some(m=>num(m[k])!=null)?fmt(list.reduce((a,m)=>a+(num(m[k])||0),0)):'—';const pr=list.map(m=>num(m.points)).filter(n=>n!=null);return name+' · '+list.length+' maç · Gol '+total('goals')+' · Asist '+total('assists')+' · Puan ort. '+(pr.length?fmt(pr.reduce((a,b)=>a+b,0)/pr.length):'—');}));
  if(keeper(p))add('KALECİ RAPORU · '+season,[
   'Yenilen gol: '+fmt(s?.goals_conceded)+' · Maç başı: '+(num(s?.matches)>0&&num(s?.goals_conceded)!=null?fmt(num(s.goals_conceded)/num(s.matches)):'—'),
   'Tarihli kayıtlarda gol yemeden bitirilen maç: '+conceded.filter(m=>num(m.conceded)===0).length+' · Gol bilgisi bulunan maç: '+conceded.length
  ]);
 }
 if(can('archives')){
  try{const awardSection=privateSections(db,p,scope).find(x=>x[1]==='archives');add('SEZON ÖDÜLLERİ',await awardSection[2]());}catch{add('SEZON ÖDÜLLERİ',['Ödüller yüklenemedi.']);}
 }
 if(legacyError)add('VERİ NOTU',['Eski maç geçmişi yüklenemedi. Görünen tarihli kayıtlar eksik olabilir.']);
 for(const [title,area,fn] of privateFields){
  if(!can(area))continue;
  try{const lines=await fn();add(title,lines);}catch{add(title,['Bu bölüm yüklenemedi.']);}
 }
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
 const W=900,H=1200,margin=45,bottom=H-66, canvases=[];let c,x,y;
 function start(){
  c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');if(!x)throw Error('Görsel oluşturulamadı.');
  canvases.push(c);x.fillStyle='#f2f7fa';x.fillRect(0,0,W,H);x.fillStyle='#102e49';x.fillRect(0,0,W,145);x.fillStyle='#09b9ae';x.fillRect(0,139,W,6);
  if(logo){x.save();x.beginPath();x.arc(63,65,36,0,Math.PI*2);x.clip();x.drawImage(logo,27,29,72,72);x.restore();}
  const left=logo?116:margin;x.fillStyle='#fff';x.font='bold 23px Arial';x.fillText(club,left,45,W-left-30);
  x.font='bold 30px Arial';x.fillText('OYUNCU DOSYASI',left,86,W-left-30);
  x.font='20px Arial';x.fillText(scope==='all'?'Tüm sezonlar':scope,left,118);
  x.fillStyle='#133450';x.font='bold 32px Arial';y=184;
  for(const line of wrap(x,String(p.full_name||'').toLocaleUpperCase('tr-TR'),W-margin*2)){x.fillText(line,margin,y);y+=38;}
  y+=13;
 }
 function heading(title){x.font='bold 22px Arial';const lines=wrap(x,title,W-margin*2-26);const height=lines.length*27+17;
  if(y+height+40>bottom)start();x.fillStyle='#146477';x.fillRect(margin,y,W-margin*2,height);x.fillStyle='#fff';lines.forEach((l,i)=>x.fillText(l,margin+13,y+27+i*27));y+=height+13;
 }
 start();
 for(const section of sections){
  heading(section.title);x.font='23px Arial';
  if(section.chart?.some(n=>n!=null&&n>=0&&n<=10)){
   if(y+145>bottom){start();heading(section.title+' · DEVAM');}
   const top=y+12,base=top+100,left=margin+30,step=(W-margin*2-60)/Math.max(1,section.chart.length-1);
   x.strokeStyle='#aac2cf';x.lineWidth=2;x.beginPath();x.moveTo(left,top);x.lineTo(left,base);x.lineTo(W-margin-15,base);x.stroke();
   let prev=null;
   section.chart.forEach((n,i)=>{if(n==null||n<0||n>10){prev=null;return;}const xx=left+i*step,yy=base-n*10;if(prev){x.strokeStyle='#008e87';x.lineWidth=4;x.beginPath();x.moveTo(prev[0],prev[1]);x.lineTo(xx,yy);x.stroke();}x.fillStyle='#008e87';x.beginPath();x.arc(xx,yy,5,0,Math.PI*2);x.fill();x.font='bold 17px Arial';x.fillStyle='#173953';x.fillText(fmt(n),xx-8,yy-9);prev=[xx,yy];});y=base+28;
  }
  for(const item of section.lines){
   x.font='23px Arial';const lines=wrap(x,item,W-margin*2-20);
   for(const line of lines){
    if(y+31>bottom){start();heading(section.title+' · DEVAM');x.font='23px Arial';}
    x.fillStyle='#173953';x.fillText(line,margin+8,y+23);y+=31;
   }
   y+=9;
  }
  y+=13;
 }
 canvases.forEach((page,i)=>{const ctx=page.getContext('2d');ctx.fillStyle='#d2e1e8';ctx.fillRect(margin,H-49,W-2*margin,2);ctx.font='18px Arial';ctx.fillStyle='#36566a';ctx.fillText('MKSK 2008 · '+(i+1)+' / '+canvases.length,margin,H-20);});
 return canvases;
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
 if(!canReportShare()||!can('statistics')||document.querySelector('.mde[open]'))return;
 const d=node('dialog',null,'mde');d.dataset.exportUi='true';d.innerHTML=
  '<header><h2>OYUNCU DOSYASI · PAYLAŞ / İNDİR</h2><button type="button" data-close>KAPAT ×</button></header>'+
  '<p class="mde-note">Tüm kayıtlı maçlar ve sezon özetleri seçilen döneme göre hazırlanır.</p>'+
  '<label>DÖNEM<select data-scope></select></label>'+
  '<label class="mde-check"><input type="checkbox" data-private><span>Yetkim olan özel bölümleri de ekle (ceza, izin, gelişim raporu ve ödüller). Paylaşmadan önce kontrol et.</span></label>'+
  '<div class="mde-actions"><button type="button" data-build>GÖRSELİ HAZIRLA</button></div>'+
  '<p role="status" class="mde-note"></p><div data-result hidden><label>GÖRSEL SAYFASI<select data-page></select></label><canvas></canvas>'+
  '<div class="mde-actions"><button type="button" data-share>TÜM SAYFALARI PAYLAŞ</button><button type="button" data-download>BU SAYFAYI İNDİR</button></div></div>';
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
 function paint(){const src=canvases[Number(page.value)];if(!src)return;const dst=q('canvas');dst.width=src.width;dst.height=src.height;dst.getContext('2d').drawImage(src,0,0);}
 page.onchange=paint;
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
 q('[data-download]').onclick=async()=>{try{const i=Number(page.value);download(await asBlob(canvases[i]),filename(i));status.textContent='Görsel indirilmeye hazırlandı.';}catch{status.textContent='Görsel indirilemedi.';}};
 q('[data-share]').onclick=async()=>{
  if(!canReportShare()||!can('statistics')||!files.length)return;
  if(priv.checked&&!confirm('Özel bilgiler paylaşılacak. Alıcıları kontrol ettin mi?'))return;
  try{
   if(navigator.canShare?.({files})){await navigator.share({files,title:'MKSK Oyuncu Dosyası'});status.textContent='Paylaşım tamamlandı.';}
   else status.textContent='Bu tarayıcı tüm sayfaları birlikte paylaşamıyor. Sayfaları seçip indirerek paylaşabilirsin.';
  }catch(e){if(e.name!=='AbortError')status.textContent='Paylaşılamadı. Sayfaları indirerek paylaşabilirsin.';}
 };
}