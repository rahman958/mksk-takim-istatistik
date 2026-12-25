export const applicationLink=()=>new URL('./',import.meta.url).href;
export function mountApplicationLink(host){
 const wrap=document.createElement('div');wrap.className='mksk-app-link-copy';
 const note=document.createElement('p');note.textContent='Hesabı bağlı kişiler bu bağlantıdan mevcut e-posta ve şifreleriyle giriş yapabilir.';
 const input=document.createElement('input');input.type='url';input.readOnly=true;input.value=applicationLink();input.setAttribute('aria-label','MKSK uygulama bağlantısı');input.style.cssText='width:100%;min-width:0;box-sizing:border-box;text-transform:none;margin:6px 0';
 const copy=document.createElement('button');copy.type='button';copy.textContent='UYGULAMA LİNKİNİ KOPYALA';
 const status=document.createElement('p');status.setAttribute('role','status');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);status.textContent='Bağlantı kopyalandı. Kişiye gönderebilirsin.';}catch{input.focus();input.select();status.textContent='Bağlantı seçildi. Basılı tutup kopyalayabilirsin.';}};
 wrap.append(note,input,copy,status);
 if(navigator.share){const share=document.createElement('button');share.type='button';share.textContent='LİNKİ PAYLAŞ';share.onclick=async()=>{try{await navigator.share({title:'MKSK Uygulaması',url:input.value});}catch(e){if(e.name!=='AbortError')status.textContent='Paylaşılamadı. Kopyala düğmesini kullanabilirsin.';}};wrap.insertBefore(share,status);}
 host.append(wrap);return wrap;
}
