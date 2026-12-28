import {openExport} from './report-export.js?v=20261228-share-permission-1';
const f=v=>v==null||v===''?'—':typeof v==='number'?v.toLocaleString('tr-TR',{maximumFractionDigits:2}):String(v);
export function playerStatsText(p,season,rows=[]){
 const r=p||{};return ['MECİDİYE KARAHİSAR SPOR KULÜBÜ','OYUNCU İSTATİSTİKLERİ',r.full_name||r.name||'Oyuncu',season||'',r.jersey_number==null?'':'Forma no: '+r.jersey_number,
 'Maç: '+f(r.matches)+' · Gol: '+f(r.goals)+' · Asist: '+f(r.assists),'Yenilen gol: '+f(r.goals_conceded)+' · Maçın adamı: '+f(r.man_of_match),
 'Puan ortalaması: '+f(r.average_rating)+' / 10','Katılım: '+(r.participation_percent==null?'—':f(r.participation_percent)+'%')+' · Kaçırdığı maç: '+f(r.missed_matches),
 ...rows.map(({match:m,entry:e})=>[String(m.match_date||'').slice(0,10).split('-').reverse().join('.'),m.opponent,'Gol '+f(e.goals),'Asist '+f(e.assists),'Puan '+f(e.points),'Yenilen gol '+f(e.goals_conceded)].join(' · '))].filter(Boolean).join('\n');
}
export function openStatisticsShare(title,text){openExport(null,title,text);}
export function shareButton(title,getText){
 const b=document.createElement('button');b.type='button';b.textContent='WHATSAPP / PAYLAŞ';b.dataset.exportUi='true';b.dataset.reportShare='true';
 b.style.cssText='font:700 12px Arial;min-height:36px;padding:7px 10px;border:1px solid #408b83;border-radius:8px;background:#176b60;color:white;-webkit-text-fill-color:white;white-space:normal;max-width:100%;margin:5px 0';
 b.onclick=()=>openStatisticsShare(title,getText());return b;
}
