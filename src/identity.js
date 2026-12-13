import {classify} from '../public/classify.js'
import oui from 'oui-data' with { type: 'json' }
import { networkInterfaces, hostname } from 'node:os'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import {readFileSync} from 'node:fs'
import {segment,kindOf} from '../public/network.js'
const interfaceQuery=readFileSync(new URL('./interfaces.ps1',import.meta.url),'utf8')

const run = async (name, args) => (await promisify(execFile)(
  join(process.env.SystemRoot,'System32',name), args,
  {windowsHide:true,timeout:15000,maxBuffer:4194304}
)).stdout.trim()

export function identify(row, {dns=[],gateway=false,local=null}={}) {
  const hex=row.mac.replaceAll(':','').toUpperCase()
  const random=!!(parseInt(hex.slice(0,2),16)&2)
  const org=random ? '' : [9,7,6].map(n=>oui[hex.slice(0,n)]).find(Boolean)?.split('\n')[0]
  const vendor=local?.maker || (org==='Private' ? '' : org) || ''
  const names=[...new Set(dns.filter(d=>d.Data===row.ip && /^[\w-]+(?:\.(?:local|lan|home|home\.arpa))?\.?$/i.test(d.Entry)).map(d=>d.Entry.split('.')[0]))]
  const hint=names.length===1 ? names[0] : ''
  const name=local?.name || hint
  const {type,os,model}=classify(hint,gateway,local)
  return {...row,name,vendor,type,os,model,random,local:!!local,systemVendor:!!local?.maker,gateway,source:local?'Windows local':gateway?'Ruta predeterminada':name?'Caché DNS local':'Caché ARP'}
}

export async function enrich(rows) {
  const [links,metadata,routes]=await Promise.all([
    run('WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',interfaceQuery]).then(JSON.parse).catch(()=>({})),
    run('WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',`
      [Console]::OutputEncoding=[Text.Encoding]::UTF8
      $bios=Get-ItemProperty 'HKLM:\\HARDWARE\\DESCRIPTION\\System\\BIOS'
      $win=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion'
      $dns=@(Get-DnsClientCache -ErrorAction SilentlyContinue | Where-Object { $_.Type -eq 1 -and $_.Data -match '^(10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)' -and $_.Entry -match '^[\\w-]+(\\.(local|lan|home|home\\.arpa))?\\.?$' } | Select-Object Entry,Data)
      @{dns=$dns;maker=$bios.SystemManufacturer;model=$bios.SystemProductName;build=$win.CurrentBuild} | ConvertTo-Json -Compress -Depth 3
    `]).then(JSON.parse).catch(()=>({})),
    run('route.exe',['print','-4']).catch(()=>'')
  ])
  const defaults=routes.split(/\r?\n/).map(l=>l.trim().split(/\s+/)).filter(a=>a[0]==='0.0.0.0'&&a[1]==='0.0.0.0')
  const interfaces=[]
  const result=[]
  for(const [name,addresses] of Object.entries(networkInterfaces())) for(const a of addresses) {
    if(a.internal || a.family!=='IPv4') continue
    const info=links.adapters?.find(n=>n.name===name)
    const bits=Number(a.cidr?.split('/')[1]??32)
    const gateway=defaults.find(d=>d[3]===a.address)?.[2]||''
    interfaces.push({name,ip:a.address,bits,segment:segment(a.address,bits),gateway,kind:kindOf(name,info)})
    if(a.mac==='00:00:00:00:00:00')continue
    result.push(identify({ip:a.address,adapter:a.address,mac:a.mac.toUpperCase()},{local:{
      name:hostname(),maker:metadata.maker,model:/^(default string|system product name|to be filled)/i.test(metadata.model)?'':metadata.model||'',
      os:'Windows'+(metadata.build?' · '+metadata.build:'')
    }}))
  }
  for(const r of rows){
    const iface=interfaces.find(i=>i.ip===r.adapter)
    const info=links.adapters?.find(n=>n.name===iface?.name)
    const neighbor=links.neighbors?.find(n=>n.index===info?.index&&n.ip===r.ip&&n.mac===r.mac)
    result.push(identify({...r,neighbor:neighbor?.state||''},{dns:metadata.dns,gateway:iface?.gateway===r.ip}))
  }
  return {rows:result,network:{interfaces,vpnKnown:!!links.vpnKnown,connected:links.connected||0}}
}
