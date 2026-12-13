const $ = id => document.getElementById(id)
const sample = [1,8,12,18,24,31,42].map(n => ({
  ip:'192.0.2.'+n, adapter:'192.0.2.100', mac:'02:00:00:00:00:'+String(n).padStart(2,'0')
}))
let source, current, rows, step = 0
const key = r => [r.adapter,r.ip,r.mac].join('/')
function update(next, mode) {
  const previous = mode === source ? current : null
  const before = new Set(previous?.map(key))
  const after = new Set(next.map(key))
  rows = next.map(r => ({...r, status: !previous ? 'Referencia' : before.has(key(r)) ? 'Sin cambios' : 'Nuevo'}))
  const missing = previous?.filter(r => !after.has(key(r))) || []
  rows.push(...missing.map(r => ({...r,status:'Ya no visible'})))
  current = next
  source = mode
  const live = mode === 'local'
  $('mode').textContent = live ? 'WINDOWS · CACHÉ LOCAL' : 'DEMOSTRACIÓN'
  $('description').textContent = live ? 'Datos de este equipo. Actualiza para comparar con la lectura anterior.' : 'Datos ficticios para probar el inventario. La simulación no consulta tu red.'
  $('local').textContent = live ? 'Actualizar caché local' : 'Consultar caché de Windows'
  $('demo').textContent = live ? 'Volver a la demo' : 'Simular cambios'
  $('total').textContent = next.length
  $('devices').textContent = new Set(next.map(r => r.mac)).size
  $('added').textContent = previous ? rows.filter(r => r.status === 'Nuevo').length : '—'
  $('gone').textContent = previous ? missing.length : '—'
  $('stamp').textContent = (previous ? 'Comparación con la lectura anterior' : 'Primera lectura de referencia') + ' · ' + new Date().toLocaleTimeString('es-PE')
  $('error').hidden = true
  $('search').value = $('filter').value = ''
  render()
}
function render() {
  const body = document.querySelector('tbody')
  body.replaceChildren()
  for (const r of rows) {
    if ($('filter').value && r.status !== $('filter').value) continue
    if (!key(r).toLowerCase().includes($('search').value.trim().toLowerCase().replaceAll('-',':'))) continue
    const tr = body.insertRow()
    for (const value of [r.ip,r.mac,r.adapter]) tr.insertCell().textContent = value
    const badge = document.createElement('span')
    badge.textContent = r.status
    badge.className = r.status === 'Nuevo' ? 'new' : r.status === 'Ya no visible' ? 'missing' : ''
    tr.insertCell().append(badge)
  }
  $('empty').hidden = !!body.rows.length
  $('empty').textContent = rows.length ? 'Sin coincidencias para estos filtros.' : 'La caché no contiene registros IPv4 utilizables. Esto no indica que la red esté vacía.'
}
$('filter').onchange = $('search').oninput = render
$('demo').onclick = () => {
  step = source === 'local' ? 0 : 1 - step
  update(step ? [...sample.slice(0,2),...sample.slice(3)] : sample.slice(0,6),'demo')
}
$('local').onclick = async () => {
  $('local').disabled = $('demo').disabled = true
  try {
    const res = await fetch('/api/cache',{method:'POST',headers:{'X-Sentinel':'local'}})
    if (!res.ok) throw Error()
    update(await res.json(),'local')
  } catch {
    $('error').textContent = 'No se pudo leer la caché. Verifica que el servidor siga abierto en Windows. Se conserva la vista anterior.'
    $('error').hidden = false
  } finally { $('local').disabled = $('demo').disabled = false }
}
$('demo').click()
