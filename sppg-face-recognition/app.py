import json
import os
import hmac
from functools import wraps
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from face_service import FaceAttendanceService

load_dotenv()

FACE_API_KEY = os.getenv("FACE_API_KEY")

if not FACE_API_KEY:
    raise RuntimeError("FACE_API_KEY belum diatur di file .env")

def require_api_key(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if request.content_length is not None:
            if request.content_length > app.config["MAX_CONTENT_LENGTH"]:
                return request_entity_too_large(None)

        provided_key = request.headers.get("X-API-KEY", "")

        if not hmac.compare_digest(provided_key, FACE_API_KEY):
            return jsonify({
                "status": "error",
                "message": "Unauthorized"
            }), 401

        return func(*args, **kwargs)

    return wrapper

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024 * 1024

@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({
        "status": "error",
        "message": "Ukuran total request melebihi batas 32 MB."
    }), 413

service = FaceAttendanceService(
    match_threshold=0.60,
    min_liveness_score=0.50,
)

def _extract_frames_from_request():
    frames = []
    files = request.files.getlist("images")

    if not files and "image" in request.files:
        files = [request.files["image"]]

    max_file_size = 5 * 1024 * 1024

    for f in files:
        image_bytes = f.read(max_file_size + 1)

        if len(image_bytes) > max_file_size:
            return None, f"File '{f.filename}' melebihi batas ukuran 5 MB."

        img = service.decode_image(image_bytes)

        if img is None:
            return None, f"File '{f.filename}' bukan gambar valid atau rusak."

        frames.append(img)

    return frames, None

def _parse_optional_float(param_name):
    raw_val = request.form.get(param_name)
    if raw_val is None or str(raw_val).strip() == "":
        return None, None
    try:
        return float(raw_val), None
    except ValueError:
        return None, f"Parameter '{param_name}' harus berupa angka."


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model": service.model_name,
        "match_threshold": service.match_threshold,
        "min_liveness_score": service.min_liveness_score,
    }), 200


@app.route("/api/enroll", methods=["POST"])
@require_api_key
def enroll():
    uploaded_files = request.files.getlist("images")

    if not uploaded_files and "image" in request.files:
        uploaded_files = [request.files["image"]]

    if not 1 <= len(uploaded_files) <= 6:
        return jsonify({
            "status": "error",
            "message": "Enrollment harus mengirim 1 sampai 6 gambar."
        }), 400

    frames, error = _extract_frames_from_request()
    if error:
        return jsonify({
            "status": "error",
            "message": error
        }), 400

    if not frames:
        return jsonify({
            "status": "error",
            "message": "Tidak ada file gambar valid yang dikirim."
        }), 400

    check_liveness = True
    min_live_score, err = _parse_optional_float("min_liveness_score")
    if err:
        return jsonify({"status": "error", "message": err}), 400

    result = service.enroll_images(
        frames=frames,
        check_liveness=check_liveness,
        min_liveness_score=min_live_score,
    )
    return jsonify({
        "status": "success",
        "data": result,
    }), 200

@app.route("/api/verify", methods=["POST"])
@require_api_key
def verify():
    frames, error = _extract_frames_from_request()

    if error:
        return jsonify({
            "status": "error",
            "message": error
        }), 400

    if not frames:
        return jsonify({
            "status": "error",
            "message": "Gambar wajah wajib dikirim dan harus berupa file gambar valid."
        }), 400

    if len(frames) != 1:
        return jsonify({
            "status": "error",
            "message": "Verifikasi wajah hanya menerima tepat 1 gambar."
        }), 400

    raw_refs = request.form.get("reference_embeddings")
    if not raw_refs:
        return jsonify({
            "status": "error",
            "message": "Field 'reference_embeddings' wajib dikirim (JSON array 512D atau list of 512D)."
        }), 400

    try:
        parsed_refs = json.loads(raw_refs)
    except json.JSONDecodeError:
        return jsonify({
            "status": "error",
            "message": "Format JSON pada 'reference_embeddings' tidak valid."
        }), 400

    if not isinstance(parsed_refs, list) or len(parsed_refs) == 0:
        return jsonify({
            "status": "error",
            "message": "'reference_embeddings' harus berupa array non-kosong."
        }), 400

    first_elem = parsed_refs[0]
    if isinstance(first_elem, (int, float)):
        reference_embeddings = [parsed_refs]
    elif isinstance(first_elem, list):
        reference_embeddings = parsed_refs
    else:
        return jsonify({
            "status": "error",
            "message": "Struktur 'reference_embeddings' tidak dikenali."
        }), 400

    threshold, err = _parse_optional_float("threshold")
    if err:
        return jsonify({"status": "error", "message": err}), 400

    min_live_score, err = _parse_optional_float("min_liveness_score")
    if err:
        return jsonify({"status": "error", "message": err}), 400

    result = service.verify_face(
        probe_frame=frames[0],
        reference_embeddings=reference_embeddings,
        threshold=threshold,
        min_liveness_score=min_live_score,
    )
    return jsonify(result), 200


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False, threaded=False)