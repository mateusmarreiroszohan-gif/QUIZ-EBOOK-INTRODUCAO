/* ===== ESTADO DO QUIZ ===== */
let currentIndex = 0;
const respostas = {}; // id da questão -> array de índices selecionados

/* ===== ELEMENTOS DOM ===== */
const homeScreen = document.getElementById("home");
const quizScreen = document.getElementById("quiz");
const resultScreen = document.getElementById("result");

const startBtn = document.getElementById("start-btn");
const restartBtn = document.getElementById("restart-btn");

const quizCard = document.getElementById("quiz-card");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const finishBtn = document.getElementById("finish-btn");

const progressText = document.getElementById("progress-text");
const currentQ = document.getElementById("current-q");
const progressFill = document.getElementById("progress-fill");

const scoreBig = document.getElementById("score-big");
const percentEl = document.getElementById("percent");
const classificationEl = document.getElementById("classification");
const reviewList = document.getElementById("review-list");

const TOTAL = QUESTOES.length;

/* ===== INICIAR ===== */
startBtn.addEventListener("click", () => {
  homeScreen.classList.remove("active");
  homeScreen.classList.add("hidden");
  quizScreen.classList.remove("hidden");
  quizScreen.classList.add("active");
  currentIndex = 0;
  renderQuestao();
});

restartBtn.addEventListener("click", () => {
  resultScreen.classList.remove("active");
  resultScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
  homeScreen.classList.add("active");
  currentIndex = 0;
  Object.keys(respostas).forEach(k => delete respostas[k]);
});

/* ===== RENDERIZAR QUESTÃO ===== */
function renderQuestao() {
  const q = QUESTOES[currentIndex];
  quizCard.innerHTML = "";

  const section = document.createElement("div");
  section.className = "question";

  const tipoLabel = document.createElement("p");
  tipoLabel.className = "tipo";
  tipoLabel.textContent =
    q.tipo === "multipla" ? "MÚLTIPLA ESCOLHA" :
    q.tipo === "vf" ? "VERDADEIRO OU FALSO" : "ESCOLHA ÚNICA";
  section.appendChild(tipoLabel);

  const h3 = document.createElement("h3");
  h3.textContent = q.enunciado;
  section.appendChild(h3);

  const opcoes = document.createElement("div");
  opcoes.className = "opcoes";

  q.alternativas.forEach((alt, i) => {
    const label = document.createElement("label");
    label.className = "opcao";

    const input = document.createElement("input");
    input.type = q.tipo === "multipla" ? "checkbox" : "radio";
    input.name = `q${q.id}`;
    input.value = i;
    input.disabled = false;

    if (respostas[q.id] && respostas[q.id].includes(i)) {
      input.checked = true;
      label.classList.add("selecionada");
    }

    input.addEventListener("change", () => {
      atualizarSelecao(q.id, i);
      validar();
    });

    const span = document.createElement("span");
    span.textContent = alt.texto;

    label.appendChild(input);
    label.appendChild(span);
    opcoes.appendChild(label);
  });

  section.appendChild(opcoes);
  quizCard.appendChild(section);

  atualizarControles();
  atualizarProgresso();
}

function atualizarSelecao(qId, indice) {
  if (!respostas[qId]) respostas[qId] = [];
  const idx = respostas[qId].indexOf(indice);
  if (idx >= 0) {
    respostas[qId].splice(idx, 1);
  } else {
    const q = QUESTOES[currentIndex];
    if (q.tipo !== "multipla") {
      respostas[qId] = [indice];
    } else {
      respostas[qId].push(indice);
    }
  }
}

/* ===== NAVEGAÇÃO ===== */
function atualizarControles() {
  const q = QUESTOES[currentIndex];
  const respondido = respostas[q.id] && respostas[q.id].length > 0;
  const valido = validarResposta(q);

  prevBtn.classList.toggle("hidden", currentIndex === 0);
  nextBtn.classList.toggle("hidden", currentIndex === TOTAL - 1);
  finishBtn.classList.toggle("hidden", currentIndex !== TOTAL - 1);

  nextBtn.disabled = !respondido || !valido;
  finishBtn.disabled = !respondido || !valido;
}

function validar() {
  atualizarControles();
}

function validarResposta(q) {
  const sel = respostas[q.id] || [];
  if (q.tipo === "multipla") {
    const corretas = q.alternativas
      .map((a, i) => a.correta ? i : null)
      .filter(x => x !== null);
    const incorretas = q.alternativas
      .map((a, i) => !a.correta ? i : null)
      .filter(x => x !== null);
    const todasCorretas = corretas.every(c => sel.includes(c));
    const semIncorretas = !incorretas.some(c => sel.includes(c));
    return todasCorretas && semIncorretas;
  }
  return sel.length === 1;
}

prevBtn.addEventListener("click", () => {
  if (currentIndex > 0) {
    currentIndex--;
    renderQuestao();
  }
});

nextBtn.addEventListener("click", () => {
  if (currentIndex < TOTAL - 1) {
    currentIndex++;
    renderQuestao();
  }
});

finishBtn.addEventListener("click", mostrarResultado);

/* ===== PROGRESSO ===== */
function atualizarProgresso() {
  currentQ.textContent = currentIndex + 1;
  progressText.textContent = `Questão ${currentIndex + 1} de ${TOTAL}`;
  const pct = ((currentIndex + 1) / TOTAL) * 100;
  progressFill.style.width = `${pct}%`;
}

/* ===== RESULTADO ===== */
function mostrarResultado() {
  let acertos = 0;

  QUESTOES.forEach(q => {
    const sel = respostas[q.id] || [];
    if (q.tipo === "multipla") {
      const corretas = q.alternativas
        .map((a, i) => a.correta ? i : null)
        .filter(x => x !== null);
      const incorretas = q.alternativas
        .map((a, i) => !a.correta ? i : null)
        .filter(x => x !== null);
      const ok = corretas.every(c => sel.includes(c)) &&
                 !incorretas.some(c => sel.includes(c));
      if (ok) acertos++;
    } else {
      const corretaIdx = q.alternativas.findIndex(a => a.correta);
      if (sel.includes(corretaIdx)) acertos++;
    }
  });

  const pontos = acertos * 10;
  const pct = Math.round((pontos / 100) * 100);
  const classificacao = classificar(pct);

  scoreBig.textContent = pontos;
  percentEl.textContent = `${pct}%`;
  classificationEl.textContent = classificacao;

  montarRevisao();

  quizScreen.classList.remove("active");
  quizScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");
  resultScreen.classList.add("active");
}

function classificar(pct) {
  if (pct >= 90) return "Excelente";
  if (pct >= 70) return "Bom";
  if (pct >= 50) return "Regular";
  return "Precisa estudar mais";
}

function montarRevisao() {
  reviewList.innerHTML = "";

  QUESTOES.forEach(q => {
    const sel = respostas[q.id] || [];
    const corretaIdx = q.alternativas.findIndex(a => a.correta);
    const acertou =
      q.tipo === "multipla"
        ? (() => {
            const corretas = q.alternativas
              .map((a, i) => a.correta ? i : null)
              .filter(x => x !== null);
            const incorretas = q.alternativas
              .map((a, i) => !a.correta ? i : null)
              .filter(x => x !== null);
            return corretas.every(c => sel.includes(c)) &&
                   !incorretas.some(c => sel.includes(c));
          })()
        : sel.includes(corretaIdx);

    const item = document.createElement("div");
    item.className = "review-item";

    const header = document.createElement("div");
    header.className = "review-header";
    header.textContent = `Questão ${q.id}`;
    item.appendChild(header);

    const enun = document.createElement("div");
    enun.className = "enunciado";
    enun.textContent = q.enunciado;
    item.appendChild(enun);

    const resp = document.createElement("div");
    resp.className = `resposta ${acertou ? "correta" : "errada"}`;
    resp.textContent = acertou
      ? "Sua resposta: CORRETA"
      : `Sua resposta: INCORRETA (correta: ${q.alternativas[corretaIdx].texto})`;
    item.appendChild(resp);

    const expl = document.createElement("div");
    expl.className = "explicacao";
    expl.textContent = q.explicacao;
    item.appendChild(expl);

    reviewList.appendChild(item);
  });
}