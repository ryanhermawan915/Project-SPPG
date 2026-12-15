"""
API pengenalan wajah SPPG (FastAPI).

Dipanggil oleh backend Laravel (server ke server), BUKAN langsung oleh
aplikasi mobile. Memakai ulang fungsi dari face_recognition_system.py:
RetinaFace (deteksi), MobileFaceNet (embedding), MiniFASNet (liveness).

Menjalankan:
    set FACE_API_KEY=isi-kunci-rahasia          (Windows)
    uvicorn api:app --host 127.0.0.1 --port 8001
"""
import json
import os
import threading

import cv2
import numpy as np
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile

from face_recognition_system import (
    MATCH_THRESHOLD,
    align_face,
    cosine_similarity,
    extract_embedding,
)
from liveness_detection import LivenessDetection
from retinaface import RetinaFace

API_KEY = os.environ.get("FACE_API_KEY", "")
MAX_SIDE = 1280          # foto besar dikecilkan supaya proses lebih cepat
DETECT_THRESHOLD = 0.5   # ambang deteksi wajah RetinaFace

app = FastAPI(title="SPPG Face Recognition API")

print("Memuat MiniFASNet...")
liveness = LivenessDetection()

# Model (TensorFlow / ONNX / PyTorch) tidak dipakai paralel dengan aman
_lock = threading.Lock()


def check_key(x_api_key: str = Header(default="")):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="API key tidak valid.")


def read_image(data: bytes):
    image = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="File bukan gambar yang valid.")

    h, w = image.shape[:2]
    longest = max(h, w)
    if longest > MAX_SIDE:
        scale = MAX_SIDE / longest
        image = cv2.resize(
            image, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA
        )
    return image


def analyze(image):
    """Deteksi wajah terbesar, hitung embedding dan liveness."""
    result = {
        "faces_count": 0,
        "embedding": None,
        "liveness_status": None,
        "liveness_score": 0.0,
        "bbox": None,
    }

    faces = RetinaFace.detect_faces(img_path=image, threshold=DETECT_THRESHOLD)
    if not isinstance(faces, dict) or len(faces) == 0:
        return result

    result["faces_count"] = len(faces)

    def area(face):
        x1, y1, x2, y2 = face["facial_area"]
        return (x2 - x1) * (y2 - y1)

    face = max(faces.values(), key=area)

    height, width = image.shape[:2]
    x1, y1, x2, y2 = map(int, face["facial_area"])
    x1, y1 = max(0, x1), max(0, y1)
    x2, y2 = min(width, x2), min(height, y2)
    box_w, box_h = x2 - x1, y2 - y1
    if box_w <= 0 or box_h <= 0:
        return result

    bbox = [x1, y1, box_w, box_h]
    result["bbox"] = bbox

    aligned = align_face(image, face["landmarks"])
    if aligned is None:
        return result

    embedding = extract_embedding(aligned)
    if embedding is None:
        return result

    status, score = liveness.detect(image, bbox)

    result["embedding"] = embedding
    result["liveness_status"] = status
    result["liveness_score"] = float(score)
    return result


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/embed", dependencies=[Depends(check_key)])
def embed(image: UploadFile = File(...)):
    """Foto -> embedding wajah (dipakai saat admin mendaftarkan foto wajah)."""
    img = read_image(image.file.read())
    with _lock:
        r = analyze(img)

    return {
        "face_detected": r["embedding"] is not None,
        "faces_count": r["faces_count"],
        "embedding": r["embedding"].tolist() if r["embedding"] is not None else None,
        "liveness_status": r["liveness_status"],
        "liveness_score": r["liveness_score"],
        "bbox": r["bbox"],
    }


@app.post("/verify", dependencies=[Depends(check_key)])
def verify(
    image: UploadFile = File(...),
    embeddings: str = Form(...),
    threshold: float = Form(MATCH_THRESHOLD),
):
    """Foto presensi + daftar embedding terdaftar -> cocok atau tidak."""
    try:
        references = json.loads(embeddings)
        refs = [np.asarray(e, dtype=np.float32) for e in references]
        if not refs or any(r.ndim != 1 or r.size == 0 for r in refs):
            raise ValueError
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Format embeddings tidak valid.")

    img = read_image(image.file.read())
    with _lock:
        r = analyze(img)

    similarity = 0.0
    if r["embedding"] is not None:
        similarity = max(cosine_similarity(ref, r["embedding"]) for ref in refs)

    return {
        "face_detected": r["embedding"] is not None,
        "faces_count": r["faces_count"],
        "liveness_status": r["liveness_status"],
        "liveness_score": r["liveness_score"],
        "similarity": similarity,
        "threshold": threshold,
        "matched": r["embedding"] is not None and similarity >= threshold,
    }
