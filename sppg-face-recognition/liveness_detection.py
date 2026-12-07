
import os
import cv2
import torch
import numpy as np
import torch.nn.functional as F

from retinaface import RetinaFace

from src.model_lib.MiniFASNet import (
    MiniFASNetV2,
    MiniFASNetV1SE
)
from src.utility import parse_model_name, get_kernel
from src.generate_patches import CropImage


# ==========================================
# KONFIGURASI
# ==========================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_DIR = os.path.join(
    BASE_DIR, "resources", "anti_spoof_models"
)

MODEL_FILES = [
    "2.7_80x80_MiniFASNetV2.pth",
    "4_0_0_80x80_MiniFASNetV1SE.pth"
]

MODEL_MAPPING = {
    "MiniFASNetV2": MiniFASNetV2,
    "MiniFASNetV1SE": MiniFASNetV1SE
}


# ==========================================
# CLASS LIVENESS DETECTION
# ==========================================

class LivenessDetection:

    def __init__(self):

        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        self.cropper = CropImage()
        self.models = []

        print("Device:", self.device)

        self.load_models()

    # --------------------------------------
    # LOAD MODEL
    # --------------------------------------

    def load_models(self):

        for filename in MODEL_FILES:

            model_path = os.path.join(MODEL_DIR, filename)

            if not os.path.exists(model_path):
                raise FileNotFoundError(
                    f"Model tidak ditemukan: {model_path}"
                )

            h_input, w_input, model_type, scale = parse_model_name(filename)

            model_class = MODEL_MAPPING[model_type]

            kernel_size = get_kernel(h_input, w_input)

            model = model_class(
                conv6_kernel=kernel_size
            ).to(self.device)

            try:
                state_dict = torch.load(
                    model_path,
                    map_location=self.device,
                    weights_only=True
                )
            except TypeError:
                state_dict = torch.load(
                    model_path,
                    map_location=self.device
                )

            # Mengatasi checkpoint dengan prefix module.
            if any(key.startswith("module.") for key in state_dict.keys()):

                from collections import OrderedDict

                new_state_dict = OrderedDict()

                for key, value in state_dict.items():
                    new_state_dict[key.replace("module.", "", 1)] = value

                state_dict = new_state_dict

            model.load_state_dict(state_dict)
            model.eval()

            self.models.append({
                "model": model,
                "scale": scale,
                "width": w_input,
                "height": h_input,
                "name": filename
            })

            print("Model berhasil dimuat:", filename)

    # --------------------------------------
    # PREDIKSI SATU MODEL
    # --------------------------------------

    def predict_model(self, face_image, model):

        # Mengikuti ToTensor bawaan MiniFASNet:
        # HWC -> CHW, nilai piksel tetap 0-255.

        image_tensor = torch.from_numpy(
            np.ascontiguousarray(
                face_image.transpose(2, 0, 1)
            )
        ).float()

        image_tensor = image_tensor.unsqueeze(0).to(self.device)

        with torch.no_grad():

            output = model(image_tensor)

            probability = F.softmax(output, dim=1)

        return probability.cpu().numpy()

    # --------------------------------------
    # DETEKSI LIVENESS
    # --------------------------------------

    def detect(self, frame, bbox):

        x, y, w, h = bbox

        prediction = np.zeros((1, 3), dtype=np.float32)

        for item in self.models:

            face_patch = self.cropper.crop(
                org_img=frame,
                bbox=bbox,
                scale=item["scale"],
                out_w=item["width"],
                out_h=item["height"],
                crop=True
            )

            result = self.predict_model(
                face_patch,
                item["model"]
            )

            prediction += result

        label = int(np.argmax(prediction))

        score = float(
            prediction[0][label] / len(self.models)
        )

        if label == 1:
            status = "REAL"
        else:
            status = "FAKE"

        return status, score


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("Memuat MiniFASNet...")

    liveness = LivenessDetection()

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("Kamera tidak dapat dibuka.")
        return

    print("\nLiveness Detection berjalan.")
    print("Tekan Q untuk keluar.")

    try:

        while True:

            ret, frame = camera.read()

            if not ret:
                print("Gagal membaca kamera.")
                break

            # Mengikuti pengaturan tampilan kamera sebelumnya.
            frame = cv2.flip(frame, 1)

            faces = RetinaFace.detect_faces(
                img_path=frame,
                threshold=0.5
            )

            if isinstance(faces, dict):

                for face_data in faces.values():

                    facial_area = face_data["facial_area"]

                    x1, y1, x2, y2 = map(
                        int, facial_area
                    )

                    h_frame, w_frame = frame.shape[:2]

                    x1 = max(0, min(x1, w_frame - 1))
                    y1 = max(0, min(y1, h_frame - 1))
                    x2 = max(0, min(x2, w_frame - 1))
                    y2 = max(0, min(y2, h_frame - 1))

                    w = x2 - x1
                    h = y2 - y1

                    if w <= 0 or h <= 0:
                        continue

                    bbox = [x1, y1, w, h]

                    status, score = liveness.detect(
                        frame, bbox
                    )

                    if status == "REAL":
                        color = (0, 255, 0)
                    else:
                        color = (0, 0, 255)

                    cv2.rectangle(
                        frame,
                        (x1, y1),
                        (x2, y2),
                        color,
                        2
                    )

                    text = f"{status} | Score: {score:.2f}"

                    cv2.putText(
                        frame,
                        text,
                        (x1, max(y1 - 10, 25)),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        color,
                        2
                    )

            else:

                cv2.putText(
                    frame,
                    "No Face Detected",
                    (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (0, 0, 255),
                    2
                )

            cv2.imshow(
                "SPPG - MiniFASNet Liveness Detection",
                frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:

        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
