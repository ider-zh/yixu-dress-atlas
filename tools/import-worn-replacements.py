#!/usr/bin/env python3
"""One-off safe conversion of stage PNGs into historically indexed WebP try-on images."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "tools" / "worn-replacements-20261203.json").read_text(encoding="utf8"))
updated = []
for entry in manifest:
    id = entry["id"]
    base = ROOT / "catalog" / entry["country"] / entry["region"]
    png = ROOT / ".staging" / "worn" / (id + ".png")
    record_path = base / (id + ".json")
    target = base / "images" / (id + ".webp")
    if not png.is_file() or not record_path.is_file() or not target.is_file():
        raise RuntimeError(f"Missing staged file or catalog target for {id}")
    data = json.loads(record_path.read_text(encoding="utf8"))
    if data.get("id") != id:
        raise RuntimeError(f"ID mismatch in {record_path}")
    with Image.open(png) as source:
        rgb = source.convert("RGB")
        if rgb.width < 600 or rgb.height < 800:
            raise RuntimeError(f"Generated image too small: {id} {rgb.size}")
        rgb.save(target, format="WEBP", quality=87, method=6)
    data["imageReview"] = {
        "status": "pending-review",
        "generatedAt": "2026-12-03",
        "method": "OpenAI AI image generation; independently generated photorealistic synthetic model",
        "promptSummary": entry["prompt"],
        "reason": "Synthetic human is now wearing the item; independent historical-source fidelity approval still required."
    }
    previous = data.get("caveat", "")
    data["caveat"] = previous + " 新主图是合成真人模特试穿图，并非原史料人物或摄影；具体染色、附件和未获证实的配饰仍须复核。"
    record_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    png.unlink()
    updated.append((id, target.stat().st_size))
print(json.dumps({"converted": updated}, ensure_ascii=False))
