import os
import json
from pathlib import Path
from datetime import datetime
from typing import Optional, Union, Tuple
from contextlib import nullcontext

import torch  # type: ignore
from diffusers import (  # type: ignore
    StableDiffusionPipeline,
    StableDiffusionImg2ImgPipeline,
)
from PIL import Image  # type: ignore

BASE_MODEL_ID = os.getenv("BASE_MODEL_ID", "runwayml/stable-diffusion-v1-5")
DEFAULT_WIDTH = 512
DEFAULT_HEIGHT = 512
DEFAULT_STEPS = 25
DEFAULT_GUIDANCE = 7.5
DEFAULT_STRENGTH = 0.28
DEFAULT_SEED = int(os.environ.get("SD_DEFAULT_SEED", 2026))

BASE_MODEL_ID = os.environ.get("BASE_MODEL_ID", "runwayml/stable-diffusion-v1-5")
CONTROLNET_MODEL_ID = os.environ.get(
    "CONTROLNET_MODEL_ID", "lllyasviel/control_v11p_sd15_lineart"
)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
TORCH_DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32

OUTPUT_DIR = Path("outputs")
OUTPUT_DIR.mkdir(exist_ok=True)

AUX_XFORMERS_AVAILABLE = False
try:
    import xformers  # type: ignore

    AUX_XFORMERS_AVAILABLE = True
except Exception:
    AUX_XFORMERS_AVAILABLE = False

txt2img_pipe: Optional[StableDiffusionPipeline] = None
img2img_pipe: Optional[StableDiffusionImg2ImgPipeline] = None


def _blank_lineart(width: int, height: int) -> Image.Image:
    return Image.new("RGB", (width, height), color="white")


def _lineart_from_image(image: Image.Image) -> Image.Image:
    edges = image.convert("L").filter(ImageFilter.FIND_EDGES)
    inverted = ImageOps.invert(edges)
    return inverted.convert("RGB")


def _get_generator(seed: Optional[int]) -> torch.Generator:
    generator = torch.Generator(device=DEVICE)
    generator.manual_seed(seed if seed is not None else DEFAULT_SEED)
    return generator


def _autocast():
    if DEVICE == "cuda":
        return torch.autocast(device_type="cuda", dtype=torch.float16)
    return nullcontext()


def load_models() -> None:
    """Load Stable Diffusion pipelines into memory."""
    global txt2img_pipe, img2img_pipe

    if txt2img_pipe is None:
        txt2img_pipe = StableDiffusionPipeline.from_pretrained(
            BASE_MODEL_ID,
            torch_dtype=TORCH_DTYPE,
            safety_checker=None,
        ).to(DEVICE)
        if hasattr(txt2img_pipe, "enable_vae_slicing"):
            txt2img_pipe.enable_vae_slicing()
        if DEVICE == "cuda" and AUX_XFORMERS_AVAILABLE and hasattr(
            txt2img_pipe, "enable_xformers_memory_efficient_attention"
        ):
            txt2img_pipe.enable_xformers_memory_efficient_attention()
        print(">>>> TXT2IMG PIPELINE LOADED")

    if img2img_pipe is None:
        img2img_pipe = StableDiffusionImg2ImgPipeline.from_pretrained(
            BASE_MODEL_ID,
            torch_dtype=TORCH_DTYPE,
            safety_checker=None,
        ).to(DEVICE)
        if hasattr(img2img_pipe, "enable_vae_slicing"):
            img2img_pipe.enable_vae_slicing()
        if DEVICE == "cuda" and AUX_XFORMERS_AVAILABLE and hasattr(
            img2img_pipe, "enable_xformers_memory_efficient_attention"
        ):
            img2img_pipe.enable_xformers_memory_efficient_attention()
        print(">>>> IMG2IMG PIPELINE LOADED")


def generate_txt2img(
    prompt: str,
    seed: Optional[int] = None,
    steps: int = DEFAULT_STEPS,
    guidance: float = DEFAULT_GUIDANCE,
    width: int = DEFAULT_WIDTH,
    height: int = DEFAULT_HEIGHT,
) -> Image.Image:
    """Generate an image from scratch using pure Stable Diffusion 1.5."""
    load_models()
    generator = _get_generator(seed)
    with torch.inference_mode(), _autocast():
        result = txt2img_pipe(
            prompt=prompt,
            num_inference_steps=steps,
            guidance_scale=guidance,
            width=width,
            height=height,
            generator=generator,
        )
    if not result.images:
        raise RuntimeError("txt2img pipeline returned no images")
    image = result.images[0]
    if image is None:
        raise RuntimeError("txt2img pipeline returned null image")
    return image.copy()


def _prepare_init_image(init_image: Union[str, Path, Image.Image]) -> Image.Image:
    if isinstance(init_image, Image.Image):
        image = init_image
    else:
        image = Image.open(init_image)
    image = image.convert("RGB")
    return image.resize((DEFAULT_WIDTH, DEFAULT_HEIGHT))


def generate_img2img(
    prompt: str,
    init_image: Union[str, Path, Image.Image],
    seed: Optional[int] = None,
    steps: int = DEFAULT_STEPS,
    guidance: float = DEFAULT_GUIDANCE,
    strength: float = DEFAULT_STRENGTH,
) -> Image.Image:
    """Edit an existing image using pure Stable Diffusion img2img."""
    load_models()
    generator = _get_generator(seed)
    base_image = _prepare_init_image(init_image)
    with torch.inference_mode(), _autocast():
        result = img2img_pipe(
            prompt=prompt,
            image=base_image,
            num_inference_steps=steps,
            guidance_scale=guidance,
            strength=strength,
            generator=generator,
        )
    if not result.images:
        raise RuntimeError("img2img pipeline returned no images")
    image = result.images[0]
    if image is None:
        raise RuntimeError("img2img pipeline returned null image")
    return image.copy()


def _append_history_record(user_dir: Path, session_id: str, record: dict) -> None:
    history_path = user_dir / f"{session_id}_history.json"
    data = []
    if history_path.exists():
        try:
            with open(history_path, "r", encoding="utf-8") as fp:
                data = json.load(fp)
        except json.JSONDecodeError:
            data = []
    data.append(record)
    with open(history_path, "w", encoding="utf-8") as fp:
        json.dump(data, fp, ensure_ascii=False, indent=2)


def save_image_and_metadata(
    user_id: str,
    session_id: str,
    step_index: int,
    image: Image.Image,
    prompt: str,
    seed: Optional[int] = None,
    mode: str = "txt2img",
) -> Tuple[str, str, str]:
    """Persist image, prompt text, and append metadata JSON."""
    user_dir = OUTPUT_DIR / user_id
    user_dir.mkdir(parents=True, exist_ok=True)
    session_dir = user_dir / session_id
    session_dir.mkdir(parents=True, exist_ok=True)

    image_filename = f"step_{step_index:03d}.png"
    image_path = session_dir / image_filename
    image.save(image_path)

    prompt_filename = f"step_{step_index:03d}.txt"
    prompt_path = session_dir / prompt_filename
    with open(prompt_path, "w", encoding="utf-8") as fp:
        fp.write(prompt)

    public_url = f"/outputs/{user_id}/{session_id}/{image_filename}"
    metadata = {
        "step_index": step_index,
        "prompt": prompt,
        "image_path": str(image_path),
        "prompt_path": str(prompt_path),
        "image_url": public_url,
        "seed": seed if seed is not None else DEFAULT_SEED,
        "mode": mode,
        "created_at": datetime.utcnow().isoformat(),
    }
    _append_history_record(user_dir, session_id, metadata)

    return public_url, str(image_path), str(prompt_path)


def get_seed_for_step(step_index: int) -> int:
    return DEFAULT_SEED + step_index


if __name__ == "__main__":
    load_models()
    demo_dir = Path("outputs/demo")
    demo_dir.mkdir(parents=True, exist_ok=True)

    prompt = "A cozy weekend illustration with handwritten text 'Weekend'"
    txt_image = generate_txt2img(prompt, seed=DEFAULT_SEED)
    txt_image.save(demo_dir / "txt2img_example.png")

    edited_prompt = "Change the character's hair color to bright blue, keep the rest similar"
    edited_image = generate_img2img(edited_prompt, txt_image, seed=DEFAULT_SEED + 1)
    edited_image.save(demo_dir / "img2img_example.png")

    print("Saved demo outputs to outputs/demo/")

