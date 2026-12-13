export function classify(hint,gateway=false,local=null){
  let type='',os='',model=''
  if(local) {
    type='Computadora'
    os=local.os
    model=local.model
  } else if(gateway) type='Router'
  else if(/iphone/i.test(hint)) {type='Móvil';os='iOS'}
  else if(/ipad/i.test(hint)) {type='Tablet';os='iPadOS'}
  else if(/android.?tv/i.test(hint)) {type='TV';os='Android TV'}
  else if(/android|galaxy[- ]?s\d|pixel[- ]?\d/i.test(hint)) {type='Móvil';os='Android'}
  else if(/macbook|imac/i.test(hint)) {type='Computadora';os='macOS'}
  else if(/^(desktop-|laptop-|win-pc)/i.test(hint)) {type='Computadora';os='Windows'}
  else if(/chromecast|smart.?tv|roku|apple.?tv/i.test(hint)) type='TV'
  else if(/printer|laserjet|epson/i.test(hint)) type='Impresora'
  else if(/camera|ipcam|webcam/i.test(hint)) type='Cámara'
  else if(/playstation|xbox|nintendo/i.test(hint)) type='Consola'
  if(!local && !gateway) model=hint.match(/(?:iphone[- ]?\d{1,2}(?:[- ]?pro(?:[- ]?max)?)?|pixel[- ]?\d{1,2}(?:[- ]?pro)?|galaxy[- ]?s\d\d(?:[- ]?ultra)?)(?!\d)/i)?.[0]||''
  return {type,os,model}
}

export function parseRouter(text){
  const lines=text.trim().split(/\r?\n/)
  const sep=lines[0].includes(';')?';':','
  function cells(line){
    const out=[]
    let value='',quoted=false
    for(let i=0;i<line.length;i++){
      const c=line[i]
      if(c==='"'){
        if(quoted && line[i+1]==='"'){value+='"';i++}
        else quoted=!quoted
      }else if(c===sep&&!quoted){out.push(value.trim());value=''}
      else value+=c
    }
    if(quoted) throw Error('CSV')
    return [...out,value.trim()]
  }
  const keys={mac:['mac','macaddress','direccionmac','physicaladdress'],name:['nombre','hostname','name','devicename','clientname','nombredispositivo','nombredeldispositivo'],model:['modelo','model'],type:['tipo','type','devicetype'],os:['os','sistemaoperativo','so','operatingsystem'],vendor:['vendor','marca','fabricante','manufacturer']}
  keys.routerIp=['ip','ipv4','ipaddress','direccionip','direccionipv4']
  keys.routerStatus=['estado','status','connectionstatus','conectado','online']
  const header=cells(lines.shift()).map(s=>s.toLowerCase().normalize('NFD').replace(/[^a-z]/g,''))
  const cols=header.map(h=>Object.keys(keys).find(k=>keys[k].includes(h)))
  if(!cols.includes('mac')||!cols.some(k=>k&&k!=='mac'))throw Error('CSV')
  const records={},duplicate=new Set()
  for(const line of lines){
    const row=cells(line)
    if(row.length!==cols.length) continue
    const {mac,...fields}=Object.fromEntries(row.flatMap((v,i)=>cols[i]&&v&&!/^(unknown|desconocido|-|n\/a)$/i.test(v)?[[cols[i],v.slice(0,65)]]:[]))
    const hex=mac?.replace(/[-:.]/g,'').toUpperCase()
    if(!hex||!/^[0-9A-F]{12}$/.test(hex)||!Object.keys(fields).length)continue
    const id=hex.match(/../g).join(':')
    if((parseInt(hex.slice(0,2),16)&1)||/^0+$/.test(hex))continue
    if(fields.routerIp&&(!/^\d{1,3}(\.\d{1,3}){3}$/.test(fields.routerIp)||fields.routerIp.split('.').some(n=>+n>255)))continue
    if(fields.routerStatus)fields.routerStatus=/^(online|connected|conectado|sí|si|yes|true|1)$/i.test(fields.routerStatus)?'Conectado':/^(offline|disconnected|desconectado|no|false|0)$/i.test(fields.routerStatus)?'Desconectado':'Sin confirmar'
    if(records[id]) duplicate.add(id)
    records[id]=fields
  }
  duplicate.forEach(mac=>delete records[mac])
  return records
}
