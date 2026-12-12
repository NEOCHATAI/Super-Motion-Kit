"""ace-music: generate an original instrumental music bed from a text prompt with ACE-Step 1.5 (2B turbo DiT, local GPU).

Usage (any Python; the script re-launches itself inside the ACE-Step venv):
  python gen.py "curious upright bass, brushed drums, muted trumpet, light witty documentary jazz" \
      --duration 70 --seed 7 --out audio/music/bed.wav
Options: --bpm 96  --key "D minor"  --steps 8  --no-lm (DiT only, faster, less structure)  --lm 0.6B|1.7B  --batch N (writes out_1.wav..)

Models (MIT, ungated): ACE-Step/Ace-Step1.5 (acestep-v15-turbo 2B DiT + VAE + Qwen3-Embedding-0.6B) and ACE-Step/acestep-5Hz-lm-0.6B.
Set KIT_ACE_STEP_DIR to your ACE-Step-1.5 folder (default: <workspace>/third_party/ACE-Step-1.5).
All model and package caches go inside the workspace's .cache folder.
"""
import os, sys, subprocess, argparse, shutil, time, tempfile

_k = os.path.dirname(os.path.realpath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig

REPO = kitconfig.ACE_STEP_DIR
VENV_PY = os.path.join(REPO, ".venv", "Scripts", "python.exe") if os.name == "nt" else os.path.join(REPO, ".venv", "bin", "python")
_C = kitconfig.CACHE_DIR
ENV = {
    "HF_HOME": os.path.join(_C, "hf"),
    "UV_CACHE_DIR": os.path.join(_C, "uv"),
    "PIP_CACHE_DIR": os.path.join(_C, "pip"),
    "TORCH_HOME": os.path.join(_C, "torch"),
    "TRITON_CACHE_DIR": os.path.join(_C, "triton"),
    "TMP": os.path.join(_C, "tmp"), "TEMP": os.path.join(_C, "tmp"),
    "PYTHONIOENCODING": "utf-8",
}

def relaunch():
    if not os.path.exists(VENV_PY):
        sys.exit(f"ACE-Step is not set up: {VENV_PY} is missing. See README, 'Music'.")
    env = dict(os.environ); env.update(ENV); os.makedirs(ENV["TMP"], exist_ok=True)
    r = subprocess.run([VENV_PY, os.path.abspath(__file__), *sys.argv[1:]], env=env, cwd=REPO)
    sys.exit(r.returncode)

def main():
    ap = argparse.ArgumentParser(description="ACE-Step 1.5 instrumental music bed")
    ap.add_argument("prompt")
    ap.add_argument("--duration", type=float, default=60.0, help="seconds (10-600); match it to the cut")
    ap.add_argument("--seed", type=int, default=-1)
    ap.add_argument("--out", required=True, help="output .wav")
    ap.add_argument("--bpm", type=int, default=None)
    ap.add_argument("--key", default="", help='e.g. "D minor"')
    ap.add_argument("--steps", type=int, default=8)
    ap.add_argument("--lm", default="0.6B", choices=["0.6B", "1.7B"])
    ap.add_argument("--no-lm", action="store_true")
    ap.add_argument("--batch", type=int, default=1)
    a = ap.parse_args()

    os.chdir(REPO); sys.path.insert(0, REPO)
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler
    from acestep.inference import GenerationParams, GenerationConfig, generate_music

    t0 = time.time()
    dit = AceStepHandler()
    msg, ok = dit.initialize_service(project_root=REPO, config_path="acestep-v15-turbo", device="cuda",
                                     offload_to_cpu=True, offload_dit_to_cpu=False)
    if not ok: sys.exit("DiT init failed: " + str(msg))
    llm = LLMHandler()
    if not a.no_lm:
        msg, ok = llm.initialize(checkpoint_dir=os.path.join(REPO, "checkpoints"), lm_model_path=f"acestep-5Hz-lm-{a.lm}",
                                 backend="pt", device="cuda", offload_to_cpu=True)
        if not ok: print("LM init failed, falling back to DiT only:", msg); llm = LLMHandler()
    t1 = time.time()

    params = GenerationParams(caption=a.prompt[:512], lyrics="[Instrumental]", instrumental=True, duration=a.duration,
                              bpm=a.bpm, keyscale=a.key, inference_steps=a.steps, shift=3.0, seed=a.seed,
                              thinking=not a.no_lm, use_cot_lyrics=False)
    seeds = None if a.seed < 0 else [a.seed + i for i in range(a.batch)]
    cfg = GenerationConfig(batch_size=a.batch, use_random_seed=a.seed < 0, seeds=seeds, audio_format="wav")
    tmp = tempfile.mkdtemp(dir=ENV["TMP"])
    res = generate_music(dit, llm, params, cfg, save_dir=tmp)
    if not res.success: sys.exit("generation failed: " + str(res.error))
    out = os.path.abspath(a.out); os.makedirs(os.path.dirname(out), exist_ok=True)
    for i, au in enumerate(res.audios):
        dst = out if a.batch == 1 else out.replace(".wav", f"_{i + 1}.wav")
        shutil.move(au["path"], dst)
        p = au.get("params", {})
        print(f"wrote {dst}  seed={p.get('seed')}  bpm={p.get('bpm') or p.get('cot_bpm')}  key={p.get('keyscale') or p.get('cot_keyscale')}")
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"load {t1 - t0:.1f}s  generate {time.time() - t1:.1f}s  ({a.duration:.0f}s of audio x{a.batch})")

if __name__ == "__main__":
    if os.path.normcase(os.path.abspath(sys.executable)) != os.path.normcase(VENV_PY): relaunch()
    else: main()
