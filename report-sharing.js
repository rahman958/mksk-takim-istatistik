const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function blocks(root){
 const out=[];
 function visit(node){
  if(node.nodeType!==1)return;
  if(node.closest('[hidden],.hidden,[aria-hidden="true"]'))return;
  if(node.matches('button,select,input,nav,[data-share-controls]'))return;
  if(node.tagName==='TABLE'){
   const headers=[...node.querySelectorAll('thead th')].map(n=>n.textContent.trim());
   node.querySelectorAll('tbody tr').forEach(row=>out.push({text:[...row.children].map((cell,i)=>(headers[i]?headers[i]+': ':'')+cell.textContent.trim()).join(' · '),kind:'row'}));return;
  }
  if(node.tagName==='svg'){out.push({svg:node.cloneNode(true)});return;}
  if(node.matches('h2,h3,h4,summary,p,li,dt,dd,.ra-tag,.ra-share,.ra-duo>div,.monthly-metric,.ra-bar-row')){
   const text=(node.innerText||node.textContent).trim().replace(/\s+/g,' ');
   if(text)out.push({text,kind:node.matches('h2,h3,h4,summary')?'heading':'text'});
   return;
  }
  [...node.children].forEach(visit);
 }
 visit(root);return out;
}
export function installReportSharing(host,{content,title,subtitle,status}){
 const toolbar=document.createElement('details');toolbar.className='ra-share-tools';toolbar.dataset.shareControls='';
 toolbar.innerHTML='<summary>PAYLAŞ / İNDİR</summary><div class="ra-export-options"><button type="button" data-export="whatsapp">WHATSAPP</button><button type="button" data-export="share">PAYLAŞ</button><button type="button" data-export="image">GÖRSELİ İNDİR</button><button type="button" data-export="print">PDF / YAZDIR</button></div>';
 toolbar.dataset.reportShare='true';
 const preview=document.createElement('div');preview.className='ra-export-pages';preview.hidden=true;
 content.before(toolbar);content.after(preview);
 const footer=document.createElement('section');footer.className='ra-share-footer';footer.dataset.reportShare='true';footer.dataset.shareControls='';
 const logoUrl=new URL('./güncel logo.jfif',import.meta.url).href;
 footer.style.cssText='margin:18px 0 8px;padding:12px;border:1px solid #9bb8c9;border-radius:12px;background:#e9f2f7;color:#173957';
 footer.innerHTML='<div style="display:flex;align-items:center;gap:9px;margin-bottom:9px"><img alt="MKSK kulüp logosu" style="width:36px;height:36px;object-fit:contain;border-radius:50%"><strong style="font-size:14px">RAPORU PAYLAŞ</strong></div><div class="ra-export-options"><button type="button" data-footer="whatsapp">WHATSAPP</button><button type="button" data-footer="share">PAYLAŞ</button><button type="button" data-footer="image">GÖRSELİ İNDİR</button><button type="button" data-footer="print">PDF / YAZDIR</button></div>';
 footer.querySelector('img').src=logoUrl;content.after(footer);

 const style=document.createElement('style');style.textContent='.monthly-report .ra-share-tools{position:static!important;top:auto!important;z-index:auto!important;display:block!important;margin:10px 0;max-width:100%}.ra-share-tools>summary{display:block;list-style:none;cursor:pointer;background:#214d75;color:white;padding:12px 16px;border-radius:10px;font-weight:800;width:fit-content}.ra-share-tools>summary::-webkit-details-marker{display:none}.ra-export-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:8px}.ra-export-options button{min-width:0!important;font-size:13px!important;white-space:normal!important}.monthly-report .report-period-controls{position:static!important;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}.report-period-controls [data-month-picker]{grid-column:1/-1;width:100%;min-width:0}.report-period-controls [hidden]{display:none!important}.report-period-controls select{width:100%;box-sizing:border-box}.monthly-report .report-refresh{font-size:12px!important;min-height:36px!important}.monthly-report .report-period-controls button{min-width:0!important}';toolbar.append(style);
 let urls=[],generation=0,disposed=false;
 function clear(){generation++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];preview.replaceChildren();preview.hidden=true;}
 toolbar.querySelector('[data-export="print"]').onclick=()=>{
  const win=window.open('','_blank');if(!win){status.textContent='Yazdırma penceresi açılamadı. Tarayıcıda açılır pencereye izin ver.';return;}
  const styles=[...document.querySelectorAll('#report-analytics-style,style')].map(n=>n.outerHTML).join('');
  win.document.open();win.document.write('<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>'+escape(title())+'</title>'+styles+'<style>body{background:white;color:#153957;font:16px Arial;padding:20px}button,select{display:none!important}.ra-card{break-inside:avoid}.ra-scroll{overflow:visible}.ra-scroll table{min-width:0;width:100%}.ra-chart{max-height:250px}details>*{display:block!important}summary{font-weight:bold}svg{width:100%}@page{margin:12mm}</style></head><body><img alt="MKSK" width="64" height="64" style="object-fit:contain" src="'+escape(logoUrl)+'"><h1>'+escape(title())+'</h1><p>'+escape(subtitle())+'</p>'+content.innerHTML+'</body></html>');win.document.close();win.focus();setTimeout(()=>win.print(),500);
 };
 async function images(){
  const list=blocks(content),pages=[],width=1080,height=1520,margin=56;
  const logo=await new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=logoUrl;});
  let canvas,ctx,y=0,page=0;
  const newPage=()=>{canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;ctx=canvas.getContext('2d');if(!ctx)throw Error('Görsel çizimi açılamadı.');ctx.fillStyle='#edf4fb';ctx.fillRect(0,0,width,height);ctx.fillStyle='#12365c';ctx.fillRect(0,0,width,155);ctx.fillStyle='white';if(logo){ctx.save();ctx.beginPath();ctx.arc(margin+43,72,43,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,margin,29,86,86);ctx.restore();}const tx=logo?margin+106:margin;ctx.font='bold 32px Arial';ctx.fillText('MKSK 2008 · '+title(),tx,58,width-margin-tx);ctx.font='24px Arial';ctx.fillText(subtitle(),tx,105,width-margin-tx);ctx.fillStyle='#284965';ctx.font='21px Arial';ctx.fillText('Gerçek kayıtlı veriler · Sayfa '+(++page),margin,height-30);y=195;};
  const finish=async()=>{const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Rapor görseli oluşturulamadı.');pages.push(new File([blob],'mksk-rapor-'+page+'.png',{type:'image/png'}));};
  newPage();
  for(const block of list){
   if(block.svg){
    if(y+320>height-70){await finish();newPage();}
    const svg=block.svg;svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width','960');svg.setAttribute('height','336');
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
    try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});ctx.drawImage(img,margin,y,width-margin*2,300);y+=325;}finally{URL.revokeObjectURL(url);}continue;
   }
   const heading=block.kind==='heading',font=heading?30:25,lineHeight=heading?42:35;
   ctx.font=(heading?'bold ':'')+font+'px Arial';
   const lines=[];let line='';
   for(const word of block.text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>width-margin*2-24){lines.push(line);line=word;}else line=line?line+' '+word:word;}if(line)lines.push(line);
   for(let i=0;i<lines.length;i++){if(y+lineHeight>height-75){await finish();newPage();}if(heading){ctx.fillStyle='#d3e6f7';ctx.fillRect(margin-8,y-30,width-margin*2+16,lineHeight);}ctx.font=(heading?'bold ':'')+font+'px Arial';ctx.fillStyle='#163958';ctx.fillText(lines[i],margin,y,width-margin*2);y+=lineHeight;}
   y+=heading?16:14;
  }
  await finish();return pages;
 }
 async function exportReport(share){if(window.MKSK_REPORT_SHARE_ALLOWED?.()!==true)return;
  const buttons=[...toolbar.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);status.textContent='Rapor görselleri hazırlanıyor…';clear();const ticket=generation;
  try{
   const files=await images();
   if(disposed||ticket!==generation)return;
   if(share&&navigator.canShare?.({files})){try{await navigator.share({files,title:title(),text:subtitle()});status.textContent='Paylaşım penceresi açıldı.';return;}catch(err){if(err.name==='AbortError'){status.textContent='Paylaşım iptal edildi.';return;}}}
   preview.hidden=false;
   files.forEach((file,i)=>{const url=URL.createObjectURL(file);urls.push(url);const img=document.createElement('img');img.src=url;img.alt=title()+' sayfa '+(i+1);const link=document.createElement('a');link.href=url;link.download=file.name;link.textContent=(i+1)+'. SAYFAYI İNDİR';preview.append(img,link);});
   if(files.length===1)preview.querySelector('a').click();
   status.textContent=files.length+' rapor görseli hazır. İndirip WhatsApp üzerinden paylaşabilirsin.';
  }catch(err){status.textContent='Paylaşım hazırlanamadı. '+(err.message||'Görseli indirmeyi tekrar dene.');}finally{buttons.forEach(b=>b.disabled=false);}
 }

 // WhatsApp receives only the report currently selected in the viewer.
 function whatsappReport(){if(window.MKSK_REPORT_SHARE_ALLOWED?.()!==true)return;
  const items=blocks(content).filter(b=>b.text).map(b=>b.text);
  if(!items.length){status.textContent='Paylaşılacak rapor bulunamadı.';return;}
  const raw='MECİDİYE KARAHİSAR SPOR KULÜBÜ · MKSK 2008\n'+title()+'\n'+subtitle()+'\n\n'+items.join('\n');
  const parts=[];let part='';
  for(const ch of raw){
   if(encodeURIComponent(part+ch).length>3000){parts.push(part);part='';}
   part+=ch;
  }
  if(part)parts.push(part);
  const box=document.createElement('dialog');box.className='ra-whatsapp-dialog';
  box.style.cssText='width:min(440px,calc(100% - 24px));max-height:85dvh;overflow:auto;border:1px solid #8eabb8;border-radius:14px;padding:16px;background:#f4f8fb;color:#173957;box-sizing:border-box';
  box.innerHTML='<h3 style="font-size:18px;margin:0 0 8px">WhatsApp’ta paylaş</h3><p>Metni göndermek için bir bölüm seç. Alıcıyı WhatsApp’ta belirleyebilirsin.</p><div class="wa-links"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" data-copy>METNİ KOPYALA</button><button type="button" data-image>GÖRSEL OLARAK PAYLAŞ</button><button type="button" data-close>KAPAT</button></div><p role="status"></p>';
  const links=box.querySelector('.wa-links');
  parts.forEach((p,i)=>{const a=document.createElement('a');a.href='https://wa.me/?text='+encodeURIComponent((parts.length>1?'('+ (i+1)+'/'+parts.length +')\n':'')+p);a.target='_blank';a.rel='noopener noreferrer';a.textContent=parts.length===1?'WHATSAPP’TA AÇ':'WHATSAPP · '+(i+1)+' / '+parts.length;a.style.cssText='display:block;background:#176b50;color:white;padding:12px;border-radius:9px;margin:6px 0;text-decoration:none;font-weight:700;font-size:14px';links.append(a);});
  box.querySelector('[data-close]').onclick=()=>box.close();
  box.querySelector('[data-image]').onclick=()=>{box.close();exportReport(true);};
  box.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(raw);box.querySelector('[role=status]').textContent='Rapor metni kopyalandı.';}catch{const t=document.createElement('textarea');t.value=raw;t.style.width='100%';box.append(t);t.focus();t.select();box.querySelector('[role=status]').textContent='Metni seçtim. Kopyala seçeneğini kullanabilirsin.';}};
  box.addEventListener('close',()=>box.remove(),{once:true});document.body.append(box);box.showModal();
 }
 toolbar.querySelector('[data-export="whatsapp"]').onclick=whatsappReport;
 toolbar.querySelector('[data-export="share"]').onclick=()=>exportReport(true);
 toolbar.querySelector('[data-export="image"]').onclick=()=>exportReport(false);
 footer.querySelectorAll('[data-footer]').forEach(b=>b.onclick=()=>toolbar.querySelector('[data-export="'+b.dataset.footer+'"]').click());
 const invalidate=()=>{toolbar.open=false;clear();};return {invalidate,destroy:()=>{disposed=true;clear();}};
}
