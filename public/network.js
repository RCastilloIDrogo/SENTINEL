export function segment(ip,bits) {
  if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)||ip.split('.').some(n=>+n>255)||!Number.isInteger(bits)||bits<0||bits>32)return ''
  return ip.split('.').map((n,i)=>n & (255 << Math.min(8,Math.max(0,8*(i+1)-bits)))).join('.')+'/'+bits
}

export function kindOf(name,info={}) {
  const label=name+' '+(info.description||'')
  if(/vpn|wireguard|openvpn|tailscale|zerotier|wintun|anyconnect|forticlient|globalprotect|\btun\d*\b|tap-windows/i.test(label))return 'Posible VPN'
  if([23,131].includes(info.kind))return 'Túnel'
  if(info.virtual||/vmware|vethernet|virtualbox|hyper-v|virtual adapter|loopback|docker|wsl|pseudo-interface/i.test(label))return 'Virtual'
  return info.hardware?'Física':'Sin clasificar'
}

export function selectedNetwork(network,choice){
  const list=network.interfaces
  if(choice==='all')return null
  if(choice)return list.find(a=>a.ip===choice)??null
  return list.find(a=>a.kind==='Física'&&a.gateway)??list.find(a=>a.kind==='Física')??
    list.find(a=>a.kind==='Sin clasificar'&&a.gateway)??null
}

export function scopedDevices(state,router,scope){
  const result={}
  for(const d of Object.values(state.devices)){
    const addresses=(d.addresses||[d]).filter(a=>!scope||a.adapter===scope.ip&&segment(a.ip,scope.bits)===scope.segment)
    if(addresses.length)result[d.mac]={...d,...addresses[0],addresses}
  }
  for(const [mac,r] of Object.entries(router.rows)){
    if(!r.routerIp||result[mac]?.current||scope&&segment(r.routerIp,scope.bits)!==scope.segment)continue
    if(state.devices[mac]?.current&&!result[mac])continue
    result[mac]={mac,ip:r.routerIp,adapter:'—',onlyRouter:true,source:'CSV del router',current:false,random:!!(parseInt(mac,16)&2)}
  }
  const owners=new Map()
  for(const d of Object.values(result)){
    const r=router.rows[d.mac]
    const ips=d.current?(d.addresses||[d]).map(a=>a.ip):[]
    if(r?.routerIp&&r.routerStatus!=='Desconectado')ips.push(r.routerIp)
    for(const ip of ips){
      const other=owners.get(ip)
      if(other&&other.mac!==d.mac)other.conflict=d.conflict=true
      owners.set(ip,d)
    }
  }
  return result
}

export function compare(d,r={},user={}){
  const differences=[]
  if(d.conflict)differences.push('La misma IP figura con varias MAC. Comprueba la fecha y la interfaz')
  const normalize=s=>s.toLowerCase().replace(/[-_.\s]/g,'')
  const matches=d.current&&r.routerIp&& (d.addresses||[d]).some(a=>a.ip===r.routerIp)
  if(d.current&&r.routerIp&&!matches)differences.push('IPv4 distinta entre Windows y el CSV')
  for(const [field,label] of Object.entries({name:'Nombre',model:'Modelo',os:'Sistema',type:'Tipo'})){
    const values=[d[field],r[field],user[field]].filter(Boolean).map(normalize)
    if(new Set(values).size>1)differences.push(label+' diferente entre fuentes')
  }
  const verdict=differences.length?'Revisar':d.local?'Este PC':matches?'IP y MAC coinciden':d.onlyRouter?'Solo CSV':!d.current?'Sin lectura actual':r.name||r.model?'Coincide MAC':'Sin contraste'
  return {verdict,differences}
}

export const presenceWindow=15*60*1000

export function mergeSnapshots(snapshots){
  const rows={}
  for(const [source,snapshot] of Object.entries(snapshots)){
    for(const [mac,record] of Object.entries(snapshot.rows)){
      const evidence={...record,source,observedAt:snapshot.observedAt}
      const previous=rows[mac]
      if(!previous){
        rows[mac]={...record,reports:[evidence]}
        continue
      }
      const reports=[...previous.reports,evidence]
        .sort((a,b)=>(b.observedAt||0)-(a.observedAt||0))
      const {source:_,observedAt:__,...latest}=reports[0]
      rows[mac]={...latest,reports}
    }
  }
  return {rows}
}

export function presence(device,router={},now=Date.now()){
  const recent=time=>Number.isFinite(time)&&now>=time&&now-time<=presenceWindow
  const local=recent(device.last)&&device.current
  if(local&&device.local)return {label:'Activo',source:'Interfaz local de Windows',tone:'active'}
  const reports=(router.reports||[]).filter(r=>recent(r.observedAt)&&r.routerStatus!=='Sin confirmar'&&r.routerStatus)
  const connected=reports.some(r=>r.routerStatus==='Conectado')
  const disconnected=reports.some(r=>r.routerStatus==='Desconectado')
  const reachable=local&&device.neighbor==='Reachable'
  if(disconnected&&(connected||reachable))return {label:'En revisión',source:'Las fuentes discrepan',tone:'unknown'}
  if(connected||reachable)return {label:'Activo',source:connected?'Reporte reciente del router':'Alcanzable recientemente según Windows',tone:'active'}
  if(disconnected)return {label:'Desconectado',source:'Reporte reciente del router',tone:'down'}
  if(local&&device.neighbor==='Unreachable')return {label:'No alcanzable',source:'Tabla de vecinos de Windows',tone:'down'}
  return {label:'Sin verificar',source:'Evidencia de conexión insuficiente o vencida',tone:'unknown'}
}

export function review(d,evidence={}){
  const items=[]
  if(d.differences.length)items.push('Validar discrepancias de identidad')
  if(!d.model)items.push('Comprobar modelo en el equipo')
  if(!evidence.version)items.push('Registrar versión de firmware o SO')
  if(evidence.support==='ended')items.push('Soporte finalizado según tu registro')
  if(evidence.patch==='pending')items.push('Actualización pendiente según tu registro')
  if(evidence.notice)items.push('Revisar aviso registrado')
  if(!evidence.patch||!evidence.support)items.push('Verificar soporte y actualizaciones')
  return items
}
