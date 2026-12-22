import * as local from './storage.js'
const host=location.hostname==='leitor.rd-tec.dev.br'||location.hostname==='rodrigodsvdf.github.io'?'https://folio-biblioteca-rsp-7382.finepenny128.chatgpt.site':''
const revisions=new Map()
const chunk=2*1024*1024
let key=''
const progress=detail=>window.dispatchEvent(new CustomEvent('transfer',{detail}))
async function request(path,data=''){
 const res=await fetch(host+'/shelf/'+path,{method:'POST',body:new Blob([key,data],{type:'text/plain'}),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
 if(res.status===401)throw Error('Chave incorreta. Confira o arquivo da chave pessoal.')
 if(res.status===409)throw Error('O livro mudou em outro aparelho. Reabra a biblioteca para atualizar.')
 if(!res.ok||res.headers.get('content-type')?.includes('text/html'))throw Error('Não foi possível acessar a nuvem ('+res.status+').')
 return res
}
function track(item){
 revisions.set(item.id,item.revision)
 if(!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(item.cover))delete item.cover
 return item
}
export async function allBooks(){
 let items=[],cursor=''
 do{
  const data=await (await request('list',cursor)).json()
  items.push(...data.items.map(track));cursor=data.cursor
 }while(cursor)
 return items
}
export async function metadata(id){return track(await (await request('read/'+id)).json())}
async function transfer(total,verb,work){
 let i=0,done=0
 async function run(){
  while(i<total){
   let index=i++
   for(let tries=0;;tries++){
    try{await work(index);break}catch(e){if(tries>=2){i=total;throw e}await new Promise(r=>setTimeout(r,700))}
   }
   progress(verb+' · '+Math.round(++done*100/total)+'%')
  }
 }
 await Promise.all([run(),run(),run()])
}
export async function getPDF(id){
 const b=await(await request('read/'+id)).json(),parts=[]
 await transfer(b.parts,'Baixando',async i=>{parts[i]=await(await request('get/'+id+'/'+i)).blob()})
 const file=new Blob(parts,{type:'application/pdf'})
 if(file.size!==b.size)throw Error('Download incompleto.')
 progress('Abrindo livro…')
 return file
}
export async function update(b){
 const record={...b,revision:revisions.get(b.id)}
 const saved=await(await request('save/'+b.id,JSON.stringify(record))).json()
 revisions.set(b.id,saved.revision)
 b.revision=saved.revision
}
export async function insert(b,file){
 b.parts=Math.ceil(file.size/chunk);b.size=file.size
 await transfer(b.parts,'Enviando '+b.title,i=>request('put/'+b.id+'/'+i,file.slice(i*chunk,(i+1)*chunk)))
 await update(b)
}
export async function remove(id){await request('delete/'+id,revisions.get(id))}
export async function backup(book){
 const file=await getPDF(book.id),url=URL.createObjectURL(local.pack(book,file))
 const a=document.createElement('a');a.href=url;a.download=book.title+'.folio';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export const unpack=local.unpack
const tokenName='folio-login-v6'
export function logout(){localStorage.removeItem(tokenName);sessionStorage.removeItem(tokenName);location.reload()}
export async function connect(){
 const home=document.getElementById('home')
 const remembered=sessionStorage.getItem(tokenName)||localStorage.getItem(tokenName)
 if(remembered){
   try{key=remembered;return await allBooks()}catch{key=''}
 }
 home.innerHTML=`<main style="max-width:470px;margin:7vh auto"><strong>Fólio</strong><h1 style="font-size:39px;margin-top:32px">Sua biblioteca</h1><p>Use a mesma chave pessoal em todos os aparelhos para continuar de onde parou.</p><form id="login" style="margin-top:24px"><label for="access" style="display:block;background:none;border:0;padding:0;height:auto;color:inherit">Chave pessoal</label><input id="access" type="password" placeholder="Cole sua chave aqui" required autocomplete="current-password" style="width:100%;padding:14px 12px;border:1px solid #93aca0;border-radius:10px;margin:9px 0"><label style="padding:0;border:none;background:transparent"><input type="checkbox" id="remember" style="width:19px;height:19px;accent-color:#205641">Lembrar neste aparelho pessoal</label><button class="primary" style="width:100%;margin:10px 0">Entrar no Fólio</button><p id="notice" role="alert" style="color:#914228"></p></form><p style="font-size:14px">Acesso privado. Não compartilhe a chave. Use Sair ao terminar em um aparelho compartilhado.</p></main>`
 const login=document.getElementById('login')
 return new Promise(resolve=>{
   login.onsubmit=async e=>{
    e.preventDefault()
    const btn=login.querySelector('button'),note=document.getElementById('notice')
    btn.disabled=true;note.textContent='Entrando…'
    try{
      key=document.getElementById('access').value.trim()
      if(!/^[A-Za-z0-9_-]{43}$/.test(key))throw Error('Copie a chave completa, com 43 caracteres.')
      const items=await allBooks()
      localStorage.removeItem(tokenName);sessionStorage.removeItem(tokenName)
      const store=document.getElementById('remember').checked?localStorage:sessionStorage
      store.setItem(tokenName,key)
      resolve(items)
    }catch(error){
      key='';btn.disabled=false
      note.textContent=error instanceof TypeError?'Não foi possível conectar. Confira a internet e tente novamente.':error.message
    }
   }
 })
}
let available=false
export async function localBooks(){
 try{if(!available){await local.connect();available=true}
 return (await local.allBooks()).filter(b=>!revisions.has(b.id)&&!localStorage.getItem('folio-sent-'+b.id))}
 catch{return []}
}
export async function migrate(b){
 if(revisions.has(b.id))return
 const file=await local.getPDF(b.id)
 if(!file)throw Error('PDF local indisponível')
 await insert({...b},file)
 localStorage.setItem('folio-sent-'+b.id,'yes')
}
