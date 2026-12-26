const FILTER_GROUPS = [
  { id: "tone", name: "Màu sắc & Ánh sáng", icon: "◐", description: "Thay đổi nhiệt độ màu, độ tương phản và độ bão hòa để tạo tính cảm xúc của ảnh." },
  { id: "detail", name: "Làm mờ & Làm nét", icon: "◌", description: "Điều chỉnh độ mềm mại, độ nét và chiều sâu của các chi tiết ảnh." },
  { id: "art", name: "Nghệ thuật & Hội họa", icon: "✳", description: "Biến ảnh thành nét vẽ, màu poster và hiệu ứng minh họa." },
  { id: "style", name: "Biến dạng & Tạo kiểu", icon: "⌘", description: "Lật ảnh, tạo điểm ảnh và thêm hiệu ứng thị giác phá cách." },
  { id: "texture", name: "Kết cấu & Nhiễu hạt", icon: "▦", description: "Thêm hạt phim, sắc thái đơn sắc và lớp phủ kết cấu." },
];

const FILTER_PRESETS = {
  tone: [
    { name: "Nguyên bản", values: { brightness: 100, contrast: 100, saturation: 100, warmth: 0 } },
    { name: "Ấm áp", values: { brightness: 103, contrast: 105, saturation: 112, warmth: 22 } },
    { name: "Mát lạnh", values: { brightness: 102, contrast: 104, saturation: 92, warmth: -22 } },
    { name: "Hoài cổ", values: { brightness: 105, contrast: 88, saturation: 78, warmth: 16, sepia: 28 } },
    { name: "Rực rỡ", values: { brightness: 104, contrast: 116, saturation: 145, warmth: 0 } },
    { name: "Đen trắng", values: { brightness: 103, contrast: 112, saturation: 0, warmth: 0 } },
  ],
  detail: [
    { name: "Mềm nhẹ", values: { blur: 1.5 } },
    { name: "Mờ sâu", values: { blur: 5 } },
    { name: "Nét", values: { sharpen: 1 } },
    { name: "Nét mạnh", values: { sharpen: 2 } },
  ],
  art: [
    { name: "Phác họa", values: { effect: "sketch" } },
    { name: "Poster", values: { effect: "poster" } },
    { name: "Màu nước", values: { brightness: 108, contrast: 82, saturation: 72, blur: 1.1, warmth: 5 } },
    { name: "Đơn sắc", values: { effect: "duotone" } },
  ],
  style: [
    { name: "Lật ngang", values: { effect: "mirror" } },
    { name: "Pixel", values: { effect: "pixelate" } },
    { name: "Âm bản", values: { effect: "invert" } },
    { name: "Vignette", values: { effect: "vignette" } },
  ],
  texture: [
    { name: "Hạt phim", values: { grain: 22, warmth: 6, contrast: 106 } },
    { name: "Hạt rõ", values: { grain: 55, contrast: 112 } },
    { name: "Sepia", values: { sepia: 72, saturation: 74, contrast: 94 } },
    { name: "Mơ màng", values: { blur: 0.6, brightness: 110, contrast: 88, saturation: 118, grain: 8 } },
  ],
};

const ADJUSTMENTS = [
  { key: "brightness", label: "Độ sáng", min: 30, max: 180, unit: "%", initial: 100 },
  { key: "contrast", label: "Tương phản", min: 30, max: 180, unit: "%", initial: 100 },
  { key: "saturation", label: "Bão hòa", min: 0, max: 200, unit: "%", initial: 100 },
  { key: "warmth", label: "Nhiệt độ", min: -100, max: 100, unit: "", initial: 0 },
  { key: "blur", label: "Làm mờ", min: 0, max: 12, unit: " px", initial: 0, step: 0.1 },
  { key: "sharpen", label: "Làm nét", min: 0, max: 3, unit: "", initial: 0, step: 0.1 },
  { key: "grain", label: "Nhiễu hạt", min: 0, max: 70, unit: "%", initial: 0 },
];

let sourceImage = null;
let currentGroup = "tone";
let currentPreset = null;
let activeEffect = "";
let backgroundMask = null;
let pickingBackground = false;
let toastTimeout;
let renderFrame = 0;
const filterValues = Object.fromEntries(ADJUSTMENTS.map(({ key, initial }) => [key, initial]));
const $ = (selector) => document.querySelector(selector);

function showFilterToast(message) {
  const toast = $("#filterToast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 2300);
}

function renderGroups() {
  const container = $("#filterCategories");
  container.replaceChildren();
  FILTER_GROUPS.forEach((group) => {
    const button = document.createElement("button");
    button.className = `filter-category${group.id === currentGroup ? " active" : ""}`;
    button.type = "button";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(group.id === currentGroup));
    button.innerHTML = `<span class="filter-category-icon" aria-hidden="true">${group.icon}</span><span>${group.name}</span>`;
    button.addEventListener("click", () => {
      currentGroup = group.id;
      currentPreset = null;
      renderGroups();
      renderPresets();
      $("#activeFilterLabel").textContent = "Tùy chỉnh";
    });
    container.append(button);
  });

  const info = $("#filterInfoGrid");
  info.replaceChildren();
  FILTER_GROUPS.forEach((group, index) => {
    const card = document.createElement("article");
    card.className = "filter-info-card";
    card.innerHTML = `<span>0${index + 1} / FILTER</span><h3>${group.name}</h3><p>${group.description}</p>`;
    info.append(card);
  });
}

function renderPresets() {
  const container = $("#filterPresets");
  container.replaceChildren();
  FILTER_PRESETS[currentGroup].forEach((preset) => {
    const button = document.createElement("button");
    button.className = `filter-preset${currentPreset === preset.name ? " active" : ""}`;
    button.type = "button";
    const sample = document.createElement("span");
    sample.className = "preset-sample";
    sample.style.filter = presetPreviewFilter(preset.values);
    const label = document.createElement("span");
    label.className = "preset-label";
    label.textContent = preset.name;
    button.append(sample, label);
    button.addEventListener("click", () => applyPreset(preset));
    container.append(button);
  });
}

function presetPreviewFilter(values) {
  const filters = [];
  if (values.brightness) filters.push(`brightness(${values.brightness}%)`);
  if (values.contrast) filters.push(`contrast(${values.contrast}%)`);
  if (values.saturation !== undefined) filters.push(`saturate(${values.saturation}%)`);
  if (values.sepia) filters.push(`sepia(${values.sepia}%)`);
  if (values.blur) filters.push(`blur(${Math.min(values.blur, 2)}px)`);
  if (values.effect === "invert") filters.push("invert(1)");
  if (values.effect === "sketch") filters.push("grayscale(1) contrast(1.7)");
  if (values.effect === "duotone") filters.push("grayscale(1) sepia(1) hue-rotate(160deg)");
  if (values.effect === "pixelate") filters.push("contrast(1.3) saturate(.8)");
  return filters.join(" ") || "none";
}

function renderAdjustments() {
  const container = $("#adjustmentControls");
  ADJUSTMENTS.forEach((item) => {
    const control = document.createElement("div");
    control.className = "adjustment-control";
    const label = document.createElement("label");
    label.htmlFor = `adjust-${item.key}`;
    label.textContent = item.label;
    const output = document.createElement("output");
    output.id = `adjust-${item.key}-value`;
    const input = document.createElement("input");
    input.id = `adjust-${item.key}`;
    input.type = "range";
    input.min = item.min;
    input.max = item.max;
    input.step = item.step || 1;
    input.value = item.initial;
    input.addEventListener("input", () => {
      filterValues[item.key] = Number(input.value);
      output.value = `${input.value}${item.unit}`;
      output.textContent = output.value;
      currentPreset = null;
      renderPresets();
      $("#activeFilterLabel").textContent = "Tùy chỉnh";
      queueRender(activeEffect);
    });
    output.value = `${item.initial}${item.unit}`;
    output.textContent = output.value;
    control.append(label, output, input);
    container.append(control);
  });
}

function applyPreset(preset) {
  ADJUSTMENTS.forEach(({ key, initial }) => { filterValues[key] = initial; });
  const adjustmentValues = Object.fromEntries(
    ADJUSTMENTS.filter(({ key }) => Object.prototype.hasOwnProperty.call(preset.values, key)).map(({ key }) => [key, preset.values[key]])
  );
  Object.assign(filterValues, adjustmentValues);
  activeEffect = preset.values.effect || "";
  if (preset.values.effect === "sketch" || preset.values.effect === "poster" || preset.values.effect === "pixelate" || preset.values.effect === "mirror" || preset.values.effect === "invert" || preset.values.effect === "vignette" || preset.values.effect === "duotone") {
    filterValues.brightness = 100;
    filterValues.contrast = 100;
    filterValues.saturation = 100;
  }
  currentPreset = preset.name;
  ADJUSTMENTS.forEach((item) => {
    const input = $(`#adjust-${item.key}`);
    const output = $(`#adjust-${item.key}-value`);
    input.value = filterValues[item.key];
    output.value = `${filterValues[item.key]}${item.unit}`;
    output.textContent = output.value;
  });
  renderPresets();
  $("#activeFilterLabel").textContent = preset.name;
  queueRender(activeEffect);
}

function queueRender(effect) {
  cancelAnimationFrame(renderFrame);
  renderFrame = requestAnimationFrame(() => renderImage(effect));
}

function renderImage(effect = "") {
  if (!sourceImage) return;
  const canvas = $("#filterCanvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    showFilterToast("Không thể xử lý ảnh trên trình duyệt này.");
    return;
  }
  canvas.width = sourceImage.width;
  canvas.height = sourceImage.height;
  context.save();
  if (effect === "mirror") {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  const values = filterValues;
  const blur = Math.max(0, values.blur);
  context.filter = `brightness(${values.brightness}%) contrast(${values.contrast}%) saturate(${values.saturation}%) sepia(${Math.max(0, values.warmth) * 0.35}%) hue-rotate(${values.warmth < 0 ? values.warmth * 0.35 : 0}deg) blur(${blur}px)`;
  if (effect === "pixelate") {
    const factor = Math.max(10, Math.round(Math.min(canvas.width, canvas.height) / 34));
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.ceil(canvas.width / factor));
    small.height = Math.max(1, Math.ceil(canvas.height / factor));
    const smallContext = small.getContext("2d");
    smallContext.filter = context.filter;
    smallContext.drawImage(sourceImage, 0, 0, small.width, small.height);
    context.filter = "none";
    context.imageSmoothingEnabled = false;
    context.drawImage(small, 0, 0, canvas.width, canvas.height);
  } else {
    context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
  }
  context.restore();

  if (effect === "invert") {
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = 255 - pixels.data[i];
      pixels.data[i + 1] = 255 - pixels.data[i + 1];
      pixels.data[i + 2] = 255 - pixels.data[i + 2];
    }
    context.putImageData(pixels, 0, 0);
  } else if (effect === "poster") {
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = Math.round(pixels.data[i] / 64) * 64;
      pixels.data[i + 1] = Math.round(pixels.data[i + 1] / 64) * 64;
      pixels.data[i + 2] = Math.round(pixels.data[i + 2] / 64) * 64;
    }
    context.putImageData(pixels, 0, 0);
  } else if (effect === "sketch") {
    applySketch(context, canvas.width, canvas.height);
  } else if (effect === "duotone") {
    applyDuotone(context, canvas.width, canvas.height);
  } else if (values.sharpen > 0) {
    applySharpen(context, canvas.width, canvas.height, values.sharpen);
  }
  if (effect === "vignette") applyVignette(context, canvas.width, canvas.height);
  if (values.grain > 0) applyGrain(context, canvas.width, canvas.height, values.grain);
  applyBackgroundMask(context, canvas.width, canvas.height);
}

function applySketch(context, width, height) {
  const source = context.getImageData(0, 0, width, height);
  const output = context.createImageData(width, height);
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i++) {
    const offset = i * 4;
    gray[i] = Math.round(source.data[offset] * 0.299 + source.data[offset + 1] * 0.587 + source.data[offset + 2] * 0.114);
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const edge = Math.abs(gray[index] - gray[Math.min(gray.length - 1, index + 1)]) + Math.abs(gray[index] - gray[Math.min(gray.length - 1, index + width)]);
      const shade = Math.max(0, 255 - edge * 2.4);
      const offset = index * 4;
      output.data[offset] = shade;
      output.data[offset + 1] = shade;
      output.data[offset + 2] = shade;
      output.data[offset + 3] = 255;
    }
  }
  context.putImageData(output, 0, 0);
}

function applyDuotone(context, width, height) {
  const pixels = context.getImageData(0, 0, width, height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const lightness = (pixels.data[i] * 0.299 + pixels.data[i + 1] * 0.587 + pixels.data[i + 2] * 0.114) / 255;
    pixels.data[i] = Math.round(34 + lightness * 176);
    pixels.data[i + 1] = Math.round(47 + lightness * 154);
    pixels.data[i + 2] = Math.round(66 + lightness * 130);
  }
  context.putImageData(pixels, 0, 0);
}

function applySharpen(context, width, height, amount) {
  if (width < 3 || height < 3) return;
  const original = context.getImageData(0, 0, width, height);
  const source = original.data;
  const output = context.createImageData(width, height);
  const target = output.data;
  const strength = Math.min(1.5, amount * 0.32);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const surrounding = source[index - 4 + channel] + source[index + 4 + channel] + source[index - width * 4 + channel] + source[index + width * 4 + channel];
        target[index + channel] = Math.max(0, Math.min(255, source[index + channel] * (1 + 4 * strength) - surrounding * strength));
      }
      target[index + 3] = source[index + 3];
    }
  }
  context.putImageData(output, 0, 0);
}

function applyVignette(context, width, height) {
  const gradient = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.2, width / 2, height / 2, Math.max(width, height) * 0.72);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(1, "rgba(0,0,0,0.68)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function applyGrain(context, width, height, amount) {
  const pixels = context.getImageData(0, 0, width, height);
  let seed = 937;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const noise = ((seed / 2147483647) * 2 - 1) * amount * 0.82;
    pixels.data[i] = Math.max(0, Math.min(255, pixels.data[i] + noise));
    pixels.data[i + 1] = Math.max(0, Math.min(255, pixels.data[i + 1] + noise));
    pixels.data[i + 2] = Math.max(0, Math.min(255, pixels.data[i + 2] + noise));
  }
  context.putImageData(pixels, 0, 0);
}

function setImage(image) {
  sourceImage = image;
  backgroundMask = new Uint8Array(image.width * image.height);
  pickingBackground = false;
  $("#filterCanvas").classList.remove("hidden");
  $("#filterEmpty").classList.add("hidden");
  $("#resetFilters").disabled = false;
  $("#downloadImage").disabled = false;
  $("#compareImage").disabled = false;
  ["autoRemoveBackground", "pickBackground", "restoreBackground"].forEach((id) => { $(`#${id}`).disabled = false; });
  $("#pickBackground").classList.remove("is-active");
  $("#imageDimensions").textContent = `${image.width} × ${image.height} px`;
  queueRender();
}

function loadImage(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showFilterToast("Vui lòng chọn một tệp hình ảnh.");
    return;
  }
  const image = new Image();
  image.onload = () => {
    setImage(image);
    URL.revokeObjectURL(image.src);
  };
  image.onerror = () => {
    URL.revokeObjectURL(image.src);
    showFilterToast("Không thể mở ảnh này. Hãy thử chọn ảnh khác.");
  };
  image.src = URL.createObjectURL(file);
}

function resetFilters() {
  Object.assign(filterValues, Object.fromEntries(ADJUSTMENTS.map(({ key, initial }) => [key, initial])));
  ADJUSTMENTS.forEach((item) => {
    $(`#adjust-${item.key}`).value = item.initial;
    $(`#adjust-${item.key}-value`).value = `${item.initial}${item.unit}`;
    $(`#adjust-${item.key}-value`).textContent = `${item.initial}${item.unit}`;
  });
  currentPreset = null;
  activeEffect = "";
  renderPresets();
  $("#activeFilterLabel").textContent = "Ảnh gốc";
  queueRender();
}

function sourcePixels() {
  const canvas = document.createElement("canvas");
  canvas.width = sourceImage.width;
  canvas.height = sourceImage.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(sourceImage, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

function removeBySeed(seedX, seedY) {
  if (!sourceImage) return;
  const width = sourceImage.width;
  const height = sourceImage.height;
  const pixels = sourcePixels();
  const tolerance = Number($("#backgroundTolerance").value);
  const seedIndex = (seedY * width + seedX) * 4;
  const seed = [pixels[seedIndex], pixels[seedIndex + 1], pixels[seedIndex + 2]];
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  const seedPosition = seedY * width + seedX;
  queue[tail++] = seedPosition;
  visited[seedPosition] = 1;
  if (!backgroundMask) backgroundMask = new Uint8Array(width * height);

  while (head < tail) {
    const position = queue[head++];
    const x = position % width;
    const y = Math.floor(position / width);
    const offset = position * 4;
    const distance = Math.sqrt(
      (pixels[offset] - seed[0]) ** 2 +
      (pixels[offset + 1] - seed[1]) ** 2 +
      (pixels[offset + 2] - seed[2]) ** 2
    );
    if (distance > tolerance) continue;
    backgroundMask[position] = 1;

    const neighbors = [
      x > 0 ? position - 1 : -1,
      x < width - 1 ? position + 1 : -1,
      y > 0 ? position - width : -1,
      y < height - 1 ? position + width : -1,
    ];
    neighbors.forEach((neighbor) => {
      if (neighbor >= 0 && !visited[neighbor]) {
        visited[neighbor] = 1;
        queue[tail++] = neighbor;
      }
    });
  }
  queueRender(activeEffect);
  showFilterToast("Đã xóa vùng nền tương đồng.");
}

function autoRemoveBackground() {
  if (!sourceImage) return;
  const width = sourceImage.width;
  const height = sourceImage.height;
  const pixels = sourcePixels();
  backgroundMask = new Uint8Array(width * height);
  const corners = [
    [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1],
  ];
  const tolerance = Number($("#backgroundTolerance").value);

  corners.forEach(([x, y]) => {
    const offset = (y * width + x) * 4;
    const seed = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;
    const start = y * width + x;
    queue[tail++] = start;
    visited[start] = 1;

    while (head < tail) {
      const position = queue[head++];
      const px = position % width;
      const py = Math.floor(position / width);
      const pixelOffset = position * 4;
      const distance = Math.sqrt(
        (pixels[pixelOffset] - seed[0]) ** 2 +
        (pixels[pixelOffset + 1] - seed[1]) ** 2 +
        (pixels[pixelOffset + 2] - seed[2]) ** 2
      );
      if (distance > tolerance) continue;
      backgroundMask[position] = 1;
      [
        px > 0 ? position - 1 : -1,
        px < width - 1 ? position + 1 : -1,
        py > 0 ? position - width : -1,
        py < height - 1 ? position + width : -1,
      ].forEach((neighbor) => {
        if (neighbor >= 0 && !visited[neighbor]) {
          visited[neighbor] = 1;
          queue[tail++] = neighbor;
        }
      });
    }
  });
  queueRender(activeEffect);
  showFilterToast("Đã xóa nền tự động.");
}

function applyBackgroundMask(context, width, height) {
  if (!backgroundMask) return;
  const pixels = context.getImageData(0, 0, width, height);
  for (let i = 0; i < backgroundMask.length; i++) {
    if (backgroundMask[i]) pixels.data[i * 4 + 3] = 0;
  }
  context.putImageData(pixels, 0, 0);
}

function downloadFilteredImage() {
  const canvas = $("#filterCanvas");
  canvas.toBlob((blob) => {
    if (!blob) {
      showFilterToast("Không thể xuất ảnh. Hãy thử lại.");
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "image-filters.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showFilterToast("Đã tải ảnh đã chỉnh sửa.");
  }, "image/png");
}

function compareOriginal(pressed) {
  if (!sourceImage) return;
  if (pressed) {
    const canvas = $("#filterCanvas");
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.filter = "none";
    context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
  } else {
    queueRender();
  }
}

function init() {
  renderGroups();
  renderPresets();
  renderAdjustments();
  document.querySelectorAll("#filterImageInput, .filter-empty input[type='file']").forEach((input) => {
    input.addEventListener("change", (event) => {
      loadImage(event.target.files[0]);
      event.target.value = "";
    });
  });
  $("#resetFilters").addEventListener("click", resetFilters);
  $("#downloadImage").addEventListener("click", downloadFilteredImage);
  $("#autoRemoveBackground").addEventListener("click", autoRemoveBackground);
  $("#pickBackground").addEventListener("click", () => {
    pickingBackground = !pickingBackground;
    $("#pickBackground").classList.toggle("is-active", pickingBackground);
    showFilterToast(pickingBackground ? "Nhấn vào vùng nền trên ảnh." : "Đã tắt chọn điểm nền.");
  });
  $("#restoreBackground").addEventListener("click", () => {
    if (!sourceImage) return;
    backgroundMask = new Uint8Array(sourceImage.width * sourceImage.height);
    pickingBackground = false;
    $("#pickBackground").classList.remove("is-active");
    queueRender(activeEffect);
    showFilterToast("Đã khôi phục nền.");
  });
  $("#backgroundTolerance").addEventListener("input", (event) => {
    $("#backgroundToleranceValue").textContent = event.target.value;
  });
  $("#filterCanvas").addEventListener("click", (event) => {
    if (!pickingBackground || !sourceImage) return;
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(sourceImage.width - 1, Math.floor((event.clientX - bounds.left) / bounds.width * sourceImage.width)));
    const y = Math.max(0, Math.min(sourceImage.height - 1, Math.floor((event.clientY - bounds.top) / bounds.height * sourceImage.height)));
    removeBySeed(x, y);
  });
  const compareButton = $("#compareImage");
  compareButton.addEventListener("pointerdown", () => compareOriginal(true));
  ["pointerup", "pointerleave", "pointercancel"].forEach((eventName) => compareButton.addEventListener(eventName, () => compareOriginal(false)));
  const dropzone = $("#filterDropzone");
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
    loadImage(event.dataTransfer.files[0]);
  });
}

init();
