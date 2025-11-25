import sys

try:
    import torch
except ImportError:
    print("PyTorch가 설치되어 있지 않습니다. 먼저 `pip install torch`를 실행하세요.")
    sys.exit(1)

print("===== CUDA 환경 점검 =====")
print(f"PyTorch 버전: {torch.__version__}")
print(f"CUDA 지원 여부: {torch.cuda.is_available()}")

if torch.cuda.is_available():
    device_count = torch.cuda.device_count()
    print(f"CUDA 디바이스 수: {device_count}")
    for idx in range(device_count):
        props = torch.cuda.get_device_properties(idx)
        allocated = torch.cuda.memory_allocated(idx) / (1024 ** 2)
        reserved = torch.cuda.memory_reserved(idx) / (1024 ** 2)
        print(f"  - GPU {idx}: {props.name} ({props.total_memory / (1024 ** 3):.2f} GB VRAM)")
        print(f"    · Compute Capability: {props.major}.{props.minor}")
        print(f"    · 멀티프로세서 수: {props.multi_processor_count}")
        print(f"    · 현재 메모리 사용: alloc {allocated:.1f} MB / reserved {reserved:.1f} MB")
else:
    print("CUDA 디바이스를 찾을 수 없습니다. NVIDIA 드라이버/Toolkit 설치를 확인하세요.")

