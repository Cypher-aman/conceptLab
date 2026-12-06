import React from 'react';
import {Img,staticFile} from 'remotion';
import {theme, ease} from './standard.mjs';
import {positionOnPath} from './motion.mjs';

const {width,height,cream,ink,orange,shadow}=theme;
export function Paper({x,y,w,h,angle=0,fill=cream,children,style={}}){
  return <div style={{position:'absolute',left:x,top:y,width:w,height:h,boxSizing:'border-box',background:fill,
    transform:`rotate(${angle}deg)`,boxShadow:shadow,borderRadius:5,...style}}>{children}</div>;
}
const centered={display:'grid',placeItems:'center',textAlign:'center'};
function CueCard({children,x,y,w,h,angle=0,fill=cream,style={}}){
  return <Paper x={x} y={y} w={w} h={h} fill={fill} angle={angle} style={{padding:'18px 21px',...style}}>{children}</Paper>;
}
export function Hero({shot,cue,p}){
  const art=shot.asset;
  return <>
    {art?<Img src={staticFile(art)} style={{position:'absolute',left:123,top:196,width:452,height:365,objectFit:'contain',filter:'drop-shadow(5px 9px 7px #4b302440)'}}/>:
      <CueCard x={132} y={237} w={400} h={258} angle={-5} fill="#efc29b" style={{...centered,fontSize:44,fontWeight:850}}>{shot.subject}</CueCard>}
    <CueCard x={640} y={252} w={480} h={208} angle={3} style={{opacity:.30+.70*ease(p,.17,.55)}}>
      <div style={{fontSize:31,fontWeight:850}}>{cue.action}</div>
      <div style={{fontSize:24,lineHeight:1.24,marginTop:20,color:theme.line}}>{cue.result}</div>
    </CueCard>
  </>;
}
export function MapScene({shot,lesson,p}){
  return <>
    {lesson.steps.map(({id,name},i)=><Paper key={id} x={88+i*3} y={169+i*(435/lesson.steps.length)} w={411} h={(435/lesson.steps.length)-8}
      fill={i===Math.min(lesson.steps.length-1,Math.floor(p*lesson.steps.length))?'#efb68d':cream} style={{padding:'6px 16px',display:'flex',alignItems:'center',fontWeight:850,fontSize:20}}>{name}</Paper>)}
    <CueCard x={627} y={270} w={514} h={203} angle={3} fill="#efc3a0" style={{...centered,fontSize:34,fontWeight:850}}>{shot.subject||lesson.question}</CueCard>
  </>;
}
export function State({shot,cue,p}){
  const {cells,active=[],removed=[],target}=shot;
  const slides=active.length||removed.length;
  const cardWidth=Math.min(140,Math.floor(1004/cells.length));
  const left=(width-cells.length*(cardWidth+10))/2;
  return <>
    {cells.map((value,i)=>{
      const removing=removed.includes(i),selected=active.includes(i);
      const faded=removing?1-.60*ease(p,.32,.74):1;
      return <Paper key={i} x={left+i*(cardWidth+10)} y={292-(selected?16*ease(p,.11,.41):0)} w={cardWidth} h={108}
        angle={selected?2:-1.5} fill={selected?'#efae7b':cream} style={{...centered,fontWeight:900,fontSize:36,opacity:faded,border:removing?'2px dashed '+orange:undefined}}>{value}</Paper>;
    })}
    {target&&<Paper x={496} y={198} w={288} h={52} angle={-2} fill="#e9d2d5" style={{...centered,fontWeight:850,fontSize:21}}>{target}</Paper>}
    <Result cue={cue} p={slides?p:1}/>
  </>;
}
function Result({cue,p=1}){
  return <CueCard x={209} y={480} w={862} h={86} angle={.5} style={{opacity:.68+.32*ease(p,.20,.72),borderLeft:'5px solid '+orange}}>
    <div style={{fontSize:23,fontWeight:850}}>{cue.action}</div><div style={{fontSize:19,color:theme.line,marginTop:4}}>{cue.result}</div>
  </CueCard>;
}
export function Path({shot,cue,p}){
  const points=shot.nodes.map(({x,y})=>[x,y]);
  const travel=ease(p,.10,.86);
  const [x,y]=positionOnPath(shot.reverse?[...points].reverse():points,travel);
  return <>
    <svg width={width} height={height} style={{position:'absolute',inset:0}}>
      <polyline points={points.map(v=>v.join(',')).join(' ')} fill="none" stroke={theme.route} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      {travel>0&&travel<1&&<g transform={`translate(${x} ${y})`}>
        <circle r="12" fill={orange} stroke={cream} strokeWidth="3"/>
        <path d="M0-12v-14" stroke={orange} strokeWidth="2"/>
        <rect x="-87" y="-55" width="174" height="29" rx="5" fill={cream} stroke={orange}/>
        <text y="-36" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="750" fill={ink}>{shot.payload}</text>
      </g>}
    </svg>
    {shot.nodes.map(({label,x,y})=><Paper key={label} x={x-66} y={y+31} w={132} h={62} style={{...centered,padding:4,fontSize:17,fontWeight:850}}>{label}</Paper>)}
    <Result cue={cue} p={p}/>
  </>;
}
export function Stack({shot,cue,p}){
  const {items,reverse=false}=shot;
  const count=Math.max(1,reverse?items.length-Math.floor(ease(p,.08,.88)*items.length):1+Math.floor(ease(p,.08,.88)*(items.length-1)));
  const tones=['#fff2d9','#e7cfdb','#efd4a5','#eab58e','#f0c0a8'];
  return <>
    {items.slice(0,count).reverse().map((item,i)=>{
      const logical=count-1-i,row=items.length-1-logical;
      return <Paper key={item} x={182+row*33} y={184+row*55} w={916-row*66} h={72+logical*55}
        fill={tones[logical]} style={{padding:'12px 18px',fontSize:23,fontWeight:850,zIndex:i,borderLeft:'6px solid '+(logical===count-1?orange:'#ab82655e')}}>{item}</Paper>;
    })}
    <Result cue={cue}/>
  </>;
}
export function Compare({shot,p}){
  const cards=shot.cards;
  const gap=19,w=(1040-(cards.length-1)*gap)/cards.length;
  return cards.map(({title,detail},i)=><CueCard key={title} x={120+i*(w+gap)} y={250+i%2*17} w={w} h={216} angle={i%2?3:-3}
    fill={i%2?'#e9d0d8':'#efc39e'} style={{opacity:.48+.52*ease(p,i*.15,i*.15+.24)}}>
    <div style={{fontSize:29,fontWeight:850}}>{title}</div><div style={{fontSize:22,marginTop:16,lineHeight:1.18}}>{detail}</div>
  </CueCard>);
}
export const defaultScenes={map:MapScene,hero:Hero,state:State,path:Path,stack:Stack,compare:Compare,recap:Compare};
