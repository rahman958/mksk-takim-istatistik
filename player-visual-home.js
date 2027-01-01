// Compact player home and season dossier. All figures come from the selected season.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v===null||v===undefined||v===''?'—':Number.isFinite(Number(v))?new Intl.NumberFormat('tr-TR',{maximumFractionDigits:1}).format(Number(v)):'—';
const n=v=>Number.isFinite(Number(v))&&v!==null&&v!==''?Number(v):null;
const key=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').trim().replace(/\s+/g,' ');
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
const date=v=>{if(!v)return '—';const d=new Date(String(v).length===10?v+'T12:00:00+03:00':v);return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Istanbul'}).format(d);};
const stamp=v=>{if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':date(v)+' · '+new Intl.DateTimeFormat('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'}).format(d);};
const paths={
 chart:'<path d="M3 20h18M6 16v-5m5 5V7m5 9V3"/>',
 trophy:'<path d="M8 3h8v7a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-5 2h10"/>',
 trend:'<path d="m3 17 6-6 4 4 8-10m-6 0h6v6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m3 0h3m-9 3h3"/>',
 bell:'<path d="M18 9a6 6 0 0 0-12 0c0 5-3 6-3 8h18c0-2-3-3-3-8Zm-8 11a2 2 0 0 0 4 0"/>',
 task:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8 13 3 3 5-6M9 4V2h6v2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 medal:'<circle cx="12" cy="15" r="5"/><path d="m8 11-4-8h5l3 6 3-6h5l-4 8"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-2 5h-4l-2-5 4-3Zm0-5v5m9 3-5 0m-2 5 3 4m-7-4-3 4m1-9-5 0"/>',
 star:'<path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>',
 link:'<path d="m10 14 4-4m-6 6-2 2a4 4 0 0 1-5-5l5-5a4 4 0 0 1 6 0m0 8a4 4 0 0 0 6 0l5-5a4 4 0 0 0-5-5l-2 2"/>',
 flag:'<path d="M5 21V3m0 1c5-4 8 4 15 0v11c-7 4-10-4-15 0"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||paths.chart)+'</svg>';
const cache=new Map(),views=new Map();
let styles=false;
function installStyle(){
 if(styles)return;styles=true;
 const s=document.createElement('style');s.id='mksk-player-visual-style';s.textContent=`
 #simple-player-menu.mksk-visual-host{background:#e8f4fb!important;border:1px solid #b7d5e4!important;padding:10px!important;border-radius:16px!important;overflow:visible!important;min-width:0!important}
 #simple-player-menu.mksk-visual-host>.profile-center-brand,#simple-player-menu.mksk-visual-host>.profile-center-main,#simple-player-menu.mksk-visual-host>.profile-center-mini,#simple-player-menu.mksk-visual-host>.profile-center-caption,#simple-player-menu.mksk-visual-host>.mksk-season-center,#simple-player-menu.mksk-visual-host>.player-home-performance{display:none!important}
 #player-view:has(#mksk-player-visual) #player-nav,#player-view:has(#mksk-player-visual) .welcome,#player-view:has(#mksk-player-visual[data-penalty-ready="true"]) #own-penalty-top,#player-view:has(#mksk-player-visual) #player-summary{display:none!important}
 #player-view:has(#mksk-player-visual) #player-message-quick:not(.pv-work-open){display:none!important}
 #player-view:has(#mksk-player-visual)>p,#player-view:has(#mksk-player-visual)>.so-leaders:not(.pv-legacy-visible),#player-view:has(#mksk-player-visual)>.self-player-card:not(.pv-legacy-visible),#player-view:has(#mksk-player-visual)>#player-phone-tools{display:none!important}
 #simple-player-menu.mksk-visual-host>.pv-more .so-leaders,#simple-player-menu.mksk-visual-host>.pv-more .self-player-card{margin:8px 0!important}
 #mksk-player-visual,#mksk-player-visual *{box-sizing:border-box}
 #mksk-player-visual{--navy:#05243e;--teal:#00d8d7;--ink:#10263a;--muted:#36556b;color:var(--ink)!important;font-family:Arial,Helvetica,sans-serif;text-align:left;min-width:0;overflow-wrap:anywhere;width:100%;font-size:13px;line-height:1.35}
 #mksk-player-visual svg{width:22px;height:22px;flex:none;display:block}
 #mksk-player-visual button{font:inherit!important;font-weight:800!important;cursor:pointer;white-space:normal!important;min-width:0;letter-spacing:0!important;text-transform:none!important;box-shadow:none!important}
 #mksk-player-visual button:focus-visible,#mksk-player-visual summary:focus-visible{outline:3px solid #008e9b!important;outline-offset:2px}
 #mksk-player-visual .pv-club{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;gap:10px;padding:12px 10px;background:linear-gradient(115deg,#05213b,#07344f);border-radius:13px 13px 0 0;color:white}
 body:has(#player-view:not(.hidden) #mksk-player-visual){background:#d8edf9!important}
 #mksk-player-visual .pv-club:before{content:'';position:absolute;z-index:-1;right:3%;top:-75%;width:23%;height:240%;background:#00d8d7;transform:skew(-32deg);opacity:.85}
 #mksk-player-visual .pv-logo{width:48px;height:48px;object-fit:contain;border-radius:50%;border:2px solid #d3f4ff;flex:none}
 #mksk-player-visual .pv-club-text{flex:1;min-width:0;border-left:1px solid #89b3c7;padding-left:10px}
 #mksk-player-visual .pv-club-text b{display:block;font-size:clamp(11px,3.3vw,18px);line-height:1.12;color:white;font-weight:900}
 #mksk-player-visual .pv-club-text small{display:block;color:var(--teal);font-weight:900;letter-spacing:.12em;margin-top:3px;font-size:11px}
 #mksk-player-visual .pv-club-actions{display:flex;gap:4px;align-items:center}
 #mksk-player-visual .pv-icon-btn{position:relative;padding:7px!important;background:#e1f4ff!important;border:1px solid #8bc9dc!important;border-radius:9px!important;color:#07334c!important;display:grid;place-items:center;min-height:36px}
 #mksk-player-visual .pv-icon-btn[data-pv="notifications"]{min-width:44px!important;min-height:44px!important;padding:8px!important;background:#173c54!important;color:#ffe16a!important;border:2px solid #ffd34d!important;border-radius:13px!important;box-shadow:0 0 0 3px #ffd34d,0 0 12px #ffd34d66!important;margin:3px}#mksk-player-visual .pv-icon-btn[data-pv="notifications"] svg{width:26px!important;height:26px!important}
 #mksk-player-visual .pv-icon-btn[data-pv="profile"]{background:#e1f4ff!important;color:#07556d!important;border-color:#86d8e5!important}
 #mksk-player-visual .pv-bell-count{position:absolute;right:-5px;top:-5px;min-width:17px;height:17px;display:grid;place-items:center;border:1px solid #8d5c00;border-radius:20px;background:#ffcd38;color:#312000;font-size:10px;font-weight:900;padding:0 3px;line-height:1}
 #mksk-player-visual .pv-body{padding:7px;background:linear-gradient(180deg,#f6fcff,#d9effb);border-radius:0 0 13px 13px;border:1px solid #a7cddd;display:grid;gap:7px;min-width:0}
 #mksk-player-visual .pv-identity{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(115deg,#06233d,#0b3452);color:white;border-radius:12px;padding:11px 14px 11px 20px;border-left:7px solid #00c8ce}
 #mksk-player-visual .pv-identity:before{content:'';position:absolute;inset:0 auto 0 0;width:8px;transform:skew(-18deg);background:#00a9b6}
 #mksk-player-visual .pv-watermark{position:absolute;z-index:0;right:10px;top:50%;transform:translateY(-50%);width:56px;height:56px;object-fit:contain;border-radius:50%;opacity:.42;pointer-events:none}
 #mksk-player-visual .pv-identity strong{display:block;color:white;font-size:clamp(19px,5.2vw,30px);font-weight:900;line-height:1.1;padding-right:58px;position:relative;z-index:1}
 #mksk-player-visual .pv-identity small{display:block;color:#21eeea;font-size:16px;font-weight:900;margin-top:3px;position:relative;z-index:1}
 #mksk-player-visual .pv-section{min-width:0;border:1px solid #a7cddd;border-radius:11px;background:linear-gradient(150deg,#f2faff,#d5edf9);overflow:hidden}
 #mksk-player-visual .pv-heading{display:flex;align-items:center;gap:7px;background:linear-gradient(110deg,#05223b,#0a3553);color:#fff;padding:7px 9px;border-radius:9px 9px 7px 7px;font-size:clamp(12px,3.4vw,16px);font-weight:900;line-height:1.15;position:relative;min-width:0}
 #mksk-player-visual .pv-heading svg{color:#29e2df;width:21px;height:21px}
 #mksk-player-visual .pv-heading>span:not(.pv-chip){flex:1;min-width:0}
 #mksk-player-visual .pv-chip{background:#16d9d5;color:#04263b;border-radius:6px;padding:3px 6px;font-size:10px;font-weight:900;white-space:nowrap}
 #mksk-player-visual .pv-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px}
 #mksk-player-visual .pv-stat{min-width:0;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:8px;background:linear-gradient(#f7fcff,#d4ecf8);border:1px solid #a5cadd;padding:5px 2px}
 #mksk-player-visual .pv-stat span{font-size:clamp(9px,2.45vw,12px);font-weight:800;color:#19384b;line-height:1.15;display:flex;align-items:center;justify-content:center;gap:3px}
 #mksk-player-visual .pv-stat svg{width:15px;height:15px;color:#008f88}
 #mksk-player-visual .pv-stat b{font-size:clamp(20px,5.8vw,29px);font-weight:900;line-height:1.1;color:#071f38}
 #mksk-player-visual .pv-meta{display:flex;align-items:center;justify-content:center;gap:6px;padding:5px 6px;background:#deeff8;border:1px solid #b2d5e6;border-radius:9px;color:#19394c;font-size:clamp(10px,2.6vw,12px);font-weight:800;text-align:center}
 #mksk-player-visual .pv-meta svg{width:16px;height:16px}
 #mksk-player-visual .pv-alert{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;background:linear-gradient(110deg,#ffe69a,#ffc52e);border:1px solid #d39c24;color:#302300;border-radius:9px;padding:8px 10px;font-weight:900;font-size:13px}
 #mksk-player-visual .pv-alert small{display:block;flex-basis:100%;font-size:11px;font-weight:700;overflow-wrap:anywhere}
 #mksk-player-visual .pv-leave{background:#d9f4ed;border-color:#75b8a8;color:#14574d}
 #mksk-player-visual .pv-content{padding:8px 10px}
 #mksk-player-visual .pv-contribution{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:800;color:#17394f}
 #mksk-player-visual .pv-contribution b{font-size:23px;color:#008d86}
 #mksk-player-visual .pv-track{height:9px;border-radius:20px;background:#aacbda;margin-top:6px;overflow:hidden}
 #mksk-player-visual .pv-track i{display:block;height:100%;border-radius:20px;background:#009d96}
 #mksk-player-visual .pv-chart{display:block;position:relative;padding:5px 4px}
 #mksk-player-visual .pv-point{text-align:center;min-width:0;position:relative;z-index:1;font-size:10px;font-weight:800;color:#27465b}
 #mksk-player-visual .pv-point b{display:inline-grid;place-items:center;color:white;background:#13893e;border:2px solid #f3fbff;border-radius:50%;height:clamp(29px,8vw,39px);width:clamp(29px,8vw,39px);font-size:13px}
 #mksk-player-visual .pv-point.low b{background:#bd3340}#mksk-player-visual .pv-point.mid b{background:#657382}
 #mksk-player-visual .pv-chart svg{width:100%!important;height:auto!important;max-width:100%;display:block;flex:none}
 #mksk-player-visual .pv-chart-line{position:absolute;left:0;top:4px;width:100%!important;height:42px!important;pointer-events:none;z-index:0}
 #mksk-player-visual .pv-chart-link{margin-left:auto!important;background:transparent!important;border:0!important;color:#006d72!important;font-size:10px!important;padding:2px!important}
 #mksk-player-visual .pv-row{width:100%;display:flex;align-items:center;gap:8px;background:linear-gradient(#edf8ff,#d4edf8)!important;color:#102e45!important;border:1px solid #a7cddd!important;border-radius:9px!important;padding:8px 10px!important;text-align:left;min-height:40px}
 #mksk-player-visual .pv-row>span{flex:1}#mksk-player-visual .pv-row svg{color:#153c54}
 #mksk-player-visual .pv-count{background:#009b98;color:white;border-radius:20px;min-width:24px;padding:2px 6px;text-align:center;font-size:12px}
 #mksk-player-visual .pv-open{background:#07314d!important;color:white!important;border:1px solid #39778c!important;border-radius:9px!important;padding:10px!important;text-align:center;width:100%}
 #mksk-player-visual .pv-dossier{display:grid;gap:8px;min-width:0}
 #mksk-player-visual .pv-mini-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;padding:7px 3px}
 #mksk-player-visual .pv-mini-grid>div{text-align:center;padding:3px;min-width:0;border-right:1px solid #8ab9d0}
 #mksk-player-visual .pv-mini-grid>div:last-child{border:0}
 #mksk-player-visual .pv-mini-grid span,#mksk-player-visual .pv-mini-grid b{display:block}#mksk-player-visual .pv-mini-grid span{font-size:10px;font-weight:800}#mksk-player-visual .pv-mini-grid b{font-size:22px;font-weight:900;line-height:1.25}
 #mksk-player-visual .pv-note{margin:0;padding:8px 10px;font-size:12px;color:#23475b;white-space:pre-wrap}
 #mksk-player-visual .pv-history{display:grid;gap:4px;padding:6px}
 #mksk-player-visual .pv-game{display:grid;grid-template-columns:75px minmax(0,1fr) 40px;align-items:center;gap:5px;padding:5px 3px;border-bottom:1px solid #add0e2;font-size:11px;font-weight:700}
 #mksk-player-visual .pv-game b{color:#007d75}#mksk-player-visual .pv-game em{background:#07845a;color:#fff;font-style:normal;border-radius:15px;text-align:center;padding:3px}
 body:has(#player-view:not(.hidden) #mksk-player-visual) .shell>.topbar,body:has(#player-view:not(.hidden) #mksk-player-visual) .shell>.mksk-header-tools,body:has(#player-view:not(.hidden) #mksk-player-visual) .club-foundation-banner{display:none!important}
 #player-view:has(#mksk-player-visual) > .card:has(#player-stats){display:none!important}
 #simple-player-menu.mksk-visual-host>.pv-more{margin-top:8px;border:1px solid #a7cddd;border-radius:10px;padding:8px;background:#eaf6fc;color:#17394f}
 #simple-player-menu.mksk-visual-host .pv-legacy-links{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}
 #simple-player-menu.mksk-visual-host .pv-legacy-links button{font-size:11px;padding:7px!important;border:1px solid #88b6c9!important;border-radius:8px!important;background:#e2f4fa!important;color:#153950!important}
 #simple-player-menu.mksk-visual-host>.pv-more>summary{font-size:12px;font-weight:800;cursor:pointer;padding:3px}
 #mksk-player-visual .pv-development{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}
 #mksk-player-visual .pv-development .pv-note{border-left:1px solid #a7cddd}
 body:has(#player-view:not(.hidden) #mksk-player-visual) #easy-bottom{background:#05243e!important;border-color:#268894!important}
 body:has(#player-view:not(.hidden) #mksk-player-visual) #easy-bottom button{background:transparent!important;color:#effcff!important;-webkit-text-fill-color:currentColor!important}
 body:has(#player-view:not(.hidden) #mksk-player-visual) #easy-bottom button[aria-current=true]{color:#20e2dc!important;background:#103f59!important}
 @media(max-width:380px){#mksk-player-visual .pv-club{gap:6px;padding:8px 6px}#mksk-player-visual .pv-logo{width:37px;height:37px}#mksk-player-visual .pv-club-text{padding-left:6px}#mksk-player-visual .pv-icon-btn{padding:5px!important}#mksk-player-visual .pv-stat svg{display:none}#simple-player-menu.mksk-visual-host{padding:5px!important}}
 `;document.head.append(s);
}
const heading=(label,ico,extra='')=>'<div class="pv-heading">'+icon(ico)+'<span>'+esc(label)+'</span>'+extra+'</div>';
const section=(label,ico,body,extra='')=>'<section class="pv-section">'+heading(label,ico,extra)+body+'</section>';
const stat=(label,value,ico)=>'<div class="pv-stat"><span>'+icon(ico)+esc(label)+'</span><b>'+esc(value)+'</b></div>';
const mini=items=>'<div class="pv-mini-grid">'+items.map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
const note=s=>'<p class="pv-note">'+esc(s)+'</p>';
function chart(games){
 const rows=games.filter(g=>g.status==='OYNADI').slice(0,5).reverse();
 if(!rows.length)return note('Henüz tarihli maç puanı yok.');
 const vals=rows.map(g=>n(g.points)),count=vals.length;
 const points=vals.map((v,i)=>[300*(i+.5)/count,v===null?33:54-Math.max(0,Math.min(10,v))*3.8]);
 const line=points.slice(1).map((p,i)=>{let q=points[i];return vals[i]===null||vals[i+1]===null?'':'<line x1="'+q[0]+'" y1="'+q[1]+'" x2="'+p[0]+'" y2="'+p[1]+'" stroke="#009d96" stroke-width="3"/>';}).join('');
 const dots=points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="15" fill="'+(vals[i]===null||vals[i]>=6&&vals[i]<7?'#657382':vals[i]<6?'#bd3340':'#13893e')+'" stroke="#f3fbff" stroke-width="2"/><text x="'+x+'" y="'+(y+4)+'" fill="white" font-size="11" font-weight="bold" text-anchor="middle">'+esc(num(vals[i]))+'</text><text x="'+x+'" y="77" fill="#27465b" font-size="10" font-weight="bold" text-anchor="middle">'+(i+1)+'. MAÇ</text>').join('');
 return '<div class="pv-chart"><svg viewBox="0 0 300 82" role="img" aria-label="Son maç puanlarım">'+line+dots+'</svg></div>';
}
async function fetchData(db,p,season,penaltyLoader,preview){
 const safe=async f=>{try{const r=await f();return r?.error?null:r?.data??null;}catch{return null;}};
 const [games,months,awards,leaves,penalties,reports,unread,dashboard]=await Promise.all([
  safe(()=>db.rpc('club_player_match_status',{p_player:p.id,p_season:season})),
  safe(()=>db.rpc('club_report_team_totals',{p_season:season})),
  safe(()=>db.from('club_season_awards').select('player_id,winner_name,category,metric_value,unit').eq('season',season).eq('published',true).is('deleted_at',null)),
  safe(()=>db.from('club_leave_periods').select('person_name,starts_on,ends_on,attendance_status,public_reason').eq('person_kind','player').eq('enabled',true).lte('starts_on',day()).gte('ends_on',day())),
  penaltyLoader?penaltyLoader().catch(()=>null):null,
  safe(()=>db.from('player_report_history').select('body,created_at').eq('player_id',p.id).is('deleted_at',null).order('created_at',{ascending:false}).limit(3)),
  preview?null:safe(()=>db.from('club_player_notifications').select('id,read_at').eq('player_id',p.id).is('read_at',null).limit(1000)),
  safe(()=>db.rpc('club_dashboard_totals',{p_season:season}))
 ]);
 return {dashboard,games:Array.isArray(games)?games:[],months,awards:Array.isArray(awards)?awards.filter(a=>a.player_id===p.id||(!a.player_id&&key(a.winner_name)===key(p.full_name))):[],leaves:Array.isArray(leaves)?leaves.filter(l=>key(l.person_name)===key(p.full_name)):[],penaltyReady:Array.isArray(penalties),penalties:Array.isArray(penalties)?penalties:[],reports:Array.isArray(reports)?reports:[],unread:Array.isArray(unread)?unread.length:null};
}
function render(root,{player:p,season,overview,taskCount,preview},data,view){
 const s=(p.player_season_stats||[]).find(x=>x.season===season)||{};
 overview=data?.dashboard?.players?.[p.id]||overview;
 const avg=n(overview?.average_rating),avgText=avg===null?'—':num(avg);
 const logo=new URL('./güncel logo.jfif',import.meta.url).href;
 const games=data?.games||[], goals=n(s.goals),assists=n(s.assists);
 const months=data?.months?Object.values(data.months):[];
 const totalGames=months.reduce((a,m)=>a+(n(m.games)||0),0);
 const teamMatches=n(data?.dashboard?.matches)??n(window.teamMatchCount);
 const teamGoals=months.length&&teamMatches!==null&&totalGames===teamMatches&&months.every(m=>n(m.goals)!==null)?months.reduce((a,m)=>a+Number(m.goals),0):null;
 const contribution=goals===null||assists===null?null:goals+assists;
 const pct=teamGoals>0&&contribution!==null?100*contribution/teamGoals:null;
 const club='<header class="pv-club"><img class="pv-logo" src="'+esc(logo)+'" alt="MKSK logosu"><div class="pv-club-text"><b>MECİDİYE KARAHİSAR<br>SPOR KULÜBÜ</b><small>MKSK 2008</small></div><div class="pv-club-actions"><button type="button" class="pv-icon-btn" data-pv="notifications" aria-label="Bildirimlerim">'+icon('bell')+(data?.unread>0?'<b class="pv-bell-count">'+esc(num(data.unread))+'</b>':'')+'</button><button type="button" class="pv-icon-btn" data-pv="profile" aria-label="Profilim">'+icon('user')+'</button></div></header>';
 const stats='<div class="pv-stats">'+stat('MAÇ',num(s.matches),'flag')+stat('GOL',num(s.goals),'ball')+stat('ASİST',num(s.assists),'link')+stat('PUAN ORT.',avgText,'star')+'</div>';
 let body='';
 if(view==='home'){
  body='<div class="pv-identity"><img class="pv-watermark" src="'+esc(logo)+'" alt=""><strong>'+esc(p.full_name)+'</strong><small>#'+esc(p.jersey_number??'—')+' · '+esc(p.position||'MEVKİ YOK')+'</small></div>'+
   section('KENDİ PERFORMANSIM','chart',stats,'<span class="pv-chip">'+esc(season)+'</span>')+
   '<div class="pv-meta">'+icon('clock')+'<span>İSTATİSTİKLERİN SON GÜNCELLEMESİ · '+esc(stamp(s.updated_at))+'</span></div>'+
   (data?.penalties||[]).map(x=>'<div class="pv-alert">🟨 KALAN CEZA '+esc(x.remaining)+' MAÇ <span>· '+esc(x.rule)+'</span><small>'+esc(x.reason)+'</small></div>').join('')+
   (data?.leaves||[]).map(l=>'<div class="pv-alert pv-leave">'+esc(l.attendance_status==='injured'?'SAKAT':l.attendance_status==='frozen'?'KAYDI DONUK':'İZİNLİ')+' · '+esc(date(l.ends_on))+' TARİHİNE KADAR<small>'+esc(l.public_reason||'')+'</small></div>').join('')+
   section('SEZONA KATKIM','target','<div class="pv-content"><div class="pv-contribution"><span><b>'+esc(num(contribution))+'</b> doğrudan gol katkısı</span><span>Takım gollerindeki pay <b>'+(pct===null?'—':'%'+esc(num(pct)))+'</b></span></div>'+(pct===null?'': '<div class="pv-track"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></div>')+'</div>')+
   section('SON 5 MAÇ PUANIM','trend',chart(games),'<button type="button" class="pv-chart-link" data-pv="form">FORM GRAFİĞİ ›</button>')+
   '<button type="button" class="pv-row" data-pv="tasks">'+icon('task')+'<span>GÖREVLERİM</span>'+(taskCount==null?'':'<b class="pv-count">'+esc(num(taskCount))+'</b>')+' ›</button>'+
   '<button type="button" class="pv-row" data-pv="notifications">'+icon('bell')+'<span>BİLDİRİMLERİM</span>'+(data?.unread==null?'':'<b class="pv-count">'+esc(num(data.unread))+'</b>')+' ›</button>'+
   '<button type="button" class="pv-open" data-pv="dossier">SEZON DOSYAM ›</button>';
 }else{
  const awardRows=(data?.awards||[]).map(a=>esc(a.category)+' · '+esc(num(a.metric_value))+' '+esc(a.unit||'')).join('\n');
  const achievements=awardRows||('Maçın adamı: '+num(s.man_of_match)+' kez');
  const training=mini([['ANTRENMAN',num(s.attendance_matches)],['GOL',num(s.attendance_goals)],['PUAN',num(s.attendance_points)]]);
  const goal=p.development_goal?'Gelişim hedefi: '+p.development_goal:'Gelişim hedefi kayıtlı değil.';
  const history=games.filter(g=>g.status==='OYNADI').map(g=>'<div class="pv-game"><span>'+esc(date(g.match_date))+'</span><span>MKSK <b>'+esc(num(g.our_score))+' – '+esc(num(g.opponent_score))+'</b> · '+esc(g.opponent)+'</span><em>'+esc(num(g.points))+'</em></div>').join('');
  body='<button type="button" class="pv-open" data-pv="home">‹ ANA EKRAN · '+esc(season)+'</button>'+
   '<div class="pv-dossier">'+
   section('BAŞARILARIM','trophy',note(achievements))+
   section('KENDİ GELİŞİMİM','trend','<div class="pv-development">'+chart(games)+note(goal)+'</div>')+
   section('MAÇ İSTATİSTİKLERİM','chart',stats)+
   section('ANTRENMAN İSTATİSTİKLERİM','flag',training)+
   section('SEZON KARNEM','medal',mini([['KATILIM',n(overview?.participation_percent)===null?'—':'%'+num(overview.participation_percent)],['PUAN ORT.',avgText],['MAÇIN ADAMI',num(s.man_of_match)]]))+
   section('MAÇ GEÇMİŞİM','calendar','<div class="pv-history">'+(history||note('Tarihli maç kaydı bulunamadı.'))+'</div>')+
   '</div>';
 }
 root.innerHTML=club+'<div class="pv-body">'+body+'</div>';
}
export function renderPlayerVisualHome(ctx){
 const box=document.getElementById('simple-player-menu'),brand=box?.querySelector('.profile-center-brand');
 if(!box||!brand||!ctx.player?.id)return;
 installStyle();
 const viewKey=ctx.player.id+':'+ctx.season;
 if(!['stats','hub_profile'].includes(ctx.page)){views.delete(viewKey);box.classList.remove('mksk-visual-host');box.querySelector('#mksk-player-visual')?.remove();return;}
 box.classList.add('mksk-visual-host');
 let root=box.querySelector('#mksk-player-visual');
 if(!root){root=document.createElement('div');root.id='mksk-player-visual';root.dataset.view=views.get(viewKey)||'home';brand.after(root);}
 let more=box.querySelector(':scope > .pv-more');
 if(!more){more=document.createElement('details');more.className='pv-more';const summary=document.createElement('summary');summary.textContent='DİĞER İŞLEMLER';more.append(summary);for(const child of [...box.children])if(child!==brand&&child!==root&&child!==more)more.append(child);box.append(more);}
 const k=ctx.player.id+':'+ctx.season+':'+!!ctx.preview;
 let entry=cache.get(k);
 if(!entry||Date.now()-entry.at>60000){
  entry={at:Date.now(),data:null};cache.set(k,entry);
  entry.promise=fetchData(ctx.db,ctx.player,ctx.season,ctx.penaltyLoader,ctx.preview).then(d=>{entry.data=d;return d;});
 }
 if(!more.querySelector('.pv-legacy-links')){
  const links=document.createElement('div');links.className='pv-legacy-links';
  for(const [label,selector] of [['SEZON LİDERLERİ','.so-leaders'],['OYUNCU KARTI','.self-player-card'],['TELEFONA EKLE','#player-phone-tools button']]){
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.onclick=()=>{const target=document.querySelector('#player-view '+selector);if(!target)return;if(selector.startsWith('#')){target.click();return;}target.classList.toggle('pv-legacy-visible');target.scrollIntoView({block:'start',behavior:'smooth'});};
   links.append(b);
  }
  more.append(links);
  more.addEventListener('toggle',()=>{if(!more.open)document.querySelectorAll('#player-view .pv-legacy-visible').forEach(e=>e.classList.remove('pv-legacy-visible'));});
 }
 const bindBell=()=>{
  root._bellObserver?.disconnect();
  const button=root.querySelector('[data-pv="notifications"]');
  if(!button||ctx.preview)return;
  const source=document.querySelector('.mksk-notification-bell[data-notification-scope="player"]');
  if(!source)return;
  const update=()=>{
   const count=source.querySelector('.notification-count');
   let badge=button.querySelector('.pv-bell-count');
   if(count&&!count.hidden&&count.textContent.trim()&&!source.hidden){
    if(!badge){badge=document.createElement('b');badge.className='pv-bell-count';button.append(badge);}
    badge.textContent=count.textContent.trim();
    button.setAttribute('aria-label','Bildirimlerim, '+badge.textContent+' okunmamış');
   }else{badge?.remove();button.setAttribute('aria-label','Bildirimlerim');}
  };
  update();
  const observer=new MutationObserver(update);
  observer.observe(source,{attributes:true,childList:true,subtree:true,characterData:true});
  root._bellObserver=observer;
 };
 const draw=()=>{
  if(!root.isConnected){root._bellObserver?.disconnect();return;}
  root.dataset.penaltyReady=String(!!entry.data?.penaltyReady);
  const view=root.dataset.view||'home';render(root,ctx,entry.data,view);
  bindBell();
  root.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{
   const a=b.dataset.pv;
   if(a==='home'||a==='dossier'){root.dataset.view=a;views.set(viewKey,a);draw();root.scrollIntoView({block:'start',behavior:'smooth'});return;}
   if(a==='notifications'){
    ctx.openNotifications();
    const dialog=[...document.querySelectorAll('dialog.mksk-notifications')].find(d=>d.open);
    if(dialog)dialog.addEventListener('close',()=>{cache.delete(k);if(root.isConnected)renderPlayerVisualHome(ctx);},{once:true});
    return;
   }
   if(a==='tasks'){ctx.openTasks();return;}
   if(a==='profile'){const d=document.createElement('dialog');d.style.cssText='width:min(390px,calc(100vw - 24px));border:1px solid #82b6c8;border-radius:15px;background:#e8f4fb;color:#10263a;padding:15px';d.innerHTML='<div style="background:#05243e;color:white;border-radius:9px;padding:12px;font-weight:900">OYUNCU PROFİLİM</div><p><b>'+esc(ctx.player.full_name)+'</b></p><p>FORMA · '+esc(ctx.player.jersey_number??'—')+'<br>MEVKİ · '+esc(ctx.player.position||'—')+'<br>DOĞUM · '+esc(date(ctx.player.birth_date))+'<br>TAKIMA GİRİŞ · '+esc(date(ctx.player.joined_at||ctx.player.team_entry_date||ctx.player.join_year))+'</p><button type="button" style="background:#086b73;color:white;border:0;border-radius:8px;padding:9px 16px">KAPAT</button> <button type="button" data-logout style="background:#173b58;color:white;border:0;border-radius:8px;padding:9px 16px">ÇIKIŞ YAP</button>';d.querySelector('button').onclick=()=>d.close();d.querySelector('[data-logout]').onclick=()=>{d.close();document.getElementById('logout')?.click();};d.onclose=()=>d.remove();document.body.append(d);d.showModal();return;}
   ctx.openPage({profile:'hub_profile',form:'form_graph',tasks:'staff_tasks'}[a]||a);
  });
 };
 draw();if(!entry.data)void entry.promise.then(draw);
}

