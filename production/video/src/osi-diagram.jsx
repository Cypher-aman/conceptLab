import React from 'react';
import {ease} from './standard.mjs';
import {positionOnPath} from './motion.mjs';

const color = {
  text:'#fff1e3', muted:'#bec7cd', surface:'#222a30', edge:'#64717a',
  active:'#352820', orange:'#ec8b58', warm:'#ffd0aa', link:'#a6745c', dim:'#505c65',
  dark:'#172027', red:'#ff9c8a'
};

const layers=['Application','Presentation','Session','Transport','Network','Data Link','Physical'];
const pathData={
  phone:'M9 4h18a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm6 4h6m-5 23h4',
  photo:'M5 7h26a2 2 0 0 1 2 2v22H3V9a2 2 0 0 1 2-2zm-1 20 9-9 6 6 5-5 8 9M25 13h.1',
  lock:'M9 16h18v15H9zm3 0v-4a6 6 0 0 1 12 0v4m-6 6v4',
  router:'M5 22h26v9H5zm7 0v-4m12 4v-4m-11-5a8 8 0 0 1 10 0M9 9a14 14 0 0 1 18 0M10 27h.1m5 0h.1',
  server:'M4 7h28v9H4zm0 13h28v9H4zm5-8h.1m0 13h.1m13-13h5m-5 13h5',
  chat:'M4 5h28v22H14l-8 6v-6H4zm6 8h16m-16 6h11',
  packet:'M4 9h28v18H4zm8 0v18m8-13h7m-7 7h7',
  check:'m7 18 7 7L29 10',
};

function Icon({name,x,y,size=48,accent=false}){
  return <svg x={x} y={y} width={size} height={size} viewBox="0 0 36 38" aria-hidden="true">
    <path d={pathData[name]} fill="none" stroke={accent?color.warm:color.text} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
function Label({x,y,children,size=22,fill=color.text,weight=650,anchor='middle'}){
  return <text x={x} y={y} textAnchor={anchor} fill={fill} fontSize={size} fontWeight={weight}>{children}</text>;
}
function Panel({x,y,w,h,active=false,children,opacity=1,dashed=false}){
  return <g opacity={opacity}>
    <rect x={x} y={y} width={w} height={h} rx="15" fill={active?color.active:color.surface} stroke={active?color.orange:color.edge} strokeWidth="2" strokeDasharray={dashed?'7 6':undefined}/>
    {children}
  </g>;
}
function Node({x,y,w=232,h=145,icon,label,detail,active=false,opacity=1}){
  return <Panel x={x-w/2} y={y-h/2} w={w} h={h} active={active} opacity={opacity}>
    <Icon name={icon} x={x-22} y={y-(detail?53:47)} size={44} accent={active}/>
    <Label x={x} y={y+(detail?18:27)} size={25} weight={730}>{label}</Label>
    {detail&&<Label x={x} y={y+45} size={17} fill={active?color.warm:color.muted}>{detail}</Label>}
  </Panel>;
}
const draw = points => points.map(point=>point.join(',')).join(' ');
function Route({points,progress,tag,active=false,dashed=false,missing=false}){
  const travelling=typeof progress==='number'&&progress>=0&&progress<=1;
  const [x,y]=travelling?positionOnPath(points,progress):points[0];
  const tagWidth=tag?Math.max(86,tag.length*9+24):0;
  return <>
    <polyline points={draw(points)} stroke={active?color.link:color.dim} strokeWidth={active?4:3} fill="none" strokeLinejoin="round" strokeDasharray={dashed?'7 8':undefined}/>
    {travelling&&<g>
      <circle cx={x} cy={y} r="12" fill={missing?color.red:'#a84d31'}/>
      <circle cx={x} cy={y} r="7" fill={missing?color.dark:color.warm}/>
      {tag&&progress>.1&&progress<.93&&<g>
        <rect x={x-tagWidth/2} y={y-46} width={tagWidth} height="27" rx="6" fill={color.dark} stroke={color.link}/>
        <Label x={x} y={y-27} size={16} fill={color.warm}>{tag}</Label>
      </g>}
    </g>}
  </>;
}
function PhoneExchange({event,variant,p}){
  const receiving=event==='rx7'||event==='recap';
  const sent=event==='app'&&(variant==='chat'||p>.32);
  const appears=ease(p,.12,.52);
  return <>
    <Route points={[[362,348],[530,348],[689,348],[885,348]]} progress={sent?ease(p,variant==='tap'?.32:.08,.89):receiving?ease(p,.12,.62):undefined} active={sent||receiving}/>
    <Node x={226} y={348} w={272} h={173} icon={receiving?'packet':'photo'} label={receiving?'Photo received':'Selected photo'} detail={receiving?'Decoded pixels':'WhatsApp'} active={!receiving}/>
    <Node x={1024} y={348} w={278} h={173} icon={receiving?'photo':sent?'packet':'chat'} label={receiving?'Photo delivered':sent?'Send request':'Friend’s chat'} detail={receiving?'Friend’s chat':sent?'Photo + chat':'Selected recipient'} active={receiving||sent} opacity={receiving?.35+.65*appears:1}/>
    {event==='app'&&<Label x={625} y={304} size={22} fill={color.warm}>{sent?'Send':'Tap Send'}</Label>}
    {event==='app'&&variant==='chat'&&p>=(.72-.41)/(1-.41)&&<>
      <Label x={640} y={493} size={17} fill={color.muted}>Example app fields</Label>
      <Panel x={391} y={510} w={498} h={57}>
        <Label x={413} y={546} anchor="start" size={21}>photo-27</Label>
        <Label x={866} y={546} anchor="end" size={21} fill={color.warm}>friend’s chat</Label>
      </Panel>
    </>}
  </>;
}
const networkX=[160,475,800,1120];
const networkY=[388,274,388,274];
const routes=networkX.slice(0,-1).map((x,i)=>{
  const from=[x+103,networkY[i]],to=[networkX[i+1]-103,networkY[i+1]];
  const mid=(from[0]+to[0])/2;
  return [from,[mid,from[1]],[mid,to[1]],to];
});
function Network({event,p}){
  const fetch=event==='fetch';
  const index=fetch?2:event==='reframe'||event==='service'?1:event==='signal'?0:Math.min(2,Math.floor(p*3));
  const reverse=fetch&&p<.52;
  const progress=fetch?ease(p,reverse?.02:.52,reverse?.46:.94):event==='overview'?ease((p*3)%1,.03,.96):ease(p,.03,.93);
  const label=fetch?(reverse?'Photo request':'Encrypted copy'):event==='signal'?'Radio signal':event==='reframe'?'New frame':index===2?'Encrypted copy':'Encrypted upload';
  return <>
    {routes.map((points,i)=><Route key={i} points={i===index&&reverse?[...points].reverse():points} active={i===index} progress={i===index?progress:undefined} tag={i===index?label:undefined} dashed={i===0}/>)}
    {[['phone','Your phone'],['router','Home router'],['server','Service'],['phone','Friend’s phone']].map(([icon,name],i)=><Node
      key={name} x={networkX[i]} y={networkY[i]} w={206} h={132} icon={icon} label={name} active={i===index+(reverse?1:0)||(i===index+1&&progress>.83)}/>)}
    {(fetch||event==='reframe')&&<Panel x={118} y={502} w={1044} h={77}>
      <Label x={144} y={533} anchor="start" size={16} fill={color.muted}>{fetch?'Download connection':'IP packet continues toward the service'}</Label>
      <Label x={144} y={556} anchor="start" size={20}>
        {fetch?(reverse?trace.friend.ip+' → '+trace.service.ip:trace.service.ip+' → '+trace.friend.ip):trace.sender.ip+' → '+trace.service.ip}
      </Label>
      <Label x={1138} y={555} anchor="end" size={19} fill={color.warm}>
        {fetch?(reverse?'TCP 50210 → 443':'TCP 443 → 50210'):'TTL 63 · new local frame'}
      </Label>
    </Panel>}
  </>;
}
function MapScene({p}){
  return <>
    {layers.map((layer,i)=><Panel key={layer} x={115} y={124+i*68} w={430} h={53}>
      <Label x={145} y={158+i*68} size={21} anchor="start">{7-i} · {layer}</Label>
    </Panel>)}
    {['↓   Down the sender','→   Across the network','↑   Up the receiver'].map((phase,i)=><Panel key={phase} x={657} y={182+i*132} w={482} h={86} active={Math.min(2,Math.floor(p*3))===i}>
      <Label x={695} y={236+i*132} size={27} anchor="start">{phase}</Label>
    </Panel>)}
  </>;
}
function TransformScene({type,event,p}){
  const receiver=event==='rx6';
  const format=type==='format';
  const source=format?['packet','JPEG bytes']:receiver?['lock','Encrypted bytes']:['photo','Photo bytes'];
  const target=format?['photo','Pixels']:receiver?['packet','Photo bytes']:['lock','Encrypted bytes'];
  const operation=format?'JPEG decoder':receiver?'Decrypt':'Encrypt';
  const progress=ease(p,.12,.86);
  return <>
    <Route points={[[345,350],[490,350],[779,350],[934,350]]} progress={progress} active/>
    <Node x={209} y={350} w={272} h={170} icon={source[0]} label={source[1]} active={progress<.43}/>
    <Node x={635} y={350} w={286} h={150} icon={format?'packet':'lock'} label={operation} active={progress>=.33&&progress<.72}/>
    <Node x={1069} y={350} w={270} h={170} icon={target[0]} label={target[1]} active={progress>=.72} opacity={.34+.66*ease(p,.35,.78)}/>
  </>;
}
function Compare({event,p}){
  const rows=event==='retry'
    ? [['4 · Transport','Missing byte range','TCP resends bytes'],['5 · Session','Interrupted exchange','Apps agree where to resume']]
    : [['6 · Presentation','How do I read it?','Decode JPEG bytes'],['5 · Session','Where did we stop?','Resume at part 3']];
  return rows.map(([label,main,detail],i)=><Panel key={label} x={95+i*566} y={239} w={523} h={207} active={i===(p<(event==='retry'?.51:.5)?0:1)}>
    <Label x={125+i*566} y={280} anchor="start" size={19} fill={color.warm}>{label}</Label>
    <Label x={125+i*566} y={338} anchor="start" size={31} weight={760}>{main}</Label>
    <Label x={125+i*566} y={383} anchor="start" size={22} fill={color.muted}>{detail}</Label>
  </Panel>);
}
function Session({event,p}){
  const receiving=event==='rx5';
  const state=receiving?2:p<.34?0:p<.67?1:2;
  const labels=receiving?['Received bytes','Match exchange','Deliver to app']:['Part 1','Part 2','Part 3'];
  const status=receiving?'Continue the current exchange':['Checkpoint after part 2','Connection interrupted','Resume at part 3'][state];
  return <>
    <Route points={[[356,342],[513,342],[767,342],[924,342]]} progress={state===2?ease(p,receiving?.05:.68,.97):undefined} active={state!==1} dashed={state===1}/>
    {labels.map((name,i)=><Node key={name} x={226+i*414} y={342} w={258} h={153} icon={state!==1&&i===Math.min(2,state+1)?'check':'packet'} label={name} opacity={i===2&&state!==2?.48:1} active={i===(state===2?2:1)}/>)}
    <Label x={640} y={495} size={25} fill={state===1?color.red:color.warm}>{status}</Label>
    {!receiving&&p>=.86&&<Label x={640} y={536} size={17} fill={color.muted}>App checkpoint · transfer A17 · next part 3</Label>}
  </>;
}
const trace = {
  sender: {ip:'192.0.2.10', mac:'02:00:00:00:01:10', port:'49152'},
  homeIn: '02:00:00:00:01:01',
  homeOut: '02:00:00:00:02:01',
  upstream: '02:00:00:00:02:02',
  service: {ip:'203.0.113.20', port:'443'},
  friend: {ip:'198.51.100.30', port:'50210', mac:'02:00:00:00:03:30'},
  friendRouter: '02:00:00:00:03:01',
  bytes: '500 B',
};
const wrappers=['Encrypted photo bytes','TCP segment','IPv4 packet','Local frame'];
const sizes=[trace.bytes,'520 B','540 B','Link-specific'];

function FieldTable({x,y,w,title,fields,detail}){
  return <Panel x={x} y={y} w={w} h={68+fields.length*56+(detail?52:0)}>
    <Label x={x+24} y={y+36} anchor="start" size={22} weight={750}>{title}</Label>
    {fields.map(([key,value,active],i)=>{
      const top=y+53+i*56;
      return <g key={key}>
        <rect x={x+17} y={top} width={w-34} height="49" rx="7" fill={active?color.active:color.dark} stroke={active?color.orange:color.dim}/>
        <Label x={x+31} y={top+31} anchor="start" size={17} fill={color.muted}>{key}</Label>
        <text x={x+w-30} y={top+31} textAnchor="end" fontFamily="monospace" fontSize="20" fontWeight="650" fill={active?color.warm:color.text}>{value}</text>
      </g>;
    })}
    {detail&&<Label x={x+24} y={y+68+fields.length*56+22} anchor="start" size={16} fill={color.muted}>{detail}</Label>}
  </Panel>;
}

function PacketStack({event,p}){
  const receive=event.startsWith('rx');
  const reframe=event==='reframe';
  const newFrame=reframe&&p>=.67;
  const stage={tcp:1,ip:2,frame:3,reframe:p<.30?3:p<.67?2:3,service:Math.max(0,3-Math.floor(p*4.12)),rx1:3,rx2:2,rx3:1,rx4:0}[event];
  const selected={rx2:3,rx3:2,rx4:1}[event]??stage;
  const source=receive?trace.service:trace.sender;
  const target=receive?trace.friend:trace.service;
  const macSource=receive?trace.friendRouter:newFrame?trace.homeOut:trace.sender.mac;
  const macTarget=receive?trace.friend.mac:newFrame?trace.upstream:trace.homeIn;
  const subheader=[
    'One byte range · 500 bytes',
    '20 B TCP header + payload',
    '20 B IP header + TCP segment',
    receive?'Receiver · friend’s phone':newFrame?'Receiver · upstream router':'Receiver · home router'
  ];
  const fields=[
    [['Payload size',trace.bytes,true],['Byte positions','0–499',false],['Content','Encrypted photo',false]],
    [['Source port',source.port,p>=.76],['Destination port',target.port,p>=.76],['Relative sequence','0',p>=.76],['Payload',trace.bytes,false]],
    [['Source IP',source.ip,p>=.76],['Destination IP',target.ip,true],['Time to live',receive?'58':reframe&&p>=.30?'63':'64',reframe&&p>=.30],['Total length','540 B',false]],
    [['Local transmitter',macSource,false],['Local receiver',macTarget,true],['Inner destination IP',target.ip,false],
      ...(newFrame?[['Previous receiver',trace.homeIn,false]]:[])],
  ];
  const outgoingRows=selected===stage?stage:selected;
  const status=reframe?p<.30?'Incoming frame':p<.67?'Forwarding decision':'Outgoing frame':
    receive&&selected>stage?`${wrappers[selected]} removed`:event==='service'?'At the service':'Assembled on your phone';
  return <>
    <Label x={64} y={166} anchor="start" size={22} weight={750}>Packet cutaway</Label>
    <Label x={594} y={166} anchor="end" size={17} fill={color.muted}>{status}</Label>
    {Array.from({length:outgoingRows+1},(_,index)=>{
      const n=outgoingRows-index;
      const x=64+index*15,y=194+index*82,w=533-index*30;
      const removed=n>stage;
      return <Panel key={n} x={x} y={y} w={w} h={73} active={n===selected&&!removed} dashed={removed} opacity={removed?.50:1}>
        <Icon name={n===0?'lock':'packet'} x={x+16} y={y+19} size={35} accent={n===selected}/>
        <Label x={x+61} y={y+30} anchor="start" size={22} weight={750}>{wrappers[n]}</Label>
        <Label x={x+61} y={y+54} anchor="start" size={16} fill={color.muted}>{removed?'Removed on receipt':subheader[n]}</Label>
        <Label x={x+w-17} y={y+31} anchor="end" size={n===3?15:18} fill={color.warm}>{sizes[n]}</Label>
        {n>0&&<path d={`M ${x+25} ${y+74} v8 h9`} fill="none" stroke={color.link} strokeWidth="2"/>}
      </Panel>;
    })}
    <FieldTable x={648} y={142} w={565} title={wrappers[selected]} fields={fields[selected]} detail={
      selected===3?'Selected link fields':selected===2?'Example IPv4 packet · no options or NAT':
      selected===1?receive?'Separate download connection':'Example TCP segment · no options':'Still encrypted at the service'
    }/>
    {reframe&&<Label x={64} y={582} anchor="start" size={21} fill={color.warm}>{p<.30?'Remove the incoming frame':p<.67?'Read destination IP · decrement TTL':'Use next-hop addresses on the new frame'}</Label>}
    {event==='service'&&stage===0&&<Label x={64} y={582} anchor="start" size={21} fill={color.warm}>The photo stays encrypted</Label>}
  </>;
}
const ranges=['0–499','500–999','1000–1499'];
function Reliability({event,p}){
  const retry=event==='retry';
  const step=retry?(p<.40?1:3):Math.min(3,Math.floor(p*4));
  const reverse=step===3;
  const visible=retry?[true,p>=.40,true]:[p>.22,false,p>.72];
  const progress=retry?reverse?ease(p,.40,.97):ease(p,0,.40):ease((p*4)%1,.02,.95);
  const lost=!retry&&step===1;
  const route=reverse?[[840,337],[440,337]]:[[440,337],[840,337]];
  const actual=lost?[route[0],[640,337]]:route;
  return <>
    <Route points={actual} active progress={progress} missing={lost} tag={reverse?retry?'ACK 1500':'ACK 500':retry?'Resend '+ranges[step]:ranges[step]}/>
    {[['Sender',56],['Receiver',840]].map(([label,x],side)=><Panel key={label} x={x} y={232} w={384} h={205}>
      <Label x={x+24} y={279} anchor="start" size={27} weight={750}>{label}</Label>
      {ranges.map((range,i)=><Panel key={range} x={x+13+i*122} y={330} w={113} h={51} active={side===0?i===step:visible[i]} dashed={side===1&&!visible[i]} opacity={side===1&&!visible[i]?.49:1}>
        <Label x={x+69+i*122} y={362} size={16}>{range}</Label>
      </Panel>)}
    </Panel>)}
    <Label x={1012} y={485} size={22} fill={color.warm}>{retry&&p>=.40?'Next expected byte: 1500':visible[0]?'Next expected byte: 500':'Waiting for first bytes'}</Label>
    {lost&&progress>.86&&<Label x={637} y={386} size={20} fill={color.red}>Lost in transit</Label>}
  </>;
}
function Physical({type,event,p}){
  const receiver=event==='rx1';
  if(type==='media'){
    const media=[['Copper','Electrical signal','M0 34h36V8h40v26h42V8h40v26h43'],['Fiber','Light pulses','M0 34h22V6h22v28h45V6h22v28h45V6h22v28h23'],['Wi-Fi','Radio signal','M0 24q16-26 32 0t32 0t32 0t32 0t32 0t32 0']];
    return media.map(([name,detail,signal],i)=><Panel key={name} x={78+i*389} y={223} w={346} h={243} active={i===Math.min(2,Math.floor(p*3))}>
      <Label x={251+i*389} y={276} size={30} weight={750}>{name}</Label>
      <path d={signal} transform={`translate(${149+i*389} 325)`} fill="none" stroke={color.orange} strokeWidth="4"/>
      <Label x={251+i*389} y={417} size={22} fill={color.muted}>{detail}</Label>
    </Panel>);
  }
  const bits=[1,0,1,1,0,0,1,0];
  const d=bits.reduce((wave,bit)=>wave+`V${bit?330:372}h70`,'M360 372');
  return <>
    <Route points={[[296,402],[986,402]]} progress={ease(p,.13,.90)} active dashed/>
    <Node x={173} y={350} w={246} icon={receiver?'router':'phone'} label={receiver?'Local router':'Your phone'}/>
    <Node x={1109} y={350} w={246} icon={receiver?'phone':'router'} label={receiver?'Friend’s phone':'Home router'}/>
    <Panel x={330} y={254} w={620} h={137}>
      {bits.map((bit,i)=><Label key={i} x={395+i*70} y={300} size={21} fill={color.muted}>{bit}</Label>)}
      <path d={d} pathLength="1" strokeDasharray="1" strokeDashoffset={1-ease(p,.07,.80)} fill="none" stroke={color.orange} strokeWidth="5" strokeLinejoin="round"/>
    </Panel>
    <Label x={640} y={478} size={21} fill={color.warm}>Example byte · 0xB2 → 10110010</Label>
    <Label x={640} y={515} size={17} fill={color.muted}>Symbolic encoding view</Label>
  </>;
}
function Recap({p}){
  return <>
    <Route points={[[349,347],[506,347],[774,347],[931,347]]} progress={ease(p,.11,.89)} active/>
    {[['packet','Wrap','Sending phone'],['router','Forward','One hop at a time'],['photo','Unwrap','Receiving phone']].map(([icon,label,detail],i)=>
      <Node key={label} x={217+i*423} y={347} w={264} h={169} icon={icon} label={label} detail={detail} active={i===Math.min(2,Math.floor(p*3))}/>)}
  </>;
}

export function OsiDiagram({shot,cue,p}){
  const event=cue.id;
  const variant=shot.variant;
  let view;
  switch(variant){
    case 'desk': case 'tap': case 'chat': case 'arrive': view=<PhoneExchange event={event} variant={variant} p={p}/>;break;
    case 'road': view=<Network event={event} p={p}/>;break;
    case 'map': view=<MapScene p={p}/>;break;
    case 'format': case 'encrypt': view=<TransformScene type={variant} event={event} p={p}/>;break;
    case 'roles': case 'retryContrast': view=<Compare event={event} p={p}/>;break;
    case 'session': view=<Session event={event} p={p}/>;break;
    case 'pack': view=<PacketStack event={event} p={p}/>;break;
    case 'reliability': view=<Reliability event={event} p={p}/>;break;
    case 'media': case 'signal': view=<Physical type={variant} event={event} p={p}/>;break;
    case 'recap': view=<Recap p={p}/>;break;
    default: throw new Error(`Unknown OSI shot: ${variant}`);
  }
  return <svg width="1280" height="720" viewBox="0 0 1280 720" style={{position:'absolute',inset:0}}>
    {view}
  </svg>;
}
