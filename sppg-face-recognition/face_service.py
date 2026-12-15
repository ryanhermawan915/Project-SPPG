import os
import glob
import time
import cv2
import numpy as np
import onnxruntime as ort
from retinaface import RetinaFace

from liveness_detection import LivenessDetection

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

MAX_INPUT_WIDTH = 640
DETECT_MAX_WIDTH = 640
DEFAULT_MATCH_THRESHOLD = 0.55
DEFAULT_MIN_LIVENESS_SCORE = 0.50

REFERENCE_POINTS = np.array([
    [38.2946, 51.6963],
    [73.5318, 51.5014],
    [56.0252, 71.7366],
    [41.5493, 92.3655],
    [70.7299, 92.2041]
], dtype=np.float32)


class FaceAttendanceService:
    def __init__(
        self,
        match_threshold: float = DEFAULT_MATCH_THRESHOLD,
        min_liveness_score: float = DEFAULT_MIN_LIVENESS_SCORE,
    ):
        self.match_threshold = float(match_threshold)
        self.min_liveness_score = float(min_liveness_score)
        self.session, self.input_name, self.model_name = self._load_mobilefacenet()
        self.liveness = LivenessDetection()
        RetinaFace.build_model()
        # Warm-up deteksi agar request pertama lebih stabil
        RetinaFace.detect_faces(
            img_path=np.zeros((240, 320, 3), dtype=np.uint8),
            threshold=0.5
        )

    def _load_mobilefacenet(self):
        model_files = glob.glob(os.path.join(MODEL_DIR, "*.onnx"))
        if not model_files:
            raise FileNotFoundError("Model MobileFaceNet ONNX tidak ditemukan di folder models/!")

        sess_options = ort.SessionOptions()
        sess_options.intra_op_num_threads = 2
        sess_options.inter_op_num_threads = 1

        session = ort.InferenceSession(
            model_files[0],
            sess_options=sess_options,
            providers=["CPUExecutionProvider"]
        )
        input_name = session.get_inputs()[0].name
        return session, input_name, os.path.basename(model_files[0])

    @staticmethod
    def decode_image(file_bytes: bytes):
        arr = np.frombuffer(file_bytes, dtype=np.uint8)
        if arr.size == 0:
            return None
        return cv2.imdecode(arr, cv2.IMREAD_COLOR)

    @staticmethod
    def _normalize_frame(frame):
        h, w = frame.shape[:2]
        if w > MAX_INPUT_WIDTH:
            scale = MAX_INPUT_WIDTH / float(w)
            return cv2.resize(frame, (MAX_INPUT_WIDTH, int(h * scale)))
        return frame

    def _detect_faces_scaled(self, frame, threshold=0.5):
        h, w = frame.shape[:2]
        if w > DETECT_MAX_WIDTH:
            scale = DETECT_MAX_WIDTH / float(w)
            small_frame = cv2.resize(frame, (DETECT_MAX_WIDTH, int(h * scale)))
        else:
            scale = 1.0
            small_frame = frame

        faces = RetinaFace.detect_faces(img_path=small_frame, threshold=threshold)
        if not isinstance(faces, dict) or len(faces) == 0:
            return None

        if scale != 1.0:
            inv = 1.0 / scale
            for face_data in faces.values():
                x1, y1, x2, y2 = face_data["facial_area"]
                face_data["facial_area"] = [x1 * inv, y1 * inv, x2 * inv, y2 * inv]
                for k, pt in face_data["landmarks"].items():
                    face_data["landmarks"][k] = [pt[0] * inv, pt[1] * inv]

        return faces

    @staticmethod
    def _align_face(image, landmarks):
        source_points = np.array([
            landmarks["right_eye"],
            landmarks["left_eye"],
            landmarks["nose"],
            landmarks["mouth_right"],
            landmarks["mouth_left"]
        ], dtype=np.float32)

        matrix, _ = cv2.estimateAffinePartial2D(source_points, REFERENCE_POINTS)
        if matrix is None:
            return None

        return cv2.warpAffine(image, matrix, (112, 112), borderValue=0)


    def _extract_embedding(self, face_image):
        face = cv2.cvtColor(face_image, cv2.COLOR_BGR2RGB).astype(np.float32)
        face = (face - 127.5) / 128.0
        face = np.transpose(face, (2, 0, 1))
        face = np.expand_dims(face, axis=0)

        output = self.session.run(None, {self.input_name: face})
        embedding = np.asarray(output[0], dtype=np.float32).flatten()

        # Pastikan dimensi embedding sesuai MobileFaceNet.
        if embedding.size != 512:
            return None

        # Tolak embedding yang mengandung NaN atau Infinity.
        if not np.all(np.isfinite(embedding)):
            return None

        norm = np.linalg.norm(embedding)

        # Pastikan norm valid dan tidak nol.
        if not np.isfinite(norm) or norm <= 0:
            return None

        return embedding / norm

    @staticmethod
    def _cosine_similarity(emb1, emb2):
        if emb1 is None or emb2 is None:
            return 0.0

        emb1 = np.asarray(emb1, dtype=np.float32).flatten()
        emb2 = np.asarray(emb2, dtype=np.float32).flatten()

        if emb1.size != 512 or emb2.size != 512:
            return 0.0

        if not np.all(np.isfinite(emb1)) or not np.all(np.isfinite(emb2)):
            return 0.0

        norm1 = np.linalg.norm(emb1)
        norm2 = np.linalg.norm(emb2)

        if not np.isfinite(norm1) or not np.isfinite(norm2):
            return 0.0

        if norm1 <= 0 or norm2 <= 0:
            return 0.0

        similarity = float(np.dot(emb1, emb2) / (norm1 * norm2))

        return float(np.clip(similarity, -1.0, 1.0))


    def process_single_image(self, frame, check_liveness=True):
        t0 = time.perf_counter()
        frame = self._normalize_frame(frame)

        t_det = time.perf_counter()
        faces = self._detect_faces_scaled(frame, threshold=0.5)
        detect_ms = (time.perf_counter() - t_det) * 1000.0

        if not isinstance(faces, dict) or len(faces) == 0:
            return {
                "face_detected": False,
                "message": "Wajah tidak terdeteksi",
                "timing_ms": {
                    "detect_ms": round(detect_ms, 2),
                    "align_embed_ms": 0.0,
                    "liveness_ms": 0.0,
                    "total_ms": round((time.perf_counter() - t0) * 1000.0, 2),
                },
            }

        if len(faces) > 1:
            return {
                "face_detected": False,
                "message": "Terdeteksi lebih dari satu wajah. Pastikan hanya satu orang di dalam gambar.",
                "reason": "multiple_faces_detected",
                "timing_ms": {
                    "detect_ms": round(detect_ms, 2),
                    "align_embed_ms": 0.0,
                    "liveness_ms": 0.0,
                    "total_ms": round((time.perf_counter() - t0) * 1000.0, 2),
                },
            }

        face_data = next(iter(faces.values()))
        x1, y1, x2, y2 = map(int, face_data["facial_area"])
        fh, fw = frame.shape[:2]
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(fw, x2), min(fh, y2)
        bbox = [x1, y1, max(0, x2 - x1), max(0, y2 - y1)]

        t_emb = time.perf_counter()
        aligned = self._align_face(frame, face_data["landmarks"])
        embedding = self._extract_embedding(aligned) if aligned is not None else None
        align_embed_ms = (time.perf_counter() - t_emb) * 1000.0

        t_live = time.perf_counter()
        if check_liveness and bbox[2] > 0 and bbox[3] > 0:
            live_status, live_score = self.liveness.detect(frame, bbox)
        else:
            live_status, live_score = ("SKIPPED", None)
        liveness_ms = (time.perf_counter() - t_live) * 1000.0

        return {
            "face_detected": True,
            "bbox": [x1, y1, x2, y2],
            "confidence": float(face_data.get("score", 0.0)),
            "embedding": embedding,
            "liveness_status": live_status,
            "liveness_score": float(live_score) if live_score is not None else None,
            "timing_ms": {
                "detect_ms": round(detect_ms, 2),
                "align_embed_ms": round(align_embed_ms, 2),
                "liveness_ms": round(liveness_ms, 2),
                "total_ms": round((time.perf_counter() - t0) * 1000.0, 2),
            },
        }

    def enroll_images(self, frames: list, check_liveness: bool = True, min_liveness_score: float = None):
        try:
            live_thr = (
                self.min_liveness_score
                if min_liveness_score is None
                else float(min_liveness_score)
            )
        except (TypeError, ValueError):
            raise ValueError("min_liveness_score harus berupa angka")

        if not np.isfinite(live_thr) or not 0.0 <= live_thr <= 1.0:
            raise ValueError("min_liveness_score harus berada pada rentang 0 sampai 1")

        results = []
        valid_embeddings = []


        for idx, frame in enumerate(frames):
            item = self.process_single_image(frame, check_liveness=check_liveness)
            if not item["face_detected"] or item["embedding"] is None:
                results.append({
                    "index": idx,
                    "valid": False,
                    "reason": "face_not_detected",
                    "message": item.get("message", "Gagal ekstraksi embedding"),
                    "timing_ms": item["timing_ms"],
                })
                continue

            if check_liveness:
                live_score = item["liveness_score"] if item["liveness_score"] is not None else 0.0
                if item["liveness_status"] != "REAL" or live_score < live_thr:
                    results.append({
                        "index": idx,
                        "valid": False,
                        "reason": "spoof_detected",
                        "message": f"Wajah tidak lolos liveness ({item['liveness_status']}, score={live_score:.4f})",
                        "liveness_status": item["liveness_status"],
                        "liveness_score": round(live_score, 6),
                        "timing_ms": item["timing_ms"],
                    })
                    continue

            emb = item["embedding"]
            valid_embeddings.append(emb)
            results.append({
                "index": idx,
                "valid": True,
                "bbox": item["bbox"],
                "liveness_status": item["liveness_status"],
                "liveness_score": round(item["liveness_score"], 6) if item["liveness_score"] is not None else None,
                "embedding": emb.tolist(),
                "timing_ms": item["timing_ms"],
            })

        mean_embedding = None
        if valid_embeddings:
            mean_vec = np.mean(np.array(valid_embeddings, dtype=np.float32), axis=0)
            norm = np.linalg.norm(mean_vec)
            if norm > 0:
                mean_embedding = (mean_vec / norm).tolist()

        return {
            "total_images": len(frames),
            "valid_count": len(valid_embeddings),
            "mean_embedding": mean_embedding,
            "items": results,
        }

    def verify_face(
        self,
        probe_frame,
        reference_embeddings: list,
        threshold: float = None,
        min_liveness_score: float = None,
    ):

        try:
            thr = self.match_threshold if threshold is None else float(threshold)
            live_thr = (
                self.min_liveness_score
                if min_liveness_score is None
                else float(min_liveness_score)
            )
        except (TypeError, ValueError):
            return {
                "status": "rejected",
                "reason": "invalid_threshold",
                "message": "Nilai threshold atau liveness harus berupa angka",
                "matched": False,
            }

        if (
            not np.isfinite(thr)
            or not np.isfinite(live_thr)
            or not 0.0 <= thr <= 1.0
            or not 0.0 <= live_thr <= 1.0
        ):
            return {
                "status": "rejected",
                "reason": "invalid_threshold",
                "message": "Nilai threshold dan liveness harus berada pada rentang 0 sampai 1",
                "matched": False,
            }

        probe = self.process_single_image(probe_frame, check_liveness=True)

        if not probe["face_detected"] or probe["embedding"] is None:
            reason = probe.get("reason", "face_not_detected")
            message = probe.get("message", "Wajah tidak terdeteksi")

            return {
                "status": "rejected",
                "reason": reason,
                "message": message,
                "is_live": False,
                "liveness_status": None,
                "liveness_score": None,
                "similarity": 0.0,
                "matched": False,
                "timing_ms": probe["timing_ms"],
            }

        live_score = probe["liveness_score"] if probe["liveness_score"] is not None else 0.0
        is_live = (probe["liveness_status"] == "REAL") and (live_score >= live_thr)

        if not is_live:
            return {
                "status": "rejected",
                "reason": "spoof_detected",
                "message": "Presensi ditolak: terdeteksi menggunakan foto, gambar, atau video (bukan wajah asli)",
                "bbox": probe["bbox"],
                "is_live": False,
                "liveness_status": probe["liveness_status"],
                "liveness_score": round(live_score, 6),
                "similarity": 0.0,
                "matched": False,
                "timing_ms": probe["timing_ms"],
            }


        probe_emb = probe["embedding"]
        normalized_refs = []
        similarities = []

        # Pastikan embedding wajah yang diuji valid.
        probe_emb = np.asarray(probe_emb, dtype=np.float32).flatten()

        if probe_emb.size != 512 or not np.all(np.isfinite(probe_emb)):
            return {
                "status": "rejected",
                "reason": "invalid_probe_embedding",
                "message": "Embedding wajah yang diuji tidak valid",
                "is_live": True,
                "liveness_status": probe["liveness_status"],
                "liveness_score": round(live_score, 6),
                "similarity": 0.0,
                "matched": False,
                "timing_ms": probe["timing_ms"],
            }

        # Batasi jumlah referensi agar proses verifikasi terkendali.
        if not isinstance(reference_embeddings, list) or not (1 <= len(reference_embeddings) <= 10):
            return {
                "status": "rejected",
                "reason": "invalid_reference_data",
                "message": "Data referensi wajah tidak valid atau jumlahnya tidak sesuai",
                "is_live": True,
                "liveness_status": probe["liveness_status"],
                "liveness_score": round(live_score, 6),
                "similarity": 0.0,
                "matched": False,
                "timing_ms": probe["timing_ms"],
            }

        for ref in reference_embeddings:
            try:
                ref_arr = np.asarray(ref, dtype=np.float32).flatten()
            except (TypeError, ValueError):
                continue

            if ref_arr.size != 512:
                continue

            if not np.all(np.isfinite(ref_arr)):
                continue

            ref_norm = np.linalg.norm(ref_arr)

            if not np.isfinite(ref_norm) or ref_norm <= 0:
                continue

            ref_arr = ref_arr / ref_norm
            normalized_refs.append(ref_arr)
            similarities.append(self._cosine_similarity(probe_emb, ref_arr))

        # Jika seluruh referensi tidak valid, jangan lanjutkan pencocokan.
        if not normalized_refs:
            return {
                "status": "rejected",
                "reason": "invalid_reference_data",
                "message": "Tidak ada embedding referensi yang valid",
                "is_live": True,
                "liveness_status": probe["liveness_status"],
                "liveness_score": round(live_score, 6),
                "similarity": 0.0,
                "matched": False,
                "timing_ms": probe["timing_ms"],
            }

        if len(normalized_refs) > 1:
            mean_ref = np.mean(np.array(normalized_refs, dtype=np.float32), axis=0)
            mean_norm = np.linalg.norm(mean_ref)

            if np.isfinite(mean_norm) and mean_norm > 0:
                similarities.append(
                    self._cosine_similarity(probe_emb, mean_ref / mean_norm)
                )

        best_sim = max(similarities) if similarities else 0.0
        matched = best_sim >= thr

        return {
            "status": "verified" if matched else "rejected",
            "reason": "matched" if matched else "identity_mismatch",
            "message": "Verifikasi wajah asli berhasil dan sesuai" if matched else "Wajah asli terdeteksi, tetapi tidak sesuai dengan data terdaftar",
            "bbox": probe["bbox"],
            "is_live": True,
            "liveness_status": probe["liveness_status"],
            "liveness_score": round(live_score, 6),
            "similarity": round(best_sim, 6),
            "threshold": thr,
            "matched": matched,
            "timing_ms": probe["timing_ms"],
        }