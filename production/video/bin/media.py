"""Frame-accurate voice assembly and final MP4 validation."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import wave

import numpy as np

PROFILE = json.loads(Path(__file__).resolve().parents[1].joinpath("release-profile.json").read_text())
RATE = 48000
FPS = PROFILE["fps"]
SAMPLES_PER_FRAME = RATE // FPS
VOICE = PROFILE["voice"]["name"]
SPEED = PROFILE["voice"]["speed"]

def capture(args):
    return subprocess.check_output(args)

def live_windows(samples):
    samples = np.frombuffer(samples, dtype="<i2").astype(float)
    windows = np.array_split(samples, max(1, math.ceil(len(samples) / RATE * 10)))
    return np.flatnonzero([len(w) and np.sqrt(np.mean(w*w)) > 120 for w in windows]), len(windows)

def check_signal(pcm, cue, max_start_windows=13):
    live, total = live_windows(pcm)
    if len(live)<3 or live[0]>max_start_windows or live[-1]<total-18 or max(np.diff(live),default=0)>24:
        raise ValueError(f"{cue}: narration contains missing speech or unexpected silence.")

def read_clip(path, text):
    pcm = capture(["ffmpeg","-v","error","-i",str(path),"-map","0:a:0","-af","loudnorm=I=-17:TP=-1.5:LRA=8",
                   "-ar",str(RATE),"-ac","1","-f","s16le","-"])
    if len(pcm)/2/RATE < len(text.split())/5.4:
        raise ValueError(f"{path.stem}: voice clip is too short for the text.")
    check_signal(pcm,path.stem)
    samples = np.frombuffer(pcm, dtype="<i2").astype(float)
    block = RATE // 100
    padded = np.pad(samples, (0, (-len(samples)) % block))
    audible = np.flatnonzero(np.sqrt(np.mean(padded.reshape(-1, block)**2, axis=1)) > 85)
    if not len(audible):
        raise ValueError(f"{path.stem}: no audible narration.")
    start = max(0, (audible[0] - 4) * block)
    end = min(len(samples), (audible[-1] + 14) * block)
    return pcm[start*2:end*2]

def make_props(lesson, work):
    voice = work / "voice"
    manifest = json.loads((voice / "manifest.json").read_text())
    timeline = []
    metadata = [";FFMETADATA1", "title="+lesson["title"].replace("=", "\\="),
                "artist=StackUnfold", f"comment=AI narration by Kokoro {VOICE}"]
    frame = 0
    with wave.open(str(work / "narration.wav"), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        for chapter_index, chapter in enumerate(lesson["chapters"]):
            chapter_start = frame
            for cue_index, cue in enumerate(chapter["cues"]):
                cue_start = frame
                markers = []
                for index, beat in enumerate(cue["beats"]):
                    key = f"{cue['id']}-b{index+1}"
                    text = beat.get("spoken", beat["narration"])
                    fingerprint = json.dumps([VOICE, SPEED, text], ensure_ascii=False, separators=(",", ":"))
                    if manifest.get(key) != hashlib.sha256(fingerprint.encode()).hexdigest():
                        raise ValueError(f"{key}: narration is missing or out of date.")
                    pcm = read_clip(voice / (key+".wav"), text)
                    markers.append({"frame": frame, "at": beat["at"]})
                    end_of_cue = index == len(cue["beats"]) - 1
                    end_of_chapter = cue_index == len(chapter["cues"]) - 1
                    pause = .20 if end_of_cue and end_of_chapter else .11 if end_of_cue else .035
                    samples = len(pcm) // 2
                    frames = math.ceil((samples + round(pause*RATE)) / SAMPLES_PER_FRAME)
                    out.writeframes(pcm + bytes((frames*SAMPLES_PER_FRAME-samples)*2))
                    frame += frames
                timeline.append({"start":cue_start, "frames":frame-cue_start,
                                 "chapter":chapter_index, "cue":cue_index, "beats":markers})
            metadata += ["[CHAPTER]", "TIMEBASE=1/24", f"START={chapter_start}", f"END={frame}",
                         "title="+chapter["title"].replace("=", "\\=")]
    (work / "render.json").write_text(json.dumps({"lesson":lesson, "openingTitle":lesson.get("openingTitle",lesson["title"]), "timeline":{"frames":frame, "cues":timeline}}, ensure_ascii=False))
    (work / "chapters.ffmeta").write_text("\n".join(metadata)+"\n")
    print(f"Assembled {sum(len(t['beats']) for t in timeline)} audio-timed beats · {frame/FPS:.2f} seconds.")

def verify(path, work, bookends=False):
    properties=json.loads((work/"render.json").read_text())
    scope=properties["timeline"]
    data=json.loads(capture(["ffprobe","-v","error","-show_streams","-show_chapters","-of","json",str(path)]))
    kinds={s["codec_type"]:s for s in data["streams"]}
    video=kinds["video"]
    opening, closing = (PROFILE["openingFrames"], PROFILE["closingFrames"]) if bookends else (0, 0)
    offset = opening*SAMPLES_PER_FRAME
    frames = opening+scope["frames"]+closing
    if (video["width"],video["height"],int(video["nb_frames"]))!=(1280,720,frames):
        raise ValueError("Video size or frame count does not match the cue timeline.")
    if kinds["audio"]["codec_name"] != "aac" or "subtitle" in kinds:
        raise ValueError("Release must contain AAC narration and no subtitle track.")
    if len(data["chapters"])!=len(properties["lesson"]["chapters"])+(2 if bookends else 0):
        raise ValueError("Release chapter count is wrong.")
    if bookends:
        first, last = data["chapters"][0], data["chapters"][-1]
        if first["tags"]["title"]!="Opening" or last["tags"]["title"]!="Closing":
            raise ValueError("Missing branded opening or closing chapter.")
        if abs(float(first["end_time"])-opening/FPS)>.002 or abs(float(last["start_time"])-(opening+scope["frames"])/FPS)>.002:
            raise ValueError("Bookend chapter frames disagree with the visual timeline.")
    pcm=capture(["ffmpeg","-v","error","-i",str(path),"-map","0:a:0","-ar",str(RATE),"-ac","1","-f","s16le","-"])
    if abs(len(pcm)//2-frames*SAMPLES_PER_FRAME)>.1*RATE:
        raise ValueError("The encoded audio and video durations differ.")
    if bookends:
        head, tail = pcm[:offset*2], pcm[(offset+scope["frames"]*SAMPLES_PER_FRAME)*2:]
        if any(len(live_windows(clip)[0])==0 for clip in (head,tail)):
            raise ValueError("A title card is missing its audio sting.")
    pcm = pcm[offset*2:(offset+scope["frames"]*SAMPLES_PER_FRAME)*2]
    final=0
    checked=0
    for m in scope["cues"]:
        start=m["start"]*SAMPLES_PER_FRAME
        end=start+m["frames"]*SAMPLES_PER_FRAME
        if start!=final:
            raise ValueError("The cue timeline contains a gap or overlap.")
        cue=properties["lesson"]["chapters"][m["chapter"]]["cues"][m["cue"]]
        markers=m["beats"]
        if len(markers)!=len(cue["beats"]) or markers[0]["frame"]!=m["start"]:
            raise ValueError(f"{cue['id']}: a spoken beat is missing from the timeline.")
        for index, marker in enumerate(markers):
            beat_start=marker["frame"]*SAMPLES_PER_FRAME
            beat_end=markers[index+1]["frame"]*SAMPLES_PER_FRAME if index+1<len(markers) else end
            if not start<=beat_start<beat_end<=end or marker["at"]!=cue["beats"][index]["at"]:
                raise ValueError(f"{cue['id']}: speech and visual beat markers disagree.")
            check_signal(pcm[beat_start*2:beat_end*2], f"{cue['id']}-b{index+1}", max_start_windows=2)
            checked+=1
        final=end
    if final!=scope["frames"]*SAMPLES_PER_FRAME:
        raise ValueError("The cues do not reach the last video frame.")
    print(f"Verified video, chapters, no subtitle track, and speech in all {checked} visual beats.")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["assemble","verify"])
    parser.add_argument("file",type=Path)
    parser.add_argument("work",type=Path)
    parser.add_argument("--bookends", action="store_true", help="Verify a full branded release.")
    args=parser.parse_args()
    if args.mode=="assemble":
        make_props(json.loads(args.file.read_text()),args.work)
    else:
        verify(args.file,args.work,args.bookends)
