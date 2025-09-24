const url_candidatos = "https://raw.githubusercontent.com/CesarMCuellarCha/apis/main/candidatos.json";
const url_Admin = "https://raw.githubusercontent.com/CesarMCuellarCha/apis/main/administrador.json";

if (!localStorage.getItem("electionStatus")) localStorage.setItem("electionStatus", "closed");

const lblEstado = document.getElementById("lblEstado");
const ESTADO_BADGE_BASE_CLASSES = "hero__status badge rounded-pill px-3 py-2 fs-6";
const contCandidatos = document.getElementById("candidatos");
const panelAdmin = document.getElementById("adminPanel");
const btnAdmin = document.getElementById("btnAdmin");
const btnIniciar = document.getElementById("btnIniciar");
const btnCerrar = document.getElementById("btnCerrar");
const btnReiniciar = document.getElementById("btnReiniciar");
const seccionResultados = document.getElementById("resultados");
const listaResultados = document.getElementById("listaResultados");

let candidatos = [];
let adminOK = false;

const FOTOS_LOCALES = {
  1: "img/1img.jpg",
  2: "img/2mag.jpg",
  3: "img/3mag.jpg",
  4: "img/4mag.png",
};

function setEstadoBadge() {
  const st = localStorage.getItem("electionStatus");
  if (!lblEstado) return;
  lblEstado.textContent = st === "open" ? "abiertas" : "cerradas";
  lblEstado.className = `${ESTADO_BADGE_BASE_CLASSES} ${st === "open" ? "badge-open" : "badge-closed"}`;
}

function pintarCandidatos() {
  let html = "";
  candidatos.forEach(c => {
    const votos = parseInt(localStorage.getItem(`votes_${c.id}`) || "0", 10);
    html += `
      <div class="col-12 col-sm-6 col-lg-4">
        <div class="card shadow-sm h-100">
          <div class="card-header text-center fw-bold">${(c.programa || c.nombre || "CANDIDATO").toUpperCase()}</div>
          <div class="card-body text-center">
            <img src="${c.foto}" alt="Foto de ${c.nombre || c.programa}" class="img-fluid candidate-photo border" data-id="${c.id}">
            <div class="mt-3 small">
              <div><strong>Aprendiz:</strong> ${c.nombre ?? "NN"}</div>
              <div><strong>Ficha:</strong> ${c.ficha ?? "####"}</div>
            </div>
          </div>
          <div class="card-footer d-flex justify-content-between align-items-center">
            <span class="small">Votos: <strong id="v_${c.id}">${votos}</strong></span>
          </div>
        </div>
      </div>
    `;
  });
  contCandidatos.innerHTML = html;
  document.querySelectorAll('#candidatos img.candidate-photo').forEach(img => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = '1';
      const id = Number(img.dataset.id);
      img.src = FOTOS_LOCALES[id] || 'img/4mag.png';
    });
  });
  actualizarResultados();
}

function actualizarResultados() {
  if (!seccionResultados || !listaResultados) return;
  const st = localStorage.getItem("electionStatus");
  if (st === "open") { seccionResultados.classList.add("d-none"); return; }
  seccionResultados.classList.remove("d-none");

  const ranking = candidatos
    .map(c => ({ ...c, votos: parseInt(localStorage.getItem(`votes_${c.id}`) || "0", 10) }))
    .sort((a, b) => b.votos - a.votos);

  listaResultados.innerHTML = `
    <ul class="list-group">
      ${ranking.map(c => `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <span class="fw-semibold">${(c.programa || c.nombre).toUpperCase()}</span>
          <span class="badge bg-primary rounded-pill">${c.votos}</span>
        </li>
      `).join("")}
    </ul>
  `;
}

function votar(idCandidato) {
  const st = localStorage.getItem("electionStatus");
  if (st !== "open") { alert("Las elecciones estÃ¡n cerradas."); return; }

  const candidato = candidatos.find(c => c.id === idCandidato);
  if (!candidato) return;

  const ok = confirm(`Â¿Seguro que deseas votar por: ${candidato.nombre || candidato.programa}?`);
  if (!ok) return;

  const key = `votes_${idCandidato}`;
  const actual = parseInt(localStorage.getItem(key) || "0", 10);
  localStorage.setItem(key, String(actual + 1));

  const lbl = document.getElementById(`v_${idCandidato}`);
  if (lbl) lbl.textContent = actual + 1;

  actualizarResultados();
}

contCandidatos.addEventListener("click", e => {
  const img = e.target.closest("img[data-id]");
  if (!img) return;
  votar(Number(img.dataset.id));
});

btnAdmin.addEventListener("click", async () => {
  try {
    const doc = prompt("Usuario:");
    const pass = prompt("ContraseÃ±a:");
    if (!doc || !pass) return;

    const res = await fetch(url_Admin);
    const data = await res.json();

    if (String(data.username) === String(doc) && String(data.password) === String(pass)) {
      adminOK = true;
      panelAdmin.classList.remove("d-none");
      alert("Acceso concedido.");
    } else {
      alert("Credenciales invÃ¡lidas.");
    }
  } catch (e) {
    alert("Error validando administrador.");
  }
});

btnIniciar.addEventListener("click", () => {
  if (!adminOK) { alert("Solo el administrador puede iniciar."); return; }
  localStorage.setItem("electionStatus", "open");
  setEstadoBadge();
  actualizarResultados();
});

btnCerrar.addEventListener("click", () => {
  if (!adminOK) { alert("Solo el administrador puede cerrar."); return; }
  localStorage.setItem("electionStatus", "closed");
  setEstadoBadge();
  actualizarResultados();
});

btnReiniciar.addEventListener("click", () => {
  if (!adminOK) { alert("Solo el administrador puede reiniciar."); return; }
  if (!confirm("Esto borrarÃ¡ todos los votos. Â¿Continuar?")) return;
  candidatos.forEach(c => localStorage.removeItem(`votes_${c.id}`));
  localStorage.setItem("electionStatus", "closed");
  setEstadoBadge();
  pintarCandidatos();
});

async function init() {
  setEstadoBadge();
  try {
    const res = await fetch(url_candidatos);
    const data = await res.json();

    candidatos = data.map((c, i) => ({
      id: i + 1,
      nombre: [c.nombre, c.apellido].filter(Boolean).join(" ").trim() || `Candidato ${i + 1}`,
      programa: c.curso ?? "Programa",
      ficha: c.ficha != null ? String(c.ficha) : "####",
      foto: (c.foto && String(c.foto).trim()) || FOTOS_LOCALES[i + 1] || "img/4mag.png"
    }));
  } catch (e) {
    alert("Error cargando candidatos. Se usarÃ¡n valores por defecto.");
    candidatos = [
      { id: 1, nombre: "Candidato 1", programa: "Programa A", ficha: "12345", foto: FOTOS_LOCALES[1] },
      { id: 2, nombre: "Candidato 2", programa: "Programa B", ficha: "67890", foto: FOTOS_LOCALES[2] },
      { id: 3, nombre: "Candidato 3", programa: "Programa C", ficha: "54321", foto: FOTOS_LOCALES[3] },
      { id: 4, nombre: "Voto en blanco", programa: "Programa", ficha: "00000", foto: FOTOS_LOCALES[4] },
    ];
  }
  pintarCandidatos();
}

init();





