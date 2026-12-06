import {createHash} from 'node:crypto';
import profile from '../release-profile.json' with {type:'json'};
import {readFileSync, existsSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {moods,sceneTypes} from '../src/standard.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const id=/^[a-z][a-z0-9-]*$/;
const isText=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const within=(value,a,b)=>Number.isFinite(value)&&value>=a&&value<=b;
const osiShots=new Set(['desk','tap','chat','road','map','format','encrypt','session','roles','pack','media','signal','reliability','retryContrast','arrive','recap']);
const storyRoles=['hook','map','explain','payoff','recap'];

function validateReleaseAssets(){
  for(const [asset,expected] of Object.entries(profile.assetSha256)){
    const file=resolve(root,'public',asset);
    if(!existsSync(file)||createHash('sha256').update(readFileSync(file)).digest('hex')!==expected){
      throw new Error(`Restore the approved release asset: ${asset}`);
    }
  }
}

export function validate(lesson){
  function need(condition,detail){if(!condition)throw new Error(detail);}
  need(lesson?.version===1&&id.test(lesson.id??''),'Set version to 1 and give this lesson a lowercase ID.');
  const allowedFields=['version','id','title','openingTitle','question','takeaway','sources','steps','chapters','effects'];
  const extra=Object.keys(lesson).find(field=>!allowedFields.includes(field));
  need(!extra,`Unsupported lesson field: ${extra}. The release template is shared.`);
  need(isText(lesson.title,80)&&isText(lesson.question,110)&&isText(lesson.takeaway,180),'Write a short title, a learner question, and a takeaway.');
  need(lesson.openingTitle===undefined||isText(lesson.openingTitle,80),'Use a short opening title.');
  need(Array.isArray(lesson.sources)&&lesson.sources.length>0,'List at least one source for the technical claims.');
  for(const s of lesson.sources){
    need(isText(s.title,150)&&typeof s.url==='string'&&/^https:\/\//.test(s.url),'Each source needs a title and an HTTPS URL.');
  }
  need(Array.isArray(lesson.steps)&&within(lesson.steps.length,2,9),'Use between 2 and 9 labeled steps.');
  const steps=new Set();
  for(const step of lesson.steps){
    need(id.test(step.id??'')&&!steps.has(step.id)&&isText(step.name,23),'Each step needs a unique ID and a compact navigation label.');
    steps.add(step.id);
  }
  need(Array.isArray(lesson.chapters)&&lesson.chapters.length>0,'Add chapters and narration cues.');
  const covered=new Set(),cueIds=new Set(),visuals=new Set();
  let order=-1;
  for(const chapter of lesson.chapters){
    const index=storyRoles.indexOf(chapter.role);
    need(index>=0&&(index===order||index===order+1),'Chapters must follow hook, map, explain, payoff, recap.');
    order=index;
    need(isText(chapter.title,95)&&Array.isArray(chapter.cues)&&chapter.cues.length>0,'Every chapter needs a title and at least one cue.');
    for(const c of chapter.cues){
      need(id.test(c.id??'')&&!cueIds.has(c.id),`Use a unique lowercase cue ID: ${c.id}`);
      cueIds.add(c.id);
      need(c.step===null||steps.has(c.step),`${c.id}: unknown step.`);
      need(chapter.role!=='explain'||c.step!==null,`${c.id}: explainer cues must highlight a step.`);
      if(chapter.role==='explain')covered.add(c.step);
      need(isText(c.stage,32)&&isText(c.action,60)&&isText(c.result,103),`${c.id}: add a short stage, action, and result.`);
      need(Array.isArray(c.beats)&&within(c.beats.length,1,12)&&c.beats[0].at===0,`${c.id}: add spoken beats starting at zero.`);
      const beatPositions=new Set();
      let previous=-1;
      for(const beat of c.beats){
        need(within(beat.at,0,.98)&&beat.at>previous&&isText(beat.narration,380),`${c.id}: order beats by visual progress and give each one a spoken line.`);
        need(beat.spoken===undefined||isText(beat.spoken,420),`${c.id}: pronunciation text is invalid.`);
        const soundsLikeDirections=/\b(?:keep an eye on|look at (?:the|your) (?:left|right|bottom|top)|as you can see (?:here|on screen))\b/i;
        const soundsLikeHeading=/^(?:(?:layer|step)\s+)?(?:[1-9]|one|two|three|four|five|six|seven|eight|nine)\s*[,.:·—-]|^layer\s+[\w-]+\s+[-:—]/i;
        need(![beat.narration,beat.spoken??beat.narration].some(line=>soundsLikeDirections.test(line)||soundsLikeHeading.test(line.trim())),`${c.id}: explain in complete spoken thoughts and skip screen directions or numbered headings.`);
        beatPositions.add(beat.at);
        previous=beat.at;
      }
      let at=-1;
      if(c.focus){
        need(Array.isArray(c.focus)&&c.focus.length>0&&c.focus[0].at===0,`${c.id}: focus must start at zero.`);
        for(const f of c.focus){
          need(within(f.at,0,.98)&&f.at>at&&steps.has(f.step)&&beatPositions.has(f.at),`${c.id}: focus changes must match a spoken beat.`);
          at=f.at;
        }
      }
      need(Array.isArray(c.shots)&&within(c.shots.length,1,5)&&c.shots[0].at===0,`${c.id}: add 1–5 shots starting at zero.`);
      at=-1;
      for(const shot of c.shots){
        need(sceneTypes.includes(shot.type)&&Object.hasOwn(moods,shot.mood)&&['wide','close','fixed'].includes(shot.camera),`${c.id}: choose a supported shot, mood, and camera.`);
        need(within(shot.at,0,.95)&&shot.at>at&&beatPositions.has(shot.at),`${c.id}: every shot cut must match a spoken beat in increasing order.`);
        at=shot.at;
        const target=shot.focusTarget;
        need(target===undefined||(target&&within(target.x,0,100)&&within(target.y,0,100)),`${c.id}: a focus target needs x and y coordinates as percentages.`);
        need(shot.title===undefined||isText(shot.title,65),`${c.id}: shorten the shot title.`);
        if(shot.type==='osi')need(lesson.id==='osi-one-photo'&&osiShots.has(shot.variant),`${c.id}: use a reusable scene for a new lesson.`);
        if(shot.type==='hero'){
          need(isText(shot.subject,80)||isText(shot.asset,160),`${c.id}: name or illustrate the object in the hero shot.`);
          if(shot.asset){
            const publicRoot=resolve(root,'public');
            const assetPath=resolve(publicRoot,shot.asset);
            need(assetPath.startsWith(publicRoot+sep)&&existsSync(assetPath),`${c.id}: asset must be inside public/.`);
          }
        }
        if(shot.type==='state'){
          need(Array.isArray(shot.cells)&&within(shot.cells.length,2,12)&&shot.cells.every(v=>isText(v,16)||Number.isFinite(v)),`${c.id}: show 2–12 short state values.`);
          for(const list of [shot.active??[],shot.removed??[]])need(Array.isArray(list)&&list.every(i=>Number.isInteger(i)&&within(i,0,shot.cells.length-1)),`${c.id}: a state index is outside the values.`);
        }
        if(shot.type==='path'){
          need(isText(shot.payload,20)&&Array.isArray(shot.nodes)&&within(shot.nodes.length,2,6),`${c.id}: a path needs a payload and 2–6 devices.`);
          for(const [i,n] of shot.nodes.entries()){
            need(isText(n.label,18)&&within(n.x,150,1130)&&within(n.y,226,390),`${c.id}: place each labeled device inside the scene.`);
            need(!i||n.x!==shot.nodes[i-1].x||n.y!==shot.nodes[i-1].y,`${c.id}: path positions must be distinct.`);
          }
        }
        if(shot.type==='stack')need(Array.isArray(shot.items)&&within(shot.items.length,2,5)&&shot.items.every(t=>isText(t,70)),`${c.id}: a stack needs 2–5 labeled layers.`);
        if(['compare','recap'].includes(shot.type)){
          need(Array.isArray(shot.cards)&&within(shot.cards.length,2,3)&&shot.cards.every(b=>isText(b.title,33)&&isText(b.detail,92)),`${c.id}: add two or three compact comparison cards.`);
        }
        visuals.add(shot.type==='osi'?shot.variant:shot.type);
      }
    }
  }
  need(order===storyRoles.length-1&&storyRoles.every(role=>lesson.chapters.some(c=>c.role===role)),'The whole lesson needs a hook, map, explanation, payoff, and recap.');
  need(covered.size===steps.size,'Every step needs an explanation cue.');
  need(visuals.size>=3,'Use at least three visually different scenes across the lesson.');
  need(lesson.effects===undefined||Array.isArray(lesson.effects),'List optional sound effects in an array.');
  const effectPositions=new Set();
  for(const e of lesson.effects??[]){
    const position=`${e.cue}:${e.at}`;
    need(cueIds.has(e.cue)&&within(e.at,0,.98)&&['tap','signal','loss','sweep','chime'].includes(e.kind)&&
      within(e.gain,.015,.09)&&within(e.pan,-.4,.4)&&Number.isInteger(e.note)&&within(e.note,-12,12)&&!effectPositions.has(position),
      `Invalid or overlapping effect at ${position}. Use a real cue, one effect per position, and restrained gain and pan.`);
    effectPositions.add(position);
  }
  return {id:lesson.id,cues:cueIds.size,steps:steps.size,sceneKinds:visuals.size};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    validateReleaseAssets();
    console.log(JSON.stringify(validate(JSON.parse(readFileSync(process.argv[2],'utf8')))));
  }
  catch(error){console.error(error.message);process.exitCode=1;}
}
