import { species } from "./rules.mjs?v=1";
import { sprite } from "./journey-art.mjs?v=polyone1";
import { habitats, setupJourneyDive } from "./journey-dive.mjs";
import {
  PUFFER,
  speciesAt,
  emptyTrialRecord,
  loadTrialRecord,
  registerHaul,
  saveTrialRecord,
  resetTrialRecord,
} from "./grandpa-rules.mjs";

const $ = (id) => document.getElementById(id);
const radioLine = "허허, 꼬마 선장! 그 녀석은 할아버지도 젊을 때 바위턱에서 봤지.";
let record = emptyTrialRecord();
let audio;
let radioNoise;
try {
  record = loadTrialRecord(localStorage);
} catch {
  $("storage-warning").hidden = false;
}

const dive = setupJourneyDive({
  onCatch: (index) => species[index].name + " 잡았다!",
  onFinish: registerCatch,
});

const choices = habitats.map((name, index) => {
  const item = document.createElement("div");
  item.className = "place";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "place";
  input.id = "place-" + index;
  const label = document.createElement("label");
  label.htmlFor = input.id;
  label.textContent = name;
  item.append(input, label);
  $("choices").append(item);
  return input;
});
$("places").onchange = () => {
  $("depart").disabled = false;
};

// 임시 연필 스케치. 둥근 몸과 가시로 물고기의 생김새를 남긴다.
function drawSketch() {
  const ctx = $("sketch").getContext("2d");
  ctx.strokeStyle = "#59483b";
  ctx.lineWidth = 1.6;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(27, 29);
  ctx.lineTo(13, 19);
  ctx.quadraticCurveTo(17, 29, 13, 39);
  ctx.lineTo(26, 34);
  ctx.bezierCurveTo(34, 55, 72, 54, 83, 34);
  ctx.bezierCurveTo(94, 13, 46, 0, 30, 22);
  ctx.quadraticCurveTo(27, 25, 27, 29);
  for (const [x, y, dx, dy] of [
    [36, 17, -3, -5], [46, 12, -2, -6], [59, 12, 1, -7], [72, 16, 4, -6],
    [36, 44, -4, 4], [48, 49, -1, 5], [62, 49, 2, 5], [74, 44, 4, 4],
    [41, 29, 4, -6], [54, 24, 4, -6], [49, 40, 4, -6], [62, 41, 4, -5],
  ]) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
  }
  ctx.moveTo(75, 28);
  ctx.arc(73, 28, 2, 0, Math.PI * 2);
  ctx.moveTo(78, 36);
  ctx.lineTo(83, 35);
  ctx.stroke();
}

function drawPhoto(canvas, index) {
  sprite(canvas.getContext("2d"), index, canvas.width / 2, canvas.height / 2, 4);
}

function renderBook() {
  const hasPuffer = record.counts[PUFFER] > 0;
  $("puffer-record").hidden = !hasPuffer;
  $("photo-empty").hidden = hasPuffer;

  const slots = species.flatMap(({ name }, index) => {
    if (index === PUFFER) return [];
    const slot = document.createElement("div");
    slot.className = "book-slot";
    if (record.counts[index] === 0) {
      slot.classList.add("empty");
      slot.textContent = "?";
      slot.setAttribute("aria-label", "빈 도감 칸");
    } else {
      const photo = document.createElement("canvas");
      photo.width = 96;
      photo.height = 46;
      photo.setAttribute("aria-hidden", "true");
      drawPhoto(photo, index);
      const title = document.createElement("strong");
      title.textContent = name;
      slot.append(photo, title);
    }
    return [slot];
  });
  $("empty-slots").replaceChildren(...slots);
}

function prepareRadio() {
  try {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    // The radio icon and message also work on devices without audio playback.
  }
}

function playRadio() {
  if (!audio || audio.state !== "running") return;
  const duration = 0.32;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1600;
  const volume = audio.createGain();
  noise.connect(filter).connect(volume).connect(audio.destination);
  const now = audio.currentTime;
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.32, now + 0.02);
  volume.gain.linearRampToValueAtTime(0, now + duration);
  noise.onended = () => {
    if (radioNoise === noise) radioNoise = null;
    noise.disconnect();
    filter.disconnect();
    volume.disconnect();
  };
  noise.start();
  radioNoise = noise;
}

function clearReturn() {
  $("return-note").hidden = true;
  $("radio").hidden = true;
  $("radio-message").textContent = "";
  if (radioNoise) {
    radioNoise.stop();
    radioNoise = null;
  }
}

function registerCatch(haul) {
  const total = haul.reduce((sum, count) => sum + count, 0);
  $("return-note").textContent = total
    ? "잡은 생물을 도감에 적었어요."
    : "배로 돌아왔어요. 다시 잠수할 수 있어요.";
  $("return-note").hidden = false;

  let showRadio = false;
  if (total) {
    const result = registerHaul(record, haul);
    record = result.record;
    showRadio = result.showRadio;
    try {
      saveTrialRecord(localStorage, record);
      $("storage-warning").hidden = true;
    } catch {
      $("storage-warning").hidden = false;
    }
  }
  renderBook();
  $("harbor").hidden = false;
  $("book-title").focus();
  if (showRadio) {
    $("radio").hidden = false;
    $("radio-message").textContent = radioLine;
    playRadio();
  }
}

$("depart").onclick = () => {
  const place = choices.findIndex((input) => input.checked);
  if (place === -1) return;
  const possible = speciesAt(place);
  if (possible.includes(PUFFER) && record.counts[PUFFER] === 0) prepareRadio();
  clearReturn();
  $("harbor").hidden = true;
  dive.start(possible, habitats[place]);
};

$("restart").onclick = () => {
  dive.cancel();
  clearReturn();
  try {
    record = resetTrialRecord(localStorage);
    $("storage-warning").hidden = true;
  } catch {
    record = emptyTrialRecord();
    $("storage-warning").hidden = false;
  }
  for (const choice of choices) choice.checked = false;
  $("depart").disabled = true;
  renderBook();
  $("harbor").hidden = false;
  $("book-title").focus();
};

drawSketch();
drawPhoto($("puffer-photo"), PUFFER);
renderBook();
