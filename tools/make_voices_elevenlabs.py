"""Generate the voice clips with ElevenLabs (used when ELEVENLABS_API_KEY is set).

Usage: python tools/make_voices_elevenlabs.py <out_dir>
Env:   ELEVENLABS_API_KEY  (required)
       ELEVENLABS_VOICE_ID (optional; otherwise a Spanish voice from your
                            ElevenLabs "My voices" is used, else "Laura")
Reads tools/voice_es_natural.json and writes <key>.ogg plus index.json.
"""
import json, os, subprocess, sys, tempfile, time, urllib.request, urllib.error

API = "https://api.elevenlabs.io/v1"
KEY = os.environ["ELEVENLABS_API_KEY"].strip()
out_dir = sys.argv[1]
os.makedirs(out_dir, exist_ok=True)
phrases = json.load(open("tools/voice_es_natural.json", encoding="utf-8"))

def req(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method="POST" if data else "GET",
                               headers={"xi-api-key": KEY, "Content-Type": "application/json",
                                        "Accept": "application/json" if data is None else "audio/mpeg"})
    with urllib.request.urlopen(r, timeout=60) as resp:
        return resp.read()

def pick_voice():
    vid = os.environ.get("ELEVENLABS_VOICE_ID", "").strip()
    if vid:
        return vid, "configured"
    try:
        voices = json.loads(req("/voices")).get("voices", [])
    except Exception as e:
        print("could not list voices:", e)
        voices = []
    def is_spanish(v):
        labels = " ".join(str(x) for x in (v.get("labels") or {}).values()).lower()
        text = f"{v.get('name','')} {labels} {v.get('description') or ''}".lower()
        return any(w in text for w in ("spanish", "español", "espanol", "castilian",
                                        "peninsular", "spain", "españa"))
    def is_female(v):
        return str((v.get("labels") or {}).get("gender", "")).lower() == "female"
    spanish = [v for v in voices if is_spanish(v)]
    spanish.sort(key=lambda v: (not is_female(v), v.get("category") == "premade"))
    if spanish:
        return spanish[0]["voice_id"], spanish[0].get("name", "")
    # Premade multilingual female voice (speaks Spanish with eleven_multilingual_v2).
    return "FGY2WhTYpPnrIDTdsKH5", "Laura (premade)"

voice_id, voice_name = pick_voice()
print("Using ElevenLabs voice:", voice_name, voice_id)

for key, text in phrases.items():
    body = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.55, "similarity_boost": 0.8,
                           "style": 0.0, "use_speaker_boost": True},
    }
    for attempt in range(4):
        try:
            audio = req(f"/text-to-speech/{voice_id}?output_format=mp3_44100_128", body)
            break
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="ignore")[:300]
            print(f"{key}: HTTP {e.code} {msg}")
            if e.code in (401, 403):
                sys.exit("ElevenLabs rejected the API key (check the secret).")
            time.sleep(3 * (attempt + 1))
    else:
        sys.exit(f"Failed to generate {key}")
    mp3 = os.path.join(tempfile.gettempdir(), f"{key}.mp3")
    open(mp3, "wb").write(audio)
    subprocess.run([
        "ffmpeg", "-loglevel", "error", "-y", "-i", mp3,
        "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
               "silenceremove=start_periods=1:start_threshold=-50dB,areverse",
        "-c:a", "libvorbis", "-q:a", "6", os.path.join(out_dir, f"{key}.ogg"),
    ], check=True)
    print("ok", key)
    time.sleep(0.4)

json.dump({"voice": f"elevenlabs:{voice_name}", "clips": sorted(phrases)},
          open(os.path.join(out_dir, "index.json"), "w"), indent=1)
