import json
from flask import Flask, request, jsonify
from face_service import FaceAttendanceService

app = Flask(__name__)
service = FaceAttendanceService(
    match_threshold=0.60,
    min_liveness_score=0.50,
)


def _extract_frames_from_request():
    frames = []
    files = request.files.getlist("images")
    if not files and "image" in request.files:
        files = [request.files["image"]]

    for f in files:
        img = service.decode_image(f.read())
        if img is not None:
            frames.append(img)
    return frames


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
def enroll():
    frames = _extract_frames_from_request()
    if not frames:
        return jsonify({
            "status": "error",
            "message": "Tidak ada file gambar valid yang dikirim (gunakan field 'images' atau 'image')."
        }), 400

    check_liveness = request.form.get("check_liveness", "false").lower() in ("1", "true", "yes")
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
def verify():
    frames = _extract_frames_from_request()
    if not frames:
        return jsonify({
            "status": "error",
            "message": "Gambar wajah 'image' wajib dikirim dan harus berupa file gambar valid."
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
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=False)