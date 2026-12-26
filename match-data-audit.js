export function auditMatchData(cards,players,season){
 const labels={matches:'Maç',goals:'Gol',assists:'Asist',man_of_match:'Maçın adamı',goals_conceded:'Yenilen gol'};
 const byId=new Map(players.map(p=>[p.id,p]));
 const scores=[],unrated=[],outside=[];
 for(const card of cards){
  const entries=(card.player_entries||[]).filter(e=>e.played!==false);
  const goals=entries.reduce((n,e)=>n+Number(e.goals||0),0),gap=Number(card.our_score)-goals;
  if(gap!==0)scores.push({card,goals,gap});
  const missing=[];
  for(const e of entries){
   const player=byId.get(e.player_id);
   // Puan uyarıları yalnızca mevcut takım oyuncuları için geçerlidir.
   if(player&&(e.points==null||e.points===''))missing.push(player.full_name||'Oyuncu');
   if(player&&((player.joined_at&&card.match_date<player.joined_at)||(player.team_left_on&&card.match_date>player.team_left_on)))outside.push({card,player});
  }
  if(missing.length)unrated.push({card,names:missing});
 }
 const seasonOnlyConceded=[];
 const playersWithDifferences=players.flatMap(player=>{
  const stat=(player.player_season_stats||[]).find(s=>s.season===season)||{};
  const played=cards.filter(c=>(c.player_entries||[]).some(e=>e.player_id===player.id&&e.played!==false));
  const entries=played.flatMap(c=>c.player_entries.filter(e=>e.player_id===player.id&&e.played!==false));
  const totals={matches:played.length,goals:0,assists:0,man_of_match:0,goals_conceded:0};
  for(const e of entries)for(const key of ['goals','assists','man_of_match','goals_conceded'])totals[key]+=e[key]===true?1:Number(e[key]||0);
  // Older season totals may include matches without individual cards.
  const seasonConceded=Number(stat.goals_conceded||0);
  if(seasonConceded>totals.goals_conceded)seasonOnlyConceded.push({player,season:seasonConceded,cards:totals.goals_conceded});
  const fields=Object.keys(labels).filter(key=>Number(stat[key]||0)!==totals[key]&&!(key==='goals_conceded'&&seasonConceded>totals.goals_conceded)).map(key=>({key,label:labels[key],season:Number(stat[key]||0),cards:totals[key]}));
  return fields.length?[{player,fields,played}]:[];
 });
 return {scores,players:playersWithDifferences,unrated,outside,seasonOnlyConceded};
}
