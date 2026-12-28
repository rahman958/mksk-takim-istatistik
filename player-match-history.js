import {shareButton} from './statistics-share.js?v=20261228-share-permission-1';
// Read-only, season-filtered player match history.
const normal = s => String(s ?? '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
const dateText = d => d ? String(d).slice(0,10).split('-').reverse().join('.') : 'Tarih yok';
const valueText = n => n == null ? '—' : String(n);
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
async function pages(makeQuery) {
  const rows = [];
  for (let start = 0; ; start += 500) {
    const {data,error} = await makeQuery().range(start,start+499);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < 500) return rows;
  }
}
function styles() {
  if (document.getElementById('player-match-history-style')) return;
  const css = node('style');
  css.id = 'player-match-history-style';
  css.textContent = '.pmh-dialog{box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-width:100%;max-height:88dvh;overflow:auto;border:1px solid #9bbacb;border-radius:18px;padding:16px;background:#f2f7fa;color:#173953;font:inherit;overscroll-behavior:contain}.pmh-dialog::backdrop{background:#10273eaa}.pmh-dialog *{box-sizing:border-box;min-width:0}.pmh-head{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#173953;color:white;padding:12px;border-radius:12px}.pmh-head h2{font-size:17px;margin:0;overflow-wrap:anywhere}.pmh-dialog button{font:inherit;cursor:pointer;border:1px solid #9bbacb;border-radius:9px;background:white;color:#173953;padding:9px;white-space:normal;overflow-wrap:anywhere}.pmh-head button{background:#245674;color:white}.pmh-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.pmh-filters label{display:grid;gap:4px;font-size:12px;font-weight:700}.pmh-filters input,.pmh-filters select{width:100%;padding:10px;border:1px solid #9bbacb;border-radius:8px;background:white;color:#173953;font:inherit}.pmh-person{margin:7px 0;border:1px solid #b5cad7;border-radius:11px;overflow:hidden;background:#fff}.pmh-person>button{width:100%;display:flex;justify-content:space-between;gap:8px;text-align:left;border:0;border-radius:0;font-weight:700}.pmh-person>button[aria-expanded=true]{background:#d9efed;color:#12485b}.pmh-details{padding:9px;background:#e8f2f5}.pmh-match{padding:9px;margin:6px 0;background:white;border:1px solid #bdd1dc;border-radius:8px;overflow-wrap:anywhere}.pmh-match strong,.pmh-match small{display:block}.pmh-match small{margin-top:4px;color:#385870}.pmh-note{font-size:12px;line-height:1.5;color:#385870}.pmh-dialog [hidden]{display:none!important}@media(max-width:480px){.pmh-dialog{padding:10px}.pmh-filters{grid-template-columns:1fr}.pmh-head h2{font-size:15px}}';
  document.head.append(css);
}
export function openPlayerMatchHistory(db, currentSeason) {
  if (!db) return;
  styles();
  const existing = document.querySelector('.pmh-dialog');
  if (existing?.open) return;
  const d = node('dialog',null,'pmh-dialog');
  d.innerHTML = '<header class="pmh-head"><h2>OYUNCU MAÇ GEÇMİŞİ</h2><button type="button" data-close>KAPAT ×</button></header><div class="pmh-filters"><label>OYUNCU ARA<input type="search" placeholder="İsim veya forma numarası"></label><label>SEZON<select></select></label></div><p class="pmh-note" role="status">Yükleniyor…</p><div class="pmh-list"></div>';
  document.body.append(d);
  d.querySelector('[data-close]').onclick = () => d.close();
  d.onclose = () => d.remove();
  d.showModal();
  const search=d.querySelector('input'), season=d.querySelector('select'), list=d.querySelector('.pmh-list'), status=d.querySelector('[role=status]');
  let players=[], cards=[], selected=null, generation=0;
  const legacyCache = new Map();
  function cardRows(p, scope) {
    const rows=[];
    for (const c of cards) {
      if (scope && c.season!==scope) continue;
      const e=(c.player_entries || []).find(x=>x.player_id===p.id && x.played!==false);
      if (e) rows.push({date:c.match_date,opponent:c.opponent,season:c.season,goals:e.goals,assists:e.assists,points:e.points,conceded:e.goals_conceded,award:e.man_of_match,score:c.our_score==null||c.opponent_score==null?'':c.our_score+'–'+c.opponent_score,source:'Maç kartı'});
    }
    return rows;
  }
  async function legacy(p) {
    if (!legacyCache.has(p.id)) {
      const promise=pages(()=>db.from('player_match_history').select('season,match_date,opponent,points,goals,assists,goals_conceded').eq('player_id',p.id).or('cancelled.is.null,cancelled.eq.false').order('match_date').order('id'));
      legacyCache.set(p.id,promise);
      promise.catch(()=>legacyCache.delete(p.id));
    }
    return legacyCache.get(p.id);
  }
  async function fill(p, box, ticket) {
    box.textContent='Maçlar yükleniyor…';
    try {
      const old=await legacy(p);
      if (ticket!==generation || !box.isConnected) return;
      const scope=season.value, rows=cardRows(p,scope);
      const extras=old.filter(r=>!scope||r.season===scope);
      const duplicateDates=new Set();
      for (const h of extras) {
        const same=rows.filter(r=>r.date===h.match_date && r.season===h.season);
        const exact=same.some(r=>normal(r.opponent)===normal(h.opponent));
        if (exact || (same.length===1 && extras.filter(x=>x.match_date===h.match_date&&x.season===h.season).length===1)) continue;
        if (same.length) duplicateDates.add(h.match_date);
        rows.push({date:h.match_date,opponent:h.opponent,season:h.season,goals:h.goals,assists:h.assists,points:h.points,conceded:h.goals_conceded,score:'',source:'Eski maç geçmişi'});
      }
      rows.sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
      box.replaceChildren();
      const stat=(p.player_season_stats||[]).find(s=>s.season===scope);
      if (stat) box.append(node('p','Sezon toplamı · '+stat.matches+' maç · '+stat.goals+' gol · '+stat.assists+' asist · '+stat.goals_conceded+' yenilen gol','pmh-note'));
      box.append(node('p',rows.length+' kayıtlı maç satırı · Tarih sırasıyla','pmh-note'));
      if (duplicateDates.size) box.append(node('p','Aynı tarihte birden fazla kayıt var; satırları kontrol et.','pmh-note'));
      if (!rows.length) box.append(node('p','Bu dönemde tarihli maç kaydı bulunamadı.','pmh-note'));
      if(rows.length)box.append(shareButton('OYUNCU MAÇ GEÇMİŞİ',()=>['MECİDİYE KARAHİSAR SPOR KULÜBÜ','OYUNCU MAÇ GEÇMİŞİ · '+p.full_name,scope||'Tüm sezonlar',...rows.map(r=>[dateText(r.date),r.opponent,'Gol '+valueText(r.goals),'Asist '+valueText(r.assists),'Puan '+valueText(r.points),'Yenilen gol '+valueText(r.conceded),r.award==null?'':'Maçın adamı '+(Number(r.award)>0?'Evet':'Hayır')].filter(Boolean).join(' · '))].join('\n')));
      for (const r of rows) {
        const item=node('article',null,'pmh-match');
        item.append(node('strong',dateText(r.date)+' · '+(r.opponent||'Rakip belirtilmedi')));
        item.append(node('small','Gol '+valueText(r.goals)+' · Asist '+valueText(r.assists)+' · Puan '+valueText(r.points)));
        item.append(node('small','Maçın adamı '+(r.award==null?'—':Number(r.award)>0?'✅ Evet':'Hayır')));
        const isKeeper=/^(gk|kl|k|kaleci)$/i.test(String(p.position||'').trim());
        item.append(node('small','Yediği gol '+(isKeeper||Number(r.conceded)>0?valueText(r.conceded):'—')+(r.score?' · Skor '+r.score:'')+' · '+r.source));
        box.append(item);
      }
    } catch(error) {
      if(ticket===generation && box.isConnected) box.textContent='Geçmiş yüklenemedi. Oyuncuyu yeniden açarak dene.';
    }
  }
  function draw() {
    generation++;
    const ticket=generation, q=normal(search.value), scope=season.value;
    const shown=players.filter(p=>normal(p.full_name+' '+(p.jersey_number??'')).includes(q));
    list.replaceChildren();
    status.textContent=shown.length+' oyuncu';
    for (const p of shown) {
      const wrap=node('section',null,'pmh-person'), b=node('button');
      b.type='button';
      b.setAttribute('aria-expanded',String(selected===p.id));
      b.append(node('span',p.full_name.toLocaleUpperCase('tr-TR')));
      b.append(node('span',selected===p.id?'−':'+'));
      b.onclick=()=>{selected=selected===p.id?null:p.id;draw();};
      wrap.append(b);list.append(wrap);
      if(selected===p.id) {
        const box=node('div',null,'pmh-details');wrap.append(box);
        void fill(p,box,ticket);
      }
    }
  }
  async function load() {
    try {
      const result=await Promise.all([
        pages(()=>db.from('players').select('id,full_name,jersey_number,position,player_season_stats(season,matches,goals,assists,goals_conceded)').is('archived_at',null).is('team_left_on',null).eq('access_disabled',false).order('id')),
        pages(()=>db.from('club_match_entries').select('id,season,match_date,opponent,our_score,opponent_score,player_entries').is('cancelled_at',null).order('id'))
      ]);
      if(!d.open) return;
      players=result[0].sort((a,b)=>a.full_name.localeCompare(b.full_name,'tr'));cards=result[1];
      const seasons=new Set([currentSeason,...cards.map(c=>c.season),...players.flatMap(p=>(p.player_season_stats||[]).map(s=>s.season))].filter(Boolean));
      for(const s of [...seasons].sort().reverse()) season.add(new Option(s,s));
      season.add(new Option('Tüm sezonlar',''));
      season.value=currentSeason;
      search.oninput=draw;season.onchange=()=>{selected=null;draw();};draw();
    } catch(error) {
      if(!d.open) return;
      status.textContent='Geçmiş yüklenemedi. Bağlantıyı ve erişim yetkini kontrol edip yeniden dene.';
      const retry=node('button','Yeniden dene');retry.type='button';retry.onclick=()=>{retry.remove();status.textContent='Yükleniyor…';void load();};list.replaceChildren(retry);
    }
  }
  void load();
}
