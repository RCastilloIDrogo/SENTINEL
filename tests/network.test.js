import test from 'node:test'
import assert from 'node:assert/strict'
import {parseRouter} from '../public/classify.js'
import {segment,kindOf,selectedNetwork,scopedDevices,compare,review} from '../public/network.js'

const lan={ip:'192.0.2.130',bits:25,segment:'192.0.2.128/25',kind:'Física',gateway:'192.0.2.129'}
const mac='02:00:00:00:00:01'
const d={mac,adapter:lan.ip,ip:'192.0.2.156',current:true}
const state={devices:{[mac]:d}}
test('El segmento respeta la máscara y excluye direcciones de otro adaptador',()=>{
  assert.equal(segment('192.0.2.156',25),lan.segment)
  assert.equal(segment('192.0.2.1',25),'192.0.2.0/25')
  assert.equal(segment('192.0.2.299',24),'')
  assert.deepEqual(scopedDevices(state,{rows:{}},{...lan,ip:'192.0.2.145'}),{})
})
test('Prioriza interfaz física y no acredita una VPN por nombre',()=>{
  const vpn={kind:kindOf('WireGuard'),gateway:'192.0.2.1'}
  assert.equal(vpn.kind,'Posible VPN')
  assert.equal(kindOf('vEthernet'), 'Virtual')
  assert.equal(selectedNetwork({interfaces:[vpn,lan]},''),lan)
})
test('Incluye registros exclusivos del router y marca IP compartida',()=>{
  const rows=parseRouter('MAC,IP,Estado,Nombre\n02:00:00:00:00:02,192.0.2.156,online,Prueba\n02:00:00:00:00:03,192.0.2.10,online,Otro')
  const data=scopedDevices(state,{rows},lan)
  assert.equal(Object.keys(data).length,2)
  assert.equal(data['02:00:00:00:00:02'].onlyRouter,true)
  assert.equal(rows['02:00:00:00:00:02'].routerStatus,'Conectado')
  assert.equal(compare(data[mac]).verdict,'Revisar')
  assert.equal(d.conflict,undefined)
})
test('No confunde identidad y presencia ni acepta IP no válida',()=>{
  assert.equal(compare(d,{routerIp:d.ip}).verdict,'IP y MAC coinciden')
  assert.equal(compare({...d,current:false},{routerIp:d.ip}).verdict,'Sin lectura actual')
  assert.equal(compare(d,{routerIp:'192.0.2.188'}).verdict,'Revisar')
  assert.deepEqual(parseRouter('MAC,IP\n02:00:00:00:00:01,<script>'),{})
})
test('Las tareas distinguen falta de evidencia y revisión documentada',()=>{
  const item={model:'Ejemplo',differences:[]}
  assert.equal(review(item).length,2)
  assert.deepEqual(review(item,{version:'1',support:'active',patch:'current'}),[])
  assert.ok(review(item,{patch:'pending'}).some(t=>t.includes('pendiente')))
})
