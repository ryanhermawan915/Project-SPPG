
import cv2
import numpy as np
import onnxruntime as ort
import os
import glob
from retinaface import RetinaFace

# Lokasi model ONNX
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

model_files = glob.glob(os.path.join(MODEL_DIR, "*.onnx"))

if not model_files:
    raise FileNotFoundError("Model ONNX tidak ditemukan!")

# Memuat model MobileFaceNet
session = ort.InferenceSession(
    model_files[0],
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

print("MobileFaceNet berhasil dimuat!")
print("Output embedding:", session.get_outputs()[0].shape)


# Template wajah untuk alignment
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

    aligned = cv2.warpAffine(
        image,
        transform,
        (112, 112)
    )

    return aligned


def extract_embedding(face):

    # Mengubah BGR menjadi RGB
    face = cv2.cvtColor(face, cv2.COLOR_BGR2RGB)

    # Normalisasi piksel sesuai preprocessing ArcFace
    face = face.astype(np.float32)
    face = (face - 127.5) / 128.0

    # Mengubah format HWC menjadi NCHW
    face = np.transpose(face, (2, 0, 1))

    # Menambahkan dimensi batch
    face = np.expand_dims(face, axis=0)

    # Menjalankan MobileFaceNet
    embedding = session.run(
        [output_name],
        {input_name: face}
    )[0]

    # Normalisasi embedding
    embedding = embedding.flatten()

    embedding = embedding / (
        np.linalg.norm(embedding) + 1e-10
    )

    return embedding


# Membuka kamera
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    raise RuntimeError("Kamera tidak dapat dibuka!")

print("Face Recognition - Feature Extraction aktif!")
print("Tekan Q untuk keluar.")

while True:

    ret, frame = camera.read()

    if not ret:
        print("Gagal mengambil gambar.")
        break

    # Menyesuaikan tampilan kamera
    frame = cv2.flip(frame, 1)

    # Deteksi wajah
    faces = RetinaFace.detect_faces(
        img_path=frame,
        threshold=0.8
    )

    if isinstance(faces, dict):

        for face_data in faces.values():

            landmarks = face_data["landmarks"]

            # Face Alignment
            aligned_face = align_face(frame, landmarks)

            if aligned_face is None:
                continue

            # Feature Extraction
            embedding = extract_embedding(aligned_face)

            # Menampilkan bounding box
            x1, y1, x2, y2 = face_data["facial_area"]

            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                "Face Embedding: 512D",
                (x1, y1 - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 0),
                2
            )

            # Menampilkan beberapa nilai embedding
            print(
                "Embedding:",
                embedding[:5],
                "| Dimensi:",
                len(embedding)
            )

            cv2.imshow("Aligned Face", aligned_face)

    cv2.imshow("MobileFaceNet - SPPG", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

camera.release()
cv2.destroyAllWindows()
