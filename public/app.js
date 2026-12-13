import {classify,parseRouter} from './classify.js'
const $=id=>document.getElementById(id)
import {selectedNetwork,scopedDevices,compare,review} from './network.js'
let tab='home',assets={},scope=null
const demo=location.search==='?demo'
const fields={name:'Nombre',type:'Tipo',vendor:'Fabricante',model:'Modelo',os:'Sistema operativo'}
const paths={
 shield:'M12 2L3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 clock:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v6l4 2',
 refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 Router:'M2 14h20v7H2zM6 17h.1m3 0h.1M7 6q5-5 10 0m-8 3q3-3 6 0m-3 2h.1',
 Computadora:'M2 4h20v13H2zM12 17v4m-5 0h10',
 Móvil:'M6 2h12v20H6zM11 19h2',
 Tablet:'M4 2h16v20H4zM11 19h2',
 TV:'M2 6h20v14H2zM8 2l4 4 4-4',
 Cámara:'M2 6h13v12H2zM15 10l7-4v12l-7-4',
 Impresora:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 13h12v8H6z',
 Consola:'M6 6h12q3 0 4 12l-3 1-4-4H9l-4 4-3-1Q3 6 6 6M6 11h4M8 9v4m8-2h.1m2-2h.1',
 unknown:'M12 2 21 7v10l-9 5-9-5V7zM9 10a3 3 0 1 1 4 2l-1 2m0 3h.1',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 wifi:'M2 8Q12-1 22 8M5 12q7-6 14 0M8 16q4-4 8 0m-4 4h.1'
}
const icon=(type,x=0,y=0,size=20)=>`<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${Object.hasOwn(paths,type)?paths[type]:paths.unknown}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
$('finder').insertAdjacentHTML('afterbegin',icon('search'))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=t=>t?new Date(t).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'—'
let state={devices:{},events:[],samples:[]},historyMode=false,selected,shown=[],loading=false,offline=false
const labels=['Reconocido','Inferido','Por identificar']
const colors=['#46e0c2','#a494ff','#fdb96c']
const key=mac=>'sentinel.'+(demo?'demo.':'local.')+mac
function profile(d) {
  const user=JSON.parse(localStorage.getItem(key(d.mac))||'{}')
  const evidence=router.rows[d.mac]||{}
  const imported=d.local?{}:evidence
  const guesses=classify(imported.name||'',d.gateway)
  const p={...d,...imported,...user,imported}
  for(const k of ['type','os','model']) if(!p[k]&&guesses[k])p[k]=guesses[k]
  p.level=d.local||user.name||user.type||user.model?0:p.name||p.type||p.model?1:2
  p.title=p.name||p.model||p.type||'Equipo '+p.mac.slice(-5)
  Object.assign(p,compare(d,evidence,user))
  p.tasks=review(p,user)
  p.review=user
  p.evidence=evidence
  return p
}
function sample(){
  const now=Date.now()
  const list=[['Router principal','Router','TP-Link','Archer AX55',''],['Estudio','Computadora','Lenovo','ThinkPad T14','Windows 11'],['iPhone-15','Móvil','Apple','iPhone 15','iOS'],['Smart-TV','TV','Samsung','',''],['Pixel-8','Móvil','Google','Pixel 8','Android'],['Impresora-Epson','Impresora','Epson','',''],['','','','',''],['','','','','']]
  const rows=list.map(([name,type,vendor,model,os],i)=>({name,type,vendor,model,os,ip:'192.0.2.'+(i+1),adapter:'192.0.2.2',mac:'02:00:00:00:00:0'+i,local:i===1,gateway:i===0,source:'Ejemplo simulado',first:now-3600000,last:now,current:true}))
  return {network:{interfaces:[{name:"Wi-Fi",kind:"Física",ip:"192.0.2.2",bits:24,segment:"192.0.2.0/24",gateway:"192.0.2.1"},{name:"Virtual",kind:"Virtual",ip:"198.51.100.1",bits:24,segment:"198.51.100.0/24"}],vpnKnown:true,connected:0},devices:Object.fromEntries(rows.map(d=>[d.mac,d])),events:rows.map(row=>({time:row.first,action:'Referencia',row})),samples:[{time:now}],next:now+300000}
}
let page=0
function map(list){
  if(page*8>=list.length)page=0
  $('more').hidden=list.length<=8
  const visible=list.slice(page*8,page*8+8)
  const points=visible.map((d,i)=>{
    const positions=[[94,115],[566,115],[180,34],[480,34],[180,201],[480,201],[330,34],[330,201]]
    const [x,y]=positions[i]
    const title=d.title.length>15?d.title.slice(0,13)+'…':d.title
    return {line:`<path class="link" stroke="${colors[d.level]}" d="M330 115L${x} ${y}"/>`,
      node:`<g transform="translate(${x} ${y})" data-mac="${d.mac}" role="button" tabindex="0" aria-label="${esc(d.title)}" color="${colors[d.level]}"><circle r="24" fill="#101933" stroke="currentColor" stroke-opacity=".65"/>${icon(d.type,-12,-12,24)}<text y="42">${esc(title)}</text></g>`}
  })
  $('graph').innerHTML=points.map(p=>p.line).join('')+`<circle class="pulse" cx="330" cy="120" r="45"/><circle cx="330" cy="120" r="41" fill="#242353" stroke="#837bff"/><circle cx="330" cy="120" r="33" fill="#7264ed"/>${icon('wifi',313,103,34)}`+points.map(p=>p.node).join('')
  document.querySelector('.pill').textContent='Vista lógica'+(list.length>8?' · '+(page*8+1)+'–'+(page*8+visible.length)+' de '+list.length:'')
  const counts=labels.map((_,i)=>list.filter(d=>d.level===i).length)
  let offset=0
  $('ring').innerHTML='<svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="60" stroke="#263551"/>'+counts.map((n,i)=>{
    const len=n/(list.length||1)*100
    const s=len?`<circle cx="70" cy="70" r="60" stroke="${colors[i]}" pathLength="100" stroke-dasharray="${len===100?100:Math.max(.1,len-.7)} 100" stroke-dashoffset="${-offset}"/>`:''
    offset+=len
    return s
  }).join('')+'</svg><div><b>'+list.length+'</b>Observados</div>'
  $('counts').innerHTML=labels.map((s,i)=>`<button class="l${i}" data-level="${i}">${s}<b>${counts[i]}</b></button>`).join('')
}
function panels(){
  const network=state.network||{interfaces:[]}
  const choice=$('scope').value
  const options=[new Option('Automático',''),...network.interfaces.map(a=>new Option(a.name+' · '+a.segment,a.ip)),new Option('Todas las interfaces','all')]
  if(!options.some(o=>o.value===choice))options.push(new Option('Interfaz ausente',choice))
  $('scope').replaceChildren(...options)
  $('scope').value=choice
  scope=selectedNetwork(network,choice)
  assets=choice&&choice!=='all'&&!scope?{}:scopedDevices(state,router,scope)
  const tunnel=network.interfaces.some(a=>['Posible VPN','Túnel'].includes(a.kind))
  const vpn=network.connected?'VPN de Windows conectada':network.vpnKnown?'Sin VPN nativa conectada':'VPN nativa sin verificar'
  $('vpn').textContent=vpn+(tunnel?' · Posible túnel':'')
  $('coverage').textContent=(scope?scope.segment:choice&&choice!=='all'?'Interfaz ausente':'Todas las interfaces')+' · '+(router.time?'CSV importado '+date(router.time):'Solo Windows')
  $('interfaces').innerHTML='<h2>Interfaces IPv4 del equipo local</h2><div id="cards">'+network.interfaces.map(a=>
    `<button class="nic ${a.ip===scope?.ip?'active':''}" data-scope="${esc(a.ip)}"><span class="badge l${a.kind==='Física'?0:1}">${esc(a.kind)}</span><b>${esc(a.name)}</b><span>${esc(a.ip)} / ${a.bits}</span><small>Puerta de enlace · ${esc(a.gateway||'—')}</small></button>`).join('')+'</div><p>Una interfaz de túnel puede estar configurada sin transportar tráfico. La coincidencia de IP y MAC respalda una asociación, pero no autentica el equipo. El CSV refleja el momento de exportación.</p>'
  const records=Object.values(assets).map(profile)
  $('totals').textContent=records.filter(p=>p.review.patch==='pending').length+' con actualización pendiente · '+records.filter(p=>p.review.support==='ended').length+' con soporte finalizado · '+records.filter(p=>p.review.notice).length+' con aviso registrado'
}
const windowsState=d=>d.onlyRouter?'Sin observación':!d.current?'Fuera de caché':d.local?'Este PC':({Reachable:'Alcanzable recientemente',Stale:'Caché antigua',Unreachable:'Inalcanzable según Windows',Permanent:'Estática',Delay:'En espera',Probe:'En comprobación'})[d.neighbor]||'En caché'
function extraRow(d){
  const values=tab==='technical'?
    [d.ip,d.mac,d.adapter,windowsState(d),d.evidence.routerIp||'—',d.evidence.routerStatus||'Sin confirmar',d.verdict]:
    [d.model||'—',d.review.version||'Pendiente',d.tasks.join(' · ')||'Revisión registrada',d.review.notice||'—']
  return `<tr data-mac="${d.mac}" tabindex="0"><td><b>${esc(d.title)}</b><small>${esc(d.type||'Sin clasificar')}</small></td>`+values.map((v,i)=>'<td class="'+(tab==='security'?'wrapcell':'')+'"><small class="mobileLabel">'+esc($('head').querySelectorAll('th')[i+1].textContent)+'</small>'+esc(v)+'</td>').join('')+'</tr>'
}
function controls(){
  $('filter').replaceChildren(...(historyMode?['Todos los eventos',...new Set(state.events.map(e=>e.action))]:['Todos los estados','Conectado en CSV','Alcanzable recientemente','Revisar identidad',...labels,'Fuera de caché','Solo CSV']).map((v,i)=>new Option(v,i?v:'')))
}
function table(){
  const filter=$('filter').value,q=$('search').value.trim().toLowerCase()
  const data=historyMode?state.events.map(e=>({...e.row,action:e.action,time:e.time})):Object.values(assets).map(profile)
  shown=data.filter(d=>(!filter||filter==='Conectado en CSV'&&d.evidence?.routerStatus==='Conectado'||filter==='Alcanzable recientemente'&&d.current&&d.neighbor==='Reachable'||filter==='Revisar identidad'&&d.differences?.length||filter===(historyMode?d.action:d.onlyRouter?'Solo CSV':d.current?labels[d.level]:'Fuera de caché'))&&
    [d.ip,d.mac,d.name,d.vendor,d.type,d.model,d.os,d.adapter,d.action,d.title,d.verdict,d.evidence?.routerIp,d.evidence?.routerStatus,d.review?.notice].join(' ').toLowerCase().includes(q))
  if(!historyMode) shown.sort((a,b)=>Number(b.current)-Number(a.current)||a.level-b.level)
  if(tab==='home')map(shown.filter(d=>d.current||d.onlyRouter&&d.evidence.routerStatus==='Conectado'))
  $('count').textContent=shown.length
  $('head').innerHTML='<tr>'+(tab==='technical'?['Activo','IPv4','MAC','Interfaz','Windows','IP del CSV','Estado del CSV','Validación']:tab==='security'?['Activo','Modelo','Versión registrada','Acciones de revisión','Aviso']:historyMode?['Fecha','Evento','Equipo observado','IPv4','MAC','Modelo','SO','Origen']:['Dispositivo','Dirección IP / MAC','Fabricante','Sistema operativo','Identificación','Última lectura','']).map(v=>'<th>'+v+'</th>').join('')+'</tr>'
  $('rows').innerHTML=shown.map(d=>tab==='technical'||tab==='security'?extraRow(d):historyMode?
    '<tr>'+[date(d.time),d.action,d.name||d.type||'Desconocido',d.ip,d.mac,d.model||'—',d.os||'—',d.source].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>':
    `<tr data-mac="${d.mac}" tabindex="0"><td><div class="unit"><i class="l${d.level}">${icon(d.type)}</i><div><b>${esc(d.title)}</b><small>${esc(d.model||d.type||'Tipo desconocido')}</small></div></div></td><td>${d.ip}<small>${d.mac}</small></td><td>${esc(d.vendor||'—')}</td><td>${esc(d.os||'—')}</td><td><span class="badge l${d.current?d.level:3}">${d.onlyRouter?'Solo CSV':d.current?labels[d.level]:'Fuera de caché'}</span></td><td>${date(d.last)}</td><td>›</td></tr>`).join('')
  $('empty').hidden=!!shown.length
  $('empty').textContent=state.busy?'Leyendo inventario…':'Sin registros para esta vista.'
}
function render(){
  panels()
  table()
  $('last').textContent='Última lectura · '+date(state.samples.at(-1)?.time)
  $('error').hidden=!(state.failed||offline)
  tick()
}
function navigate(id){
  tab=id
  historyMode=id==='log'
  for(const name of ['home','technical','security','log'])$(name).classList.toggle('selected',id===name)
  $('overview').hidden=id!=='home'
  $('interfaces').hidden=id!=='technical'
  $('advisories').hidden=id!=='security'
  $('scopePanel').hidden=$('router').hidden=historyMode
  $('title').textContent=({home:'Mi red',technical:'Vista técnica',security:'Seguridad',log:'Historial'})[id]
  $('listTitle').textContent=historyMode?'Cambios · todas las interfaces':'Dispositivos'
  $('search').value=''
  controls()
  render()
}
function openCard(mac){
  selected=mac
  const d=assets[mac]
  if(!d)return
  const p=profile(d),user=JSON.parse(localStorage.getItem(key(mac))||'{}')
  $('info').innerHTML=`<div class="kicker">FICHA DEL EQUIPO</div><h2>${esc(p.title)}</h2><p>${d.mac} · ${d.random?'MAC administrada localmente. Puede cambiar.':'Identidad asociada a la MAC.'}</p>
  <h3>Validación · ${esc(p.verdict)}</h3><p>${esc(windowsState(d))} · CSV: ${esc(p.evidence.routerIp||'—')} · ${esc(p.evidence.routerStatus||'Sin confirmar')}<br>${esc(p.differences.join(' · ')||'Contrasta la MAC y el modelo con los ajustes del equipo. Una coincidencia no autentica al propietario.')}</p>
  <h3>Evidencias</h3>`+Object.entries(fields).map(([k,label])=>{
    const source=p.imported[k]?'CSV del router · '+date(router.time):!d[k]?(p[k]&&!user[k]?'Inferido · nombre del CSV':'Sin evidencia'):demo?'Simulado':k==='vendor'&&!d.systemVendor?'Inferido · prefijo MAC':d.local?'Observado · Windows':k==='type'&&d.gateway?'Inferido · ruta': 'Inferido · DNS local'
    return `<div class="fact"><span>${label}</span><div>${esc(p[k]||'Desconocido')}<small>${user[k]?'Confirmado por ti · original: '+esc(p.imported[k]||d[k]||'—')+' · ':''}${source}</small></div></div>`
  }).join('')+`<p>${(d.addresses||[d]).map(a=>a.ip+' · Interfaz '+a.adapter).join('<br>')}<br>Primera lectura · ${date(d.first)}<br>Última lectura · ${date(d.last)}</p>`
  $('inputs').innerHTML=Object.entries(fields).map(([k,label])=>`<label>${label}<input maxlength="65" name="${k}" value="${esc(user[k])}" placeholder="${esc(d[k]||'Sin confirmar')}"></label>`).join('')
  for(const k of ['version','support','patch','notice'])$('edit').elements.namedItem(k).value=user[k]||''
  $('audit').open=tab==='security'
  $('feedback').textContent=''
  if(!$('detail').open) $('detail').showModal()
}
$('edit').onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v))
  localStorage.setItem(key(selected),JSON.stringify(values))
  $('detail').close()
  render()
}
$('clear').onclick=()=>{localStorage.removeItem(key(selected));openCard(selected);render()}
$('close').onclick=()=>$('detail').close()
document.onclick=e=>{
  const ip=e.target.closest('[data-scope]')?.dataset.scope
  if(ip){$('scope').value=ip;render();return}
  const mac=e.target.closest('[data-mac]')?.dataset.mac
  if(mac) openCard(mac)
  const level=e.target.closest('[data-level]')?.dataset.level
  if(level!==undefined){$('filter').value=labels[level];table()}
}
document.onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.mac) openCard(e.target.dataset.mac)}
$('search').oninput=$('filter').onchange=table
$('scope').onchange=()=>{page=0;render()}
for(const id of ['home','technical','security','log'])$(id).onclick=()=>navigate(id)
$('more').onclick=()=>{page++;render()}

$('mode').textContent=demo?'DEMOSTRACIÓN · DATOS FICTICIOS':'MONITOREO LOCAL · CADA 5 MIN'
async function load(manual=false){
  if(loading) return
  loading=$('refresh').disabled=true
  try {
    const previous=state.samples.at(-1)?.time
    if(demo) state=sample()
    else {
      const res=await fetch(manual?'/api/refresh':'/api/state',{method:'POST',headers:{'X-Sentinel':'local'},signal:AbortSignal.timeout(25000)})
      if(!res.ok) throw Error()
      state=await res.json()
    }
    if(historyMode){const val=$('filter').value;controls();$('filter').value=val}
    if(offline||manual||state.failed||state.samples.at(-1)?.time!==previous||!previous) render()
    offline=false
    $('error').hidden=!state.failed
  }catch{offline=true;$('error').hidden=false}
  finally{loading=$('refresh').disabled=false;tick()}
}
function tick(){
  const sec=Math.max(0,Math.ceil((state.next-Date.now())/1000))
  $('timer').textContent=offline?'Sin conexión':state.busy||$('refresh').disabled?'Actualizando…':'Próxima lectura · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
const routerKey=key('router')
let router=JSON.parse(localStorage.getItem(routerKey)||'{"rows":{}}')
$('router').onclick=()=>{
  $('result').textContent=router.time?'Último cruce · '+date(router.time):''
  $('importer').showModal()
}
$('dismiss').onclick=()=>$('importer').close()
$('forget').onclick=()=>{
  localStorage.removeItem(routerKey)
  router={rows:{}}
  $('result').textContent='Datos importados eliminados.'
  render()
}
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>2000000)throw Error()
    const entries=Object.entries(parseRouter(await file.text())).filter(([mac,r])=>state.devices[mac]||r.routerIp)
    if(!entries.length){$('result').textContent='Sin filas únicas con IP o coincidencia de MAC. Se conserva la importación anterior.';return}
    const next={rows:Object.fromEntries(entries),time:Date.now()}
    localStorage.setItem(routerKey,JSON.stringify(next))
    router=next
    $('result').textContent='Fichas actualizadas: '+entries.length
    render()
  }catch{$('result').textContent='No se pudo importar. Revisa el tamaño, el formato y las columnas.'}
}
$('refresh').onclick=()=>load(true)
controls()
load()
setInterval(()=>{tick();if((state.busy||Date.now()>=state.next)&&!offline) load()},1000)
setInterval(()=>{if(!demo) load()},15000)
document.onvisibilitychange=()=>{if(!document.hidden&&!demo) load()}
