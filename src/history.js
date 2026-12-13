import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs'

export const interval=300000

export function advance(state,rows,now) {
  const previous=state.samples.at(-1)
  const cutoff=now-7*86400000
  const samples=state.samples.filter(s=>s.time>=cutoff).slice(-2499)
  const events=state.events.filter(e=>e.time>=cutoff)
  const devices={}
  for(const [mac,d] of Object.entries(state.devices)) {
    if(d.last>=cutoff) devices[mac]={...d,current:false}
  }
  for (const row of rows) {
    const old=devices[row.mac]
    if(old?.current) { old.addresses.push(row); continue }
    const action=!old ? (previous?'Nuevo':'Referencia') : !state.devices[row.mac].current?'Reapareció':
      old.ip!==row.ip?'Cambió IP':['name','os','model','vendor','type'].some(k=>old[k]!==row[k])?'Cambió ficha':''
    const d=devices[row.mac]={...row,current:true,first:old?.first??now,last:now,addresses:[row]}
    if(action) events.unshift({time:now,action,row})
  }
  for(const d of Object.values(devices)) {
    if(!d.current && state.devices[d.mac].current) {
      const {addresses,...row}=d
      events.unshift({time:now,action:'Dejó de aparecer',row})
    }
  }
  samples.push({time:now,count:Object.values(devices).filter(d=>d.current).length})
  return {devices,events:events.slice(0,2000),samples}
}

export function monitor(read,dir='data') {
  const file=dir+'/history.json'
  mkdirSync(dir,{recursive:true})
  let state=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{samples:[],devices:{},events:[]}
  let pending,failed=false,next=0,timer
  const view=()=>({...state,failed,next,busy:!!pending})
  async function capture(){
    try {
      const snapshot=await read()
      const updated=advance(state,Array.isArray(snapshot)?snapshot:snapshot.rows,Date.now())
      if(snapshot.network)updated.network=snapshot.network
      writeFileSync(file+'.tmp',JSON.stringify(updated))
      renameSync(file+'.tmp',file)
      state=updated
      failed=false
    }catch{failed=true}
    finally{pending=null}
    return view()
  }
  function refresh(){
    if(pending) return pending
    clearTimeout(timer)
    next=Date.now()+interval
    timer=setTimeout(()=>refresh(),interval)
    timer.unref()
    pending=capture()
    return pending
  }
  return {refresh,view,stop:()=>clearTimeout(timer)}
}
