import {KokoroTTS} from 'kokoro-js';
import {AutoTokenizer,StyleTextToSpeech2Model,env} from '@huggingface/transformers';
import {basename, dirname, resolve, sep} from 'node:path';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {theme} from '../src/standard.mjs';
import {validate} from '../bin/validate.mjs';

const lesson=JSON.parse(readFileSync(process.argv[2],'utf8'));
validate(lesson);
const work=resolve(process.argv[3]);
const directory=resolve(work,'voice');
const modelPath=resolve(process.env.CONCEPTLAB_KOKORO_MODEL??'voice/models/kokoro');
mkdirSync(directory,{recursive:true});
const manifest=resolve(directory,'manifest.json');
const previous=existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):{};
const clips={};
let model;
for(const chapter of lesson.chapters){
  for(const cue of chapter.cues){
    for(const [index,beat] of cue.beats.entries()){
      const key=`${cue.id}-b${index+1}`;
      const line=beat.spoken??beat.narration;
      const hash=createHash('sha256').update(JSON.stringify([theme.voice,theme.speed,line])).digest('hex');
      const file=resolve(directory,key+'.wav');
      if(!existsSync(file)||previous[key]!==hash){
        if(!model){
          env.allowRemoteModels=false;
          env.localModelPath=dirname(modelPath)+sep;
          const name=basename(modelPath);
          const [speech,tokenizer]=await Promise.all([
            StyleTextToSpeech2Model.from_pretrained(name,{device:'cpu',dtype:'q8',session_options:{intraOpNumThreads:4}}),
            AutoTokenizer.from_pretrained(name),
          ]);
          model=new KokoroTTS(speech,tokenizer);
        }
        const audio=await model.generate(line,{voice:theme.voice,speed:theme.speed});
        const part=file+'.temp.wav';
        await audio.save(part);
        renameSync(part,file);
        console.log('Recorded',key);
      }
      clips[key]=hash;
    }
  }
}
writeFileSync(manifest,JSON.stringify(clips,null,2)+'\n');
