export function matchGrade(value){if(value===null||value===undefined||value==='')return null;const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=10?n:null;}
export function formatMatchGrade(value){const n=matchGrade(value);return n===null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' / 10';}
export function gradePairHtml(rating={}){return '<div class="club-grade-pair"><div><span>SON MAÇ PUANI</span><strong>'+formatMatchGrade(rating?.last_match_rating)+'</strong></div><div><span>MAÇ PUANI ORTALAMASI</span><strong>'+formatMatchGrade(rating?.average_rating)+'</strong></div></div>';}
export function winStreakValue(o={}){return o.win_streak_complete===true&&Number.isInteger(o.win_streak)&&o.win_streak>=0?String(o.win_streak):'—';}
export function winStreakNote(o={}){if(o.win_streak_complete!==true)return 'Galibiyet serisi için sezonun tüm tarihli maç kayıtları gerekli.';if(!o.win_streak)return 'Son maç galibiyet değil. Beraberlik ve mağlubiyet seriyi keser.';const date=String(o.win_streak_started||'').slice(0,10).split('-').reverse().join('.');return (date?date+' tarihinden beri ':'')+o.win_streak+' maç üst üste galibiyet. Beraberlik ve mağlubiyet seriyi keser.';}
export function seasonTrend(player={}){
 const history=player.performance_history||[],cut=Math.floor(history.length/2);
 if(cut<2)return {label:'VERİ YETERSİZ',rows:[],first:cut,last:history.length-cut,up:0,down:0};
 const first=history.slice(0,cut),last=history.slice(cut),keeper=/^(GK|KL|KALECİ|KALECI|KALE)$/.test(String(player.position||'').toLocaleUpperCase('tr-TR'));
 const definitions=keeper?[['points','PUAN ORTALAMASI'],['goals_conceded','YENİLEN GOL / MAÇ'],['man_of_match','MAÇIN ADAMI / MAÇ']]:[['points','PUAN ORTALAMASI'],['contribution','GOL + ASİST / MAÇ'],['man_of_match','MAÇIN ADAMI / MAÇ']];
 const mean=(games,key)=>{const values=games.map(g=>key==='points'?matchGrade(g[key]):key==='contribution'?(g.goals==null||g.assists==null?null:Number(g.goals)+Number(g.assists)):g[key]==null?null:Number(g[key])).filter(v=>v!==null&&Number.isFinite(v));return values.length>=2?values.reduce((s,n)=>s+n,0)/values.length:null;};
 const rows=definitions.map(([key,label])=>{const a=mean(first,key),b=mean(last,key),delta=a===null||b===null?null:(b-a)*(key==='goals_conceded'?-1:1),threshold=key==='points'?.5:Math.max(.1,Math.abs(a||0)*.1);return {key,label,a,b,change:delta===null?null:Math.abs(delta)<threshold?0:Math.sign(delta)};});
 const valid=rows.filter(r=>r.change!==null),up=valid.filter(r=>r.change>0).length,down=valid.filter(r=>r.change<0).length;
 return {label:!valid.length?'VERİ YETERSİZ':up>down?'YÜKSELİŞTE':down>up?'DÜŞÜŞTE':'DENGELİ',rows,first:first.length,last:last.length,up,down};
}
export function seasonTrendHtml(player={}){
 const trend=seasonTrend(player),fmt=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumFractionDigits:2});
 if(!trend.rows.length)return '<b>VERİ YETERSİZ</b><p class="club-comparison-empty">Sezon eğilimi için en az 4 kayıtlı maç gerekir.</p>';
 return '<b>'+trend.label+'</b><p class="club-comparison-empty">SEZON GENELİ · İLK '+trend.first+' MAÇ / SON '+trend.last+' MAÇ · '+trend.up+' ALANDA ARTIŞ, '+trend.down+' ALANDA AZALIŞ</p><details class="club-form-comparison"><summary>GENEL EĞİLİMİN HESABI</summary><table><thead><tr><th>ALAN</th><th>İLK '+trend.first+'</th><th>SON '+trend.last+'</th></tr></thead><tbody>'+trend.rows.map(r=>'<tr><td>'+r.label+'</td><td>'+fmt(r.a)+'</td><td>'+fmt(r.b)+'</td></tr>').join('')+'</tbody></table><small>Sezonun bütün kayıtlı maçları kullanılır. Değerler maç başınadır. Gol ve asist aynı katkı alanında değerlendirilir. Artan alanlar fazlaysa yükselişte, azalanlar fazlaysa düşüşte; eşitse dengeli. Puanda 0,5; diğer alanlarda en az 0,1 ve %10 fark aranır. Kalecilerde yenilen golün azalması artı sayılır. Boş puanlar ortalamaya katılmaz. Bu etiket takım içi sıralama değildir.</small></details>';
}
export function resultStreakText(o={}){if(o.win_streak_complete!==true)return 'Seri için maç kayıtları tamamlanmalı';if(o.win_streak>0)return o.win_streak+' maçtır kazanıyoruz';if(o.loss_streak>0)return o.loss_streak+' maçtır kaybediyoruz';return 'Devam eden seri yok';}
