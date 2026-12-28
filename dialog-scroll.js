export function installDialogScrollGuards(){
 const root=document.documentElement;if(root.dataset.mkskScrollGuards)return;root.dataset.mkskScrollGuards='stable';
 let saved=null;
 const props=['position','top','left','right','width','overflow'];
 const style=document.createElement('style');style.textContent='html.mksk-dialog-locked{overflow:hidden!important;overscroll-behavior:none!important;overflow-anchor:none!important;scroll-behavior:auto!important}body.mksk-dialog-locked{overscroll-behavior:none!important;overflow-anchor:none!important}dialog[open]{overscroll-behavior:contain;box-sizing:border-box;max-width:calc(100vw - 16px)}dialog[open] .hub-content,dialog[open] .visual-scroll-body,dialog[open] .monthly-body{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}';document.head.append(style);
 function lock(){
  if(saved||!document.body)return;
  const body=document.body;saved={x:window.scrollX,y:window.scrollY,styles:props.map(k=>[k,body.style.getPropertyValue(k),body.style.getPropertyPriority(k)])};
  body.classList.add('mksk-dialog-locked');root.classList.add('mksk-dialog-locked');
  for(const [k,v] of [['position','fixed'],['top',-saved.y+'px'],['left',-saved.x+'px'],['right','0'],['width','100%'],['overflow','hidden']])body.style.setProperty(k,v,'important');
 }
 function sync(){
  if(document.querySelector('dialog[open]')){lock();return;}
  if(!saved)return;
  const old=saved;saved=null;const body=document.body;
  for(const [k,v,p] of old.styles){if(v)body.style.setProperty(k,v,p);else body.style.removeProperty(k);}
  body.classList.remove('mksk-dialog-locked');root.classList.remove('mksk-dialog-locked');
  if(Math.abs(window.scrollY-old.y)>1||Math.abs(window.scrollX-old.x)>1)window.scrollTo({top:old.y,left:old.x,behavior:'instant'});
 }
 const proto=HTMLDialogElement.prototype,original=proto.showModal;
 proto.showModal=function(){if(!this.open)lock();try{return original.apply(this,arguments);}catch(e){queueMicrotask(sync);throw e;}};
 document.addEventListener('close',()=>queueMicrotask(sync),true);
 const hasDialog=n=>n.nodeType===1&&(n.tagName==='DIALOG'||!!n.querySelector?.('dialog'));
 const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target.tagName==='DIALOG':[...r.addedNodes,...r.removedNodes].some(hasDialog)))sync();});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});sync();
}