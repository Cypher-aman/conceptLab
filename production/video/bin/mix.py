import argparse
import json
import math
from pathlib import Path
import re
import wave

import numpy as np

parser = argparse.ArgumentParser(description='Mix the approved bookend sounds and lesson effects.')
parser.add_argument('work', type=Path)
root = parser.parse_args().work
lesson_dir = root
plan = json.loads((root / 'render.json').read_text())
timeline = plan['timeline']
by_id = {
    plan['lesson']['chapters'][entry['chapter']]['cues'][entry['cue']]['id']: entry
    for entry in timeline['cues']
}

profile = json.loads(Path(__file__).resolve().parents[1].joinpath("release-profile.json").read_text())
rate, fps = 48000, profile["fps"]
opening, closing = profile["openingFrames"], profile["closingFrames"]
samples_per_frame = rate // fps
body_frames = timeline['frames']
total_frames = opening + body_frames + closing
end_card = opening + body_frames
with wave.open(str(lesson_dir / 'narration.wav')) as track:
    assert track.getframerate() == rate and track.getnchannels() == 1 and track.getsampwidth() == 2
    voice = np.frombuffer(track.readframes(track.getnframes()), dtype='<i2').astype(np.float32) / 32768
    assert len(voice) == body_frames * samples_per_frame

start = opening * samples_per_frame
mix = np.zeros((total_frames * samples_per_frame, 2), dtype=np.float32)
mix[start:start+len(voice)] = voice[:, None]

def scene_frame(cue_id, progress):
    cue = by_id[cue_id]
    anchors = [*cue['beats'], {'frame':cue['start']+cue['frames'],'at':1}]
    for a,b in zip(anchors,anchors[1:]):
        if a['at'] <= progress <= b['at']:
            return opening + round(a['frame'] + (b['frame'] - a['frame']) * (progress - a['at']) / (b['at'] - a['at']))
    raise ValueError(f'Unknown progress {progress} for {cue_id}')

def sound(frame, kind, gain, pan=0, note=0):
    length = {'tap':.135,'signal':.22,'loss':.24,'sweep':.34,'chime':.43}[kind]
    t = np.arange(round(length*rate), dtype=np.float64)/rate
    octave = 2**(note/12)
    seed = frame + len(kind)*100000
    generator = np.random.default_rng(seed)
    noise = generator.normal(0,.43,len(t))
    noise = np.convolve(noise,np.hanning(13)/6,mode='same')
    if kind == 'tap':
        tone = (np.sin(2*np.pi*390*t)*.58+np.sin(2*np.pi*1170*t)*.19+noise*.55)*np.exp(-t*42)
    elif kind == 'signal':
        tone = (np.sin(2*np.pi*octave*(580*t+430*t*t))*.68+np.sin(2*np.pi*octave*1150*t)*.16)*np.exp(-t*15)
    elif kind == 'loss':
        tone = (.75*np.sin(2*np.pi*(255*t-260*t*t))+noise*.25)*np.exp(-t*14)
    elif kind == 'sweep':
        tone = (np.sin(2*np.pi*(130*t+410*t*t))*.36+noise*1.4)*np.sin(np.pi*t/length)**1.9
    else:
        base = 392*octave
        tone = (np.sin(2*np.pi*base*t)*.64 + np.sin(2*np.pi*base*2.003*t)*.24 + np.sin(2*np.pi*base*3.01*t)*.08)*np.exp(-t*8.7)
    attack = np.minimum(t/(.004 if kind=='tap' else .012),1)
    release = np.minimum((length-t)/.027,1)
    tone *= attack*release*gain
    offset = frame * samples_per_frame
    limit = (opening if frame < opening else end_card if frame < end_card else total_frames) * samples_per_frame
    if offset < 0 or offset + len(tone) > limit:
        raise ValueError(f'Sound at frame {frame} runs outside its segment.')
    segment = mix[offset:offset+len(tone)]
    if opening <= frame < end_card:
        local = voice[offset-start:offset-start+len(tone)]
        rms = math.sqrt(float(np.mean(local**2)))
        tone *= .65 if rms > .055 else .85
    gains = np.sqrt([(1-pan)/2, (1+pan)/2])
    segment += (tone[:,None] * gains).astype(np.float32)

# The title-card events follow the cover and the pulse in bookends.jsx.
for frame,kind,gain,pan,note in [
    (6,'sweep',.10,-.22,0),(17,'signal',.10,-.28,0),(24,'signal',.10,0,4),
    (31,'signal',.11,.26,7),(41,'chime',.12,.16,12),
    (end_card+4,'sweep',.065,.15,0),(end_card+36,'tap',.13,.04,0),
    (end_card+33,'chime',.11,-.13,-5),(end_card+42,'chime',.14,.13,0),
]:
    sound(frame,kind,gain,pan,note)

# Lesson effects follow individual actions. Translating cue progress through the
# speech markers keeps each sound at its visual event after narration edits.
events = plan['lesson'].get('effects', [])
for effect in events:
    cue,progress,kind,gain,pan,note=(effect[k] for k in ('cue','at','kind','gain','pan','note'))
    frame = scene_frame(cue,progress)
    print(f'{frame/fps:7.2f}  {cue:9}  {kind}')
    sound(frame,kind,gain,pan,note)

peak = float(np.max(np.abs(mix)))
if peak >= .985:
    raise ValueError(f'Mix peak too high: {peak:.3f}')
with wave.open(str(root/'mix.wav'),'wb') as out:
    out.setparams((2,2,rate,0,'NONE','not compressed'))
    out.writeframes(np.rint(mix*32767).astype('<i2').tobytes())

original = (lesson_dir/'chapters.ffmeta').read_text()
header, *chapters = original.split('[CHAPTER]\n')
patch = lambda match: f'{match[1]}={int(match[2])+opening}'
shifted = [re.sub(r'(?m)^(START|END)=(\d+)$',patch,chapter) for chapter in chapters]
new_chapter = lambda a,b,title: f'[CHAPTER]\nTIMEBASE=1/{fps}\nSTART={a}\nEND={b}\ntitle={title}\n'
metadata = header + new_chapter(0,opening,'Opening') + ''.join('[CHAPTER]\n'+chapter for chapter in shifted) + new_chapter(end_card,total_frames,'Closing')
(root/'release-chapters.ffmeta').write_text(metadata)
print(f'{len(events)} lesson effects · {total_frames} frames · mix peak {20*math.log10(peak):.1f} dBFS')
