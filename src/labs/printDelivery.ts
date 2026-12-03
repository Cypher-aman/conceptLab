import type { TraceActor, TraceEvent } from './TracePlayer'
import type { TraceLink } from './NetworkTopology'

const laptopIp='192.168.1.20'
const gatewayIp='192.168.1.1'
const laptopMac='02:00:00:00:00:20'
const gatewayMac='02:00:00:00:00:01'
const gatewayPrinterMac='02:00:00:00:01:29'
const printerMac='02:00:00:00:00:8c'

export const localPrintLinks:TraceLink[]=[[0,1],[1,2],[1,3]]
export const routedPrintLinks:TraceLink[]=[[0,1],[1,3],[3,4],[4,2]]
export const offlinePrintLinks:TraceLink[]=[[0,1],[1,3]]

export function printActors(printerIp:string,routed:boolean):TraceActor[] {
  return [
    {name:'Laptop',address:laptopIp,kind:'client'},
    {name:routed?'Laptop-side switch':'Ethernet switch',kind:'switch'},
    {name:'Printer',address:printerIp,kind:'server'},
    {name:'Gateway router',address:routed?'192.168.1.1 / 192.168.1.129':gatewayIp,kind:'router'},
    ...(routed?[{name:'Printer-side switch',kind:'switch' as const}]:[]),
  ]
}

function step(id:string,from:number,to:number,phase:string,label:string,detail:string,fields:string,protocol:string,stopped=false):TraceEvent {
  return {id,from,to,phase,label,detail,fields,protocol,visibility:from===to?'At this device':'Across this cable',stopped}
}

export function printDelivery({printerIp,routed=false,offline=false,showSubnet=false}:{
  printerIp:string;routed?:boolean;offline?:boolean;showSubnet?:boolean
}) {
  const target=routed?3:2
  const targetIp=routed?gatewayIp:printerIp
  const targetMac=routed?gatewayMac:printerMac
  const prefix=routed?25:24
  const requestId=showSubnet?'who-has-next':'arp-request'
  const replyId=showSubnet?'mac-next':'arp-reply'
  const frameId=showSubnet?'first-hop':'print-frame'
  const sendPhase='Send the print job'
  const requestPhase='Ask who owns the address'
  const replyPhase='Learn the hardware address'
  const job='IP destination '+printerIp+'\n'
  const request='Who has '+targetIp+'? Tell '+laptopIp+'\nSender hardware address '+laptopMac
  const reply=targetIp+' belongs to '+targetMac+'\nReply sent to the laptop’s hardware address '+laptopMac
  const jobs:TraceEvent[]=[]
  if(showSubnet) jobs.push(step('mask-lookup',0,0,'Choose who gets the first frame','Laptop checks whether the printer is local',
    routed?'The /25 suffix puts the laptop in the .0–.127 address range. The printer’s address ends in .140, in the other range. The laptop must hand the job to its gateway, a router that connects the two networks.':
      'The /24 suffix puts addresses from .0 through .255 in the same range. The printer’s address ends in .140, so the laptop can reach it on the same set of Ethernet cables through the switch.',
    'Laptop '+laptopIp+'/'+prefix+'\nPrinter '+printerIp+'\nFirst recipient '+(routed?'Gateway router '+gatewayIp:'Printer '+printerIp),'IPv4'))
  jobs.push(
    step(requestId,0,1,requestPhase,'Laptop asks who owns '+targetIp,
      'The laptop knows the IP address to ask for. To send over Ethernet it needs a hardware address, called a MAC address. It sends an ARP request to the switch. ARP is how it asks which hardware address belongs to a local IPv4 address.',
      request+'\nBroadcast address ff:ff:ff:ff:ff:ff','ARP'),
  )
  if(!routed)jobs.push(step('arp-copy-router',1,3,requestPhase,'Switch copies the question to the gateway',
    'The request is a broadcast, meaning every connected device on this same local network should get a copy. The gateway sees that the address in the question is not its own, so it stays silent. It does not pass this local question to another network. The walkthrough shows each copy separately so you can see who hears it.',
    'Gateway owns '+gatewayIp+'\nAddress asked for '+targetIp+'\nReply from gateway: none','ARP'))
  if(offline)return [...jobs,step('arp-timeout',0,0,'Wait for a reply','The disconnected printer cannot hear the question',
    'The cable to the printer is disconnected, so the switch cannot send it a copy. The laptop waits and retries. With no reply it has no hardware address for the printer, so its print data stays on the laptop.',
    'Printer cable: disconnected\nHardware address: unknown\nPrint frame: never sent','ARP',true)]
  jobs.push(
    step('arp-request-delivered',1,target,requestPhase,routed?'Switch delivers the question to the gateway':'Switch delivers the question to the printer',
      routed?'The switch copies the question onto the gateway’s cable. The printer is connected to a different switch on the far side of the router, so it does not receive this broadcast. The gateway recognizes its own address in the question.':
        'This is how the printer learns the laptop asked. The switch copies the broadcast onto the printer’s cable. The printer compares the address inside the request with its own and sees a match.',
      request+'\nRecipient owns '+targetIp,'ARP'),
    step('arp-reply-from-owner',target,1,replyPhase,routed?'Gateway sends its hardware address':'Printer sends its hardware address',
      'The request included the laptop’s hardware address, so the device can address its reply to that one laptop. The reply first travels back down the cable to the switch.',
      reply,'ARP'),
    step(replyId,1,0,replyPhase,'Switch delivers the reply to the laptop',
      'The switch learned the laptop’s hardware address from the original request and knows which cable leads to it. The laptop records the IP-to-hardware-address pairing before sending any print data.',
      reply,'ARP'),
    step(frameId,0,1,sendPhase,'Laptop sends the first print data',
      routed?'The laptop puts the gateway’s hardware address on the local Ethernet frame. Inside that frame is the IP packet, whose final destination is still the printer.':
        'The laptop puts the printer’s hardware address on the Ethernet frame. The frame is the wrapper for this local network. The IP packet inside names the printer as the final destination.',
      job+'Ethernet destination '+targetMac,'IPv4 over Ethernet'),
    step('print-first-delivery',1,target,sendPhase,routed?'Switch sends the print data to the gateway':'Switch sends the print data to the printer',
      'The switch reads the hardware address on the outside of the frame. Its table tells it which cable leads to that device. The IP address inside the packet stays the same.',
      job+'Ethernet destination '+targetMac,'IPv4 over Ethernet'),
  )
  if(routed)jobs.push(
    step('gateway-lookup',3,3,'Look up the printer on its own network','Gateway chooses its printer-side cable',
      'The gateway opens the local frame and reads the final IP address. The printer is on the network attached to the gateway’s other side. The gateway now needs the printer’s hardware address on that network.',
      job+'Printer-side network 192.168.1.128/25\nGateway address there 192.168.1.129','IPv4'),
    step('gateway-asks',3,4,'Ask on the printer’s network','Gateway sends a new local question',
      'The gateway makes its own ARP request on the printer’s side. This is a separate question from the earlier one the laptop sent.',
      'Who has '+printerIp+'? Tell 192.168.1.129\nSender hardware address '+gatewayPrinterMac,'ARP'),
    step('printer-gets-gateway-question',4,2,'Ask on the printer’s network','Printer-side switch gives the question to the printer',
      'The switch copies the broadcast to the printer. The printer recognizes its own IP in this new question and reads the gateway’s hardware address from it.',
      'Address asked for '+printerIp+'\nThe printer owns this address','ARP'),
    step('printer-replies-to-gateway',2,4,'Learn the printer’s hardware address','Printer replies to the gateway',
      'The reply is addressed to the gateway. It travels first to the switch that connects them.',
      printerIp+' belongs to '+printerMac+'\nReply addressed to '+gatewayPrinterMac,'ARP'),
    step('gateway-learns-printer',4,3,'Learn the printer’s hardware address','Switch delivers the printer’s reply to the gateway',
      'The gateway records the hardware address. It now has everything it needs to send the waiting print packet.',
      printerIp+' belongs to '+printerMac,'ARP'),
    step('gateway-sends-print-job',3,4,'Deliver on the printer’s network','Gateway rewraps the packet for the printer',
      'The gateway creates a new frame with the printer’s hardware address. The packet inside still has the same final IP destination as when the laptop sent it.',
      job+'New Ethernet destination '+printerMac,'IPv4 over Ethernet'),
    step('printer-final-hop',4,2,'Deliver on the printer’s network','Printer-side switch sends the frame to the printer',
      'The reply taught the switch where the printer is, so it sends the data down that cable.',
      job+'Ethernet destination '+printerMac,'IPv4 over Ethernet'),
  )
  jobs.push(step('printer-accepts-job',2,2,'Finish at the printer','Printer receives the print data',
    'The printer’s network interface accepts the frame, then passes the data inward. This trace ends with the first piece of print data at the intended device. A complete print protocol can exchange more messages after this.',
    job+'First print data received','Print data'))
  return jobs
}
