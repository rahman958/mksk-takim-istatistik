export function canReportShare(){return window.MKSK_REPORT_SHARE_ALLOWED?.()===true;}
export function syncReportShare(){
 const on=canReportShare();document.documentElement.dataset.reportShare=on?'on':'off';
 if(!on)document.querySelectorAll('.mksk-export-dialog[open],.ra-whatsapp-dialog[open]').forEach(d=>d.close());
}
if(!document.getElementById('report-share-permission-style')){
 const style=document.createElement('style');style.id='report-share-permission-style';
 style.textContent='html:not([data-report-share="on"]) [data-report-share]{display:none!important}';
 document.head.append(style);
}
