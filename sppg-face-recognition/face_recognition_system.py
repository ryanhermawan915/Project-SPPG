
import os
import glob
import cv2
import numpy as np
import onnxruntime as ort

from retinaface import RetinaFace
from liveness_detection import LivenessDetection


# ==========================================
# KONFIGURASI
# ==========================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

MATCH_THRESHOLD = 0.80  # Threshold sementara, perlu pengujian


# ==========================================
# LOAD MOBILEFACENET
# ==========================================

model_files = glob.glob(os.path.join(MODEL_DIR, "*.onnx"))

if not model_files:
    raise FileNotFoundError("Model MobileFaceNet ONNX tidak ditemukan!")

MODEL_PATH = model_files[0]

session = ort.InferenceSession(
    MODEL_PATH,
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name

print("MobileFaceNet berhasil dimuat!")


# ==========================================
# FACIAL ALIGNMENT
# ==========================================

REFERENCE_POINTS = np.array([
    [38.2946, 51.6963],
    [73.5318, 51.5014],
    [56.0252, 71.7366],
    [41.5493, 92.3655],
    [70.7299, 92.2041]
], dtype=np.float32)


def align_face(image, landmarks):

    source_points = np.array([
        landmarks["right_eye"],
        landmarks["left_eye"],
        landmarks["nose"],
        landmarks["mouth_right"],
        landmarks["mouth_left"]
    ], dtype=np.float32)

    matrix, _ = cv2.estimateAffinePartial2D(
        source_points,
        REFERENCE_POINTS
    )

    if matrix is None:
        return None

    aligned = cv2.warpAffine(
        image,
        matrix,
        (112, 112),
        borderValue=0
    )

    return aligned


# ==========================================
# MOBILEFACENET FEATURE EXTRACTION
# ==========================================

def extract_embedding(face_image):

    face = cv2.cvtColor(
        face_image,
        cv2.COLOR_BGR2RGB
    )

    face = face.astype(np.float32)

    face = (face - 127.5) / 128.0

    face = np.transpose(
        face,
        (2, 0, 1)
    )

    face = np.expand_dims(
        face,
        axis=0
    )

    output = session.run(
        None,
        {input_name: face}
    )

    embedding = output[0].flatten()

    norm = np.linalg.norm(embedding)

    if norm == 0:
        return None

    embedding = embedding / norm

    return embedding


# ==========================================
# COSINE SIMILARITY
# ==========================================

def cosine_similarity(embedding1, embedding2):

    if embedding1 is None or embedding2 is None:
        return 0.0

    return float(
        np.dot(embedding1, embedding2)
    )


# ==========================================
# MAIN FACE RECOGNITION SYSTEM
# ==========================================

def main():

    print("\nMemuat MiniFASNet...")

    liveness = LivenessDetection()

    print("\nSistem pengenalan wajah siap!")

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("Kamera tidak dapat dibuka!")
        return

    reference_embedding = None

    current_embedding = None
    current_liveness_status = None
    current_liveness_score = 0.0

    similarity = 0.0

    print("\n================================")
    print("      FACE RECOGNITION SYSTEM")
    print("================================")
    print("R = Daftarkan wajah")
    print("T = Verifikasi wajah")
    print("Q = Keluar")
    print("================================")

    while True:

        ret, frame = camera.read()

        if not ret:
            print("Gagal membaca kamera!")
            break

        # Membalik tampilan kamera
        frame = cv2.flip(frame, 1)

        current_embedding = None
        current_liveness_status = None
        current_liveness_score = 0.0

        faces = RetinaFace.detect_faces(
            img_path=frame,
            threshold=0.5
        )

        if isinstance(faces, dict) and len(faces) > 0:

            # Menggunakan wajah pertama yang terdeteksi
            face_data = next(iter(faces.values()))

            # ==================================
            # BOUNDING BOX
            # ==================================

            x1, y1, x2, y2 = map(
                int,
                face_data["facial_area"]
            )

            height, width = frame.shape[:2]

            x1 = max(0, x1)
            y1 = max(0, y1)
            x2 = min(width, x2)
            y2 = min(height, y2)

            face_width = x2 - x1
            face_height = y2 - y1

            bbox = [
                x1,
                y1,
                face_width,
                face_height
            ]

            # ==================================
            # FACIAL ALIGNMENT
            # ==================================

            landmarks = face_data["landmarks"]

            aligned_face = align_face(
                frame,
                landmarks
            )

            # ==================================
            # FEATURE EXTRACTION
            # ==================================

            if aligned_face is not None:

                current_embedding = extract_embedding(
                    aligned_face
                )

                # ==================================
                # LIVENESS DETECTION
                # ==================================

                current_liveness_status, current_liveness_score = (
                    liveness.detect(frame, bbox)
                )

            # ==================================
            # TAMPILKAN BOUNDING BOX
            # ==================================

            if current_liveness_status == "REAL":
                box_color = (0, 255, 0)
            elif current_liveness_status == "FAKE":
                box_color = (0, 0, 255)
            else:
                box_color = (0, 255, 255)

            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                box_color,
                2
            )

            cv2.putText(
                frame,
                f"Liveness: {current_liveness_status}",
                (x1, max(25, y1 - 30)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                box_color,
                2
            )

            cv2.putText(
                frame,
                f"Score: {current_liveness_score:.3f}",
                (x1, max(50, y1 - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                box_color,
                2
            )

        else:

            cv2.putText(
                frame,
                "Wajah tidak terdeteksi",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 0, 255),
                2
            )

        # ======================================
        # TAMPILKAN STATUS PENDAFTARAN
        # ======================================

        if reference_embedding is None:

            registration_status = "Belum ada wajah terdaftar"

        else:

            registration_status = "Wajah sudah terdaftar"

        cv2.putText(
            frame,
            registration_status,
            (20, frame.shape[0] - 20),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (255, 255, 255),
            2
        )

        cv2.imshow(
            "Face Recognition System",
            frame
        )

        key = cv2.waitKey(1) & 0xFF

        # ======================================
        # REGISTER FACE
        # ======================================

        if key == ord("r"):

            if current_embedding is None:

                print("Wajah belum berhasil diproses!")

            elif current_liveness_status != "REAL":

                print("Pendaftaran ditolak!")
                print("Wajah harus terdeteksi sebagai REAL.")

            else:

                reference_embedding = current_embedding.copy()

                print("\nWajah berhasil didaftarkan!")
                print("Dimensi embedding:", len(reference_embedding))
                print("Liveness:", current_liveness_status)

        # ======================================
        # VERIFY FACE
        # ======================================

        elif key == ord("t"):

            if reference_embedding is None:

                print("Daftarkan wajah terlebih dahulu!")

            elif current_embedding is None:

                print("Wajah tidak terdeteksi!")

            elif current_liveness_status != "REAL":

                print("\nVERIFIKASI DITOLAK")
                print("Alasan: Liveness tidak valid.")
                print("Status:", current_liveness_status)

            else:

                similarity = cosine_similarity(
                    reference_embedding,
                    current_embedding
                )

                print("\n=== HASIL VERIFIKASI ===")

                print(
                    f"Cosine Similarity: {similarity:.6f}"
                )

                print(
                    f"Liveness Score: {current_liveness_score:.6f}"
                )

                if similarity >= MATCH_THRESHOLD:

                    print("IDENTITAS: COCOK")
                    print("LIVENESS: REAL")
                    print("HASIL: VERIFIKASI BERHASIL")

                else:

                    print("IDENTITAS: TIDAK COCOK")
                    print("LIVENESS: REAL")
                    print("HASIL: VERIFIKASI DITOLAK")

        # ======================================
        # EXIT
        # ======================================

        elif key == ord("q"):
            break

    camera.release()
    cv2.destroyAllWindows()

    print("\nFace Recognition System selesai.")


if __name__ == "__main__":
    main()
