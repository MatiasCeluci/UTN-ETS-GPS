"""Generate the natural Spanish (Spain) voice clips with Piper.

Usage: python tools/make_voices.py <model.onnx> <out_dir>
Reads tools/voice_es_natural.json and writes <key>.ogg plus index.json.
"""
import json, os, subprocess, sys, tempfile

model, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)
phrases = json.load(open("tools/voice_es_natural.json", encoding="utf-8"))

cfg = json.load(open(model + ".json", encoding="utf-8"))
speakers = cfg.get("speaker_id_map") or {}
speaker = None
for name in ("F", "f", "female", "mujer"):
    if name in speakers:
        speaker = speakers[name]
        break
print("speakers:", speakers, "-> using", speaker)

for key, text in phrases.items():
    wav = os.path.join(tempfile.gettempdir(), f"{key}.wav")
    cmd = [sys.executable, "-m", "piper", "-m", model, "-f", wav,
           "--length_scale", "1.0", "--sentence_silence", "0.05"]
    if speaker is not None:
        cmd += ["-s", str(speaker)]
    subprocess.run(cmd, input=text.encode("utf-8"), check=True)
    ogg = os.path.join(out_dir, f"{key}.ogg")
    # Trim leading/trailing silence so phrases chain naturally.
    subprocess.run([
        "ffmpeg", "-loglevel", "error", "-y", "-i", wav,
        "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
               "silenceremove=start_periods=1:start_threshold=-50dB,areverse",
        "-c:a", "libvorbis", "-q:a", "5", ogg,
    ], check=True)
    print("ok", key)

json.dump({"voice": os.path.basename(model), "clips": sorted(phrases)},
          open(os.path.join(out_dir, "index.json"), "w"), indent=1)
