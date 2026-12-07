
import cv2
import numpy as np
from retinaface import RetinaFace

# Ukuran hasil alignment
OUTPUT_SIZE = 112

# Lima titik wajah standar (ArcFace template)
REFERENCE_POINTS = np.array([
    [38.2946, 51.6963],  # Mata kiri pada gambar
    [73.5318, 51.5014],  # Mata kanan pada gambar
    [56.0252, 71.7366],  # Hidung
    [41.5493, 92.3655],  # Mulut kiri
    [70.7299, 92.2041]   # Mulut kanan
], dtype=np.float32)


def align_face(image, landmarks):

    # Mengambil lima titik facial landmarks
    source_points = np.array([
        landmarks["right_eye"],
        landmarks["left_eye"],
        landmarks["nose"],
        landmarks["mouth_right"],
        landmarks["mouth_left"]
    ], dtype=np.float32)

    # Menghitung transformasi wajah
    transform, _ = cv2.estimateAffinePartial2D(
        source_points,
        REFERENCE_POINTS,
        method=cv2.LMEDS
    )

    if transform is None:
        return None

    # Menghasilkan wajah yang sudah disejajarkan
    aligned_face = cv2.warpAffine(
        image,
        transform,
        (OUTPUT_SIZE, OUTPUT_SIZE),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT
    )

    return aligned_face


# Membuka kamera
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    print("Kamera tidak dapat dibuka!")
    exit()

print("Face Alignment aktif!")
print("Tekan Q untuk keluar.")

while True:

    ret, frame = camera.read()

    if not ret:
        print("Gagal mengambil gambar.")
        break

    # Menyesuaikan orientasi kamera
    frame = cv2.flip(frame, 1)

    # Deteksi wajah
    faces = RetinaFace.detect_faces(
        img_path=frame,
        threshold=0.8
    )

    if isinstance(faces, dict):

        for face_data in faces.values():

            landmarks = face_data["landmarks"]

            # Proses alignment
            aligned_face = align_face(frame, landmarks)

            if aligned_face is not None:

                cv2.imshow(
                    "Aligned Face - SPPG",
                    aligned_face
                )

                # Menampilkan kotak wajah pada kamera
                x1, y1, x2, y2 = face_data["facial_area"]

                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    (0, 255, 0),
                    2
                )

    cv2.imshow("Original Camera", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

camera.release()
cv2.destroyAllWindows()
