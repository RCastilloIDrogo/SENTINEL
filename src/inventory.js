import { isIPv4 } from 'node:net'

export function parseCache(output) {
  const records = new Map()
  let adapter
  for (const line of output.split(/\r?\n/)) {
    const header = line.match(/(\d+(?:\.\d+){3})\s+---\s+0x[\da-f]+/i)
    if (header) {
      adapter = isIPv4(header[1]) ? header[1] : null
      continue
    }
    const [ip, address] = line.trim().split(/\s+/)
    if (!adapter || !isIPv4(ip) || +ip.split('.')[0] >= 224 || /^(0|127)\./.test(ip)) continue
    if (!/^[a-f0-9]{2}(-[a-f0-9]{2}){5}$/i.test(address)) continue
    const mac = address.toUpperCase().replaceAll('-', ':')
    if ((parseInt(mac.slice(0, 2), 16) & 1) || mac === '00:00:00:00:00:00') continue
    records.set([adapter,ip,mac].join('/'), {adapter, ip, mac})
  }
  return [...records.values()]
}
