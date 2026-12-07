import glob
import os
import time

import cv2
import numpy as np
import onnxruntime as ort
from retinaface import RetinaFace


# ==================================
# 1. MEMUAT MODEL MOBILEFACENET
# ==================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

model_files = glob.glob(
    os.path.join(MODEL_DIR, "*.onnx")
)

if not model_files:
    raise FileNotFoundError(
        "Model ONNX tidak ditemukan!"
    )

session = ort.InferenceSession(
    model_files[0],
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

print("MobileFaceNet berhasil dimuat!")
print("Model:", os.path.basename(model_files[0]))


# ==================================
# 2. TEMPLATE FACE ALIGNMENT
# ==================================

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

    transform, _ = cv2.estimateAffinePartial2D(
        source_points,
        REFERENCE_POINTS,
        method=cv2.LMEDS
    )

    if transform is None:
        return None

    aligned_face = cv2.warpAffine(
        image,
        transform,
        (112, 112)
    )

    return aligned_face


# ==================================
# 3. FEATURE EXTRACTION
# ==================================

def extract_embedding(face):

    face = cv2.cvtColor(
        face,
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

    embedding = session.run(
        [output_name],
        {input_name: face}
    )[0]

    embedding = embedding.flatten()

    embedding_norm = np.linalg.norm(embedding)

    embedding = embedding / (
        embedding_norm + 1e-10
    )

    return embedding


# ==================================
# 4. COSINE SIMILARITY
# ==================================

def cosine_similarity(embedding1, embedding2):

    similarity = np.dot(
        embedding1,
        embedding2
    )

    return float(similarity)


# ==================================
# 5. INFORMASI EMBEDDING
# ==================================

def show_embedding_info(title, embedding):

    print(f"\n=== {title} ===")

    print(
        "Dimensi:",
        embedding.shape
    )

    print(
        "Norm:",
        np.linalg.norm(embedding)
    )

    print(
        "5 nilai pertama:",
        embedding[:5]
    )

    print(
        "Mean:",
        np.mean(embedding)
    )

    print(
        "Std:",
        np.std(embedding)
    )


# ==================================
# 6. FACE MATCHING
# ==================================

camera = cv2.VideoCapture(0)

if not camera.isOpened():

    raise RuntimeError(
        "Kamera tidak dapat dibuka!"
    )


reference_embedding = None
current_embedding = None
last_action_time = 0.0
ACTION_COOLDOWN_SEC = 0.5

print("\n================================")
print("       FACE MATCHING SPPG")
print("================================")
print("R = Daftarkan wajah referensi")
print("T = Tes embedding dan similarity")
print("Q = Keluar")
print("================================")


while True:

    ret, frame = camera.read()

    if not ret:

        print("Gagal mengambil gambar.")
        break

    # Membalik tampilan kamera
    frame = cv2.flip(frame, 1)

    current_embedding = None

    faces = RetinaFace.detect_faces(
        img_path=frame,
        threshold=0.5
    )

    face_data = (
        next(iter(faces.values()), None)
        if isinstance(faces, dict) and len(faces) > 0
        else None
    )

    if face_data is not None:

        landmarks = face_data["landmarks"]

        aligned_face = align_face(
            frame,
            landmarks
        )

        if aligned_face is not None:

            current_embedding = extract_embedding(
                aligned_face
            )

            x1, y1, x2, y2 = map(
                int,
                face_data["facial_area"]
            )

            # Menggambar kotak wajah
            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                2
            )

            cv2.imshow(
                "Aligned Face",
                aligned_face
            )

            # Menampilkan similarity
            if reference_embedding is not None:

                score = cosine_similarity(
                    reference_embedding,
                    current_embedding
                )

                cv2.putText(
                    frame,
                    f"Similarity: {score:.4f}",
                    (x1, max(y1 - 10, 25)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2
                )

    else:

        cv2.putText(
            frame,
            "No Face Detected",
            (20, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (0, 0, 255),
            2
        )

    cv2.imshow(
        "Face Matching - SPPG",
        frame
    )

    key = cv2.waitKey(1) & 0xFF
    now = time.time()


    # ==================================
    # TOMBOL R: DAFTARKAN WAJAH
    # ==================================

    if key == ord("r") and (now - last_action_time) >= ACTION_COOLDOWN_SEC:
        last_action_time = now

        if current_embedding is not None:

            reference_embedding = (
                current_embedding.copy()
            )

            show_embedding_info(
                "WAJAH REFERENSI",
                reference_embedding
            )

            print(
                "\nWajah referensi berhasil didaftarkan!"
            )

        else:

            print(
                "\nWajah belum terdeteksi!"
            )


    # ==================================
    # TOMBOL T: TES EMBEDDING
    # ==================================

    if key == ord("t") and (now - last_action_time) >= ACTION_COOLDOWN_SEC:
        last_action_time = now

        if current_embedding is not None:

            show_embedding_info(
                "WAJAH SEKARANG",
                current_embedding
            )

            if reference_embedding is not None:

                score = cosine_similarity(
                    reference_embedding,
                    current_embedding
                )

                print(
                    "\nCosine Similarity:",
                    round(score, 6)
                )

            else:

                print(
                    "\nDaftarkan wajah referensi terlebih dahulu!"
                )

        else:

            print(
                "\nWajah belum terdeteksi!"
            )


    # ==================================
    # TOMBOL Q: KELUAR
    # ==================================

    if key == ord("q"):

        break


# ==================================
# 7. MENUTUP KAMERA
# ==================================

camera.release()

cv2.destroyAllWindows()

print("\nProgram Face Matching selesai.")