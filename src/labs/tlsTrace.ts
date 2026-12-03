import type { TraceEvent } from './TracePlayer'

export type TlsCase = 'valid' | 'hostname' | 'issuer' | 'expired'

const steps = ['TCP setup','Client capabilities','Key agreement','Server identity','Handshake confirmation','Protected HTTP','Connection close'] as const
const record = (phase:number, from:number, label:string, detail:string, fields:string, protocol='TLS 1.3', visibility='Encrypted', stopped=false):TraceEvent =>
  ({phase:steps[phase],from,to:1-from,label,detail,fields,protocol,visibility,stopped})

export function certificateEvidence(scenario:TlsCase) {
  return {
    hostname: scenario==='hostname' ? 'api.example' : 'shop.example',
    issuer: scenario==='issuer' ? 'unknown issuer' : 'trusted chain',
    expired: scenario==='expired' ? 'expired leaf' : 'valid at connection time',
  }
}

export function tlsTrace(scenario:TlsCase) {
  const {hostname:name,issuer:trust,expired:dates}=certificateEvidence(scenario)
  const events: TraceEvent[] = [
    record(0,0,'SYN','The browser opens a TCP connection to port 443. This establishes transport reachability before TLS can check the server’s identity.',
      'TCP 51514 → 443\nSYN · Seq=100', 'TCP','Visible header'),
    record(0,1,'SYN + ACK','The server acknowledges the opening SYN and chooses its own initial sequence number.',
      'TCP 443 → 51514\nSYN, ACK · Seq=500 Ack=101','TCP','Visible header'),
    record(0,0,'ACK','The browser acknowledges the server’s SYN. The TCP byte stream is ready to carry TLS records.',
      'TCP 51514 → 443\nACK · Seq=101 Ack=501','TCP','Visible header'),
    record(1,0,'ClientHello','The browser advertises TLS versions, cipher suites, and a temporary public key share. SNI tells the server which site the browser wants. ALPN offers an application protocol for this connection.',
      'supported_versions: TLS 1.3\nserver_name: shop.example\nkey_share: X25519 (client public share)\nALPN offer: http/1.1\ncipher offered: TLS_AES_128_GCM_SHA256', 'TLS 1.3','Visible in this scenario'),
    record(2,1,'ServerHello','The server chooses a version and cipher suite and sends its own public share. Each side combines the peer’s share with its own private value and derives handshake keys locally. The shared secret never travels as a field.',
      'selected_version: TLS 1.3\nkey_share: X25519 (server public share)\ncipher selected: TLS_AES_128_GCM_SHA256','TLS 1.3','Visible'),
    record(2,1,'EncryptedExtensions','The server confirms the application protocol inside an encrypted handshake record. Capture tools can see the enclosing TLS record. The browser can decrypt its content with the newly derived handshake keys.',
      'Decoded at endpoint\nALPN selected: http/1.1'),
    record(3,1,'Certificate','The browser checks the chain against its trust store, checks validity dates, and compares the requested hostname with the certificate’s Subject Alternative Name. This chain supplies the public key the browser will use to verify the next message.',
      'Decoded at endpoint\nRequested name: shop.example\nLeaf SAN: DNS:'+name+'\nChain: '+trust+'\nDates: '+dates),
  ]
  if(scenario!=='valid') {
    const problem={
      hostname:['Hostname mismatch','The certificate names api.example. The browser asked for shop.example and stops before sending HTTP.','Example alert: bad_certificate'],
      issuer:['Issuer is untrusted','The browser cannot build a chain to a trust anchor. Even a matching hostname cannot establish the server’s identity in this case.','Example alert: unknown_ca'],
      expired:['Certificate expired','The hostname matches, but the leaf is outside its validity window. The browser stops before sending HTTP.','Example alert: certificate_expired'],
    }[scenario]
    events.push(record(3,0,problem[0],problem[1],problem[2],'TLS alert','Encrypted',true))
    return {events,outcome:problem[0],summary:problem[1]}
  }
  events.push(
    record(3,1,'CertificateVerify','The server signs a value bound to the handshake transcript. The browser checks it using the certificate’s public key. This proves the server has the matching private key and binds that identity to this handshake.',
      'Decoded at endpoint\nSignature over this handshake transcript\nVerification key: leaf certificate public key'),
    record(4,1,'Server Finished','The browser checks a keyed value over the transcript. This confirms the server derived the correct handshake secrets and that the messages processed on both sides agree.',
      'Decoded at endpoint\nServer Finished verify_data\nProtected with server handshake traffic key'),
    record(4,0,'Client Finished','The browser sends its own confirmation. In this ordinary full handshake the handshake finishes before the browser sends the request. A typical website does not ask the browser for a client certificate.',
      'Decoded at endpoint\nClient Finished verify_data\nProtected with client handshake traffic key'),
    record(5,0,'HTTP request','The browser encrypts its HTTP request with an application traffic key. An observer can see a TLS Application Data record and its direction, while the HTTP path and headers are readable at the endpoints.',
      'On wire: TLS Application Data\nDecoded: GET /orders HTTP/1.1\nHost: shop.example'),
    record(5,1,'HTTP response','The server sends the response under its application traffic key. TLS protects the records while TCP delivers their bytes in order. TLS records and TCP segments do not have to align.',
      'On wire: TLS Application Data\nDecoded: HTTP/1.1 200 OK\nContent-Type: application/json'),
    record(6,1,'Server close_notify','The server signals the end of its TLS messages. This protected alert lets the browser distinguish an orderly end of TLS data from a transport connection that disappears unexpectedly.',
      'Decoded alert: close_notify'),
    record(6,0,'Client close_notify','The browser closes its own TLS sending direction. The TLS alerts belong to the encryption layer. The following FINs belong to TCP.',
      'Decoded alert: close_notify'),
    record(6,1,'TCP FIN','The server closes its TCP sending direction after the final TLS record.',
      'TCP 443 → 51514\nFIN, ACK','TCP','Visible header'),
    record(6,0,'TCP FIN + ACK','The browser acknowledges the server’s FIN and ends its own TCP stream.',
      'TCP 51514 → 443\nFIN, ACK','TCP','Visible header'),
    record(6,1,'Final TCP ACK','The server acknowledges the browser’s FIN. The illustrated secure exchange is complete.',
      'TCP 443 → 51514\nACK','TCP','Visible header')
  )
  return {events,outcome:'Secure exchange complete',summary:'TCP carried the bytes. Key agreement created traffic keys. The certificate and signature established server identity. Finished verified the handshake, and protected alerts ended the TLS exchange before TCP closed.'}
}
