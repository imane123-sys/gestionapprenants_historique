let students = JSON.parse(localStorage.getItem("students")) || [];
let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

let editId = null;
let lateStudentId = null;

function showPage(id) {
  document.querySelectorAll(".page").forEach((p) => p.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  if (id === "history") loadHistory();
  if (id === "stats") loadStats();
}

function openModal() {
  editId = null;
  document.getElementById("nom").value = "";
  document.getElementById("prenom").value = "";
  document.getElementById("groupe").value = "";
  document.getElementById("modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
}

/* AJOUT / MODIFICATION */
function saveStudent() {
  const nom = document.getElementById("nom").value.trim();
  const prenom = document.getElementById("prenom").value.trim();
  const groupe = document.getElementById("groupe").value.trim();

  if (!nom || !prenom || !groupe) {
    alert("Veuillez remplir tous les champs");
    return;
  }

  if (editId) {
    // modifier
    students = students.map((s) =>
      s.id === editId ? { ...s, nom, prenom, groupe } : s
    );
  } else {
    // ajouter
    students.push({
      id: Date.now(),
      nom,
      prenom,
      groupe,
    });
  }

  localStorage.setItem("students", JSON.stringify(students));
  closeModal();
  renderStudents();
}

function deleteStudent(id) {
  if (!confirm("Êtes-vous sûr de vouloir supprimer cet apprenant ?")) return;

  students = students.filter((s) => s.id !== id);
  localStorage.setItem("students", JSON.stringify(students));
  renderStudents();
}

function editStudent(id) {
  const s = students.find((x) => x.id === id);
  if (!s) return;

  editId = id;
  document.getElementById("nom").value = s.nom;
  document.getElementById("prenom").value = s.prenom;
  document.getElementById("groupe").value = s.groupe;

  document.getElementById("modal").classList.remove("hidden");
}

/* AFFICHAGE DES ÉTUDIANTS */
function renderStudents() {
  const tbody = document.getElementById("studentsTable");
  tbody.innerHTML = "";

  students.forEach((s) => {
    tbody.innerHTML += `
      <tr>
        <td class="border p-2">${s.nom}</td>
        <td class="border p-2">${s.prenom}</td>
        <td class="border p-2">${s.groupe}</td>
        <td class="border p-2 text-center space-x-2">
          <button onclick="editStudent(${s.id})" class="text-blue-600">✏️ </button>
          <button onclick="deleteStudent(${s.id})" class="text-red-600">🗑</button>
        </td>
      </tr>
    `;
  });
}

/* PRÉSENCE */
function loadAttendanceList() {
  const tbody = document.getElementById("attendanceTable");
  tbody.innerHTML = "";

  students.forEach((s) => {
    tbody.innerHTML += `
      <tr>
        <td class="border p-2">${s.nom}</td>
        <td class="border p-2">${s.prenom}</td>
        <td class="border p-2">${s.groupe}</td>
        <td class="border p-2 text-center space-x-1">
          <button onclick="mark(${s.id}, 'present')" class="bg-green-500 text-white px-2 py-1 rounded">Présent</button>
          <button onclick="mark(${s.id}, 'absent')" class="bg-red-500 text-white px-2 py-1 rounded">Absent</button>
          <button onclick="mark(${s.id}, 'late')" class="bg-yellow-500 text-white px-2 py-1 rounded">En retard</button>
        </td>
      </tr>
    `;
  });
}

function mark(studentId, status) {
  if (status === "late") {
    openLateModal(studentId);
    return;
  }

  attendance.push({
    id: Date.now(),
    studentId,
    status,
    date: new Date().toISOString().split("T")[0],
  });

  localStorage.setItem("attendance", JSON.stringify(attendance));
  alert("Présence enregistrée avec succès");
}

function openLateModal(studentId) {
  lateStudentId = studentId;
  const timeEl = document.getElementById("late-time");
  const pdfEl = document.getElementById("late-pdf");
  if (timeEl) timeEl.value = "";
  if (pdfEl) pdfEl.value = "";
  const modal = document.getElementById("lateModal");
  if (modal) modal.classList.remove("hidden");
}

function closeLateModal() {
  lateStudentId = null;
  const timeEl = document.getElementById("late-time");
  const pdfEl = document.getElementById("late-pdf");
  if (timeEl) timeEl.value = "";
  if (pdfEl) pdfEl.value = "";
  const modal = document.getElementById("lateModal");
  if (modal) modal.classList.add("hidden");
}

function submitLateMark() {
  const time = document.getElementById("late-time").value;
  const fileInput = document.getElementById("late-pdf");
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (!time) {
    alert("Veuillez saisir l'heure d'arrivée.");
    return;
  }

  if (!file) {
    alert("Veuillez fournir le motif au format PDF.");
    return;
  }

  if (file.type !== "application/pdf") {
    alert("Le fichier doit être un PDF.");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const pdfData = e.target.result; // data URL

    const attendanceId = Date.now();
    // store PDF motif separately in localStorage under 'motifs'
    const motifs = JSON.parse(localStorage.getItem("motifs") || "{}");
    motifs[attendanceId] = { pdfData, pdfName: file.name };
    localStorage.setItem("motifs", JSON.stringify(motifs));

    attendance.push({
      id: attendanceId,
      studentId: lateStudentId,
      status: "late",
      date: new Date().toISOString().split("T")[0],
      time,
      pdfKey: attendanceId,
      pdfName: file.name,
    });

    localStorage.setItem("attendance", JSON.stringify(attendance));
    closeLateModal();
    alert("Retard enregistré avec succès");
  };

  reader.readAsDataURL(file);
}

function loadHistory() {
  const box = document.getElementById("historyList");
  box.innerHTML = "";

  const motifs = JSON.parse(localStorage.getItem("motifs") || "{}");

  attendance.forEach((a) => {
    const s = students.find((st) => st.id === a.studentId);
    const motif = a.pdfKey ? motifs[a.pdfKey] : null;
    box.innerHTML += `
      <div class="border p-3 mb-2 rounded">
        <b>${s ? s.nom + " " + s.prenom : "—"}</b><br>
        Date : ${a.date}<br>
        Statut : ${a.status}${a.time ? ` - Heure : ${a.time}` : ""}<br>
        ${
          motif
            ? `<a href="${motif.pdfData}" download="${motif.pdfName}" target="_blank" class="text-blue-600">Télécharger le motif (PDF)</a>`
            : ""
        }
      </div>
    `;
  });
}

/* STATISTIQUES */
function loadStats() {
  document.getElementById("stat-present").textContent = attendance.filter(
    (a) => a.status === "present"
  ).length;

  document.getElementById("stat-absent").textContent = attendance.filter(
    (a) => a.status === "absent"
  ).length;

  document.getElementById("stat-late").textContent = attendance.filter(
    (a) => a.status === "late"
  ).length;
}

renderStudents();

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
}

function toggleTheme() {
  const isDark = document.body.classList.contains("dark");
  const theme = isDark ? "light" : "dark";
  localStorage.setItem("theme", theme);
  applyTheme(theme);
}

(function initTheme() {
  const saved = localStorage.getItem("theme");
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);
})();
