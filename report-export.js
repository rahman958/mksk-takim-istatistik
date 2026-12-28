import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';
let brand=null;
function loadBrand(){if(brand)return;const img=new Image();brand=img;img.src='./güncel logo.jfif';}
function visible(n){if(!(n instanceof Element))return true;const s=getComputedStyle(n);return !n.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&n.getClientRects().length>0;}
function capture(root){
 const lines=[];
 function walk(n){
  if(n.nodeType===Node.TEXT_NODE){const t=n.textContent.replace(/\s+/g,' ').trim();if(t)lines.push(t);return;}
  if(!(n instanceof Element)||!visible(n)||n.matches('[data-export-ui],script,style,svg,canvas,[hidden],[aria-hidden=true]'))return;
  if(n.matches('input,select,textarea')){
   if(n.matches('[type=password],[type=email],[type=hidden],[type=file],[type=search]'))return;
   if(n.matches('input[type=checkbox],input[type=radio]')){if(n.checked)lines.push('✓');return;}
   const v=n.tagName==='SELECT'?n.selectedOptions[0]?.textContent:n.value;if(v)lines.push(String(v));return;
  }
  if(n.matches('button')){if(n.getAttribute('aria-pressed')==='true')lines.push('Seçim · '+n.textContent.trim());return;}
  if(n.matches('nav'))return;
  if(n.tagName==='DETAILS'&&!n.open){const summary=n.querySelector('summary');if(summary)walk(summary);return;}
  for(const child of n.childNodes)walk(child);
 }
 walk(root);return lines.filter((x,i)=>x!==lines[i-1]).join('\n').slice(0,60000);
}
function style(){if(document.getElementById('mksk-export-style'))return;const s=document.createElement('style');s.id='mksk-export-style';s.textContent='.mksk-export-launch{display:block;margin:8px 0;padding:8px 12px;border:1px solid #588597;border-radius:9px;background:#176675!important;color:white!important;-webkit-text-fill-color:white!important;font:700 13px Arial;min-height:38px;max-width:100%;white-space:normal}.mksk-export-dialog{width:min(650px,calc(100vw - 20px));max-height:90dvh;overflow:auto;box-sizing:border-box;background:#eef5fa;color:#18394f;border:1px solid #789aad;border-radius:15px;padding:14px;font:15px Arial}.mksk-export-dialog::backdrop{background:#122c4599}.mksk-export-dialog *{box-sizing:border-box;min-width:0}.mksk-export-dialog h2{font-size:18px!important;color:#18394f!important;margin:4px 0}.mksk-export-dialog textarea{width:100%;min-height:180px;font:16px/1.45 Arial;background:white;color:#18394f;border:1px solid #8ba7bb;border-radius:8px;padding:9px}.mksk-export-dialog .me-actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.mksk-export-dialog button{background:#205979!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #548296;border-radius:8px;padding:9px 12px;min-height:40px;font:700 13px Arial;white-space:normal}.mksk-export-dialog canvas{display:block;width:100%;max-height:45dvh;object-fit:contain;background:white;border-radius:8px}.mksk-export-dialog select{font-size:16px!important;padding:6px;background:white;color:#18394f}.mksk-export-dialog p{font-size:13px;line-height:1.45}';document.head.append(s);}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function canvasPages(text,title){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=900;ctx.font='24px Arial';
 const lines=[];for(const para of text.split('\n')){if(!para.trim()){lines.push('');continue;}let line='';for(const word of para.split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>800&&line){lines.push(line);line=word;}else line=next;}lines.push(line);}
 const pages=[];for(let i=0;i<Math.max(1,lines.length);i+=65)pages.push(lines.slice(i,i+65));
 return pages.map((page,index)=>{const c=document.createElement('canvas');c.width=900;c.height=Math.max(380,165+page.length*34);const x=c.getContext('2d');x.fillStyle='#f0f6fa';x.fillRect(0,0,c.width,c.height);x.fillStyle='#173b60';x.fillRect(0,0,900,110);x.fillStyle='#62d1ce';x.fillRect(0,106,900,5);x.fillStyle='#fff';const hasLogo=brand?.complete&&brand.naturalWidth>0;if(hasLogo){x.save();x.beginPath();x.arc(58,55,34,0,Math.PI*2);x.clip();x.drawImage(brand,24,21,68,68);x.restore();}const left=hasLogo?110:36;x.font='bold 23px Arial';x.fillText('MECİDİYE KARAHİSAR SPOR KULÜBÜ',left,37,780-left);x.font='bold 22px Arial';x.fillText(String(title).slice(0,53),left,78,780-left);x.fillStyle='#173b60';x.font='24px Arial';page.forEach((line,i)=>x.fillText(line,40,151+i*34,820));x.font='16px Arial';x.fillStyle='#176675';x.fillText('MKSK 2008 · '+(index+1)+' / '+pages.length,40,c.height-16);return c;});
}
export function openExport(root,title='MKSK Rapor',initialText=null){
 if(!canReportShare())return;
 style();const previous=document.querySelector('.mksk-export-dialog[open]');if(previous)return;
 const d=document.createElement('dialog');d.className='mksk-export-dialog';d.dataset.exportUi='true';
 d.innerHTML='<h2>PAYLAŞ / İNDİR</h2><p>Paylaşmadan önce içeriği kontrol edip düzenleyebilirsin.</p><label>Metin<textarea data-text></textarea></label><div class="me-actions"><button type="button" data-preview>Görseli hazırla</button><button type="button" data-textdl>Metni indir</button><button type="button" data-copy>Metni kopyala</button></div><div data-image hidden><label>Görsel sayfası <select data-page></select></label><canvas></canvas><div class="me-actions"><button type="button" data-png>Görseli indir</button><button type="button" data-share>Görseli paylaş</button></div></div><div class="me-actions"><button type="button" data-wa>WhatsApp’ta metni paylaş</button><button type="button" data-close>Kapat ×</button></div><p role="status"></p>';
 document.body.append(d);const q=s=>d.querySelector(s),t=q('[data-text]'),status=q('[role=status]');t.value=initialText===null?capture(root):String(initialText);let pages=[],page=0;
 function show(){pages=canvasPages(t.value,title);const sel=q('[data-page]');sel.replaceChildren(...pages.map((_,i)=>new Option((i+1)+' / '+pages.length,String(i))));page=0;q('[data-image]').hidden=false;paint();}
 function paint(){const c=q('canvas'),p=pages[page];c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);}
 function blob(){return new Promise(resolve=>pages[page].toBlob(resolve,'image/png'));}
 q('[data-preview]').onclick=show;t.oninput=()=>{q('[data-image]').hidden=true;pages=[];};q('[data-page]').onchange=e=>{page=Number(e.target.value);paint();};
 q('[data-textdl]').onclick=()=>download(new Blob([t.value],{type:'text/plain;charset=utf-8'}),'MKSK-rapor.txt');
 q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(t.value);status.textContent='Metin kopyalandı.';}catch{t.focus();t.select();status.textContent='Metni seçip kopyalayabilirsin.';}};
 q('[data-png]').onclick=async()=>{if(!pages.length)return;const b=await blob();if(b)download(b,'MKSK-rapor-'+(page+1)+'.png');};
 q('[data-share]').onclick=async()=>{if(!pages.length)return;const b=await blob();if(!b)return;const file=new File([b],'MKSK-rapor-'+(page+1)+'.png',{type:'image/png'});try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title});}else{download(b,file.name);status.textContent='Görsel indirildi. WhatsApp’ta dosya olarak paylaşabilirsin.';}}catch(e){if(e.name!=='AbortError')status.textContent='Paylaşılamadı. Görseli indirmeyi dene.';}};
 q('[data-wa]').onclick=()=>{if(!t.value.trim())return;const chunks=[];let rest=t.value.trim();while(rest.length>3000){let cut=rest.lastIndexOf('\n',3000);if(cut<1500)cut=3000;chunks.push(rest.slice(0,cut));rest=rest.slice(cut).trimStart();}if(rest)chunks.push(rest);const links=document.createElement('div');links.className='me-actions';chunks.forEach((part,i)=>{const link=document.createElement('a');link.href='https://wa.me/?text='+encodeURIComponent((chunks.length>1?'('+ (i+1)+'/'+chunks.length +')\n':'')+part);link.target='_blank';link.rel='noopener noreferrer';link.textContent='WhatsApp'+(chunks.length>1?' '+(i+1)+' / '+chunks.length:'’ta aç');link.style.cssText='display:block;padding:10px;background:#08765d;color:white;border-radius:8px;text-decoration:none';links.append(link);});status.replaceChildren(links);};
 q('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();q('[data-close]').focus({preventScroll:true});
}
export function installExportTools(){
 style();loadBrand();let frame=0;
 for(const [id,anchor] of [['admin-view','.admin-heading'],['player-view','.welcome']]){
  const root=document.getElementById(id);if(!root||root.querySelector('[data-screen-export]'))continue;
  const b=document.createElement('button');b.type='button';b.className='mksk-export-launch';b.dataset.exportUi='true';b.dataset.reportShare='true';b.dataset.screenExport='true';b.textContent='EKRANI PAYLAŞ / İNDİR';
  b.onclick=()=>openExport(root,(root.querySelector('h2,h1')?.textContent||'MKSK Ekranı').trim().slice(0,70));
  const head=root.querySelector(anchor);if(head)head.after(b);else root.prepend(b);
 }
 function scan(){frame=0;for(const d of document.querySelectorAll('dialog[open]')){
  if(d.dataset.exportUi||d.classList.contains('ol-required')||d.matches('[id*=login],[id*=password],[id*=permission],[id*=recovery]')||d.querySelector('input[type=password]')||d.querySelector(':scope > [data-export-ui]'))continue;
  const h=d.querySelector('h2,h3,header');if(!h)continue;
  const b=document.createElement('button');b.type='button';b.className='mksk-export-launch';b.dataset.exportUi='true';b.dataset.reportShare='true';b.textContent='PAYLAŞ / İNDİR';b.onclick=()=>openExport(d,(d.querySelector('h2,h3')?.textContent||'MKSK Rapor').trim().slice(0,70));
  const header=d.querySelector(':scope > header');if(header)header.after(b);else d.prepend(b);
 }}
 const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'&&r.target.tagName==='DIALOG'||r.type==='childList'&&Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.tagName==='DIALOG'||n.querySelector?.('dialog'))))&&!frame)frame=requestAnimationFrame(scan);});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});scan();
}
