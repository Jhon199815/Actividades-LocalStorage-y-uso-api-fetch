const RUTAS = Object.freeze({
  cand: "https://raw.githubusercontent.com/CesarMCuellarCha/apis/main/candidatos.json",
  adm: "https://raw.githubusercontent.com/CesarMCuellarCha/apis/main/administrador.json"
});

const LLAVES = Object.freeze({
  estado: "electionStatus",
  voto: (id) => `votes_${id}`
});

const EST = Object.freeze({ abiertas: "open", cerradas: "closed" });

if (!localStorage.getItem(LLAVES.estado)) localStorage.setItem(LLAVES.estado, EST.cerradas);

const $estado = document.getElementById("lblEstado");
const $grid = document.getElementById("candidatos");
const $panel = document.getElementById("adminPanel");
const $btnAdm = document.getElementById("btnAdmin");
const $btnIni = document.getElementById("btnIniciar");
const $btnCie = document.getElementById("btnCerrar");
const $btnRei = document.getElementById("btnReiniciar");
const $secRes = document.getElementById("resultados");
const $lista = document.getElementById("listaResultados");

let dataCandidatos = [];
let adminActivo = false;

const FOTOS = { 1: "img/1img.jpg", 2: "img/2mag.jpg", 3: "img/3mag.jpg", 4: "img/4mag.png" };

const leerEstado = () => localStorage.getItem(LLAVES.estado);
const escribirEstado = (v) => localStorage.setItem(LLAVES.estado, v);
const leerVotos = (id) => parseInt(localStorage.getItem(LLAVES.voto(id)) || "0", 10);
const escribirVotos = (id, n) => localStorage.setItem(LLAVES.voto(id), String(n));

function actualizarEtiquetaEstado() {
  const st = leerEstado();
  if (!$estado) return;
  $estado.textContent = st === EST.abiertas ? "abiertas" : "cerradas";
  $estado.classList.remove("text-bg-secondary", "text-bg-success");
  $estado.classList.add(st === EST.abiertas ? "text-bg-success" : "text-bg-secondary");
  if ($secRes) $secRes.classList.toggle("d-none", st === EST.abiertas);
}

function crearTarjeta(c) {
  const col = document.createElement("div");
  col.className = "col-12 col-sm-6 col-lg-4";
  col.innerHTML = `
    <div class="card shadow-sm h-100">
      <div class="card-header text-center fw-bold">${String((c.programa || c.nombre || "CANDIDATO")).toUpperCase()}</div>
      <div class="card-body text-center">
        <img src="${c.foto}" alt="Foto de ${c.nombre || c.programa}" class="img-fluid candidate-photo border" data-id="${c.id}">
        <div class="mt-3 small">
          <div><strong>Aprendiz:</strong> ${c.nombre ?? "NN"}</div>
          <div><strong>Ficha:</strong> ${c.ficha ?? "####"}</div>
        </div>
      </div>
      <div class="card-footer d-flex justify-content-between align-items-center">
        <span class="small">Votos: <strong id="v_${c.id}">${leerVotos(c.id)}</strong></span>
      </div>
    </div>
  `;
  return col;
}

function renderCandidatos() {
  const frag = document.createDocumentFragment();
  dataCandidatos.forEach((c) => frag.appendChild(crearTarjeta(c)));
  $grid.innerHTML = "";
  $grid.appendChild(frag);
  document.querySelectorAll("#candidatos img.candidate-photo").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = "1";
      const id = Number(img.dataset.id);
      img.src = FOTOS[id] || "img/4mag.png";
    });
  });
  renderResultados();
}

function renderResultados() {
  if (!$lista || leerEstado() === EST.abiertas) return;
  const ranking = dataCandidatos.map((c) => ({ ...c, votos: leerVotos(c.id) })).sort((a, b) => b.votos - a.votos);
  $lista.innerHTML = `
    <ul class="list-group">
      ${ranking.map((c) => `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <span class="fw-semibold">${String((c.programa || c.nombre)).toUpperCase()}</span>
          <span class="badge bg-primary rounded-pill">${c.votos}</span>
        </li>
      `).join("")}
    </ul>
  `;
}

function emitirVoto(id) {
  if (leerEstado() !== EST.abiertas) { alert("Las elecciones están cerradas."); return; }
  const cand = dataCandidatos.find((x) => x.id === id);
  if (!cand) return;
  const ok = confirm(`¿Seguro que deseas votar por: ${cand.nombre || cand.programa}?`);
  if (!ok) return;
  const prev = leerVotos(id);
  escribirVotos(id, prev + 1);
  const $v = document.getElementById(`v_${id}`);
  if ($v) $v.textContent = prev + 1;
  renderResultados();
}

$grid.addEventListener("click", (e) => {
  const img = e.target.closest("img[data-id]");
  if (!img) return;
  emitirVoto(Number(img.dataset.id));
});

$btnAdm.addEventListener("click", async () => {
  try {
    const u = prompt("Usuario:");
    const p = prompt("Contraseña:");
    if (!u || !p) return;
    const res = await fetch(RUTAS.adm);
    const data = await res.json();
    if (String(data.username) === String(u) && String(data.password) === String(p)) {
      adminActivo = true;
      $panel.classList.remove("d-none");
      alert("Acceso concedido.");
    } else {
      alert("Credenciales inválidas.");
    }
  } catch {
    alert("Error validando administrador.");
  }
});

$btnIni.addEventListener("click", () => {
  if (!adminActivo) { alert("Solo el administrador puede iniciar."); return; }
  escribirEstado(EST.abiertas);
  actualizarEtiquetaEstado();
  renderResultados();
});

$btnCie.addEventListener("click", () => {
  if (!adminActivo) { alert("Solo el administrador puede cerrar."); return; }
  escribirEstado(EST.cerradas);
  actualizarEtiquetaEstado();
  renderResultados();
});

$btnRei.addEventListener("click", () => {
  if (!adminActivo) { alert("Solo el administrador puede reiniciar."); return; }
  if (!confirm("Esto borrará todos los votos. ¿Continuar?")) return;
  dataCandidatos.forEach((c) => localStorage.removeItem(LLAVES.voto(c.id)));
  escribirEstado(EST.cerradas);
  actualizarEtiquetaEstado();
  renderCandidatos();
});

async function arrancar() {
  actualizarEtiquetaEstado();
  try {
    const res = await fetch(RUTAS.cand);
    const data = await res.json();
    dataCandidatos = data.map((c, i) => ({
      id: i + 1,
      nombre: [c.nombre, c.apellido].filter(Boolean).join(" ").trim() || `Candidato ${i + 1}`,
      programa: c.curso ?? "Programa",
      ficha: c.ficha != null ? String(c.ficha) : "####",
      foto: (c.foto && String(c.foto).trim()) || FOTOS[i + 1] || "img/4mag.png"
    }));
  } catch {
    alert("Error cargando candidatos. Se usarán valores por defecto.");
    dataCandidatos = [
      { id: 1, nombre: "Candidato 1", programa: "Programa A", ficha: "12345", foto: FOTOS[1] },
      { id: 2, nombre: "Candidato 2", programa: "Programa B", ficha: "67890", foto: FOTOS[2] },
      { id: 3, nombre: "Candidato 3", programa: "Programa C", ficha: "54321", foto: FOTOS[3] },
      { id: 4, nombre: "Voto en blanco", programa: "Programa", ficha: "00000", foto: FOTOS[4] }
    ];
  }
  renderCandidatos();
}

arrancar();

