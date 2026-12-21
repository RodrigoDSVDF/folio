// Um banco por caminho para separar projetos hospedados na mesma origem.
let database
export function connect(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('folio-'+new URL('.',location.href).pathname,1)
    request.onupgradeneeded=()=>{
      for(const name of ['info','pdf']) request.result.createObjectStore(name)
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{database=request.result;resolve()}
  })
}
function transact(write,fn){
  return new Promise((resolve,reject)=>{
    const tx=database.transaction(['info','pdf'],write?'readwrite':'readonly')
    tx.onabort=()=>reject(tx.error)
    let request
    try {request=fn(tx.objectStore('info'),tx.objectStore('pdf'))}
    catch(error){tx.abort();reject(error);return}
    tx.oncomplete=()=>resolve(request?.result)
  })
}
export const allBooks=()=>transact(false,info=>info.getAll())
export const metadata=id=>transact(false,info=>info.get(id))
export const getPDF=id=>transact(false,(_,pdf)=>pdf.get(id))
export const update=book=>transact(true,info=>info.put(book,book.id))
export const insert=(book,file)=>transact(true,(info,pdf)=>{
  info.add(book,book.id)
  pdf.add(file,book.id)
})
export const remove=id=>transact(true,(info,pdf)=>{
  info.delete(id)
  pdf.delete(id)
})
export async function backup(book){
  const data=await getPDF(book.id)
  const url=URL.createObjectURL(pack(book,data))
  downloadCopy(book,url)
}
export function pack(book,data){
  const header=new TextEncoder().encode(JSON.stringify({version:1,page:book.page,marks:book.marks,title:book.title}))
  const size=new DataView(new ArrayBuffer(4))
  size.setUint32(0,header.length)
  return new Blob([size,header,data],{type:'application/octet-stream'})
}
function downloadCopy(book,url){
  const a=document.createElement('a')
  a.href=url
  a.download=book.title.replace(/[^a-zA-Z0-9À-ÿ _-]/g,'_')+'.folio'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export async function unpack(file){
  if(!/\.folio$/i.test(file.name))return {file}
  const size=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  if(size>file.size-5)throw Error('Cópia incompleta')
  const raw=JSON.parse(await file.slice(4,size+4).text())
  const point=n=>Number.isFinite(n)&&n>=-10&&n<=110
  const valid=m=>typeof m.text==='string'&&Number.isInteger(m.page)&&m.page>0&&
    [0,1,2,3].includes(m.color)&&Array.isArray(m.rects)&&m.rects.every(r=>Array.isArray(r)&&r.length===4&&r.every(point))
  if(raw.version!==1||typeof raw.title!=='string'||!Number.isInteger(raw.page)||!Array.isArray(raw.marks)||!raw.marks.every(valid))throw Error('Cópia inválida')
  return {file:file.slice(size+4),title:raw.title,page:raw.page,marks:raw.marks}
}
