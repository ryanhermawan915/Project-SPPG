import os
import requests
from flask import Flask, request, jsonify, render_template_string

API_BASE_URL = os.environ.get("FACE_API_URL", "http://127.0.0.1:5000")
WEB_PORT = int(os.environ.get("TEST_WEB_PORT", "5001"))

web_app = Flask(__name__)

HTML_PAGE = """
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Uji Web Model SPPG (Multi-Orang)</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 1040px; margin: 24px auto; padding: 0 16px; background: #f5f7fa; color: #1f2937; }
    h1 { margin-bottom: 4px; }
    .sub { color: #4b5563; margin-top: 0; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px; }
    .video-box { position: relative; background: #111827; border-radius: 8px; overflow: hidden; aspect-ratio: 4/3; display: flex; align-items: center; justify-content: center; }
    video, canvas { width: 100%; height: 100%; object-fit: cover; }
    .controls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; align-items: center; }
    button, select, input[type="text"], input[type="number"] { padding: 8px 12px; border-radius: 6px; border: 1px solid #d1d5db; font-size: 14px; }
    button { background: #2563eb; color: #fff; border: none; cursor: pointer; font-weight: 600; }
    button.secondary { background: #4b5563; }
    button.success { background: #059669; }
    button.danger { background: #dc2626; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .ok { background: #d1fae5; color: #065f46; }
    .warn { background: #fee2e2; color: #991b1b; }
    .idle { background: #e5e7eb; color: #374151; }
    .subject-list { max-height: 220px; overflow-y: auto; border: 1px solid #f3f4f6; border-radius: 8px; padding: 8px; margin-top: 8px; }
    .subject-row { display: flex; align-items: center; justify-content: space-between; padding: 6px 4px; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    pre { background: #111827; color: #f9fafb; padding: 12px; border-radius: 8px; overflow-x: auto; font-size: 12px; }
  </style>
</head>
<body>
  <h1>Pengujian Web Model SPPG (Multi-Orang)</h1>
  <p class="sub">Halaman uji terpisah dari <code>app.py</code>. Mendukung 2 orang hari ini hingga 5–30+ orang besok.</p>

  <div class="grid">
    <div class="card">
      <h3>Kamera / Sumber Gambar</h3>
      <div class="video-box">
        <video id="video" autoplay playsinline muted></video>
        <canvas id="canvas" style="display:none;"></canvas>
      </div>
      <div class="controls">
        <button id="btnStartCam" type="button">Nyalakan Kamera</button>
        <button id="btnStopCam" class="secondary" type="button">Matikan Kamera</button>
        <label style="font-size:13px;">
          Jumlah foto enroll kamera:
          <input id="camShotCount" type="number" min="1" max="6" value="3" style="width:58px; padding:5px 8px;" />
        </label>
      </div>
      <div style="margin-top: 12px;">
        <label><strong>Atau pilih file gambar (bisa pilih beberapa untuk enroll):</strong></label><br />
        <input id="fileInput" type="file" accept="image/*" multiple style="margin-top: 6px;" />
      </div>
    </div>

    <div class="card">
      <h3>Kelola Subjek Uji (<span id="totalSubjects">0</span> Orang)</h3>
      <div class="controls">
        <input id="newSubjectName" type="text" placeholder="Nama / NIP baru (misal: Harton)" style="flex:1;" />
        <button id="btnAddSubject" class="secondary" type="button">+ Tambah Orang</button>
      </div>
      <div id="subjectList" class="subject-list"></div>

      <h3 style="margin-top: 14px;">1. Daftarkan Wajah (/api/enroll)</h3>
      <div class="controls">
        <select id="enrollSubjectSelect" style="flex:1;"></select>
        <button id="btnEnrollCam" class="success" type="button">Enroll Kamera</button>
        <button id="btnEnrollFile" type="button">Enroll File</button>
      </div>

      <h3 style="margin-top: 14px;">2. Uji Verifikasi (/api/verify)</h3>
      <div class="controls">
        <select id="verifySubjectSelect" style="flex:1;"></select>
        <button id="btnVerifyCam" type="button">Verifikasi Kamera</button>
        <button id="btnVerifyFile" class="secondary" type="button">Verifikasi File</button>
      </div>
    </div>
  </div>

  <div class="card" style="margin-top: 16px;">
    <h3>Hasil Respons Endpoint</h3>
    <div id="summary" style="margin-bottom: 10px;">Belum ada pengujian dijalankan.</div>
    <pre id="output">{}</pre>
  </div>

  <script>
    const STORAGE_KEY = "sppg_test_subjects_v1";
    let subjects = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || [
      { id: "subj_1", name: "Orang_1", embedding: null },
      { id: "subj_2", name: "Orang_2", embedding: null }
    ];

    const video = document.getElementById("video");
    const canvas = document.getElementById("canvas");
    const fileInput = document.getElementById("fileInput");
    let stream = null;
    let isBusy = false;

    const actionButtons = [
      "btnAddSubject",
      "btnEnrollCam",
      "btnEnrollFile",
      "btnVerifyCam",
      "btnVerifyFile"
    ];

    function setBusy(busy, statusText = "") {
      isBusy = busy;
      actionButtons.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.disabled = busy;
      });
      if (busy && statusText) {
        document.getElementById("summary").innerHTML = `<span class="badge idle">PROSES</span> ${statusText}`;
      }
    }

    function saveSubjects() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    }

    function renderSubjects() {
      saveSubjects();
      document.getElementById("totalSubjects").textContent = subjects.length;

      const listEl = document.getElementById("subjectList");
      const enrollSel = document.getElementById("enrollSubjectSelect");
      const verifySel = document.getElementById("verifySubjectSelect");

      const prevEnroll = enrollSel.value;
      const prevVerify = verifySel.value;

      listEl.innerHTML = "";
      enrollSel.innerHTML = "";
      verifySel.innerHTML = "";

      subjects.forEach((s, idx) => {
        const row = document.createElement("div");
        row.className = "subject-row";
        const badge = s.embedding
          ? '<span class="badge ok">Terdaftar</span>'
          : '<span class="badge idle">Belum</span>';
        row.innerHTML = `
          <div><strong>${idx + 1}. ${s.name}</strong> ${badge}</div>
          <div>
            <button class="secondary" style="padding:4px 8px;font-size:12px;" onclick="resetEmbedding('${s.id}')">Reset</button>
            <button class="danger" style="padding:4px 8px;font-size:12px;" onclick="removeSubject('${s.id}')">Hapus</button>
          </div>
        `;
        listEl.appendChild(row);

        enrollSel.add(new Option(`${idx + 1}. ${s.name}`, s.id));
        verifySel.add(new Option(`Cek ke: ${idx + 1}. ${s.name}`, s.id));
      });

      if (subjects.some((s) => s.id === prevEnroll)) enrollSel.value = prevEnroll;
      if (subjects.some((s) => s.id === prevVerify)) verifySel.value = prevVerify;
    }

    function addSubject() {
      if (isBusy) return;
      const inp = document.getElementById("newSubjectName");
      const name = inp.value.trim() || `Orang_${subjects.length + 1}`;
      const id = "subj_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      subjects.push({ id, name, embedding: null });
      inp.value = "";
      renderSubjects();
    }

    function resetEmbedding(id) {
      if (isBusy) return;
      const target = subjects.find((s) => s.id === id);
      if (target) {
        target.embedding = null;
        renderSubjects();
      }
    }

    function removeSubject(id) {
      if (isBusy) return;
      if (subjects.length <= 1) {
        alert("Minimal harus ada 1 subjek uji.");
        return;
      }
      subjects = subjects.filter((s) => s.id !== id);
      renderSubjects();
    }

    document.getElementById("btnAddSubject").onclick = addSubject;
    document.getElementById("newSubjectName").addEventListener("keydown", (e) => {
      if (e.key === "Enter") addSubject();
    });

    document.getElementById("btnStartCam").onclick = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        video.srcObject = stream;
      } catch (err) {
        alert("Gagal membuka kamera browser: " + err.message);
      }
    };

    document.getElementById("btnStopCam").onclick = () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        video.srcObject = null;
        stream = null;
      }
    };

    function captureFrameBlob() {
      return new Promise((resolve, reject) => {
        if (!video.videoWidth || !video.videoHeight) {
          reject(new Error("Kamera belum aktif atau frame belum siap."));
          return;
        }
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) reject(new Error("Gagal mengambil frame dari kamera."));
          else resolve(blob);
        }, "image/jpeg", 0.88);
      });
    }

    function sleep(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function showResult(summaryHtml, dataObj) {
      document.getElementById("summary").innerHTML = summaryHtml;
      document.getElementById("output").textContent = JSON.stringify(dataObj, null, 2);
    }

    async function runEnroll(fromCamera) {
      if (isBusy) return;
      const id = document.getElementById("enrollSubjectSelect").value;
      const target = subjects.find((s) => s.id === id);
      if (!target) return;

      const formData = new FormData();
      if (fromCamera) {
        const rawCount = parseInt(document.getElementById("camShotCount").value, 10) || 3;
        const shotCount = Math.min(6, Math.max(1, rawCount));
        setBusy(true, `Mengambil ${shotCount} foto untuk enroll <strong>${target.name}</strong>...`);
        for (let i = 0; i < shotCount; i++) {
          const blob = await captureFrameBlob();
          formData.append("images", blob, `capture_${i + 1}.jpg`);
          if (i < shotCount - 1) await sleep(250);
        }
      } else {
        if (!fileInput.files.length) {
          alert("Pilih minimal 1 file gambar terlebih dahulu.");
          return;
        }
        setBusy(true, `Mengirim ${fileInput.files.length} file untuk enroll <strong>${target.name}</strong>...`);
        for (const f of fileInput.files) {
          formData.append("images", f, f.name);
        }
      }

      try {
        const res = await fetch("/proxy/enroll", { method: "POST", body: formData });
        const data = await res.json();
        const meanEmb = data?.data?.mean_embedding;
        const validCount = data?.data?.valid_count ?? 0;

        if (meanEmb && validCount > 0) {
          target.embedding = meanEmb;
          renderSubjects();
          showResult(
            `<span class="badge ok">ENROLL BERHASIL</span> untuk <strong>${target.name}</strong> (valid: ${validCount}/${data.data.total_images})`,
            data
          );
        } else {
          showResult(`<span class="badge warn">ENROLL GAGAL</span> untuk <strong>${target.name}</strong>.`, data);
        }
      } finally {
        setBusy(false);
      }
    }

    async function runVerify(fromCamera) {
      if (isBusy) return;
      const id = document.getElementById("verifySubjectSelect").value;
      const target = subjects.find((s) => s.id === id);
      if (!target || !target.embedding) {
        alert(`Data wajah untuk '${target?.name || id}' belum didaftarkan!`);
        return;
      }

      const formData = new FormData();
      if (fromCamera) {
        setBusy(true, `Memverifikasi wajah kamera ke target <strong>${target.name}</strong>...`);
        const blob = await captureFrameBlob();
        formData.append("image", blob, "probe.jpg");
      } else {
        if (!fileInput.files.length) {
          alert("Pilih 1 file gambar uji terlebih dahulu.");
          return;
        }
        setBusy(true, `Memverifikasi file ke target <strong>${target.name}</strong>...`);
        formData.append("image", fileInput.files[0], fileInput.files[0].name);
      }
      formData.append("reference_embeddings", JSON.stringify(target.embedding));

      try {
        const res = await fetch("/proxy/verify", { method: "POST", body: formData });
        const data = await res.json();

        const badgeClass = data.matched ? "ok" : "warn";
        const simText = typeof data.similarity === "number" ? data.similarity.toFixed(4) : "-";
        const liveScoreText = typeof data.liveness_score === "number" ? data.liveness_score.toFixed(4) : "-";
        const msText = data?.timing_ms?.total_ms ?? "-";

        showResult(
          `<span class="badge ${badgeClass}">${data.status?.toUpperCase() || "RESULT"}</span> ` +
          `Target: <strong>${target.name}</strong> | ` +
          `Liveness: <strong>${data.liveness_status}</strong> (${liveScoreText}) | ` +
          `Sim: <strong>${simText}</strong> | ` +
          `Waktu: <strong>${msText} ms</strong><br/>` +
          `<em>${data.message || ""}</em>`,
          data
        );
      } finally {
        setBusy(false);
      }
    }

    document.getElementById("btnEnrollCam").onclick = () => runEnroll(true).catch((e) => { setBusy(false); alert(e.message); });
    document.getElementById("btnEnrollFile").onclick = () => runEnroll(false).catch((e) => { setBusy(false); alert(e.message); });
    document.getElementById("btnVerifyCam").onclick = () => runVerify(true).catch((e) => { setBusy(false); alert(e.message); });
    document.getElementById("btnVerifyFile").onclick = () => runVerify(false).catch((e) => { setBusy(false); alert(e.message); });

    renderSubjects();
  </script>
</body>
</html>
"""


@web_app.route("/", methods=["GET"])
def home():
    return render_template_string(HTML_PAGE), 200


@web_app.route("/proxy/enroll", methods=["POST"])
def proxy_enroll():
    files = []
    for f in request.files.getlist("images"):
        files.append(("images", (f.filename or "image.jpg", f.read(), f.mimetype or "image/jpeg")))

    form_data = {k: v for k, v in request.form.items()}
    resp = requests.post(f"{API_BASE_URL}/api/enroll", files=files, data=form_data, timeout=120)
    return jsonify(resp.json()), resp.status_code


@web_app.route("/proxy/verify", methods=["POST"])
def proxy_verify():
    files = {}
    if "image" in request.files:
        f = request.files["image"]
        files["image"] = (f.filename or "probe.jpg", f.read(), f.mimetype or "image/jpeg")

    form_data = {k: v for k, v in request.form.items()}
    resp = requests.post(f"{API_BASE_URL}/api/verify", files=files, data=form_data, timeout=120)
    return jsonify(resp.json()), resp.status_code


if __name__ == "__main__":
    web_app.run(
        host="0.0.0.0",
        port=WEB_PORT,
        debug=False,
        threaded=True,
        ssl_context="adhoc",
    )