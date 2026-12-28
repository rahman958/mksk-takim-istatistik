export function installPlayerNameCase(db){
 if(!db)return;
 if(window.__mkskNameCase){window.__mkskNameCase.refresh(db);return;}
 let re=null,loading=false,loadedAt=0,queue=[],scheduled=false;
 const upper=s=>String(s||'').toLocaleUpperCase('tr-TR');
 function convert(s){return re&&typeof s==='string'?s.replace(re,(_,prefix,name)=>prefix+upper(name)):s;}
 function enqueue(n){if(!n)return;queue.push(n);if(!scheduled){scheduled=true;requestAnimationFrame(flush);}}
 function process(n){
  if(n.nodeType===3){const el=n.parentElement;if(!el||el.closest('script,style,textarea,input,[contenteditable],code,pre'))return;
   const v=convert(n.data);if(v!==n.data){const opt=el.closest('option');if(opt&&!opt.hasAttribute('value'))opt.value=opt.value;n.data=v;}return;}
  if(n.nodeType!==1&&n.nodeType!==9)return;
  if(n.nodeType===1&&n.matches('script,style,textarea,input,[contenteditable],code,pre'))return;
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())process(t);
 }
 function flush(){scheduled=false;const nodes=queue.splice(0,100);if(re)nodes.forEach(process);if(queue.length&&!scheduled){scheduled=true;requestAnimationFrame(flush);}}
 async function refresh(client){
  if(loading||Date.now()-loadedAt<300000)return;loading=true;
  try{let names=[];for(let i=0;;i+=500){const r=await client.from('players').select('full_name').order('full_name').range(i,i+499);if(r.error)throw r.error;names.push(...r.data.map(x=>x.full_name).filter(Boolean));if(r.data.length<500)break;}
   const variants=[...new Set(names)].sort((a,b)=>b.length-a.length).map(n=>[...n].map(ch=>{if(/\s/u.test(ch))return '\\s+';const chars=[...new Set([ch,ch.toLocaleUpperCase('tr-TR'),ch.toLocaleLowerCase('tr-TR')])];return '(?:'+chars.map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')';}).join(''));
   re=variants.length?new RegExp('(^|[^\\p{L}\\p{N}])('+variants.join('|')+')(?=$|[^\\p{L}\\p{N}])','giu'):null;loadedAt=Date.now();enqueue(document.body);
  }catch{}finally{loading=false;}
 }
 for(const key of ['fillText','strokeText','measureText']){const proto=window.CanvasRenderingContext2D?.prototype,base=proto?.[key];if(base)proto[key]=function(t,...args){return base.call(this,convert(t),...args);};}
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')enqueue(m.target);else for(const n of m.addedNodes)enqueue(n);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
 window.__mkskNameCase={refresh};void refresh(db);
}
