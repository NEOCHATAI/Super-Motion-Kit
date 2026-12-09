"""Shared settings for the Python tools.

Order of precedence: environment variable, then kit.config.json at the kit root, then the default.
Copy kit.config.example.json to kit.config.json and fill in what you need. kit.config.json is git-ignored.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_FILE = os.path.join(ROOT, "kit.config.json")
_CFG = {}
if os.path.exists(_FILE):
    with open(_FILE, encoding="utf-8-sig") as fh:
        _CFG = json.load(fh)


def get(name, default=""):
    return os.environ.get(name) or _CFG.get(name) or default


def path(name, default):
    value = get(name, default)
    return value if os.path.isabs(value) else os.path.join(ROOT, value)


SFX_DIR = path("KIT_SFX_DIR", "sound/packs")
CACHE_DIR = path("KIT_CACHE_DIR", ".cache")
ACE_STEP_DIR = path("KIT_ACE_STEP_DIR", "third_party/ACE-Step-1.5")
