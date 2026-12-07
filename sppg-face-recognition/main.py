
import cv2

# Membuka kamera laptop
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    print("Kamera tidak dapat dibuka!")
    exit()

print("Kamera berhasil dibuka!")
print("Tekan Q untuk keluar.")

while True:
    ret, frame = camera.read()

    if not ret:
        print("Gagal mengambil gambar.")
        break

    # Membalik gambar secara horizontal
    frame = cv2.flip(frame, 1)

    # Menampilkan kamera
    cv2.imshow("Face Recognition SPPG", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

camera.release()
cv2.destroyAllWindows()
