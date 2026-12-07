
import os
import glob
import onnxruntime as ort

# Lokasi folder model
MODEL_DIR = os.path.join(
    os.path.dirname(__file__),
    "models"
)

# Mencari file ONNX
model_files = glob.glob(
    os.path.join(MODEL_DIR, "*.onnx")
)

if not model_files:
    print("File ONNX tidak ditemukan!")
    exit()

# Menggunakan file ONNX pertama
model_path = model_files[0]

print("Model ditemukan:", os.path.basename(model_path))

# Memuat model
session = ort.InferenceSession(
    model_path,
    providers=["CPUExecutionProvider"]
)

# Memeriksa input model
print("\n=== INPUT MODEL ===")

for item in session.get_inputs():
    print("Nama:", item.name)
    print("Shape:", item.shape)
    print("Tipe:", item.type)

# Memeriksa output model
print("\n=== OUTPUT MODEL ===")

for item in session.get_outputs():
    print("Nama:", item.name)
    print("Shape:", item.shape)
    print("Tipe:", item.type)

print("\nModel berhasil dimuat!")
