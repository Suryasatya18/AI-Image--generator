const promptForm = document.querySelector(".prompt-form");
const themeToggle = document.querySelector(".theme-toggle");
const promptBtn = document.querySelector(".prompt-btn");
const promptInput = document.querySelector(".prompt-input");
const generateBtn = document.querySelector(".generate-btn");
const galleryGrid = document.querySelector(".gallery-grid");
const modelSelect = document.getElementById("model-select");
const countSelect = document.getElementById("count-select");
const ratioSelect = document.getElementById("ratio-select");

// Your API key
const API_KEY = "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";

const examplePrompts = [
  "A magic forest with glowing plants and fairy homes among giant mushrooms",
  "An old steampunk airship floating through golden clouds at sunset",
  "A future Mars colony with glass domes and gardens against red mountains",
  "A dragon sleeping on gold coins in a crystal cave",
];

(() => {
  const savedTheme = localStorage.getItem("theme");
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDarkTheme = savedTheme === "dark" || (!savedTheme && systemPrefersDark);
  document.body.classList.toggle("dark-theme", isDarkTheme);
  themeToggle.querySelector("i").className = isDarkTheme ? "fa-solid fa-sun" : "fa-solid fa-moon";
})();

// ✅ Add missing theme toggle click
themeToggle.addEventListener("click", () => {
  const isDarkTheme = document.body.classList.toggle("dark-theme");
  localStorage.setItem("theme", isDarkTheme ? "dark" : "light");
  themeToggle.querySelector("i").className = isDarkTheme ? "fa-solid fa-sun" : "fa-solid fa-moon";
});

const getImageDimensions = (aspectRatio, baseSize = 512) => {
  const [w, h] = aspectRatio.split("/").map(Number);
  const factor = baseSize / Math.sqrt(w * h);
  return {
    width: Math.floor((w * factor) / 16) * 16,
    height: Math.floor((h * factor) / 16) * 16,
  };
};

const updateImageCard = (index, imageUrl) => {
  const card = document.getElementById(`img-card-${index}`);
  if (!card) return;
  card.classList.remove("loading");
  card.innerHTML = `
    <img class="result-img" src="${imageUrl}" />
    <div class="img-overlay">
      <a href="${imageUrl}" class="img-download-btn" title="Download Image" download>
        <i class="fa-solid fa-download"></i>
      </a>
    </div>`;
};

const generateImages = async (model, count, ratio, prompt) => {
  const { width, height } = getImageDimensions(ratio);
  const url = `https://api-inference.huggingface.co/models/${model}`;
  generateBtn.disabled = true;

  const tasks = Array.from({ length: count }, async (_, i) => {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { width, height },
        }),
      });

      if (!res.ok) throw new Error((await res.json())?.error || "API Error");

      const contentType = res.headers.get("content-type");

      if (contentType.includes("application/json")) {
        const result = await res.json();
        const imageBase64 = result[0]?.image || result.image || null;
        if (!imageBase64) throw new Error("No image returned from model");
        updateImageCard(i, `data:image/png;base64,${imageBase64}`);
      } else {
        const blob = await res.blob();
        updateImageCard(i, URL.createObjectURL(blob));
      }
    } catch (err) {
      console.error(err);
      const card = document.getElementById(`img-card-${i}`);
      if (card) {
        card.classList.replace("loading", "error");
        card.querySelector(".status-text").textContent = "Error! See console.";
      }
    }
  });

  await Promise.allSettled(tasks);
  generateBtn.disabled = false;
};

const createImageCards = (model, count, ratio, prompt) => {
  galleryGrid.innerHTML = "";
  for (let i = 0; i < count; i++) {
    galleryGrid.innerHTML += `
      <div class="img-card loading" id="img-card-${i}" style="aspect-ratio: ${ratio}">
        <div class="status-container">
          <div class="spinner"></div>
          <i class="fa-solid fa-triangle-exclamation"></i>
          <p class="status-text">Generating...</p>
        </div>
      </div>`;
  }

  document.querySelectorAll(".img-card").forEach((card, i) => {
    setTimeout(() => card.classList.add("animate-in"), 100 * i);
  });

  generateImages(model, count, ratio, prompt);
};

promptForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const model = modelSelect.value;
  const count = parseInt(countSelect.value) || 1;
  const ratio = ratioSelect.value || "1/1";
  const prompt = promptInput.value.trim();
  if (!model || !prompt) return;
  createImageCards(model, count, ratio, prompt);
});

promptBtn.addEventListener("click", () => {
  const example = examplePrompts[Math.floor(Math.random() * examplePrompts.length)];
  promptInput.focus();
  promptInput.value = "";
  promptBtn.disabled = true;
  promptBtn.style.opacity = "0.5";
  let i = 0;
  const typing = setInterval(() => {
    if (i < example.length) {
      promptInput.value += example.charAt(i);
      i++;
    } else {
      clearInterval(typing);
      promptBtn.disabled = false;
      promptBtn.style.opacity = "0.8";
    }
  }, 10);
});
