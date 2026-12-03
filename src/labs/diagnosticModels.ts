type Inputs = Record<string,number>
type Control = { key:string; label:string; options: [string,number][] }
type RecordRow = { tool:string; display:string; explanation:string }
export type DiagnosticModel = {
  tool:string; problem:string; guide:string; runLabel:string; controls:Control[];
  run:(inputs:Inputs)=>{ outcome:string; rows:RecordRow[] }
}

const select = (key:string,label:string,options:[string,number][]):Control => ({key,label,options})
const row = (tool:string,display:string,explanation:string):RecordRow => ({tool,display,explanation})
const report = (outcome:string,...rows:RecordRow[]) => ({outcome,rows})

export const diagnosticModels: Record<string,DiagnosticModel> = {
  'vlans-and-loops': {
    tool:'Switch console', problem:'A guest device reaches this switch but can’t reach its gateway on the next switch.',
    guide:'Send a frame in VLAN 20 and inspect the uplink record. Add VLAN 20 to the trunk’s allowed list and resend. A trunk carries several logical networks on one cable. Each switch still checks which VLANs may use it.',
    runLabel:'Send Ethernet frame',
    controls:[select('vlan','Frame VLAN',[['Guest · 20',20],['Staff · 10',10]]),select('trunk','VLANs allowed on trunk',[['10 only',0],['10 and 20',1]]),select('blocked','Spanning-tree uplink state',[['Forwarding',0],['Discarding',1]])],
    run:({vlan,trunk,blocked})=>{
      const member=vlan===10||trunk===1
      return report(!member?'VLAN missing on uplink':blocked?'Spanning tree prevents forwarding':'Frame reaches the next switch',
        row('Ingress capture','access port → VLAN '+vlan,'The access port classifies the untagged frame into its configured VLAN.'),
        row('Trunk configuration','allowed: '+(trunk?'10,20':'10'),'Only frames in this list may cross this uplink.'),
        row('Port decision',!member?'DROP · VLAN excluded':blocked?'DROP · port discarding':'FORWARD · 802.1Q tag '+vlan,'Spanning tree can prevent forwarding on an eligible link to break a loop. This console models one uplink.'))
    }
  },
  'wireless-mobility': {
    tool:'Wi-Fi survey', problem:'A video call stalls when you walk away from the access point you joined.',
    guide:'Scan from the far room. Compare the two signal readings and their network names (SSIDs). Give the nearby AP the same SSID, then scan again. This client considers matching APs after the current signal drops below its threshold. Real clients use their own roaming policies.',
    runLabel:'Scan and reassess',
    controls:[select('room','Laptop position',[['Far room',1],['Hallway',0]]),select('ssid','Nearby access point SSID',[['Visitor',0],['Office',1]])],
    run:({room,ssid})=>{
      const signal=room?-81:-59, candidate=room?-47:-66
      const roam=signal<-72&&ssid===1&&candidate>signal
      return report(roam?'Client roams to AP 2':signal<-72?'Client stays on a weak link':'Client keeps the current link',
        row('AP 1 · Office',signal+' dBm · associated','A reading closer to zero means stronger received power.'),
        row('AP 2 · '+(ssid?'Office':'Visitor'),candidate+' dBm · '+(ssid?'eligible':'different network'),'This model assumes compatible security and credentials on both Office APs.'),
        row('Client policy',roam?'New association: AP 2':'Keep AP 1','This client scans for a replacement below −72 dBm and chooses a stronger eligible AP.'))
    }
  },
  'address-planning': {
    tool:'Subnet allocation console', problem:'You’re assigning staff and guest address ranges. Two ranges that overlap can make the router send traffic to the wrong subnet.',
    guide:'Compare both ranges, including their first and last addresses. Move the guest range to .128, then try a staff /24. A /24 uses the entire last octet, so both available guest ranges overlap it.',
    runLabel:'Check allocation',
    controls:[select('staff','Staff prefix',[['192.168.1.0/25',25],['192.168.1.0/24',24],['192.168.1.0/26',26]]),select('guest','Guest network',[['192.168.1.64/26',64],['192.168.1.128/26',128],['192.168.1.192/26',192]])],
    run:({staff,guest})=>{
      const end=2**(32-staff)-1
      return report(guest<=end?'Overlapping subnets':'Ranges can be allocated together',
        row('Staff range','192.168.1.0 – 192.168.1.'+end,'The staff block begins at .0. The prefix leaves '+(32-staff)+' bits for the addresses inside that block.'),
        row('Guest range','192.168.1.'+guest+' – 192.168.1.'+(guest+63),'A /26 has 64 addresses. The first and last are the network and broadcast addresses in this IPv4 subnet.'),
        row('Allocator',guest<=end?'Shared range: .'+guest+' – .'+Math.min(end,guest+63):'No shared addresses','Compare the ranges as inclusive intervals.'))
    }
  },
  'ipv6-neighbor-discovery': {
    tool:'IPv6 configuration console', problem:'A laptop can see local IPv6 devices but cannot reach a server beyond this link.',
    guide:'Solicit a router and read the installed routes. Try an advertisement with a zero router lifetime. A prefix can let the host form an address while the default-router lifetime independently decides whether to install a default route.',
    runLabel:'Solicit router',
    controls:[select('prefix','Advertised prefix',[['2001:db8:1::/64 · autonomous',1],['No prefix for SLAAC',0]]),select('life','Default-router lifetime',[['0 seconds',0],['1800 seconds',1800]])],
    run:({prefix,life})=>report(prefix&&life?'Host has a global-scope address and a default route':'Remote connection lacks configuration',
      row('ICMPv6 capture','Router Solicitation → Router Advertisement','The host asks routers on its link to advertise configuration. The lab router responds from fe80::1.'),
      row('Address list',prefix?'fe80::20, 2001:db8:1::20':'fe80::20','The link-local address works on this link. SLAAC can form a second address from an autonomous prefix.'),
      row('Route table',life?'::/0 via fe80::1 · expires in '+life+' s':'No ::/0 route','The default-router lifetime determines whether this router becomes a default gateway.'))
  },
  'local-delivery-lab': {
    tool:'Print-job packet capture', problem:'A print job sits in the queue. Check whether the laptop can find the printer on its local network.',
    guide:'Print with an empty neighbor cache. Compare an online printer with an offline one. Then start with a cached entry while the printer is offline. The laptop can send a frame using a cache entry even when the printer cannot answer.',
    runLabel:'Send print job',
    controls:[select('online','Printer link',[['Disconnected',0],['Connected',1]]),select('cached','Laptop neighbor cache',[['Empty',0],['Known printer MAC',1]])],
    run:({online,cached})=>report(online?'Printer responds':cached?'Frame sent; printer does not respond':'No MAC address for printer',
      row('ARP capture',cached?'No ARP needed':online?'Who has 192.168.1.45? → reply from printer':'Who has 192.168.1.45? → no reply','ARP looks up the hardware address for a local IPv4 destination.'),
      row('Neighbor table',online||cached?'192.168.1.45 → 02:00:00:00:00:45':'192.168.1.45 · unresolved','The entry tells the laptop which destination MAC address to write on the frame.'),
      row('Printer traffic',online?'Job frame sent and response received':cached?'Job frame sent with cached MAC':'No job frame sent','The print data stays on the LAN even if the internet uplink is disconnected.'))
  },
  'route-learning': {
    tool:'Routing console', problem:'A fiber cut takes the primary path offline. See what routes remain after convergence.',
    guide:'Fail the primary link and compare the routing table with a backup present and absent. Then restore it and lower the backup cost. In this simplified link-state network, the lowest sum of configured link costs determines the path.',
    runLabel:'Recompute routes',
    controls:[select('primary','Primary path',[['Down',0],['Up',1]]),select('backup','Backup path cost',[['30',30],['10',10],['Unavailable',0]])],
    run:({primary,backup})=>{
      const next=primary&&(!backup||20<=backup)?'R2':backup?'R3':null
      return report(next?'Next hop: '+next:'Destination unreachable',
        row('Link-state database','R1 → R2 → R4: '+(primary?'20':'down'),'This path has two links with a combined cost of 20 when available.'),
        row('Link-state database','R1 → R3 → R4: '+(backup||'unavailable'),'A backup route can exist in the topology without being the active forwarding route.'),
        row('Forwarding table','10.4.0.0/24 '+(next?'via '+next:'absent'),'This is the table after recomputation. Convergence and packet loss during the transition are outside this small model.'))
    }
  },
  'tcp-close': {
    tool:'TCP receive buffer', problem:'A file transfer stalls when the receiving app stops reading from its socket.',
    guide:'Offer 600 bytes after zero bytes of application reads. Then let the app read 600 bytes before the sender tries again. The advertised window counts free receiver space, which is separate from whether earlier bytes arrived successfully.',
    runLabel:'Attempt TCP send',
    controls:[select('read','Application reads from full buffer',[['0 bytes',0],['300 bytes',300],['600 bytes',600]]),select('pending','Bytes ready at sender',[['600 bytes',600],['300 bytes',300],['900 bytes',900]])],
    run:({read,pending})=>{
      const sent=Math.min(read,pending)
      return report(sent?'Sender transmits '+sent+' bytes':'Sender pauses with zero receive window',
        row('Receiver buffer',(1200-read)+' / 1200 bytes before send','Reading removes bytes from the buffer and frees space for incoming data.'),
        row('TCP window update','Window = '+read+' bytes','The receiver advertises its available space. The example assumes no congestion limit and no window scaling.'),
        row('Sender buffer',(pending-sent)+' bytes still waiting','The sender transmits at most the advertised space. A TCP FIN, covered in the walkthrough, signals that its sender has no more stream data.'))
    }
  },
  'tls': {
    tool:'Certificate inspector', problem:'A browser reaches a server on port 443 but fails before it can send the HTTP request.',
    guide:'Connect to shop.example with a certificate for api.example. Compare the requested hostname with the certificate’s Subject Alternative Name. Fix the hostname, then untrust the issuer. Each failure stops HTTP for a different reason.',
    runLabel:'Connect over TLS',
    controls:[select('name','Leaf certificate name',[['api.example',0],['shop.example',1]]),select('trusted','Certificate chain',[['Trusted issuer',1],['Unknown issuer',0]]),select('valid','Validity dates',[['Current',1],['Expired',0]])],
    run:({name,trusted,valid})=>report(!trusted?'Issuer is untrusted':!valid?'Certificate expired':!name?'Hostname mismatch':'TLS established; HTTP may begin',
      row('Client Hello','Server name · shop.example','The browser requests this hostname. SNI lets a server pick a certificate for a named site.'),
      row('Leaf certificate','SAN DNS:'+ (name?'shop.example':'api.example'),'The browser compares the requested name with the certificate’s listed DNS name.'),
      row('Validation log','Chain: '+(trusted?'trusted':'untrusted')+' · dates: '+(valid?'valid':'expired')+' · hostname: '+(name?'matches':'mismatch'),'The model assumes working encryption and valid signatures. Each of these identity checks must pass.'))
  },
  'app-patterns': {
    tool:'Media playout monitor', problem:'A late audio frame arrives while a viewer is listening to a live call.',
    guide:'Set arrival to 140 ms with a 100 ms playback deadline. Compare live audio with a file transfer. Then expand the live buffer to 160 ms. Waiting can prevent a gap at the cost of added playback delay.',
    runLabel:'Play frame',
    controls:[select('arrival','Arrival time',[['140 ms',140],['80 ms',80],['220 ms',220]]),select('deadline','Playback deadline',[['100 ms',100],['160 ms',160]]),select('file','Delivery policy',[['Live audio',0],['Complete file',1]])],
    run:({arrival,deadline,file})=>{
      const late=arrival>deadline
      return report(file?'File keeps the frame':late?'Live player skips late frame':'Live player plays the frame',
        row('Arrival log','Frame #12 arrives at '+arrival+' ms','This clock is relative to the start of the transmission.'),
        row('Playback buffer',file?'No live playback deadline':'Scheduled at '+deadline+' ms','Live playback has a time when each frame is needed. A download can wait for completeness.'),
        row('Output',file?'Write frame at '+arrival+' ms':late?'Gap at '+deadline+' ms':'Play at '+deadline+' ms','This simple player skips late audio. Real codecs may conceal a gap.'))
    }
  },
  'cloud-networking': {
    tool:'Load balancer console', problem:'The public endpoint responds, but the shopper’s request never reaches the Java service.',
    guide:'Probe the backend from the load balancer. Allow the balancer to reach port 8080 and repeat. Then change the health-check path to /wrong. The balancer can reach TCP port 8080 while an HTTP health check still fails.',
    runLabel:'Check target and request',
    controls:[select('allow','Target rule for load balancer TCP 8080',[['Blocked',0],['Allowed',1]]),select('path','Health-check path',[['/health',1],['/wrong',0]])],
    run:({allow,path})=>report(allow&&path?'Browser gets HTTP 200':'Browser gets HTTP 503 from balancer',
      row('Public listener','HTTPS :443 · reachable','The browser’s TLS connection terminates at the public load balancer in this architecture.'),
      row('Target probe',!allow?'TCP :8080 · timeout':path?'GET /health · HTTP 200':'GET /wrong · HTTP 404','The balancer makes a separate request to the private service. A TCP timeout and an HTTP response are different evidence.'),
      row('Target status',allow&&path?'Healthy · traffic forwarded':'Unhealthy · no eligible target','This lab models one target and a balancer that returns 503 when there are no healthy targets.'))
  },
}
