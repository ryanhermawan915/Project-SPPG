
import cv2
from retinaface import RetinaFace

# Membuka kamera laptop
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    print("Kamera tidak dapat dibuka!")
    exit()

print("RetinaFace Face Detection aktif!")
print("Tekan Q untuk keluar.")

while True:
    ret, frame = camera.read()

    if not ret:
        print("Gagal mengambil gambar.")
        break

    # Menyesuaikan orientasi kamera
    frame = cv2.flip(frame, 1)

    # Deteksi wajah menggunakan RetinaFace
    faces = RetinaFace.detect_faces(
        img_path=frame,
        threshold=0.8
    )

    # Memeriksa hasil deteksi
    if isinstance(faces, dict):

        for face_data in faces.values():

            # Mengambil koordinat wajah
            x1, y1, x2, y2 = face_data["facial_area"]

            # Menggambar kotak wajah
            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                2
            )

            # Menampilkan confidence
            confidence = face_data["score"]

            cv2.putText(
                frame,
                f"Face: {confidence:.2f}",
                (x1, y1 - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 0),
                2
            )

            # Mengambil facial landmarks
            landmarks = face_data["landmarks"]

            # Menggambar titik facial landmarks
            for point in landmarks.values():

                px = int(point[0])
                py = int(point[1])

                cv2.circle(
                    frame,
                    (px, py),
                    3,
                    (0, 0, 255),
                    -1
                )

    # Menampilkan hasil deteksi
    cv2.imshow(
        "RetinaFace - Face Detection SPPG",
        frame
    )

    # Keluar dengan tombol Q
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

camera.release()
cv2.destroyAllWindows()
