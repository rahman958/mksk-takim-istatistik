// Searchable player pickers retain the original form controls and show the selected names.
const selector='select[name="player_id"],select[name="player"],select[name="recipient"],select.qe-player,select.cm-mail-player';
const normalize=v=>String(v||'').toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const pickers=new WeakMap();
function install(select){
 if(pickers.has(select)){pickers.get(select).sync();return;}
 const anchor=select.closest('label')||select,host=document.createElement('div');host.className='mksk-player-picker';
 const search=document.createElement('input');search.type='search';search.placeholder='İsim veya forma numarası ara';search.setAttribute('aria-label','Oyuncu ara');
 const results=document.createElement('div');results.className='mksk-picker-results';results.hidden=true;
 const chosen=document.createElement('div');chosen.className='mksk-picker-chosen';chosen.setAttribute('aria-live','polite');
 const hasSearch=!!select.closest('.qe-pick')?.querySelector('.qe-search');
 if(!hasSearch)host.append(search,results);host.append(chosen);anchor.before(host);
 function sync(){
  chosen.replaceChildren();const selected=[...select.selectedOptions].filter(o=>o.value&&!o.disabled);
  if(!selected.length){const empty=document.createElement('small');empty.textContent='Henüz kişi seçilmedi';chosen.append(empty);}
  for(const o of selected){const chip=document.createElement('span');chip.textContent='✓ '+o.textContent.trim();chosen.append(chip);}
 }
 function choose(value){
  if(select.disabled)return;
  select.value=value;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));search.value='';results.hidden=true;sync();
 }
 search.oninput=()=>{
  const q=normalize(search.value).trim();results.replaceChildren();results.hidden=!q;if(!q)return;
  const options=[...select.options].filter(o=>o.value&&!o.disabled&&normalize(o.textContent).includes(q));
  if(!options.length){results.textContent='Eşleşen kişi yok.';return;}
  for(const o of options.slice(0,12)){const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.onclick=()=>choose(o.value);results.append(b);}
 };
 select.addEventListener('change',sync);pickers.set(select,{sync});sync();
}
function scan(root){if(root.nodeType!==1&&root!==document)return;if(root.matches?.(selector))install(root);root.querySelectorAll?.(selector).forEach(install);}
function styles(){const s=document.createElement('style');s.textContent=`
.mksk-player-picker{display:grid;gap:6px;margin:8px 0;grid-column:1/-1;min-width:0}
.mksk-player-picker input{width:100%!important;min-width:0!important;box-sizing:border-box!important;min-height:42px;font-size:16px!important}
.mksk-picker-chosen{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.mksk-picker-chosen span{background:#087b80;color:white;border-radius:20px;padding:7px 11px;font:700 13px Arial;overflow-wrap:anywhere;max-width:100%}
.mksk-picker-chosen small{color:#526b80}
.mksk-picker-results:not([hidden]){display:grid;max-height:210px;overflow:auto;gap:4px;background:#f1f6fc;color:#17354f;padding:5px;border-radius:9px}
.mksk-picker-results button{min-height:40px;text-align:left;border:1px solid #9db7ca;border-radius:7px;background:white;color:#17354f!important;-webkit-text-fill-color:#17354f!important;padding:8px;white-space:normal;overflow-wrap:anywhere}
`;document.head.append(s);}
styles();scan(document);
let queued=false;const observer=new MutationObserver(records=>{
 if(queued)return;
 const relevant=records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(selector)||n.querySelector?.(selector)||n.tagName==='OPTION'&&n.closest(selector))));
 if(relevant){queued=true;requestAnimationFrame(()=>{queued=false;scan(document);});}
});observer.observe(document.body,{childList:true,subtree:true});
