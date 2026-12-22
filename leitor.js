import {migrate,localBooks,logout,connect,allBooks,metadata,getPDF,update,insert,remove,backup,unpack} from './nuvem.js?v=6'
import * as pdf from './pdf.min.mjs'
pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs'
const $=id=>document.getElementById(id), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={book:'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',lib:'M4 4V20M9 4V20M14 5L20 19',mark:'M4 15L14 5L19 10L9 20H4ZM14 5L17 2L22 7L19 10M2 22H13',add:'M12 5V19M5 12H19',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15L21 21',up:'M12 16V3M6 9L12 3L18 9M3 15V20H21V15',back:'M20 12H4M11 5L4 12L11 19',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',area:'M3 3H8M11 3H15M18 3H21V8M21 11V15M21 18V21H16M13 21H9M6 21H3V16M3 13V9M3 6V3',trash:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',grid:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',list:'M4 6H5M9 6H21M4 12H5M9 12H21M4 18H5M9 18H21',close:'M5 5L19 19M19 5L5 19'}
const icon=n=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[n]+'"/></svg>'
const btn=(id,i,label,cls='')=>'<button class="'+cls+'" id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(i)+'</button>'
let books=[],active,doc,pageToken=0,zoom=1,color=0,area=false,tab=0,list=false,query='',timer,queue=Promise.resolve(),busy=false
const cloud=true
let pending=[]
const colors=['#ffdc33','#71df97','#ff95b3','#79c8ff']
$('app').innerHTML='<div id="home"></div><div id="reader" hidden></div><input id="file" type="file" multiple accept=".pdf,application/pdf,.folio,application/octet-stream" hidden><dialog id="popup"></dialog><div role="status" id="toast" hidden></div>'
function message(t,ms=3600){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,ms)}
let syncGeneration=0
window.addEventListener('transfer',e=>message(e.detail,10000))
function save(){
 const generation=++syncGeneration
 if(cloud&&$('saveStatus'))$('saveStatus').textContent='Salvando…'
 active.time=Date.now()
 const data=structuredClone(active)
 queue=queue.then(()=>update(data)).then(()=>{
   if(generation===syncGeneration&&$('saveStatus'))$('saveStatus').textContent='Salvo na nuvem'
 }).catch(e=>{
   if($('saveStatus'))$('saveStatus').textContent='Não salvo'
   message(e.message||'Falha ao salvar.',9000)
 })
}
function home(){
 $('reader').hidden=true;$('home').hidden=false
 books.sort((a,b)=>b.time-a.time)
 $('home').innerHTML=`<style>
 .cloudBox{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;margin-bottom:18px;background:#eaf1eb;border:1px solid #d6e3d9;border-radius:15px;gap:14px}
 .cloudBox small{display:block;background:none;height:auto;border-radius:0;margin:4px 0 0;color:#466354;font-size:14px;line-height:1.45}
 .cloudBox a,.cloudBox button{padding:11px 15px;color:white;background:#205641;border-radius:10px;font-size:14px;white-space:nowrap;text-decoration:none}
 @media(max-width:650px){.cloudBox{flex-wrap:wrap;gap:8px}.cloudBox a{text-align:center;width:100%}main{padding-top:12px}}
 </style><header><div class="bar"><strong>${icon('book')}Fólio</strong><nav><button id="lib" class="${tab?'':'current'}">${icon('lib')}Biblioteca</button><button id="marks" class="${tab?'current':''}">${icon('mark')}Destaques</button></nav><span class="avatar">RP</span></div></header>
 <main><div class="cloudBox"><div><b>Nuvem do Fólio</b><small>Seus livros, destaques e última página ficam salvos na sua biblioteca.</small></div><button id="refresh">Atualizar</button><button id="exitCloud">Sair</button></div>${pending.length?'<div class="cloudBox"><div><b>Livros neste aparelho ('+pending.length+')</b><small>Envie seus PDFs e marcações anteriores para ler em outros aparelhos. As cópias locais serão mantidas.</small></div><button id="migrate">Sincronizar livros</button></div>':''}<section class="hero"><h1>${tab?'Meus destaques':'Minha biblioteca'}</h1><p>${tab?'Releia os trechos que você marcou.':'Seus livros, suas leituras, no seu ritmo.'}</p><button class="primary" id="upload">${icon('add')}Adicionar PDF</button></section>
 <div class="tools"><h2>${tab?'Trechos salvos':'Meus livros'} <small>${tab?books.reduce((n,b)=>n+b.marks.length,0):books.length}</small></h2><label>${icon('search')}<input type="search" value="${esc(query)}" id="search" placeholder="Buscar ${tab?'destaques':'livros'}..." aria-label="Pesquisar"></label>${tab?'':'<div class="switch">'+btn('grid','grid','Grade',list?'':'on')+btn('list','list','Lista',list?'on':'')+'</div>'}</div><div id="results"></div><p class="local">${cloud?'Para trazer os livros do seu navegador, selecione a cópia .folio em':'Use a seta na capa para baixar o livro com os destaques. Para restaurar, use'} <button id="restore">Importar cópia</button>.</p></main>`
 $('exitCloud').onclick=async()=>{if(busy)return message('Aguarde o envio terminar.');await queue;logout()}
 if($('migrate'))$('migrate').onclick=async()=>{
   if(busy)return
   busy=true
   try{
     for(const b of pending)await migrate(b)
     message('Biblioteca sincronizada.')
   }catch(e){message(e.message,8000)}
   finally{busy=false;books=await allBooks();pending=await localBooks();home()}
 }
 if(cloud)$('refresh').onclick=async()=>{if(!busy){await queue;location.reload()}}
 $('restore').onclick=$('upload').onclick=()=>$('file').click()
 $('lib').onclick=()=>{tab=0;query='';home()};$('marks').onclick=()=>{tab=1;query='';home()}
 $('search').oninput=e=>{query=e.target.value;results()}
 if(!tab){$('grid').onclick=()=>{list=false;home()};$('list').onclick=()=>{list=true;home()}}
 results()
}
function results(){
 let box=$('results');box.className=list||tab?'rows':'cards';box.replaceChildren()
 const matches=t=>t.toLowerCase().includes(query.trim().toLowerCase())
 for(const b of books){
 if(tab){for(const m of b.marks)if(matches(b.title+' '+m.text))box.append(markRow(b,m));continue}
 if(!matches(b.title))continue
 const item=document.createElement('article')
 item.innerHTML=`<button class="card"><img alt="" src="${b.cover||'./paisagem.svg'}"><div><b>${esc(b.title)}</b><p>Pág. ${b.page} de ${b.pages}</p><progress value="${b.page}" max="${b.pages}"></progress></div></button><button class="backup" title="Salvar cópia com destaques" aria-label="Salvar cópia com destaques">${icon('up')}</button><button class="remove"  title="Excluir livro" aria-label="Excluir livro">${icon('trash')}</button>`
 item.firstChild.onclick=()=>openBook(b)
 item.querySelector('.backup').onclick=async()=>{await queue;try{await backup(b);message(cloud?'Cópia preparada.':'Cópia preparada. Use Importar cópia na nuvem privada.',6000)}catch(e){message(e.message,6500)}}
 item.lastChild.onclick=async()=>{if(confirm('Excluir “'+b.title+'” e seus destaques'+(cloud?' da nuvem em todos os aparelhos?':' deste navegador?'))){await queue;try{await remove(b.id)}catch(e){message(e.message,8000);return}books=books.filter(v=>v!==b);home()}}
 box.append(item)
 }
 if(!box.childElementCount){box.className='empty'
 box.innerHTML=query?'<p>Nenhum resultado encontrado.</p>':tab?'<span>'+icon('mark')+'</span><h3>Nenhum destaque ainda</h3><p>Selecione um trecho durante a leitura para salvá-lo aqui.</p>':'<span>'+icon('up')+'</span><h3>Adicione seu primeiro livro</h3><p>Arraste um PDF para cá ou <button id="pick">escolha um arquivo</button></p>'
 if($('pick')){$('pick').onclick=()=>$('file').click();box.onclick=e=>{if(!e.target.closest('button'))$('file').click()};box.style.cursor='pointer'}}
}
function markRow(b,m){
 const row=document.createElement('div');row.className='row';row.style.borderColor=colors[m.color]
 row.innerHTML='<button><b>'+esc(m.text)+'</b><p>'+esc(b.title)+' · Pág. '+m.page+'</p></button><button title="Excluir destaque" aria-label="Excluir destaque">'+icon('trash')+'</button>'
 row.firstChild.onclick=()=>{$('popup').close();if(active){readingText=!m.rects.length;controls();go(m.page)}else openBook(b,m.page,!m.rects.length)}
 row.lastChild.onclick=async()=>{if(!confirm('Excluir este destaque?'))return;b.marks=b.marks.filter(x=>x!==m);row.remove();if(active){save();render();showMarks()}else{await queue;await update(b);home()}}
 return row
}
// Ler blocos do Blob local evita copiar o arquivo inteiro ao abrir cada livro.
const mobile=matchMedia('(pointer:coarse), (max-width:760px)').matches
let light=false, renderTask, layerTask, previousPage, imageUrl
async function load(file){
 const options={isEvalSupported:false,useSystemFonts:true,isImageDecoderSupported:false,
   isOffscreenCanvasSupported:false,useWasm:false}
 if(file.size<4194304)return pdf.getDocument({...options,data:await file.arrayBuffer()}).promise
 const chunk=262144
 const range=new pdf.PDFDataRangeTransport(file.size,new Uint8Array(await file.slice(0,chunk).arrayBuffer()),true)
 let stopped=false
 range.abort=()=>{stopped=true}
 range.requestDataRange=async(start,end)=>{
   try{
     const bytes=await file.slice(start,end).arrayBuffer()
     if(!stopped)range.onDataRange(start,new Uint8Array(bytes))
   }catch(error){
     if(!stopped){message('Erro ao ler o arquivo. Reabra o livro.',6000);await task.destroy()}
   }
 }
 const task=pdf.getDocument({...options,range,rangeChunkSize:chunk,disableStream:true,disableAutoFetch:true})
 try{return await task.promise}catch(error){await task.destroy();throw error}
}
function releasePage(){
 renderTask?.cancel();renderTask=null
 layerTask?.cancel();layerTask=null
 previousPage?.cleanup();previousPage=null
 if(imageUrl)URL.revokeObjectURL(imageUrl)
 imageUrl=null
 const paper=$('paper')
 if(paper){
   paper.onpointerdown=paper.onpointermove=paper.onpointerup=paper.onpointercancel=null
   const old=paper.querySelector('canvas')
   if(old)old.width=old.height=0
   paper.replaceChildren()
 }
}
let marking=false,firstWord=null
function endMarking(){
 marking=false;firstWord=null;area=false
 if($('quickPen')){$('quickPen').setAttribute('aria-pressed','false');$('quickPen').setAttribute('aria-label','Marcar');$('quickPen').innerHTML=icon('mark')}
 const p=$('paper')
 if(p)p.classList.remove('area','marking')
 const button=$('pen')
 if(button){button.textContent='Marcar';button.classList.remove('on');button.setAttribute('aria-pressed','false')}
}
function startMarking(){
 const p=$('paper')
 if(!p)return
 if(p.querySelector('.coverThumb'))return message('Avance até uma página com texto.')
 marking=true;firstWord=null
 $('quickPen').setAttribute('aria-pressed','true');$('quickPen').setAttribute('aria-label','Cancelar marcação');$('quickPen').innerHTML=icon('close')
 $('pen').classList.add('on');$('pen').textContent='Cancelar';$('pen').setAttribute('aria-pressed','true')
 if(p.querySelector('.passage')){
   p.classList.add('marking')
   paintText(p)
   message('Toque na primeira palavra e depois na última.',4200)
 }else{
   area=true;p.classList.add('area');message('Arraste o dedo sobre a área que deseja destacar.')
 }
}
function wordClick(e){
 const w=e.target.closest('[data-start]')
 if(!w||!marking)return
 if(firstWord===null){
   firstWord=w
   w.style.backgroundColor=colors[color]
   w.style.outline='2px solid #286953'
   message('Agora toque na última palavra.',2000)
   return
 }
 const from=Math.min(+firstWord.dataset.start,+w.dataset.start)
 const to=Math.max(+firstWord.dataset.start+firstWord.textContent.length,+w.dataset.start+w.textContent.length)
 const p=$('paper')
 saveTextMark(p,from,to)
}
function saveTextMark(p,from,to){
 const text=p.dataset.body.slice(from,to)
 if(!text.trim())return
 const item={text,page:active.page,color,rects:[],offset:from}
 const index=active.marks.findIndex(m=>m.page===item.page&&m.offset===from&&m.text===text&&!m.rects.length)
 if(index<0)active.marks.push(item);else active.marks[index]=item
 endMarking();getSelection()?.removeAllRanges();paintText(p);save();message('Trecho marcado.',1200)
}

let readingText=false,fontSize=20
function controls(){
 for(const id of ['textMode','original']){
   const on=id==='textMode'?readingText:!readingText
   $(id).classList.toggle('selected',on)
   $(id).setAttribute('aria-pressed',String(on))
 }
 $('rectangle').hidden=readingText
 $('rectangle').style.display=readingText?'none':''
 if(readingText){area=false;$('rectangle').classList.remove('on');$('paper').classList.remove('area')}
}
function switchView(text){
 readingText=text;active.textMode=text
 controls();save();render()
}
function textOf(items){
 let result='',last
 for(const it of items){
   if(!it.str?.trim())continue
   const word=it.str.trim()
   const y=it.transform[5],h=Math.abs(it.height)||12
   if(last){
     const dy=last.y-y
     if(result.endsWith('-')&&/^[a-zà-ÿ]/.test(word)&&dy>1)result=result.slice(0,-1)
     else if(dy>Math.max(last.h,h)*1.65||dy< -h||Math.abs(last.h-h)>3||dy>h*.6&&/[.!?:]$/.test(result))result+='\n\n'
     else if(!/^[,;:.!?)]/.test(word))result+=' '
   }
   result+=word;last={y,h}
 }
 return result
}
function showText(p,content){
 p.classList.add('prose')
 p.style.cssText='font-size:'+fontSize+'px'
 p.dataset.body=content
 paintText(p)
}
function paintText(p){
 const content=p.dataset.body
 if(marking){
   const body=document.createElement('div');body.className='passage'
   for(const match of content.matchAll(/\S+|\s+/gu)){
     if(!match[0].trim()){body.append(match[0]);continue}
     const word=document.createElement('span')
     word.dataset.start=match.index;word.textContent=match[0];body.append(word)
   }
   body.onclick=wordClick;p.replaceChildren(body);return
 }
 const spans=[]
 for(const mark of active.marks){
   if(mark.page!==active.page||mark.rects.length||!mark.text)continue
   const start=content.slice(mark.offset,mark.offset+mark.text.length)===mark.text?mark.offset:content.indexOf(mark.text)
   if(start>=0)spans.push({start,end:start+mark.text.length,color:mark.color})
 }
 spans.sort((a,b)=>a.start-b.start)
 const body=document.createElement('div');body.className='passage'
 let at=0
 for(const m of spans){
   if(m.end<=at)continue
   if(at<m.start)body.append(content.slice(at,m.start))
   const el=document.createElement('mark')
   el.style.background=colors[m.color];el.textContent=content.slice(Math.max(at,m.start),m.end);body.append(el);at=m.end
 }
 body.append(content.slice(at))
 p.replaceChildren(body)
}
function markText(selection,p){
 const body=p.querySelector('.passage')
 if(!body||!body.contains(selection.anchorNode)||!body.contains(selection.focusNode))return
 const range=selection.getRangeAt(0),before=document.createRange()
 before.selectNodeContents(body);before.setEnd(range.startContainer,range.startOffset)
 const raw=range.toString(),text=raw.trim()
 if(!text)return
 const start=before.toString().length+raw.indexOf(text);saveTextMark(p,start,start+text.length)
}
async function upload(files){
 if(busy||active||!files.length||!$('lib'))return
 busy=true
 const errors=[]
 for(const original of files){
 let d
 try{
   message('Adicionando '+original.name+'…',120000)
   const {file,title,page,marks}=await unpack(original)
   d=await load(file)
   const b={id:crypto.randomUUID(),title:title||original.name.replace(/\.pdf$/i,''),pages:d.numPages,page:Math.min(d.numPages,Math.max(1,page||1)),marks:marks||[],time:Date.now()}
   try{
     const p=await d.getPage(1),c=document.createElement('canvas')
     const base=p.getViewport({scale:1})
     const v=p.getViewport({scale:420/Math.max(base.width,base.height)})
     c.width=v.width;c.height=v.height
     await p.render({canvas:c,viewport:v}).promise
     b.cover=c.toDataURL('image/jpeg',.78)
   }catch(error){console.warn('Capa indisponível',error)}
   await d.destroy();d=null
   await insert(b,file.slice(0,file.size,'application/pdf'))
   books.unshift(b)
 }catch(e){
   const reason={PasswordException:'PDF protegido por senha',InvalidPDFException:'PDF inválido ou danificado',QuotaExceededError:'Espaço insuficiente no navegador',NotReadableError:'Baixe o arquivo no aparelho e tente novamente',SecurityError:'O navegador bloqueou o armazenamento'}[e.name]
   errors.push(original.name+' — '+(reason||e.message))
 }finally{await d?.destroy()}
 }
 busy=false;tab=0;query='';home()
 $('toast').hidden=true;if(errors.length)alert('Não foi possível importar\n'+errors.join('\n'))
 else message(cloud?'Salvo na nuvem privada.':'Salvo neste navegador.')
}
$('file').onchange=e=>{upload([...e.target.files]);e.target.value=''}
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();upload([...e.dataTransfer.files])}
async function openBook(b,page=b.page,forceText){
 if(busy)return;busy=true;message('Abrindo livro…',60000)
 try{await queue;const latest=await metadata(b.id);if(!tab&&forceText===undefined)page=latest.page;Object.assign(b,latest);doc=await load(await getPDF(b.id));light=true;readingText=forceText??b.textMode??(mobile||b.pages>=250);fontSize=b.fontSize||20;active=b;zoom=1;area=false
 $('home').hidden=true;$('reader').hidden=false;$('toast').hidden=true
 $('reader').innerHTML=`<div class="top">${btn('return','back','Voltar')}<b>${esc(b.title)}${cloud?'<span id="saveStatus" role="status">Nuvem</span>':''}</b><button id="notes">${icon('mark')} Destaques</button></div>
 <div class="views"><button id="textMode">Texto</button><button id="original">Página original</button><button id="fit">Ajustar</button><button id="download">Baixar PDF</button></div>
 <div class="palette"><button id="pen" aria-pressed="false">Marcar</button>${colors.map((c,i)=>'<button aria-label="'+['Amarelo','Verde','Rosa','Azul'][i]+'" style="background:'+c+'" class="color"></button>').join('')}<button id="rectangle">${icon('area')} Área</button><button id="minus" aria-label="Reduzir">−</button><button id="plus" aria-label="Ampliar">+</button></div>
 <style>
 #reader,#paper{color-scheme:only light;forced-color-adjust:none}
 #paper{background:#fff;isolation:isolate}
 #paper .sheet{display:block;width:100%;height:100%;pointer-events:none;user-select:none}
 #paper .textLayer span{-webkit-text-fill-color:transparent!important;color:transparent!important;background:transparent}
 #reader .bottom{gap:4px;padding-inline:2px;font-size:14px}
 #reader #page{width:60px}
 #light{font-size:13px;white-space:nowrap;padding:9px 6px}
 #reader .top b{min-width:0}
 #reader .palette{flex-wrap:wrap}
 html:has(#reader:not([hidden])),body:has(#reader:not([hidden])){overflow:hidden}
 #reader:not([hidden]){position:fixed;inset:0;display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto;background:white;z-index:1;max-width:100vw}
 #reader .top,#reader .palette{padding:3px 7px}
 #reader .top b{flex:1;text-align:center}
 #stage{min-height:0;min-width:0;overscroll-behavior:contain;overflow:auto}
 #reader .views{display:flex;align-items:center;justify-content:center;gap:4px;background:#f2f5ef;padding:4px 6px;border-bottom:1px solid #ddd}
 .views button{font-size:14px;padding:8px 14px}
 .views .selected,#reader .bottom button{background:#205641;color:white;font-weight:bold}
 #reader .bottom{display:flex;align-items:center;gap:9px;padding:8px 6px max(8px,env(safe-area-inset-bottom));font-size:15px}
 #reader .bottom button{padding:12px;gap:3px;min-height:44px;touch-action:manipulation}
 #reader .bottom button svg{width:16px}
 #reader .bottom #page{width:66px;font-size:16px;padding:9px 1px;appearance:textfield}
 #reader .bottom input::-webkit-inner-spin-button{appearance:none}
 #reader .bottom button:disabled{opacity:.45}
 #paper.prose{width:min(100%,760px);min-height:100%;padding:clamp(18px,5vw,48px);font-family:Georgia,serif;color:#14231f;background:white;line-height:1.58;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
 .prose mark{color:#10261c}
 #paper .coverThumb{display:block;width:min(92%,420px);margin:15px auto}
 #toast{z-index:3}
 #reader .palette{gap:10px}
 @media(max-width:460px){
 #reader .bottom{gap:5px;font-size:14px}
 #reader .bottom button{padding:10px 8px;font-size:14px}
 #reader .bottom #page{width:52px}
 #reader .top button,#reader .palette #rectangle{font-size:13px;padding:8px 4px}
 .views button{font-size:13px;padding:8px 10px}
 }
 @media(max-width:355px){#reader .bottom button svg{display:none}#reader .palette{gap:6px}}
 @media(max-height:500px){#reader .top,#reader .palette,#reader .views,#reader .bottom{padding:1px 4px}#reader .bottom button{min-height:34px;padding:6px}}
 #reader:not([hidden]){grid-template-columns:minmax(0,1fr);width:100%;height:100dvh;inset:0;min-width:0;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
 #reader>*{min-width:0;max-width:100%;box-sizing:border-box}
 #reader #stage{width:100%;max-width:100%;overflow:auto;display:block;touch-action:pan-x pan-y pinch-zoom;padding:8px 0 20px;scroll-padding:8px}
 #paper.prose{box-sizing:border-box;width:100%;max-width:760px;min-width:0;padding:clamp(13px,4.3vw,42px);overflow:visible;white-space:normal;word-break:normal;overflow-wrap:anywhere;hyphens:auto;text-align:left}
 .passage{max-width:100%;min-width:0;white-space:pre-line;word-break:normal;overflow-wrap:anywhere;hyphens:auto;line-height:1.58;text-align:start}
 #paper:not(.prose):not(.area),#paper:not(.area) .textLayer{touch-action:pan-x pan-y pinch-zoom}
 #paper.area{touch-action:none}
 #saveStatus{display:block;color:#40634f;font:12px Arial;margin-top:3px}
 #reader .views{gap:3px;flex-wrap:wrap}
 #reader .views button{padding:8px 9px;font-size:14px}
 #reader #fit{border:1px solid #80a393}
 #reader .bottom{flex-wrap:wrap}
 @media(max-width:430px){#reader .views button{padding:8px 6px;font-size:13px}#reader .palette{gap:7px}#reader .top button{font-size:13px}}
 @media(max-width:340px){#reader .views button{padding:8px 4px;font-size:12px}#reader .palette{gap:4px}}
 #pen{background:#205641;color:white;padding:9px 11px;font-size:14px;touch-action:manipulation}
 #reader #pen.on{background:#a44421;color:white}
 #reader #rectangle{display:none!important}
 #reader .palette{gap:8px}
 #reader .color{touch-action:manipulation;width:29px;height:29px}
 #paper.marking .passage,#paper.marking .passage *{user-select:none;-webkit-user-select:none;touch-action:pan-y;cursor:pointer}
 .passage [data-start]{padding:3px 0}
 #paper .passage mark{border-radius:3px}
 @media(max-width:390px){#reader .palette{gap:7px}#reader #minus,#reader #plus{padding:4px 7px}#reader .color{width:26px;height:26px}#pen{font-size:13px;padding:9px 7px}}
 #reader .compact{display:none}
 @media (max-width:760px),(pointer:coarse){
 #reader:not([hidden]){grid-template-rows:minmax(0,1fr) auto auto auto auto;padding-top:env(safe-area-inset-top);background:#fffefa}
 #reader #stage{grid-row:1;background:#fff;padding:0 0 12px}
 #reader #paper.prose{box-shadow:none;padding:18px clamp(16px,5vw,38px) 30px}
 #reader .top{grid-row:2;border-top:1px solid #ddd}
 #reader .views{grid-row:3}
 #reader .palette{grid-row:4;padding-block:6px}
 #reader .bottom{grid-row:5;flex-wrap:nowrap;justify-content:space-evenly;gap:0;padding:2px 3px max(2px,env(safe-area-inset-bottom));background:#fffefa;font-size:13px;box-shadow:0 -2px 10px #16342708}
 #reader .compact{display:inline-flex}
 #reader .bottom button{display:inline-flex;flex:0 0 clamp(38px,11.8vw,48px);padding:0;background:none;color:#214c3e;font-size:20px;font-weight:400;min-height:44px}
 #reader .bottom button svg{display:block;width:22px;height:22px}
 #reader .bottom #prev,#reader .bottom #next{font-size:0;gap:0}
 #reader .bottom #page{width:clamp(44px,13vw,60px);border:0;border-radius:6px;background:#edf2ed;font-size:16px;padding:7px 0}
 #reader .bottom #settings{font:22px Georgia}
 #reader .bottom button[aria-expanded=true],#reader .bottom #quickPen[aria-pressed=true]{background:#205641;color:white}
 #reader:not(.options) :is(.top,.views),#reader:not(.options):not(:has(#pen.on)) .palette,#reader.focused .bottom,#reader .top #return,#reader .palette #pen,#reader.options .color,#reader:not(.options) :is(#minus,#plus){display:none}
 #reader .palette .color{width:32px;height:32px;margin:2px 5px}
 #reader #minus,#reader #plus{width:54px;height:40px;background:#edf2ed}
 #reader .views button,#reader .top button{min-height:40px}
 #reader .top b{text-align:left;padding-left:7px}
 #reader #quickPen:after{content:'';position:absolute;bottom:3px;width:18px;height:3px;border-radius:2px;background:var(--ink)}
 #reader #quickPen{position:relative}
 #reader:has(#pen.on)~#toast{bottom:calc(108px + env(safe-area-inset-bottom))}
 }
 </style>
 <div id="stage"><div id="paper"></div></div><div class="bottom">${btn("leave","back","Biblioteca","compact")}<button id="prev" aria-label="Anterior">${icon("left")}Anterior</button><input type="number" aria-label="Página" id="page" min="1" max="${b.pages}"> de ${b.pages}<button id="next" aria-label="Próxima">Próxima${icon("right")}</button><button class="compact" id="quickPen" aria-label="Marcar" aria-pressed="false">${icon('mark')}</button><button class="compact" aria-label="Opções de leitura" aria-expanded="false" id="settings">Aa</button></div>`
 const reader=$('reader'),compact=matchMedia('(max-width:760px),(pointer:coarse)')
 reader.classList.remove('options','focused')
 function options(open){
   reader.classList.toggle('options',open)
   $('settings').setAttribute('aria-expanded',String(open))
 }
 $('leave').onclick=()=>$('return').click()
 $('settings').onclick=()=>{
   if(marking)$('pen').click()
   options(!reader.classList.contains('options'))
 }
 $('quickPen').onpointerdown=e=>e.preventDefault()
 $('quickPen').onclick=()=>{options(false);$('pen').click()}
 reader.querySelector('.views').onclick=e=>{if(e.target.closest('button'))options(false)}
 $('notes').addEventListener('click',()=>options(false))
 for(const id of ['prev','next'])$(id).addEventListener('click',()=>options(false))
 let touch
 $('stage').addEventListener('pointerdown',e=>{
   touch=e.isPrimary&&!marking&&e.button===0?[e.clientX,e.clientY,Date.now()]:null
 },true)
 $('stage').onclick=e=>{
   if(!compact.matches||!touch||marking||!getSelection().isCollapsed||e.target.closest('button,a,input,mark'))return
   const [x,y,t]=touch;touch=null
   if(Date.now()-t>400||Math.hypot(x-e.clientX,y-e.clientY)>9)return
   if(reader.classList.contains('options'))options(false)
   else reader.classList.toggle('focused')
 }
 if(compact.matches&&!sessionStorage.getItem('folio-tip7')){
   message('Toque na página para ocultar ou mostrar a barra.',3200)
   sessionStorage.setItem('folio-tip7','1')
 }
 $('return').onclick=async()=>{active=null;pageToken++;releasePage();doc.destroy();$('reader').replaceChildren();await queue;if(cloud){try{books=await allBooks()}catch{message('Sem conexão. Confira o que foi salvo.',6000)}}home()}
 controls()
 $('fit').onclick=()=>{
   const stage=$('stage')
   if($('paper').classList.contains('prose')){
     const ratio=stage.scrollTop/Math.max(1,stage.scrollHeight-stage.clientHeight)
     fontSize=18;active.fontSize=18;$('paper').style.fontSize='18px'
     stage.scrollTop=ratio*Math.max(0,stage.scrollHeight-stage.clientHeight)
     stage.scrollLeft=0;save()
   }else{
     if(area)$('rectangle').click()
     zoom=1;render()
   }
 }
 $('textMode').onclick=()=>switchView(true)
 $('original').onclick=()=>switchView(false)
 $('download').onclick=async()=>{
   const file=await getPDF(b.id),url=URL.createObjectURL(file)
   const a=document.createElement('a');a.href=url;a.download=b.title+'.pdf';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 $('notes').onclick=showMarks
 $('prev').onclick=()=>go(b.page-1);$('next').onclick=()=>go(b.page+1)
 $('page').onchange=e=>go(+e.target.value);$('page').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
 function changeSize(step){
   if(readingText&&$('paper').classList.contains('prose')){
     const stage=$('stage'),ratio=stage.scrollTop/Math.max(1,stage.scrollHeight-stage.clientHeight)
     fontSize=Math.max(13,Math.min(40,fontSize+step*2));b.fontSize=fontSize
     $('paper').style.fontSize=fontSize+'px';stage.scrollTop=ratio*Math.max(0,stage.scrollHeight-stage.clientHeight);save()
   }else{
     const st=$('stage'),x=(st.scrollLeft+st.clientWidth/2)/st.scrollWidth,y=(st.scrollTop+st.clientHeight/2)/st.scrollHeight
     zoom=Math.min(4,Math.max(.5,zoom+step*.25));render({x,y})
   }
 }
 $('minus').onclick=()=>changeSize(-1);$('plus').onclick=()=>changeSize(1)
 const dots=document.querySelectorAll('.color')
 function paint(){$("quickPen").style.setProperty("--ink",colors[color]);dots.forEach((d,i)=>d.classList.toggle('chosen',i===color))}
 dots.forEach((d,i)=>{
   d.onpointerdown=e=>{e.preventDefault()}
   d.onclick=()=>{
     color=i;paint()
     const sel=getSelection()
     if(sel&&!sel.isCollapsed&&$('paper').contains(sel.anchorNode)){highlight();return}
     if(!marking)startMarking()
     else if(firstWord)firstWord.style.backgroundColor=colors[color]
   }
 });paint()
 $('pen').onpointerdown=e=>e.preventDefault()
 $('pen').onclick=()=>{
   if(marking){endMarking();if($('paper').classList.contains('prose'))paintText($('paper'));return}
   const sel=getSelection()
   if(sel&&!sel.isCollapsed&&$('paper').contains(sel.anchorNode))highlight()
   else startMarking()
 }
 $('rectangle').onclick=()=>{if(marking)endMarking();else startMarking()}
 go(page)
 }catch(e){console.error(e);message('Não foi possível abrir o PDF. '+e.message,8000)}finally{busy=false}
}
function showMarks(){
 const pop=$('popup');pop.innerHTML='<div class="top"><h2>Destaques</h2>'+btn('exit','close','Fechar')+'</div>'
 $('exit').onclick=()=>pop.close()
 active.marks.forEach(m=>pop.append(markRow(active,m)))
 if(!active.marks.length)pop.insertAdjacentHTML('beforeend','<p>Em Texto, toque em Marcar e escolha a primeira e a última palavra. Na página original, toque em Marcar e arraste sobre o trecho.</p>')
 pop.showModal()
}
function go(n){active.page=Math.max(1,Math.min(active.pages,Math.round(n)||1));$('page').value=active.page;$('prev').disabled=active.page===1;$('next').disabled=active.page===active.pages;save();render()}
function draw(){
 const paper=$('paper');paper.querySelectorAll('i').forEach(e=>e.remove())
 for(const m of active.marks)if(m.page===active.page)for(const [x,y,w,h] of m.rects){
 const el=document.createElement('i');el.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;background:'+colors[m.color];paper.append(el)}
}
function add(text,rects){if(!rects.length)return;endMarking();active.marks.push({page:active.page,text,color,rects});save();draw();message('Destaque adicionado',1500)}
function highlight(){
 const s=getSelection(),p=$('paper')
 if(!s.rangeCount||s.isCollapsed||!p.contains(s.anchorNode)||!p.contains(s.focusNode))return
 if(p.classList.contains('prose'))return markText(s,p)
 const r=p.getBoundingClientRect(),rects=[...s.getRangeAt(0).getClientRects()].filter(a=>a.width>1&&a.height>1).map(a=>[(a.left-r.left)*100/r.width,(a.top-r.top)*100/r.height,a.width*100/r.width,a.height*100/r.height])
 add(s.toString().trim(),rects);s.removeAllRanges()
}
document.addEventListener('mousedown',e=>{if(e.target.closest('.color'))e.preventDefault()})
async function render(anchor){
 endMarking();getSelection()?.removeAllRanges()
 const token=++pageToken,p=$('paper'),stage=$('stage');releasePage()
 p.classList.remove('prose');p.style.cssText='padding:18px;text-align:center'
 stage.scrollTop=0;stage.scrollLeft=0
 p.textContent='Abrindo página '+active.page+'…'
 try{
 const pg=await doc.getPage(active.page);if(token!==pageToken)return
 previousPage=pg
 if(readingText){
   let content=''
   try{content=textOf((await pg.getTextContent()).items)}catch{}
   if(token!==pageToken)return
   if(content){
     showText(p,content)
     pg.cleanup()
     return
   }
   if(active.page===1&&active.cover){
     const cover=new Image();cover.className='coverThumb';cover.src=active.cover;cover.alt='Capa'
     p.replaceChildren(cover,'Capa · Toque em Próxima para começar.')
     pg.cleanup()
     return
   }
   message('Sem texto nesta página. Exibindo a imagem original.',2200)
 }
 const v=pg.getViewport({scale:Math.max(1,Math.min(930,stage.clientWidth-16))*zoom/pg.getViewport({scale:1}).width})
 const limit=light?1750000:(mobile?3400000:8000000)
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(limit/(v.width*v.height)),4096/Math.max(v.width,v.height))
 p.style.cssText='width:'+v.width+'px;height:'+v.height+'px;--total-scale-factor:'+v.scale
 const canvas=document.createElement('canvas'),layer=document.createElement('div');layer.className='textLayer'
 canvas.width=Math.max(1,Math.round(v.width*ratio));canvas.height=Math.max(1,Math.round(v.height*ratio))
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:light})
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 if(anchor){
   stage.scrollTo(stage.scrollWidth*anchor.x-stage.clientWidth/2,stage.scrollHeight*anchor.y-stage.clientHeight/2)
 }else stage.scrollTo(0,0)
 renderTask=pg.render({canvas,canvasContext:ctx,viewport:v,transform:[ratio,0,0,ratio,0,0],background:'white'})
 await renderTask.promise
 if(token!==pageToken)return
 renderTask=null
 let surface=canvas
 if(light){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
   if(token!==pageToken)return
   if(blob){
     imageUrl=URL.createObjectURL(blob)
     const img=new Image();img.className='sheet';img.alt='Página '+active.page;img.src=imageUrl
     await img.decode()
     if(token!==pageToken)return
     surface=img;canvas.width=canvas.height=0
   }
 }
 p.replaceChildren(surface,layer)
 draw()
 layer.onclick=e=>{
 if(mobile||area||!e.target.matches('span')||!getSelection().isCollapsed)return
 const r=document.createRange();r.selectNodeContents(e.target);getSelection().removeAllRanges();getSelection().addRange(r)
}
 let start,preview
 let drag
 p.onpointerdown=null
 const point=e=>{const r=p.getBoundingClientRect();return [100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height].map(n=>Math.min(100,Math.max(0,n)))}
 p.onpointerdown=e=>{
 if(!area){
   if(e.pointerType==='mouse'&&zoom>1&&!e.target.closest('span')){
     drag=[e.clientX,e.clientY,stage.scrollLeft,stage.scrollTop];p.setPointerCapture(e.pointerId)
   }
   return
 }
 p.setPointerCapture(e.pointerId);start=point(e);preview=document.createElement('i');p.append(preview)}
 p.onpointermove=e=>{if(drag){stage.scrollTo(drag[2]+drag[0]-e.clientX,drag[3]+drag[1]-e.clientY);return}if(!start)return;let [x,y]=point(e);preview.style.cssText=`left:${Math.min(x,start[0])}%;top:${Math.min(y,start[1])}%;width:${Math.abs(x-start[0])}%;height:${Math.abs(y-start[1])}%;background:${colors[color]}`}
 p.onpointerup=e=>{drag=null;if(!start)return;p.onpointermove(e);const s=preview.style;start=null;preview.remove();if(parseFloat(s.width)>.4&&parseFloat(s.height)>.2)add('Área marcada',[[s.left,s.top,s.width,s.height].map(parseFloat)])}
 p.onpointercancel=()=>{drag=null;start=null;preview?.remove()}
 layerTask=new pdf.TextLayer({textContentSource:pg.streamTextContent(),container:layer,viewport:v})
 try{await layerTask.render()}catch(e){if(token===pageToken)message('Use Marcar e arraste sobre a página.')}
 if(token===pageToken){layerTask=null;pg.cleanup()}
 }catch(e){
   if(token!==pageToken)return
   console.error(e)
   if(!readingText){readingText=true;controls();return render()}
   p.innerHTML='<button id="again">Não foi possível mostrar a página. Tentar novamente</button>'
   $('again').onclick=render
 }
}
let resize,screenWidth=innerWidth;window.onresize=()=>{if(innerWidth===screenWidth)return;screenWidth=innerWidth;clearTimeout(resize);resize=setTimeout(()=>{if(active){const st=$('stage');if(!$('paper').classList.contains('prose')){zoom=1;render({x:.5,y:(st.scrollTop+st.clientHeight/2)/st.scrollHeight})}}},350)}
window.onkeydown=e=>{if(active&&!$('popup').open&&e.target.tagName!=='INPUT'){if(e.key==='ArrowRight'||e.key==='PageDown')$('next').click();if(e.key==='ArrowLeft'||e.key==='PageUp')$('prev').click()}}
$('home').innerHTML='<main>Abrindo biblioteca…</main>'
try{books=await connect();pending=await localBooks();home()}catch(e){$('home').innerHTML='<main>Não foi possível acessar sua biblioteca. <button onclick="location.reload()">Tentar novamente</button></main>'}
