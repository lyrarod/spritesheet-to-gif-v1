let frames = [];
let img = new Image();
const statusEl = document.getElementById("status");
const previewEl = document.getElementById("preview");

// Processa a imagem carregada
document.getElementById("fileInput").onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  img.src = url;
  img.onload = () => {
    statusEl.textContent = `Imagem carregada: ${img.width}x${img.height}px`;
    // Limpa preview
    previewEl.innerHTML = "";
  };
  img.onerror = () => {
    statusEl.textContent = "Erro ao carregar imagem.";
  };
};

// Extrai os frames com base em linhas e colunas
function processImage() {
  const cols = parseInt(document.getElementById("cols").value);
  const rows = parseInt(document.getElementById("rows").value);

  if (!img.src) {
    alert("Por favor, selecione uma imagem primeiro.");
    return;
  }

  const frameWidth = img.width / cols;
  const frameHeight = img.height / rows;

  frames = [];

  const tempCanvas = document.createElement("canvas");
  const tempCtx = tempCanvas.getContext("2d");
  tempCanvas.width = frameWidth;
  tempCanvas.height = frameHeight;

  previewEl.innerHTML = ""; // Limpa preview

  // Array para armazenar os dados dos frames
  const frameData = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      tempCtx.clearRect(0, 0, frameWidth, frameHeight);
      tempCtx.drawImage(
        img,
        x * frameWidth,
        y * frameHeight,
        frameWidth,
        frameHeight,
        0,
        0,
        frameWidth,
        frameHeight
      );

      // Pega os pixels
      const imageData = tempCtx.getImageData(0, 0, frameWidth, frameHeight);
      const pixels = imageData.data;

      // Verifica se é vazio (todos transparentes ou cor sólida de fundo)
      const isEmpty = isFrameEmpty(pixels);

      const frameImg = new Image();
      frameImg.src = tempCanvas.toDataURL();
      frameData.push({ img: frameImg, empty: isEmpty });
    }
  }

  // Remove quadros vazios do final
  while (frameData.length > 0 && frameData[frameData.length - 1].empty) {
    frameData.pop();
  }

  // Atualiza o array de frames
  frames = frameData.map((item) => item.img);

  // Mostra no preview
  frameData.forEach((item, i) => {
    const div = document.createElement("div");
    div.className = "frame";
    div.style.width = frameWidth + "px";
    div.style.height = frameHeight + "px";
    if (item.empty) {
      div.style.opacity = "0.3"; // Quadro vazio fica semitransparente
      div.title = "Ignorado (vazio)";
    }
    const imgEl = document.createElement("img");
    imgEl.src = item.img.src;
    imgEl.style.width = "100%";
    imgEl.style.height = "100%";
    div.appendChild(imgEl);
    previewEl.appendChild(div);
  });

  statusEl.textContent = `✅ ${frames.length} frames úteis extraídos (vazios do final removidos).`;
}

// Verifica se um frame é vazio (fundo transparente ou cor sólida)
function isFrameEmpty(pixels) {
  const threshold = 10; // Quantos pixels não transparentes são aceitos?
  let nonAlphaPixels = 0;

  // Percorre os pixels (RGBA: 4 valores por pixel)
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];

    // Se o pixel tem cor visível (alfa > 0 e não é só fundo)
    if (a > 0) {
      // Opcional: ignora cores de chroma key (ex: verde 0x00FF00)
      // if ((r === 0 && g === 255 && b === 0)) continue; // fundo verde

      nonAlphaPixels++;
      if (nonAlphaPixels > threshold) {
        return false; // Tem conteúdo visível
      }
    }
  }

  return true; // É vazio
}

// Gera o GIF
function generateGIF() {
  if (frames.length === 0) {
    alert(
      'Nenhum frame para gerar GIF. Clique em "Processar Spritesheet" primeiro.'
    );
    return;
  }

  const gif = new GIF({
    workers: 2,
    quality: 10,
    width: frames[0].width,
    height: frames[0].height,
    transparent: true,
    repeat: 0,
    workerScript: "gif.worker.js",
    debug: true,
  });

  // Usa canvas temporário para cada frame
  frames.forEach((frame) => {
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = frame.width;
    tempCanvas.height = frame.height;
    const ctx = tempCanvas.getContext("2d");
    ctx.drawImage(frame, 0, 0);
    gif.addFrame(ctx, { delay: 100, copy: true });
  });

  statusEl.textContent = "🔄 Gerando GIF...";

  gif.on("finished", (blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "animacao.gif";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    statusEl.textContent = "✅ GIF gerado e baixado!";
  });

  gif.on("error", (err) => {
    console.error(err);
    statusEl.textContent = "❌ Erro ao gerar GIF.";
  });

  gif.render();
}
