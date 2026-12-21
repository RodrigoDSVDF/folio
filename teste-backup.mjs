import assert from 'node:assert/strict'
import {pack,unpack} from './storage.js'
const data=new Blob(['%PDF-1.7\n',new Uint8Array([0,1,254,255])])
const book={title:'Livro de revisão',page:2,marks:[{text:'Introdução',page:1,color:1,rects:[[8,10,14,6]]}]}
const {file,...restored}=await unpack(new File([pack(book,data)],'teste.folio'))
assert.deepEqual(restored,book)
assert.deepEqual(await file.arrayBuffer(),await data.arrayBuffer())
await assert.rejects(unpack(new File(['abc'],'incompleto.folio')))
console.log('Cópia restaurada integralmente. Arquivo truncado rejeitado.')
