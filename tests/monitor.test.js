import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {identify} from '../src/identity.js'
import {advance,monitor,interval} from '../src/history.js'
import {parseRouter,classify} from '../public/classify.js'

const row={mac:'00:00:0C:00:00:01',ip:'192.0.2.1',adapter:'192.0.2.2'}
const dns=[{Data:row.ip,Entry:'iPhone-15.local'}]
const empty={devices:{},samples:[],events:[]}

test('El catálogo identifica una interfaz pero no deduce el sistema ni el modelo',()=>{
  const d=identify(row)
  assert.match(d.vendor,/Cisco/)
  assert.equal(d.os,'')
  assert.equal(d.model,'')
  assert.equal(identify({...row,mac:'02:00:0C:00:00:01'}).vendor,'')
})
test('Usa nombres locales sin ambigüedad y conserva su procedencia',()=>{
  const d=identify(row,{dns})
  assert.equal(d.os,'iOS')
  assert.equal(d.model,'iPhone-15')
  assert.equal(d.source,'Caché DNS local')
  assert.equal(identify(row,{dns:[...dns,{Data:row.ip,Entry:'Laptop-1'}]}).os,'')
  assert.equal(identify(row,{dns,gateway:true}).type,'Router')
  assert.equal(classify('Pixel-8').os,'Android')
})
test('CSV separa campos entre comillas, normaliza MAC y descarta duplicados',()=>{
  const header='Dirección MAC;Nombre;Modelo'
  const line='00-00-0c-00-00-01;"TV; sala";Q7'
  assert.deepEqual(parseRouter([header,line].join('\n'))[row.mac],{name:'TV; sala',model:'Q7'})
  assert.deepEqual(parseRouter([header,line,line].join('\n')),{})
  assert.throws(()=>parseRouter('IP,Name'))
  assert.equal(parseRouter('MAC Address,Host Name\n00000c000001,Pixel-8')[row.mac].name,'Pixel-8')
})
test('Agrupa IP, conserva evidencia y distingue cambios, ausencias y reapariciones',()=>{
  const other={...row,ip:'192.0.2.5'}
  let s=advance(empty,[row,other],1)
  assert.equal(s.devices[row.mac].addresses.length,2)
  assert.equal(s.samples[0].count,1)
  s=advance(s,[other],2)
  assert.equal(s.events[0].action,'Cambió IP')
  assert.equal(s.events[1].row.ip,row.ip)
  s=advance(s,[],3)
  assert.equal(s.devices[row.mac].current,false)
  s=advance(s,[other],4)
  assert.equal(s.events[0].action,'Reapareció')
  s=advance(s,[],8*86400000)
  assert.deepEqual(s.devices,{})
  assert.equal(s.events.length,0)
})
test('El monitor programa 5 minutos, agrupa peticiones, persiste y conserva datos al fallar',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'sentinel-test-'))
  let calls=0
  const live=monitor(async()=>{if(++calls===3)throw Error();return [row]},dir)
  t.after(()=>{live.stop();unlinkSync(join(dir,'history.json'));rmdirSync(dir)})
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1})
  assert.equal(interval,300000)
  await Promise.all([live.refresh(),live.refresh()])
  assert.equal(calls,1)
  t.mock.timers.tick(299999)
  assert.equal(calls,1)
  t.mock.timers.tick(1)
  await Promise.resolve()
  assert.equal(calls,2)
  assert.equal(monitor(async()=>[],dir).view().samples.length,2)
  const s=await live.refresh()
  assert.equal(s.failed,true)
  assert.equal(s.samples.length,2)
  assert.ok(s.devices[row.mac].current)
})
