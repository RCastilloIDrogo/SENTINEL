[Console]::OutputEncoding=[Text.Encoding]::UTF8
$adapters=@()
$neighbors=@()
$connected=0
$vpnKnown=$true
try {
  $adapters=@(Get-NetAdapter -IncludeHidden -ErrorAction Stop | Where-Object Status -eq 'Up' | ForEach-Object {
    @{name=$_.Name;index=$_.ifIndex;virtual=$_.Virtual;hardware=$_.HardwareInterface;description=$_.InterfaceDescription;kind=[int]$_.InterfaceType}
  })
} catch {}
try {
  $neighbors=@(Get-NetNeighbor -AddressFamily IPv4 -ErrorAction Stop | Where-Object { $_.LinkLayerAddress -and $_.IPAddress -notmatch '^(22[4-9]|23\d|255|127)\.' } | ForEach-Object {
    @{ip=$_.IPAddress;index=$_.ifIndex;mac=$_.LinkLayerAddress.Replace('-',':').ToUpperInvariant();state=$_.State.ToString()}
  })
} catch {}
foreach ($all in @($false,$true)) {
  try {
    $connected+=@(Get-VpnConnection -AllUserConnection:$all -ErrorAction Stop | Where-Object ConnectionStatus -eq 'Connected').Count
  } catch { $vpnKnown=$false }
}
@{adapters=$adapters;neighbors=$neighbors;connected=$connected;vpnKnown=$vpnKnown} | ConvertTo-Json -Depth 4 -Compress
