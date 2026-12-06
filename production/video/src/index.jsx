import React from 'react';
import {AbsoluteFill,Composition,Img,Sequence,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {theme,clamp,ease} from './standard.mjs';
import {defaultScenes} from './scenes.jsx';
import {OsiDiagram} from './osi-diagram.jsx';
import {Bookend} from './bookends.jsx';
import {BrandCanvas} from './BrandCanvas.jsx';
import profile from '../release-profile.json';

const {width,height,fps}=theme;
const renderers={...defaultScenes,osi:OsiDiagram};

function FixedOverlay({lesson,cue,shot,progress:progressValue}){
  const title=shot.title??(shot.type==='osi'?lesson.title:cue.action);
  const focus=cue.focus?.findLast(f=>f.at<=progressValue)?.step??cue.step;
  const gap=13;
  const railWidth=width-108;
  const track=(railWidth-gap*(lesson.steps.length-1))/lesson.steps.length;
  return <>
    <div data-anchor="title" style={{position:'absolute',left:54,top:33,maxWidth:965,fontSize:32,fontWeight:740,lineHeight:1.1,color:theme.surfaceText}}>{title}</div>
    <div data-anchor="brand" style={{position:'absolute',right:54,top:38,display:'flex',alignItems:'center',gap:7,color:'#a3abb1',fontSize:17,fontWeight:680}}>
      <Img src={staticFile('stackunfold/domino-outline.svg')} style={{width:36,height:27}}/>
      {theme.brand}
    </div>
    {lesson.steps.map(({id,name},i)=>{
      const active=id===focus;
      return <div key={id} style={{position:'absolute',left:54+i*(track+gap),top:650,width:track,boxSizing:'border-box',
        borderTop:`3px solid ${active?'#ec8b58':'#515b62'}`,paddingTop:10,color:active?theme.surfaceText:'#bdc4cc',
        fontSize:lesson.steps.length>7?14:17,fontWeight:active?740:580,lineHeight:1.1}}>{name}</div>;
    })}
  </>;
}

function Film({lesson,timeline}){
  const frame=useCurrentFrame();
  const timed=timeline.cues.find(c=>frame>=c.start&&frame<c.start+c.frames)??timeline.cues.at(-1);
  const cue=lesson.chapters[timed.chapter].cues[timed.cue];
  const marks=timed.beats;
  const beatIndex=marks.findLastIndex(mark=>mark.frame<=frame);
  const beat=marks[beatIndex];
  const next=marks[beatIndex+1]??{frame:timed.start+timed.frames,at:1};
  const progress=beat.at+(next.at-beat.at)*clamp((frame-beat.frame)/(next.frame-beat.frame));
  const index=cue.shots.findLastIndex(s=>s.at<=progress);
  const shot=cue.shots[index];
  const end=cue.shots[index+1]?.at??1;
  const p=clamp((progress-shot.at)/(end-shot.at));
  const rise=ease(frame-marks.find(mark=>mark.at===shot.at).frame,0,6);
  const focus=shot.focusTarget;
  const scale=focus?1+(.16*ease(p,.06,.34)):1;
  const Scene=renderers[shot.type];
  return <BrandCanvas>
    <AbsoluteFill data-layer="camera" style={{opacity:.65+.35*rise,transform:focus?`scale(${scale})`:undefined,transformOrigin:focus?`${focus.x}% ${focus.y}%`:undefined}}>
      <Scene lesson={lesson} cue={cue} shot={shot} p={p} progress={progress}/>
    </AbsoluteFill>
    <FixedOverlay lesson={lesson} cue={cue} shot={shot} progress={progress}/>
  </BrandCanvas>;
}

const {openingFrames:introFrames,closingFrames}=profile;

function LectureRelease({lesson,timeline,openingTitle}){
  return <>
    <Sequence durationInFrames={introFrames} name="Opening">
      <Bookend title={openingTitle??lesson.title}/>
    </Sequence>
    <Sequence from={introFrames} durationInFrames={timeline.frames} name="Lesson">
      <Film lesson={lesson} timeline={timeline}/>
    </Sequence>
    <Sequence from={introFrames+timeline.frames} durationInFrames={closingFrames} name="Closing">
      <Bookend closing/>
    </Sequence>
  </>;
}
function Root(){
  const placeholder={id:'preview',question:'Load a lesson with --props',steps:[{id:'s1',name:'Step one'},{id:'s2',name:'Step two'}],chapters:[{cues:[{step:'s1',stage:'Preview',action:'StackUnfold Video Framework',result:'Build a lesson with bin/build.sh.',shots:[{at:0,type:'map',mood:'desk',camera:'fixed'}]}]}]};
  const defaultProps={lesson:placeholder,timeline:{frames:1,cues:[{start:0,frames:1,chapter:0,cue:0,beats:[{frame:0,at:0}]}]}};
  return <>
    <Composition id="LessonBody" component={Film} defaultProps={defaultProps} calculateMetadata={({props})=>({durationInFrames:props.timeline.frames})} width={width} height={height} fps={fps} durationInFrames={1}/>
    <Composition id="LectureRelease" component={LectureRelease} defaultProps={defaultProps} calculateMetadata={({props})=>({durationInFrames:introFrames+props.timeline.frames+closingFrames})} width={width} height={height} fps={fps} durationInFrames={introFrames+1+closingFrames}/>
    <Composition id="LectureOpening" component={Bookend} defaultProps={{title:'The OSI Model'}} width={width} height={height} fps={fps} durationInFrames={introFrames}/>
    <Composition id="LectureClosing" component={Bookend} defaultProps={{title:'The OSI Model',closing:true}} width={width} height={height} fps={fps} durationInFrames={closingFrames}/>
  </>;
}
registerRoot(Root);
