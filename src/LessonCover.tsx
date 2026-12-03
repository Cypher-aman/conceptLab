const motifs: Record<string,[string,string,string]> = {
  'network-basics':['Laptop','Router','Internet'],
  'network-layers':['Message','Packet','Frame'],
  'link-performance':['File','Link','Receiver'],
  'queues-and-jitter':['Arrival','Queue','Delivery'],
  'local-ethernet':['Frame','Switch','Port 2'],
  'vlans-and-loops':['Guest','VLAN 20','Trunk'],
  'wireless-access':['Device A','Channel','Device B'],
  'wireless-mobility':['Access point A','Laptop','Access point B'],
  'ip-subnets':['Host','Prefix','Gateway'],
  'address-planning':['Staff','192.168.1.0/24','Guest'],
  'join-network':['Discover','Offer','Lease'],
  'ipv6-neighbor-discovery':['Host','Solicitation','Router'],
  'local-delivery-lab':['Laptop','ARP','Printer'],
  ip:['Packet','Route table','Next hop'],
  'forwarding-and-mtu':['Packet','MTU','Link'],
  'route-learning':['R1','New route','R4'],
  udp:['Datagram','UDP port','Socket'],
  tcp:['Bytes 1–4','Bytes 5–8','Bytes 9–12'],
  'tcp-close':['Sender','Window','Receiver'],
  dns:['Browser','Resolver','Record'],
  tls:['Hostname','Certificate','Trust'],
  http:['Request','Cache','Response'],
  'app-patterns':['Audio','Buffer','Playback'],
  'network-boundaries':['LAN','Gateway','WAN'],
  'cloud-networking':['Browser','Balancer','Service'],
  troubleshooting:['Request','Waterfall','Response'],
  'array-memory':['Index','Byte offset','Value'],
  'merge-sort':['Split','Compare','Merge'],
}

export default function LessonCover({slug='network-layers'}:{slug?:string}) {
  const labels = motifs[slug] ?? motifs['network-layers']
  const kind = ['array-memory','merge-sort','tcp','tcp-close','queues-and-jitter','address-planning'].includes(slug)
    ? 'cells' : ['http','tls','dns','troubleshooting','app-patterns'].includes(slug) ? 'trace' : 'route'
  return <div className={'lesson-cover cover-'+kind} role="img" aria-label={labels.join(' → ')}>
    <div className="cover-orbit" aria-hidden="true"/>
    <div className="cover-points" aria-hidden="true">
      {labels.map((label,i)=><div className="cover-point" key={label}>
        <div className="cover-glyph"><i/><i/><i/></div>
        <span>{label}</span>
        {i<2 && <b/>}
      </div>)}
    </div>
  </div>
}
