export type Checkpoint = [place:string, before:string, after:string, why:string]
export type NetworkRun = [condition:string, result:string, steps:Checkpoint[]]
export type NetworkCase = {
  title:string
  setup:string
  mechanism:string
  tradeoff:string
  explain:string
  sources:[string,string][]
  runs:[NetworkRun,NetworkRun]
}
const rfc = (id:number,title:string):[string,string]=>[title,'https://www.rfc-editor.org/rfc/rfc'+id+'.html']
const ieee = (kind:'Ethernet'|'Wi-Fi'|'Bridging'):[string,string]=>kind==='Wi-Fi'
  ? ['IEEE 802.11 working group','https://www.ieee802.org/11/']
  : kind==='Ethernet' ? ['IEEE 802.3 working group','https://www.ieee802.org/3/']
  : ['IEEE 802.1 working group','https://1.ieee802.org/']

export const networkCases:Record<string,NetworkCase> = {
  'network-basics':{
    title:'Why can the office print when the internet is down?',
    setup:'A laptop and a printer share the same office LAN. The default gateway also connects that LAN to the ISP. Compare an ISP outage with a failure of the office access switch. The laptop already knows the printer’s address.',
    mechanism:'A link moves data between attached devices. A switch forwards local frames within a LAN. A router forwards IP packets between networks. The home or office box may combine these roles, but each has a different failure boundary. The same laptop can be a client of a printer and a server for a different application.',
    tradeoff:'Local success establishes that a specific local path and service work. It says little about DNS, the upstream route, or the remote server. Conversely, a local service that depends on cloud authentication can fail during an ISP outage even though its Ethernet path works.',
    explain:'Start with the two destinations. For the printer, describe the local frame and the switch. For a remote IP, name the gateway as the first hop and describe what the ISP uplink adds. Use the two faults to show why the distinction matters.',
    sources:[ieee('Ethernet'),rfc(1812,'IPv4 router requirements')],
    runs:[
      ['ISP uplink unplugged','Local printing works. Remote traffic stops at the gateway.',[
        ['Laptop → access switch','Printer IP is in the laptop’s local subnet.','The frame is sent to the printer’s MAC.','Local traffic reaches the printer without using the gateway as a router.'],
        ['Laptop → gateway','203.0.113.80 is outside the local subnet.','The frame names the gateway MAC. The packet still names 203.0.113.80.','A frame reaches the next link destination while IP identifies the final destination.'],
        ['Gateway → ISP','LAN interface is up. ISP-facing link is down.','No upstream frame leaves.','Only paths that require the failed link stop there.'],
      ]],
      ['Office access switch loses power','Neither destination receives a frame from the laptop.',[
        ['Laptop → access switch','The laptop still remembers addresses.','Its local physical link is down.','Knowing an address cannot restore a missing link.'],
        ['Laptop → gateway','A default route is still configured.','The laptop cannot deliver a frame to its gateway.','A route describes where to send. It depends on an actual local path.'],
        ['Gateway → ISP','The ISP-facing link can still be up.','No traffic from this laptop reaches it.','The failure moves one hop closer to the sender.'],
      ]],
    ],
  },
  'link-performance':{
    title:'A faster link fails to fix slow clicks',
    setup:'An app sends a 1,500-byte request across 1,000 km of fiber. A separate transfer sends 1 MB. Use 200,000 km/s signal speed and compare 10 and 100 Mb/s. Ignore headers, return traffic and all other links.',
    mechanism:'Serialization is the time to put every bit on the link. Propagation is the time for a signal to cross the link. Queuing adds waiting before transmission, and processing consumes time at a device. Throughput is the achieved delivered rate after these and other constraints.',
    tradeoff:'Faster links can reduce queue buildup if the link was the bottleneck. They cannot reduce the physical travel time. For a tiny sequential request, a long round-trip delay or extra dependency often dominates.',
    explain:'Calculate bits ÷ bits per second and distance ÷ signal speed separately. Explain why upgrading 10× saves about 1 ms for this request but 720 ms of serialization for the large transfer.',
    sources:[ieee('Ethernet'),rfc(6349,'Framework for TCP throughput testing')],
    runs:[
      ['10 Mb/s link','The small request needs 6.2 ms one way. The 1 MB transfer needs 805 ms.',[
        ['Transmit small request','1,500 × 8 = 12,000 bits.','Last bit enters the link after 1.2 ms.','Serialization is 12,000 ÷ 10,000,000 seconds.'],
        ['Cross the link','The last bit is now on the wire.','Last bit arrives at 6.2 ms.','Propagation adds 5 ms. The first bit has already been traveling.'],
        ['Send 1 MB','8,000,000 bits cross the same link.','Last bit arrives at 805 ms.','The distance cost stays 5 ms while serialization grows to 800 ms.'],
      ]],
      ['100 Mb/s link','The small request needs 5.12 ms one way. The 1 MB transfer needs 85 ms.',[
        ['Transmit small request','The same 12,000 bits are sent.','Last bit enters the link after 0.12 ms.','Changing the bit rate changes the serialization cost.'],
        ['Cross the link','The fiber is still 1,000 km long.','Last bit arrives at 5.12 ms.','No change to the 5 ms propagation cost.'],
        ['Send 1 MB','The size and distance are unchanged.','Last bit arrives at 85 ms.','Most of the old time was serialization, so the larger transfer benefits much more.'],
      ]],
    ],
  },
  'queues-and-jitter':{
    title:'A video call stutters while the link is still fast',
    setup:'A backup upload fills the egress of a home router. Voice and backup share a 10 Mb/s uplink. Compare a full 250 kB FIFO queue with an illustrative scheduling policy where this voice packet has at most one 1,500-byte packet ahead of it.',
    mechanism:'A queue holds packets that arrive faster than the outgoing link can send them. Waiting depends on bytes ahead at arrival, so packets sent at even intervals can arrive unevenly. That variation is jitter. Tail drop discards arrivals after the buffer fills.',
    tradeoff:'A larger buffer buys burst tolerance but can raise the delay of time-sensitive traffic. Fair queuing isolates flows, and active queue management can mark or drop packets before a queue stays full. Their results depend on traffic, link settings and sender reaction.',
    explain:'Calculate backlog ÷ link rate for both cases. If a ping rises only while uploading, show how you would separate queueing from a permanently long route. Explain why a high throughput result can coexist with bad call quality.',
    sources:[rfc(7567,'Active queue management recommendations'),rfc(8290,'FQ-CoDel')],
    runs:[
      ['Shared FIFO with 250 kB waiting','A voice packet admitted behind the backlog waits about 200 ms.',[
        ['Backup reaches bottleneck','250,000 bytes of backlog are ahead of the voice packet.','The voice packet joins behind the backup.','This example samples a packet that fits in the buffer. A later arrival might be dropped.'],
        ['Uplink transmits','2,000,000 bits are ahead.','The voice packet waits about 200 ms before its turn.','The 10 Mb/s link never became slower. The waiting position changed.'],
        ['Receiver schedules audio','The call has a 100 ms remaining playout budget.','This packet misses its playout slot.','Arriving eventually can still be too late for a live call.'],
      ]],
      ['Voice can go next after current frame','The packet waits at most about 1.2 ms behind one 1,500-byte frame.',[
        ['Backup reaches bottleneck','Backup still has a large backlog.','Voice is queued separately.','The scheduler can choose another flow before draining the backup.'],
        ['Uplink transmits','One 1,500-byte frame is already being sent.','Voice waits at most 1.2 ms in this example.','The frame in progress still needs to finish.'],
        ['Receiver schedules audio','The same playout budget is available.','Queueing uses a much smaller portion of that budget.','Other path delays still count. This does not guarantee every voice packet arrives on time.'],
      ]],
    ],
  },
  'network-layers':{
    title:'Which identifiers survive a route and a TLS proxy?',
    setup:'A browser requests /orders over HTTPS. The first hop is a gateway. Compare an end-to-end connection through an IP router with an application proxy that terminates TLS at the edge. Assume no NAT.',
    mechanism:'A frame addresses the next link destination. IP addresses identify the endpoints of the current packet. Transport ports identify sockets and TCP sequence numbers describe bytes within a particular connection. TLS protects the application bytes until its TLS endpoint decrypts them.',
    tradeoff:'An IP router can forward a packet using routing information without seeing an HTTP path. A TLS-terminating proxy can route by HTTP path because it is an endpoint of the TLS exchange. That creates a separate upstream leg whose security needs its own policy.',
    explain:'Name what changes at an Ethernet hop, what survives ordinary routing, and what is rebuilt when a proxy starts a different connection. State who can read /orders at each hop.',
    sources:[rfc(1812,'IPv4 forwarding'),rfc(9293,'TCP'),rfc(8446,'TLS 1.3')],
    runs:[
      ['IP routing only','The final service is the only TLS endpoint on the server side.',[
        ['Laptop NIC','IP destination is the service, TCP destination 443.','Outgoing Ethernet destination is the gateway MAC.','The first frame needs a local destination. The IP address names the remote endpoint.'],
        ['IP router','The incoming frame terminates on this link.','A replacement frame leaves with TTL reduced.','Routing changes link headers and a hop-related IP field. It preserves endpoint addresses in this no-NAT case.'],
        ['Service','TCP reassembles bytes for the TLS endpoint.','TLS decrypts and passes GET /orders to the app.','The router cannot route by this encrypted path.'],
      ]],
      ['Edge terminates TLS','The edge reads /orders and forwards it on a separate connection.',[
        ['Laptop NIC','DNS for the service names the edge IP.','TCP and TLS connect to the edge.','From the browser’s point of view, the edge is its peer.'],
        ['Edge proxy','TLS authentication and decryption complete.','The proxy reads GET /orders and chooses its target group.','This is an application-layer decision.'],
        ['Private service','A separate backend connection arrives.','Backend ports and TCP sequence numbers belong to that leg.','The edge can initiate a fresh TLS exchange upstream if configured.'],
      ]],
    ],
  },
  'local-ethernet':{
    title:'A desktop moves to another switch port',
    setup:'A switch has learned that printer MAC P is on port 2 in VLAN 10. Move the printer to port 4 while the old entry is still present. In this model the old port stays up through an intermediary.',
    mechanism:'The forwarding database is normally keyed by VLAN and MAC address. A switch learns a source MAC from an ingress frame. It uses the destination MAC to look up an egress port. An unknown unicast is flooded to forwarding ports in the same VLAN except ingress.',
    tradeoff:'When a direct link drops, a switch may flush learned entries for that port promptly. This example keeps the old port up so you can observe stale learning. A flooded frame is still a unicast frame because its destination remains P.',
    explain:'Separate the field used for learning from the field used for forwarding. Explain what a source frame from P repairs, and what happens if P stays silent until the old entry ages out.',
    sources:[ieee('Bridging')],
    runs:[
      ['Printer sends a frame from port 4','The switch learns P → port 4 and later frames reach the printer.',[
        ['Inspect forwarding database','VLAN 10 · P → port 2.','Until learning changes, known unicast to P goes to port 2.','A known destination uses the existing entry.'],
        ['Printer sends from port 4','Incoming source MAC is P in VLAN 10.','Forwarding database becomes P → port 4.','Learning observes the actual ingress port of the source.'],
        ['Laptop sends print data','Destination remains P.','Switch forwards on port 4 only.','The address did not change. Its location did.'],
      ]],
      ['Printer stays silent until aging','The stale entry disappears and the next unknown unicast is flooded.',[
        ['Inspect forwarding database','VLAN 10 · P → port 2.','An early frame still goes to the old port.','The switch has not observed P on port 4.'],
        ['Age the stale entry','No source frame refreshes P.','P is removed from the forwarding database.','Aging prevents stale entries from lasting indefinitely.'],
        ['Laptop retries','Destination P has no matching entry.','VLAN 10 forwarding ports, including port 4, receive a copy.','The switch can deliver the frame before it has relearned the location.'],
      ]],
    ],
  },
  'vlans-and-loops':{
    title:'A guest VLAN fails after an uplink change',
    setup:'Two switches have redundant links. VLAN 10 carries staff and VLAN 20 carries guest devices. Compare a missing VLAN on a trunk with a redundant loop after protections are removed in a deliberately broken teaching topology.',
    mechanism:'A switch assigns incoming access traffic to an internal VLAN. A trunk typically uses an 802.1Q tag to carry several VLANs on one link. Spanning Tree selects forwarding paths and keeps redundant Layer 2 paths from circulating frames.',
    tradeoff:'Allowed VLAN membership and Spanning Tree are different gates. One can cause an isolated VLAN failure while the other can affect an entire broadcast domain. Ethernet frames have no IP-like hop limit for the switch to decrement.',
    explain:'Explain what you would inspect if only guests fail compared with a site-wide broadcast storm. Name the access VLAN, the trunk allow list, and the redundant-port state.',
    sources:[ieee('Bridging')],
    runs:[
      ['VLAN 20 absent on trunk','Staff succeeds. Guest frames stop at the trunk.',[
        ['Guest access port','Guest emits an untagged frame.','Ingress switch classifies it into VLAN 20.','Access membership gives untagged traffic a VLAN.'],
        ['Trunk egress','Allowed list contains VLAN 10 only.','VLAN 20 frame has no eligible inter-switch egress.','A trunk can work for one VLAN and fail for another.'],
        ['Remote switch','No VLAN 20 frame arrived.','Guest’s ARP request remains unanswered across the trunk.','The routing or server layer has not seen the exchange.'],
      ]],
      ['Both redundant paths forward VLAN 20','Broadcast copies circulate and source learning can flap.',[
        ['Guest access port','Guest broadcasts an ARP request.','Switch emits copies across eligible VLAN 20 paths.','A broadcast is forwarded within its VLAN.'],
        ['Redundant links','Both links forward and form a loop.','Copies arrive back by another path and are flooded again.','The Ethernet frame does not expire after a number of switches.'],
        ['Forwarding database','Repeated source MAC appears on multiple ports.','Entries can move repeatedly while traffic consumes capacity.','Restore a loop-free forwarding topology before diagnosing higher-layer symptoms.'],
      ]],
    ],
  },
  'wireless-access':{
    title:'A fast Wi-Fi client slows down next to a weak one',
    setup:'Two devices share an AP channel. Each tries to send 12,000 payload bits. Fast client uses 120 Mb/s. Weak client uses 12 Mb/s. Compare the weak client succeeding once with one additional full retransmission. Ignore overhead in the arithmetic.',
    mechanism:'Radio clients share airtime. Wi-Fi contention, backoff, acknowledgments, physical headers and retries consume time. A link’s physical rate is a rate during transmission. Application throughput depends on how much of the channel is available for useful payload.',
    tradeoff:'A slower or lossy client can increase airtime consumption even with an idle WAN. Hidden stations may hear the AP but miss one another. A change of channel or AP placement can alter contention and retries without changing the internet subscription.',
    explain:'Compute transmission time for both device rates, then add the retry. Contrast throughput measured over the air with WAN link capacity and point to a retry counter as evidence.',
    sources:[ieee('Wi-Fi')],
    runs:[
      ['Weak frame succeeds first time','The fast frame uses 0.1 ms and the weak one uses 1 ms of payload airtime.',[
        ['Fast client','Frame is 12,000 bits at 120 Mb/s.','Payload airtime is 0.1 ms.','Bits ÷ PHY rate gives the simplified transmission duration.'],
        ['Weak client','Same-size frame at 12 Mb/s.','Payload airtime is 1 ms.','Equal bytes can occupy very different portions of the channel.'],
        ['Shared channel','Both transmissions succeed.','Total payload airtime is 1.1 ms.','Real airtime is higher because headers, acknowledgments and backoff also consume time.'],
      ]],
      ['Weak client retries once','The same useful payload consumes 2.1 ms of payload airtime.',[
        ['Fast client','Frame is still 12,000 bits at 120 Mb/s.','Fast transmission still occupies 0.1 ms of airtime.','Its physical rate did not change.'],
        ['Weak client','No acknowledgment is received for the first attempt.','A retransmission adds another 1 ms, excluding backoff.','Two transmissions are used to deliver one useful payload.'],
        ['Shared channel','Airtime is shared by all transmitters.','Less time remains for new traffic.','Application throughput can fall with the same ISP capacity.'],
      ]],
    ],
  },
  'wireless-mobility':{
    title:'The same Wi-Fi name does not guarantee a seamless handoff',
    setup:'A handheld device moves from AP A to AP B during a voice call. The APs advertise the same SSID. Compare keeping the same bridged subnet with moving to a different VLAN and receiving a new address.',
    mechanism:'An SSID names the Wi-Fi network. A BSSID identifies a particular basic service set, commonly an AP radio interface. A station chooses when to roam. Association and security negotiation happen below IP. A changed IP address can affect a separate transport session.',
    tradeoff:'802.11k can help discover neighbors, 802.11v can suggest a transition, and 802.11r can shorten compatible reauthentication. They do not guarantee IP continuity. Applications and protocols have different recovery or migration capabilities.',
    explain:'Describe both Layer 2 and Layer 3 in each run. Distinguish the short radio interruption from replacing the source address and losing an ordinary existing TCP tuple.',
    sources:[ieee('Wi-Fi'),rfc(9293,'TCP connection establishment')],
    runs:[
      ['AP B bridges into the same subnet','The radio changes. The device can retain its address and resume traffic.',[
        ['Client scans','SSID matches, BSSID B is a new candidate.','Client chooses to move from A to B.','The network name groups candidate APs, not the separate radios.'],
        ['Client and AP B','Association and security setup take time.','The Wi-Fi link becomes usable again.','Frames can be delayed or lost during the transition.'],
        ['IP and app','Same subnet and usable address persist.','Existing sessions can resume if their timeouts allow it.','A temporary link interruption is different from a changed endpoint address.'],
      ]],
      ['AP B puts the client on another subnet','The radio connects, but the ordinary TCP session cannot keep its old address tuple.',[
        ['Client scans','The SSID still matches.','Client associates to B.','SSID alone does not describe the wired mapping behind the AP.'],
        ['Network configuration','New subnet uses a different prefix and gateway.','The client must obtain valid network configuration there.','The old source address is not usable for the new routed path.'],
        ['IP and app','Transport was using the old local address.','The app may reconnect or use supported migration.','Ordinary TCP identifies the connection using the endpoint address and port pair.'],
      ]],
    ],
  },
  'ip-subnets':{
    title:'Both machines are online, but one has the wrong mask',
    setup:'Laptop 192.168.1.20/24 contacts printer 192.168.1.140/25 on another VLAN. The laptop’s own gateway is .1. The router already has a route to the printer VLAN. Assume proxy ARP is disabled.',
    mechanism:'Each host decides independently whether the destination is on-link. A masking error can cause ARP for a remote host instead of ARP for the gateway. When the laptop uses /25, its range is .0–.127 and the .140 printer belongs to .128–.255.',
    tradeoff:'A service timeout alone does not reveal whether a packet ever left the LAN. Check the route lookup and ARP target first. Proxy ARP can hide a bad mask by answering on behalf of a remote address.',
    explain:'Show both prefixes in binary or ranges. Explain why correcting the mask changes the local destination MAC while the packet’s final destination IP stays .140.',
    sources:[rfc(4632,'CIDR and prefixes'),rfc(826,'ARP')],
    runs:[
      ['Laptop configured with /24','The laptop broadcasts for .140 on the wrong VLAN.',[
        ['Route lookup','192.168.1.0/24 covers .140.','Laptop treats the printer as on-link.','The local connected prefix matches before any default route.'],
        ['Neighbor lookup','The outgoing link needs a destination MAC.','ARP asks who owns .140.','The printer is in another broadcast domain.'],
        ['Delivery','No ARP reply comes back.','The laptop never sends the data frame.','Investigating the printer app cannot explain this missing first hop.'],
      ]],
      ['Laptop corrected to /25','The first frame goes to .1 and the router forwards the packet.',[
        ['Route lookup','192.168.1.0/25 ends at .127.','Default route via .1 is selected for .140.','The destination is no longer inside the connected prefix.'],
        ['Neighbor lookup','Gateway .1 is on-link.','ARP asks for .1.','The next link destination is the gateway.'],
        ['Delivery','Frame names the gateway MAC.','IP still names the printer at .140.','The gateway performs its own lookup and builds a new frame.'],
      ]],
    ],
  },
  'address-planning':{
    title:'Reserve room for an office to grow',
    setup:'Allocate 192.168.10.0/24 to staff (90 hosts), guests (50), and operations (25). Include network and broadcast boundaries. Compare planning largest-first with an allocation that puts the guest block in the middle of the staff range.',
    mechanism:'A subnet prefix defines a power-of-two block aligned to that block’s size. A /25 has 128 addresses, /26 has 64, and /27 has 32. On conventional IPv4 LANs in this example, subtract two for network and broadcast. IPv6 LANs commonly use /64 and have no IPv4-style broadcast.',
    tradeoff:'Geographically or operationally related prefixes can sometimes be summarized upstream. A summary can also attract traffic to gaps, so keep the forwarding and allocation views aligned. A free adjacent block gives expansion room only when the enlarged block is aligned.',
    explain:'Derive why /25, /26 and /27 fit the three groups. Show the overlap in the broken plan and explain where the last /27 can be reserved.',
    sources:[rfc(4632,'CIDR'),rfc(7421,'IPv6 /64 boundary analysis')],
    runs:[
      ['Aligned largest-first plan','Staff, guests and operations fit without overlap. .224/27 remains free.',[
        ['Staff allocation','90 hosts need > 62 usable addresses.','Use .0/25 · range .0–.127.','A /25 leaves 126 usable here.'],
        ['Guest allocation','50 hosts fit in 62 usable addresses.','Use .128/26 · range .128–.191.','The /26 starts on a multiple-of-64 boundary.'],
        ['Operations allocation','25 hosts fit in 30 usable addresses.','Use .192/27 · range .192–.223.','The next aligned /27 starts at .224.'],
      ]],
      ['Guest assigned .64/26','Each prefix is valid alone, but staff and guest overlap.',[
        ['Staff allocation','Staff has .0/25.','Its range remains .0–.127.','A correct first block can still conflict with a later allocation.'],
        ['Guest allocation','Guest is assigned .64/26.','Range .64–.127 lies inside staff.','CIDR alignment checks validity. Intersection checks exclusivity.'],
        ['Forwarding','A router learns both overlapping routes.','Longest match prefers /26 for overlapping destinations.','A valid route decision cannot fix two teams claiming the same addresses.'],
      ]],
    ],
  },
  'join-network':{
    title:'A DHCP relay works, but the laptop still cannot leave the VLAN',
    setup:'A new device joins VLAN 20. DHCP is centralized on a different subnet. A router relays broadcasts. Compare a correct DHCP profile with a profile that supplies an unreachable first-hop gateway.',
    mechanism:'The relay represents the client’s subnet to the DHCP server, typically using giaddr in DHCPv4. A usable lease combines an address, prefix and options. A host can have a valid address while an option directs its remote traffic to the wrong first hop.',
    tradeoff:'A laptop switching networks may request a remembered address and receive a NAK. The current allocation case begins from discovery. Determine whether failure happens during association, lease exchange, gateway resolution or DNS before restarting everything.',
    explain:'Follow the broadcast to the relay and the reply back to this VLAN. Then explain what the client can still do with a valid lease and broken gateway.',
    sources:[rfc(2131,'DHCP'),rfc(2132,'DHCP options'),rfc(826,'ARP')],
    runs:[
      ['Correct router option','DHCP succeeds. Local and remote traffic can leave the laptop.',[
        ['Client broadcast','Laptop has no assigned IPv4 address.','Relay forwards Discover to the centralized server.','Relays carry DHCP across an IP boundary.'],
        ['Server and client','Server selects the VLAN 20 scope.','ACK supplies .20/24, gateway .1 and DNS configuration.','The client applies the confirmed lease settings.'],
        ['First remote request','Remote IP is outside .0/24.','ARP resolves .1 and a frame reaches the gateway.','The next hop is now usable.'],
      ]],
      ['Router option points to unused .254','Lease and local access work. Remote traffic stalls at gateway ARP.',[
        ['Client broadcast','Laptop and relay work normally.','Discover reaches the same server.','There is no need to troubleshoot basic Wi-Fi association first.'],
        ['Server and client','Address and prefix remain correct.','ACK supplies unused gateway .254.','The reply can be valid DHCP while containing wrong network configuration.'],
        ['First remote request','Destination is still outside .0/24.','ARP for .254 gets no reply.','The configured first hop never receives the IP packet.'],
      ]],
    ],
  },
  'local-delivery-lab':{
    title:'An IP address moves while an ARP entry is still cached',
    setup:'The office replaces the printer with a new device at the same IPv4 address. The new printer has a different MAC. Compare the next transmission with stale ARP against one after the laptop refreshes its neighbor cache.',
    mechanism:'ARP maps a local next-hop IPv4 address to a link-layer address. The switch’s forwarding database maps VLAN and MAC to a port. These are two different tables. Changing one does not automatically repair the other.',
    tradeoff:'Some devices announce an address proactively for conflict detection or cache updates. Behavior and acceptance depend on the host. This case starts with a known stale mapping and uses ordinary expiration plus a new lookup.',
    explain:'Given the packet, identify the final IP, the address the host resolves, and the frame MAC. Then distinguish an old host ARP entry from a stale switch entry.',
    sources:[rfc(826,'ARP'),rfc(5227,'IPv4 address conflict detection')],
    runs:[
      ['Laptop still has the old MAC','Packet names the right IP but is sent with the old frame destination.',[
        ['Host neighbor cache','Printer IP → old MAC.','The laptop reuses the mapping.','No ARP is sent while the cached mapping is used.'],
        ['Switch destination lookup','Frame destination is old MAC.','Switch forwards or floods according to that MAC’s entry.','A switch cannot substitute the new MAC based on this IP address.'],
        ['Replacement printer','Its MAC differs from the frame destination.','The intended printer does not accept the frame as its unicast.','Correct Layer 3 addressing can coexist with failed Layer 2 delivery.'],
      ]],
      ['Laptop refreshes ARP','The host learns the new MAC and the next frame reaches the printer.',[
        ['Host neighbor cache','Old entry is no longer usable.','Laptop broadcasts an ARP request for the printer IP.','The request seeks a current local mapping.'],
        ['Replacement printer','It owns the requested IP.','A reply supplies its new MAC.','The switch can also learn the reply’s source port.'],
        ['Laptop retries','IP destination has not changed.','Frame uses the new printer MAC.','Both endpoint resolution and switch forwarding can now succeed.'],
      ]],
    ],
  },
  'ipv6-neighbor-discovery':{
    title:'Why does IPv6 work for the printer but fail for the web?',
    setup:'A LAN advertises an autonomous /64 prefix. The laptop creates an address using SLAAC and runs Duplicate Address Detection. Compare router lifetime 0 with a positive router lifetime. There is no alternate IPv6 router.',
    mechanism:'Neighbor Discovery uses ICMPv6. Router advertisements independently convey prefix information and a default router lifetime. DAD checks whether the chosen address appears to be in use on that link. A Neighbor Solicitation for a peer resolves a local link destination.',
    tradeoff:'A default router can expire independently of a configured address. DHCPv6 may supply addresses or other settings, but IPv6 hosts normally learn the default router from Router Advertisements. A prefix’s autonomous and on-link flags have different meanings.',
    explain:'List the state that exists in both runs and the state that only exists with a positive router lifetime. Then explain why local neighbor traffic can still work.',
    sources:[rfc(4861,'IPv6 Neighbor Discovery'),rfc(4862,'SLAAC')],
    runs:[
      ['Router lifetime 0','The laptop has a usable local IPv6 address and no learned default router.',[
        ['Router advertisement','Prefix is marked autonomous and on-link.','Laptop can form an address and install local prefix information.','Prefix flags and router lifetime are separate.'],
        ['DAD and local delivery','No duplicate is detected.','Host resolves a local printer with Neighbor Discovery.','The local path does not need a default router.'],
        ['Remote destination','No more-specific route exists.','Host has no learned IPv6 default route.','The address alone cannot make a next hop available.'],
      ]],
      ['Positive router lifetime','The router can serve as the next hop for off-link IPv6 traffic.',[
        ['Router advertisement','Same prefix and flags, positive router lifetime.','Host adds the router to its default router list.','The router’s link-local address identifies it on this link.'],
        ['DAD and local delivery','Address checks again pass.','The local printer uses the same direct delivery.','The new default does not change that on-link path.'],
        ['Remote destination','No on-link destination match.','Host uses the learned default router.','Future advertisements refresh or withdraw that default.'],
      ]],
    ],
  },
  ip:{
    title:'Two paths to the same lab server',
    setup:'A sender on another network sends one IPv4 packet to the Lab server at 10.12.4.7. Its entry router can take either the Lab router or the Office router. Both branch routers can deliver to the server subnet. Only the entry router’s route table changes between runs.',
    mechanism:'The entry router matches the same destination against every installed prefix. The /24 lab route covers 10.12.4.0 through 10.12.4.255. The /16 office route covers 10.12.0.0 through 10.12.255.255. Both match 10.12.4.7, but the installed match with the longest prefix wins.',
    tradeoff:'Removing a route entry changes the next hop immediately in this model. The Office router is a separate path from the entry router. In production, a fallback route is useful only if the rest of its path actually reaches the destination.',
    explain:'Start at the entry router. Name both matching prefixes, explain why /24 wins when present, and show where the packet travels when /24 is withdrawn. The final IP address stays 10.12.4.7 in both runs.',
    sources:[rfc(1812,'IPv4 router requirements'),rfc(4632,'CIDR')],
    runs:[
      ['Direct Lab route installed','The packet reaches the Lab server via the Lab router.',[
        ['Sender','Server address 10.12.4.7.','The packet arrives at the entry router.','A remote destination needs the sender’s first-hop router.'],
        ['Entry router','Both /24 and /16 cover the server’s address.','The /24 selects the Lab router.','It is the narrowest installed match.'],
        ['Delivery','Lab router receives the packet.','Lab server receives it with TTL 1.','The Office route is unused in this run.'],
      ]],
      ['Direct Lab route withdrawn','The packet reaches the same Lab server via the Office router.',[
        ['Sender','Server address 10.12.4.7.','The same packet arrives at the entry router.','Withdrawing the route changed only the entry router’s table.'],
        ['Entry router','The /24 is missing. The /16 covers the server’s address.','The /16 selects the Office router.','This packet never visits the Lab router.'],
        ['Delivery','Office router receives the packet directly from the entry router.','The same Lab server receives it with TTL 1.','Both paths reach the destination in this topology.'],
      ]],
    ],
  },
  'forwarding-and-mtu':{
    title:'The small request works but the upload stalls',
    setup:'A tunnel reduces the effective path MTU to 1,280 bytes. A source using IPv4 with DF sends a 1,500-byte packet after smaller exchanges worked. Compare passing the ICMP size feedback with dropping it.',
    mechanism:'The route lookup chooses an interface. The interface’s packet-size limit can still prevent forwarding. With DF, an IPv4 router cannot fragment this packet and should send ICMP Fragmentation Needed. In IPv6, routers never fragment and can return ICMPv6 Packet Too Big.',
    tradeoff:'A broad ICMP filter may break classic path MTU discovery. Packetization Layer PMTUD can use transport-level probes to infer a usable size. MSS is TCP payload, so subtract headers from a packet size. Tunnel overhead and optional headers matter.',
    explain:'Walk from the successful small exchange to the failed larger packet. Explain why retransmitting the same large packet fails and what evidence would distinguish this from a routing outage.',
    sources:[rfc(1191,'IPv4 Path MTU Discovery'),rfc(8201,'IPv6 Path MTU Discovery'),rfc(8899,'Datagram PLPMTUD')],
    runs:[
      ['ICMP size feedback delivered','The source reduces size and the retransmitted data proceeds.',[
        ['Original request','Smaller packets fit through the tunnel.','Connection setup works.','Basic reachability does not prove the path supports 1,500 bytes.'],
        ['Tunnel boundary','1,500-byte packet, DF set, effective MTU 1,280.','Router drops it and emits Fragmentation Needed.','The next link cannot carry the packet as sent.'],
        ['Sender retries','ICMP reports the limiting MTU.','Subsequent IP packets stay within the usable size.','With 20-byte IPv4 and TCP headers, the simplified TCP payload limit is 1,240 bytes.'],
      ]],
      ['ICMP size feedback filtered','The source keeps trying a size that cannot cross this path.',[
        ['Original request','Smaller packets still fit.','Connection setup still works.','A ping or SYN can under-test size-dependent failures.'],
        ['Tunnel boundary','The oversized DF packet hits the same limit.','ICMP is emitted but never reaches the source.','The sender receives neither the expected transport progress nor the size hint.'],
        ['Sender retries','No usable feedback arrives.','Same-size retransmissions stall, absent fallback probing.','Compare captures on each side of the MTU boundary.'],
      ]],
    ],
  },
  'route-learning':{
    title:'The route inside one company and the route between companies',
    setup:'An enterprise has two exits. A local OSPF path of cost 10 fails, leaving cost 30. It also learns a destination via a paid transit provider and a peer. Policy prefers the peer when both routes exist.',
    mechanism:'OSPF floods information about topology and computes least-cost paths inside a routing domain. BGP exchanges reachable prefixes and attributes between systems and can apply commercial or operational policy. Forwarding uses the routes installed after those decisions.',
    tradeoff:'During convergence, devices can temporarily disagree on the best path. Equal numeric metrics across routing protocols are not necessarily comparable. A longer AS path may win if import policy sets higher local preference.',
    explain:'Tell the story from link failure to updated local forwarding, then explain why AS path length alone does not determine the selected external route.',
    sources:[rfc(2328,'OSPFv2'),rfc(4271,'BGP-4')],
    runs:[
      ['Internal link fails','Routers converge to the surviving internal path of cost 30.',[
        ['Observe link failure','Previous best OSPF path had cost 10.','Topology information changes.','Routing processes react to the failure.'],
        ['Recompute routes','Cost-10 path is no longer available.','Cost-30 path is selected.','OSPF uses the topology it has learned and its configured costs.'],
        ['Update forwarding','A lower-layer link failed, while destination stayed the same.','Traffic shifts after forwarding is updated.','A short disruption can occur during convergence.'],
      ]],
      ['Peer route is withdrawn','BGP policy picks the remaining transit route and forwarding shifts.',[
        ['Compare advertisements','Peer has higher local preference despite longer AS path.','The peer path wins before the length criterion.','Local preference expresses policy within the enterprise.'],
        ['Observe withdrawal','Prefix is no longer advertised by the peer.','Transit path remains eligible.','A withdrawn route cannot win regardless of prior preference.'],
        ['Update forwarding','Transit next hop must itself be reachable.','The chosen exit changes once installed.','BGP reachability and internal next-hop resolution both matter.'],
      ]],
    ],
  },
  udp:{
    title:'Two apps share one host while datagrams arrive out of order',
    setup:'A host has a telemetry socket on UDP 5000 and a control socket on UDP 5001. The sender emits telemetry samples 40 and 41, plus a control message to 5001. The sample numbers are application fields.',
    mechanism:'UDP carries independent messages and preserves their boundaries. The receiving kernel uses socket-address information to deliver each datagram. UDP itself does not order, retry, deduplicate, or control congestion on behalf of the application.',
    tradeoff:'A live telemetry display can discard an old sample while a control operation may need acknowledgments, idempotency, retries and rate limits. A datagram that hits a closed port can trigger ICMP, but absence of ICMP does not prove the port is open.',
    explain:'Separate how the host picks the app from what the app does with sequence numbers. Say where ordering, loss recovery and congestion control would have to be implemented.',
    sources:[rfc(768,'UDP wire format'),rfc(8085,'UDP usage guidelines')],
    runs:[
      ['Both sockets open; sample 41 arrives first','Each app receives its addressed datagrams. Telemetry can discard stale sample 40.',[
        ['Kernel receives sample 41','Destination port 5000 is bound.','Delivered as one message to telemetry.','The kernel does not wait for sample 40.'],
        ['Control arrives','Destination port 5001 is bound.','Delivered to the control socket.','A different socket can share the same host IP.'],
        ['Sample 40 arrives','Telemetry already rendered sample 41.','Application discards sample 40 as stale.','The numbers and staleness policy belong to the application.'],
      ]],
      ['Control socket closed','Telemetry still works. The control message has no receiving socket.',[
        ['Kernel receives sample 41','Destination port 5000 is still bound.','Telemetry receives it normally.','A port failure need not affect other apps on this host.'],
        ['Control arrives','No local matching UDP socket for port 5001.','Host can emit ICMP Port Unreachable.','The datagram is not handed to port 5000.'],
        ['Send-side behavior','UDP did not promise application delivery.','An app needing confirmation uses its own acknowledgment.','Lost or filtered ICMP can leave the sender with only a timeout.'],
      ]],
    ],
  },
  tcp:{
    title:'Later bytes are already present, but the application is blocked',
    setup:'On an established connection, the sender sends three four-byte ranges starting at sequence 101, 105 and 109. Assume no delayed ACKs and enable SACK. Compare normal delivery with loss of the middle range.',
    mechanism:'TCP numbers bytes. ACK 105 means the receiver has contiguous bytes through 104 and next expects 105. It can buffer later bytes and report the block using SACK. An ordinary byte-stream reader cannot read past the gap until that range arrives.',
    tradeoff:'A sender detects loss using available signals, such as duplicate acknowledgments, SACK-based recovery or a timer. One duplicate ACK in this short run does not guarantee classic fast retransmit. A successful socket write means local acceptance, not delivery to the remote app.',
    explain:'Given ACK 105 and SACK [109,113), describe precisely what each side knows, what the application can read, and why the ACK can jump to 113 after just one range is repaired.',
    sources:[rfc(9293,'TCP'),rfc(2018,'TCP selective acknowledgment'),rfc(6298,'Retransmission timer')],
    runs:[
      ['In-order delivery','The receiver advances its cumulative ACK for each contiguous range.',[
        ['Receive bytes 101–104','No gap before the first range.','ACK 105. App can read through byte 104.','The ACK names the next expected byte.'],
        ['Receive bytes 105–108','These bytes begin at the next expected number.','ACK 109. The readable stream extends through 108.','One sender write can still be split across application reads.'],
        ['Receive bytes 109–112','All ranges are contiguous.','ACK 113. All 12 bytes are available.','TCP provides one continuous stream.'],
      ]],
      ['Middle range lost','The receiver buffers 109–112 while the app can only read through 104.',[
        ['Receive bytes 101–104','No gap before the first range.','ACK 105. App can read through 104.','The first range proceeds normally.'],
        ['Receive bytes 109–112','Expected bytes 105–108 remain absent.','ACK 105 with SACK [109,113).','Later bytes are known to the TCP receiver but held behind the gap.'],
        ['Retransmit bytes 105–108','Assume timer-based recovery for this short trace.','ACK advances to 113 and remaining bytes become readable.','The retransmission fills the only missing range.'],
      ]],
    ],
  },
  'tcp-close':{
    title:'Is the sender blocked by the receiver or by the network?',
    setup:'A sender has an 8 KiB advertised receive window and a congestion window of 24 KiB initially. Assume no bytes are in flight at each snapshot and omit window scaling. Compare the app stalling with the receiver draining while the sender reduces its congestion window.',
    mechanism:'The sender limits outstanding data by the smaller of the peer’s advertised receive window and its own congestion window. The advertised window protects receiver buffer space. Congestion control adjusts sending to network conditions. FIN shuts down one send direction and each direction has its own end.',
    tradeoff:'A zero receive window calls for waiting and probing, even on a healthy path. Congestion loss may shrink the sender’s window while the peer advertises space. During orderly close, a peer can keep sending after receiving a FIN. TIME_WAIT can retain state to absorb delayed segments.',
    explain:'Use the two numbers to compute the bound in each snapshot. Then explain why a reverse response can legally follow a FIN and why the window evidence diagnoses the real bottleneck.',
    sources:[rfc(9293,'TCP and connection close'),rfc(5681,'TCP congestion control')],
    runs:[
      ['Receiving application stops reading','The receive window goes to zero. No new data can be sent normally.',[
        ['Start of transfer','rwnd 8 KiB, cwnd 24 KiB.','Effective limit is 8 KiB.','Receiver space is the smaller limit.'],
        ['Receive buffer fills','App does not drain the socket buffer.','Peer advertises rwnd 0 while cwnd may remain 24 KiB.','This evidence points to receiver backpressure.'],
        ['App resumes','The peer advertises an open window.','Sender can make progress within the two limits.','A zero-window probe can recover if a window update was lost.'],
      ]],
      ['Network congestion reduces cwnd','The app has space, but the sender intentionally limits flight.',[
        ['Start of transfer','Peer can advertise more space as it drains.','rwnd rises to 32 KiB.','Receiver space is no longer the tightest limit.'],
        ['Congestion signal','Sender responds to a modeled loss signal.','cwnd falls to 4 KiB in this illustrative snapshot.','The effective limit is 4 KiB even though rwnd is 32 KiB.'],
        ['Orderly close','Client sends FIN after its request.','Server can send the final response before its own FIN.','Closing one sending direction does not close the reverse direction.'],
      ]],
    ],
  },
  dns:{
    title:'A new DNS record works for one user and fails for another',
    setup:'At t=0 Resolver A asks for api.example before it exists. The authority returns NXDOMAIN with a 60-second negative TTL in this example. At t=20 the team creates the A record. Compare the cached resolver with a fresh resolver at t=30.',
    mechanism:'A recursive resolver follows referrals until it reaches a relevant authority or can answer from cache. Positive answers and many negative answers have cache lifetimes. NXDOMAIN means the name does not exist. NODATA means the name exists but the requested record type is absent.',
    tradeoff:'Lowering a TTL after the old answer is cached does not shorten lifetimes already received. Split DNS can also produce different answers for different networks. Compare the response code, authority SOA, remaining TTL and resolver identity.',
    explain:'Describe how a resolver can answer NXDOMAIN after a deployment succeeded. Explain why asking the authority or a fresh recursive resolver returns different evidence.',
    sources:[rfc(1034,'DNS concepts and facilities'),rfc(2308,'Negative DNS caching')],
    runs:[
      ['Same recursive resolver at 30 s','Resolver A still answers NXDOMAIN with 30 s left in this model.',[
        ['t=0 · authoritative reply','api.example does not exist.','A caches the negative response for 60 s.','The usable negative TTL follows the SOA-based rules.'],
        ['t=20 · publish record','Authority adds 203.0.113.80.','A’s cached response is unaffected.','Publishing a record does not notify every resolver.'],
        ['t=30 · client retries','A finds unexpired negative cache.','NXDOMAIN, 30 s remaining.','The next fresh query can discover the record after expiry.'],
      ]],
      ['Fresh recursive resolver at 30 s','Resolver B queries now and returns the new address.',[
        ['t=0 · no query','B has no cached result for api.example.','No negative state is created.','Resolver caches are independent.'],
        ['t=20 · publish record','Authority adds 203.0.113.80.','Authority can answer the new record immediately.','A cache still holds its previous answer.'],
        ['t=30 · fresh client query','B has no cache hit and contacts the authority.','NOERROR with A 203.0.113.80.','Different caching history explains the different results.'],
      ]],
    ],
  },
  tls:{
    title:'The certificate is trusted but the browser still rejects it',
    setup:'The browser requests api.example. The server presents a certificate for www.example signed by a trusted authority. Compare presenting the correct certificate with presenting the wrong certificate despite a valid chain. Assume TLS 1.3, full handshake and no ECH.',
    mechanism:'The client and server negotiate parameters and establish shared traffic secrets. The server proves control of its key and sends its certificate chain. The client checks policy and chain validity, verifies the expected service identity, then verifies proof of possession and the handshake transcript.',
    tradeoff:'SNI helps choose the right certificate before HTTP is available. ALPN negotiates an application protocol such as h2. TLS authenticates the endpoint it terminates on. An edge terminating and re-encrypting traffic needs a separate upstream identity check.',
    explain:'Separate encryption, certificate-chain validation, hostname validation and proof of key possession. Identify the failing check and explain why HTTP never begins.',
    sources:[rfc(8446,'TLS 1.3'),rfc(9525,'Service identity in TLS'),rfc(7301,'ALPN')],
    runs:[
      ['Certificate covers api.example','The handshake succeeds and the browser can send the encrypted HTTP request.',[
        ['Client Hello','SNI api.example; supported ALPN includes h2.','The server chooses api.example’s certificate.','Selection happens before an HTTP Host header exists.'],
        ['Verify identity','Trusted chain and SAN DNS:api.example.','Client validates the requested hostname and server proof.','Trust and service identity are separate checks.'],
        ['Complete handshake','Shared secrets and transcript verification are established.','Encrypted HTTP bytes can flow.','The server knows how to interpret them from ALPN.'],
      ]],
      ['Certificate covers www.example only','The browser aborts after identity validation fails.',[
        ['Client Hello','SNI api.example; same transport reachability.','Server returns the wrong certificate.','A default virtual-host configuration can cause this.'],
        ['Verify identity','Chain is trusted; SAN is DNS:www.example.','SAN cannot authenticate api.example.','A trusted signature establishes certificate provenance, not coverage of every hostname.'],
        ['Complete handshake','The expected identity was not authenticated.','No HTTP request is sent on this connection.','A successful TCP connect can coexist with a failed TLS exchange.'],
      ]],
    ],
  },
  http:{
    title:'One stalled resource delays others even though the browser multiplexes',
    setup:'The browser sends an HTML request and a CSS request over one connection. A data-bearing packet for HTML is lost after both requests start. Compare HTTP/2 over TCP with HTTP/3 over QUIC. Assume the CSS data arrives in a separate later packet.',
    mechanism:'HTTP request and response semantics survive a version change. HTTP/2 uses independent streams on a TCP byte stream. TCP still releases bytes in order. HTTP/3 runs over QUIC, whose reliable streams can recover independently even though they share network congestion control.',
    tradeoff:'QUIC reduces cross-stream blocking from a lost data packet. It does not prevent loss, shared congestion or application dependencies. Compression state can also introduce dependencies. For caching, a 304 can save body transfer but still costs a validation round trip.',
    explain:'Name the layer that enforces ordering in both runs. Explain why CSS can become available earlier in the QUIC run and name a dependency that still could delay the page.',
    sources:[rfc(9110,'HTTP semantics'),rfc(9111,'HTTP caching'),rfc(9113,'HTTP/2'),rfc(9000,'QUIC'),rfc(9114,'HTTP/3')],
    runs:[
      ['HTTP/2 over one TCP connection','Later TCP bytes may wait even when they contain CSS frames.',[
        ['Multiplex resources','HTML and CSS have separate HTTP/2 stream IDs.','Frames share one ordered TCP connection.','Multiplexing removes the need for separate connections per resource.'],
        ['HTML packet lost','Later segments carrying CSS reach the client.','TCP buffers later bytes behind the missing range.','HTTP/2 cannot parse bytes that TCP has not delivered.'],
        ['Recover','Missing bytes arrive on retry.','Both streams can progress.','The stall happened below HTTP/2 framing.'],
      ]],
      ['HTTP/3 over one QUIC connection','CSS can be delivered while HTML’s missing range is recovered.',[
        ['Multiplex resources','The two responses have independent QUIC streams.','Packets can carry different stream frames.','Ordering is maintained within each stream.'],
        ['HTML packet lost','The CSS packet arrives separately and its stream has no gap.','QUIC can deliver the CSS stream.','The HTML gap does not block ordered delivery of independent CSS data.'],
        ['Recover','HTML stream data is retransmitted in new packets.','HTML resumes when its missing range arrives.','Shared congestion and rendering dependencies still apply.'],
      ]],
    ],
  },
  'app-patterns':{
    title:'Chat connects, but a live call cannot send media directly',
    setup:'Two users can exchange signaling through an HTTPS service. Their clients collect ICE candidates to find a media route. Compare a viable direct candidate pair with a network where only a TURN relay pair works.',
    mechanism:'Signaling carries session and candidate information but is separate from the media path. STUN can reveal a public-facing mapped address. TURN allocates a relay address. ICE uses connectivity checks to find viable candidate pairs and nominate one.',
    tradeoff:'Relaying adds another leg and consumes relay bandwidth. A file transfer wants every byte eventually. A live call needs frames before playback deadlines and may use concealment when a frame cannot arrive in time. WebSocket and SSE solve delivery to apps, not media reachability through NAT by themselves.',
    explain:'Describe signaling, direct connectivity checks and relay fallback as separate steps. If signaling succeeds but the call has no audio, identify the evidence you would inspect before changing signaling code.',
    sources:[rfc(8445,'ICE'),rfc(8489,'STUN'),rfc(8656,'TURN'),rfc(3550,'RTP')],
    runs:[
      ['Direct candidate pair succeeds','Media goes between peers on the nominated path.',[
        ['Signaling','Both applications reach the signaling service.','Clients exchange descriptions and candidates.','This leg can be healthy even when media cannot flow.'],
        ['Connectivity checks','ICE tries candidate pairs.','A permitted direct pair succeeds and is nominated.','A known address becomes useful after the checks confirm reachability.'],
        ['Media','RTP follows the nominated path.','The playback buffer handles ordinary timing variation.','Direct success says where media travels, not whether packets arrive on time.'],
      ]],
      ['Direct checks fail; relay succeeds','Media travels between each peer and the TURN relay.',[
        ['Signaling','Signaling still works.','Clients exchange direct and relayed candidates.','Failure is being investigated on a different path.'],
        ['Connectivity checks','Direct pairs cannot pass the required checks.','A relay pair succeeds and is nominated.','TURN provides an endpoint that can relay media.'],
        ['Media','Peer → relay → peer.','Extra transit and relay load can increase delay.','Media is playable only if delivery fits the receiver’s budget.'],
      ]],
    ],
  },
  'network-boundaries':{
    title:'Two private devices share a public IP without mixing their replies',
    setup:'Laptop .20 and phone .21 each send a UDP datagram from port 53000 to 203.0.113.80:443. The gateway gives them public ports 62001 and 62002. Compare a reply with a live binding against one after the phone binding expires. Firewall filtering is a separate decision.',
    mechanism:'Port translation distinguishes flows that share a public IP. The gateway can restore a destination using the public binding and its matching rules. A stateful firewall also decides whether that packet is permitted. The required state and its lifetime depend on protocol and implementation.',
    tradeoff:'An expired mapping differs from a live mapping with a denied packet. Static port forwarding, outbound-created state and a VPN tunnel are different mechanisms. With a tunnel, inspect both outer headers used for transport and inner addresses carried inside.',
    explain:'Use both public ports to map replies to their original sockets. Then distinguish a missing translation from a firewall denial and name the table or record that would prove each.',
    sources:[rfc(4787,'NAT behavioral requirements for UDP'),rfc(5382,'NAT behavioral requirements for TCP'),rfc(7857,'NAT behavioral updates')],
    runs:[
      ['Both bindings and firewall states are live','The two replies are restored to different private hosts.',[
        ['Outbound address translation','.20:53000 and .21:53000 share one public IP.','Gateway assigns distinct public ports 62001 and 62002.','The translated port distinguishes the concurrent flows.'],
        ['Reply to public port 62002','Matching binding is present.','Destination is restored to .21:53000.','The public IP alone would not identify the private socket.'],
        ['Inbound filtering','Reply matches the permitted flow state.','Firewall allows delivery to the phone.','Translation gives the destination while policy controls passage.'],
      ]],
      ['The phone binding has expired','Reply to 62002 does not reach the phone. The laptop binding can still work.',[
        ['Outbound address translation','Both mappings originally existed.','The phone remains idle past the modeled mapping timeout.','Each binding has its own lifetime.'],
        ['Reply to public port 62002','Phone’s dynamic binding is absent.','The gateway cannot restore .21:53000 from that reply.','This differs from a firewall denying a packet that still has a binding.'],
        ['Diagnose at the gateway','Laptop binding 62001 remains active.','Compare mapping table and pass/drop records separately.','A single public IP can serve healthy and expired flows at once.'],
      ]],
    ],
  },
  'cloud-networking':{
    title:'Distribute uneven work across three private servers',
    setup:'A public HTTPS listener serves a storefront. An L7 rule selects the private Java target group for /orders and /reports. Three instances each have a worker. Short order requests arrive between expensive reports, creating unequal work even when request counts look fair.',
    mechanism:'First the balancer selects a target group, then filters by eligibility, then applies its routing algorithm. Round robin rotates among eligible targets. Least outstanding counts requests still in flight to each target, including waiting work in this model. It does not measure CPU or promise equal utilization. Health probes separately assess whether a target is eligible.',
    tradeoff:'A green health check can coexist with a growing request queue. Draining stops sending new work while allowing existing work a configured opportunity to finish. A crashed server may lose existing work. Sticky sessions can reduce scheduling freedom. L4 often chooses a target per flow, while an L7 HTTP balancer can reason about individual requests. All-unhealthy behavior is product-specific.',
    explain:'Use request 7 to explain why visiting the next server in a rotation is different from choosing the least busy queue. Contrast a slow but healthy target with an unhealthy target and with a draining target. Explain how you would measure whether the new policy helps.',
    sources:[
      ['AWS load balancing algorithm guidance','https://aws.github.io/aws-networking-best-practices/application-networking/load-balancing/'],
      ['AWS target group health checks','https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html'],
      ['AWS target groups and eligibility settings','https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html'],
    ],
    runs:[
      ['Server A slowed down','A can still be selected if its probes succeed. A queue-sensitive policy reacts to outstanding work.',[
        ['Select the target group','Public TLS ends at the edge in this architecture.','The /orders or /reports rule selects the private pool.','The backend leg can use its own port and TLS policy.'],
        ['Check eligibility','A answers the cheap health endpoint.','A, B and C stay eligible.','Liveness does not measure outstanding service work.'],
        ['Choose a target','A has queued reports.','Round robin still visits A. Least outstanding considers the queues.','The same request sequence can produce different wait times.'],
      ]],
      ['Drain A for deployment','A accepts no new assignments after draining starts. B and C handle new work.',[
        ['Select the target group','The listener and rule stay available.','The same private pool receives traffic.','Backend lifecycle changes can be independent of public routing.'],
        ['Check eligibility','A is being removed from service.','Only B and C are eligible for new work.','A can finish in-flight work within the configured grace period.'],
        ['Choose a target','Eligible capacity shrank from three to two workers.','Waits can rise on the survivors.','Rerouting does not create extra backend capacity.'],
      ]],
    ],
  },
  troubleshooting:{
    title:'Two equally slow requests need different fixes',
    setup:'A release makes the storefront slow. Compare two requests measured from sending the request: one waits 800 ms for response headers and downloads in 40 ms. The other waits 40 ms and downloads in 800 ms. Inspect an actual fixture capture below the case.',
    mechanism:'A browser timeline can include queueing, DNS lookup, connection setup, TLS, waiting for the first response byte, and content download. Time to first byte can include network travel as well as work before the server can respond. A reused connection may show no separate DNS, TCP or TLS work for a request.',
    tradeoff:'Look at the slowest phase and compare repeated runs, cache state and response size. A request may finish quickly but start late because another resource initiated it. A waterfall and server timing together can separate upstream work from transit and browser dependencies.',
    explain:'Read the two timelines aloud. Name one follow-up observation to test server-side delay and one to test slow transfer. Explain why reporting just 840 ms hides the relevant evidence.',
    sources:[
      ['Chrome DevTools Network timing reference','https://developer.chrome.com/docs/devtools/network/reference/'],
      ['W3C Resource Timing','https://www.w3.org/TR/resource-timing/'],
    ],
    runs:[
      ['Header wait dominates','Investigate delay before the first response bytes arrive.',[
        ['Request sent','Connection is already open in this example.','No new handshake time is included.','That rules out some phases for this request, not for the entire page.'],
        ['Headers arrive','800 ms elapsed before the first response bytes.','Response begins late.','Check server timing and request-to-first-byte network travel before assigning cause.'],
        ['Download completes','Body consumes 40 ms.','Total is 840 ms.','Optimizing body bytes alone would target the smaller phase.'],
      ]],
      ['Content download dominates','Investigate payload size, transfer rate and delivery after headers.',[
        ['Request sent','Use the same timing boundary.','No new handshake time is included.','An aligned measurement boundary makes comparison meaningful.'],
        ['Headers arrive','40 ms elapsed.','The response begins quickly.','A large server processing stall before first byte is unlikely in this example.'],
        ['Download completes','Body consumes 800 ms.','Total is still 840 ms.','Compare bytes and throughput, then inspect whether the server streams chunks slowly.'],
      ]],
    ],
  },
}
