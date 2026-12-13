import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCache} from '../src/inventory.js'
import {server} from '../server.js'

test('Distingue interfaces, ignora idioma y elimina registros repetidos',()=>{
  const row='  192.0.2.1   02-ab-cd-00-00-01   dinámico'
  const result=parseCache(['Interfaz: 192.0.2.2 --- 0xa',row,row,'Interface: 192.0.2.3 --- 0xb',row].join('\r\n'))
  assert.deepEqual(result.map(r=>r.adapter),['192.0.2.2','192.0.2.3'])
  assert.equal(result[0].mac,'02:AB:CD:00:00:01')
})
test('Excluye difusión, multicast, MAC vacía y entradas inválidas',()=>{
  assert.deepEqual(parseCache(`Interface: 192.0.2.2 --- 0xa
192.0.2.255 ff-ff-ff-ff-ff-ff
224.0.0.1 01-00-5e-00-00-01
192.0.2.5 00-00-00-00-00-00
192.0.2.300 02-aa-aa-aa-aa-aa`),[])
  assert.deepEqual(parseCache(''),[])
})
test('Solo entrega información a petición local explícita y maneja errores',async t=>{
  let calls=0
  const app=server(()=>{ if (++calls>1) throw Error('privado'); return [] })
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  t.after(()=>app.close())
  const origin='http://127.0.0.1:'+app.address().port
  const url=origin+'/api/cache'
  const headers={origin,'X-Sentinel':'local'}
  for(const path of ['/','/app.js','/style.css']) assert.equal((await fetch(origin+path)).status,200)
  assert.equal((await fetch(url)).status,404)
  assert.equal((await fetch(origin+'/.git/config')).status,404)
  assert.equal((await fetch(url,{method:'POST',headers:{origin}})).status,403)
  assert.equal((await fetch(url,{method:'POST',headers:{...headers,origin:'https://example.invalid'}})).status,403)
  assert.equal(calls,0)
  assert.deepEqual(await (await fetch(url,{method:'POST',headers})).json(),[])
  const failure=await fetch(url,{method:'POST',headers})
  assert.equal(failure.status,503)
  assert.doesNotMatch(await failure.text(),/privado/)
})
