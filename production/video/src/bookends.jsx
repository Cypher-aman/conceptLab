import React from 'react';
import {Img,staticFile,useCurrentFrame} from 'remotion';
import {ease,theme} from './standard.mjs';
import {BrandCanvas} from './BrandCanvas.jsx';

const orange='#ec8b58';
const soft='#bac4cc';
const cream=theme.surfaceText;
const domino=staticFile('stackunfold/domino.svg');

function Lockup({alpha,centered=false,size=25}){
  return <div style={{opacity:alpha,display:'flex',alignItems:'center',justifyContent:centered?'center':'flex-start',gap:10,fontSize:size,fontWeight:740,letterSpacing:'-.045em',color:cream}}>
    <Img src={domino} style={{width:size*1.36,height:size}}/>
    <span>Stack<span style={{color:orange}}>U</span>nfold</span>
  </div>;
}

const circuitNodes=[129,228,327];
function SystemCutaway({frame,closing}){
  const opened=closing?1-ease(frame,16,37):ease(frame,6,25);
  const opacity=closing?1-ease(frame,26,44):1;
  const travel=ease(frame,closing?0:4,closing?29:43);
  const pulse=18+422*travel;
  return <svg width="486" height="385" viewBox="0 0 456 360" style={{position:'absolute',right:72,top:165,opacity}}>
    <path d="M18 220h422" stroke="#52626d" strokeWidth="2" strokeDasharray="5 7"/>
    <circle cx="18" cy="220" r="5" fill="#53636e"/>
    <circle cx="440" cy="220" r="5" fill={travel>.96?orange:'#53636e'}/>
    <rect x="84" y="143" width="295" height="154" rx="15" fill="#202b33" stroke="#70828d" strokeWidth="2"/>
    <g opacity={opened}>
      <path d="M84 220h295" stroke="#6f5446" strokeWidth="2.5"/>
      {circuitNodes.map((x,i)=>{
        const active=Math.abs(x-pulse)<35;
        const glyph=['M-11-8h22v16h-22zM-6 0h12','M-9 7V-7h18v14m-12-7h6','m-10 0 7 7 13-14'][i];
        return <g key={x}>
          <rect x={x-26} y="193" width="52" height="54" rx="9" fill={active?'#3d2c23':'#24333c'} stroke={active?orange:'#7a8d98'} strokeWidth="1.6"/>
          <path d={glyph} transform={`translate(${x} 220)`} fill="none" stroke={active?orange:'#c4cfd6'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        </g>;
      })}
    </g>
    <path d={`M18 220H${pulse}`} stroke={orange} strokeWidth="2.6" opacity=".7"/>
    <circle cx={pulse} cy="220" r="6.5" fill="#ffd0aa" stroke={orange} strokeWidth="2.5"/>
    <g transform={`translate(0 ${-104*opened})`} opacity={1-opened*.32}>
      <path d="M92 148h280l19 19H73Z" fill="#34444f" stroke="#70828d" strokeWidth="1.5"/>
      <rect x="73" y="167" width="318" height="101" rx="9" fill="#293841" stroke="#70828d" strokeWidth="2"/>
      <path d="M91 187h283" stroke="#566b78" strokeWidth="1.5"/>
      <path d="M204 224h57M215 234h35" stroke="#748893" strokeWidth="2" strokeLinecap="round"/>
      <path d="M92 248h32" stroke="#a6745c" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="366" cy="247" r="3.5" fill={orange}/>
    </g>
    <path d="M84 306v12h295v-12" fill="none" stroke="#53636e" strokeWidth="1.3" opacity={opened}/>
  </svg>;
}

function UnderTheHood({f,closing,title}){
  return <>
    <SystemCutaway frame={f} closing={closing}/>
    {closing
      ? <div style={{position:'absolute',top:285,left:0,right:0,textAlign:'center'}}>
          <Lockup centered alpha={ease(f,25,43)} size={63}/>
          <div style={{opacity:ease(f,33,51),fontSize:25,fontWeight:540,color:soft,marginTop:18}}>
            See what happens under the hood.
          </div>
        </div>
      : <div style={{position:'absolute',top:152,left:96,width:615}}>
          <Lockup alpha={ease(f,0,9)} size={29}/>
          <div style={{position:'absolute',top:130,opacity:ease(f,9,22),fontSize:title.length>35?67:82,fontWeight:760,letterSpacing:'-.055em',lineHeight:1.02,color:cream,textWrap:'balance'}}>
            {title}
          </div>
        </div>}
  </>;
}

export function Bookend({closing=false,title='The OSI Model'}){
  const f=useCurrentFrame();
  return <BrandCanvas>
    <UnderTheHood f={f} title={title} closing={closing}/>
  </BrandCanvas>;
}
