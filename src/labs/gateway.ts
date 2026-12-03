export const laptop = '192.168.1.20:51514'
export const publicSocket = '198.51.100.10:40001'
export const server = '203.0.113.80:443'

type Interface = 'LAN' | 'WAN'
type Packet = { at: Interface; direction: 'In' | 'Out'; from: string; to: string; flag: string }
export type GatewayMode = 'deny' | 'allow' | 'no-mapping'

export function captureGateway(mode: GatewayMode) {
  const packets: Packet[] = [
    { at:'LAN', direction:'In', from:laptop, to:server, flag:'SYN' },
    { at:'WAN', direction:'Out', from:publicSocket, to:server, flag:'SYN' },
    { at:'WAN', direction:'In', from:server, to:publicSocket, flag:'SYN-ACK' },
  ]
  const mapping = mode !== 'no-mapping'
  const delivered = mapping && mode === 'allow'
  if (delivered) {
    packets.push(
      { at:'LAN', direction:'Out', from:server, to:laptop, flag:'SYN-ACK' },
      { at:'LAN', direction:'In', from:laptop, to:server, flag:'ACK' },
      { at:'WAN', direction:'Out', from:publicSocket, to:server, flag:'ACK' },
    )
  }
  return { packets, mapping, delivered, decision: !mapping ? 'No reverse mapping' : delivered ? 'Forward permitted' : 'Forward dropped' }
}
