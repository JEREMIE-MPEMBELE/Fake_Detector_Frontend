const API_URL = "https://fake-detector-9sb4.onrender.com/predict";

const newsInput = document.getElementById("newsInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const clearBtn = document.getElementById("clearBtn");
const charCount = document.getElementById("charCount");
const resultBox = document.getElementById("resultBox");
const predictionBadge = document.getElementById("predictionBadge");
const confidenceText = document.getElementById("confidenceText");
const realPercent = document.getElementById("realPercent");
const fakePercent = document.getElementById("fakePercent");
const realBar = document.getElementById("realBar");
const fakeBar = document.getElementById("fakeBar");
const errorBox = document.getElementById("errorBox");

function updateCharCount() {
  const len = newsInput.value.length;
  charCount.textContent = `${len} caractère${len > 1 ? "s" : ""}`;
}

function formatApiError(errData, status) {
  if (!errData || !errData.detail) {
    return `Erreur HTTP ${status}`;
  }
  if (typeof errData.detail === "string") {
    return errData.detail;
  }
  if (Array.isArray(errData.detail)) {
    return errData.detail
      .map((item) => (typeof item === "string" ? item : item.msg || JSON.stringify(item)))
      .join(" | ");
  }
  return JSON.stringify(errData.detail);
}

async function runAnalysis() {
  const text = newsInput.value.trim();
  errorBox.classList.add("hidden");

  if (!text) {
    errorBox.textContent = "Merci d'entrer un texte avant de lancer l'analyse.";
    errorBox.classList.remove("hidden");
    return;
  }

  analyzeBtn.disabled = true;
  clearBtn.disabled = true;
  analyzeBtn.textContent = "Analyse en cours...";

  const wakeupTimer = setTimeout(() => {
    if (!analyzeBtn.disabled) return;
    errorBox.textContent =
      "Le serveur Render est en cours de réveil (cold start), merci de patienter quelques secondes...";
    errorBox.classList.remove("hidden");
  }, 3500);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    clearTimeout(wakeupTimer);
    errorBox.classList.add("hidden");

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(formatApiError(errData, response.status));
    }

    const data = await response.json();
    const isFake = data.prediction === "Fake";
    const rPct = (data.probabilities.Real * 100).toFixed(2);
    const fPct = (data.probabilities.Fake * 100).toFixed(2);

    predictionBadge.textContent = data.prediction;
    predictionBadge.className = `badge ${isFake ? "fake" : "real"}`;
    confidenceText.textContent = `Confiance : ${(data.confidence * 100).toFixed(2)} %`;

    realPercent.textContent = `${rPct} %`;
    fakePercent.textContent = `${fPct} %`;
    realBar.style.width = `${rPct}%`;
    fakeBar.style.width = `${fPct}%`;

    resultBox.classList.remove("hidden");
  } catch (err) {
    clearTimeout(wakeupTimer);
    errorBox.textContent = `Impossible de contacter l'API (${API_URL}) : ${err.message}`;
    errorBox.classList.remove("hidden");
  } finally {
    analyzeBtn.disabled = false;
    clearBtn.disabled = false;
    analyzeBtn.textContent = "Analyser le texte";
  }
}

newsInput.addEventListener("input", updateCharCount);

newsInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    runAnalysis();
  }
});

analyzeBtn.addEventListener("click", runAnalysis);

clearBtn.addEventListener("click", () => {
  newsInput.value = "";
  updateCharCount();
  realBar.style.width = "0%";
  fakeBar.style.width = "0%";
  resultBox.classList.add("hidden");
  errorBox.classList.add("hidden");
});
