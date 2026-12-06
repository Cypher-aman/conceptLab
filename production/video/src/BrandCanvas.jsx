import React from 'react';
import {AbsoluteFill,Img,staticFile} from 'remotion';
import {theme} from './standard.mjs';

const background=staticFile('stackunfold/ink-blueprint.png');
const font=staticFile('stackunfold/dm-sans.woff2');

export function BrandCanvas({children}){
  return <AbsoluteFill style={{background:'#1b242b',color:theme.ink,fontFamily:'DM Sans, Arial, sans-serif',overflow:'hidden'}}>
    <style>{`@font-face{font-family:"DM Sans";src:url("${font}") format("woff2");font-weight:400 800;font-display:block}`}</style>
    <Img src={background} style={{position:'absolute',inset:0,width:theme.width,height:theme.height,objectFit:'cover'}}/>
    {children}
  </AbsoluteFill>;
}
