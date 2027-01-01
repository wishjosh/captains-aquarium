// The promise with the name on it, as it is kept: the paper, what the promise means, and the line drawn by hand (each [x, y] from 0 to 99).
import { paint } from "./palette.mjs?v=kid76";

export const promise = Object.freeze({ title: "도착의 약속", lines: ["조심히 걸을게요.", "다정하게 대할게요.", "마음을 기울여 둘러볼게요."], name: "이름" });
export function drawName(pen, lines, x, y, w, h, width = 5) {
  pen.save();
  pen.strokeStyle = paint.palauPromise.ink;
  pen.fillStyle = paint.palauPromise.ink;
  pen.lineCap = pen.lineJoin = "round";
  pen.lineWidth = width;
  for (const line of lines) {
    pen.beginPath();
    line.forEach(([a, b], i) => { const px = x + a / 99 * w, py = y + b / 99 * h; if (i) pen.lineTo(px, py); else pen.moveTo(px, py); });
    pen.stroke();
  }
  pen.restore();
}
export function signature(lines) {
  const figure = document.createElement("figure"), canvas = document.createElement("canvas"), says = document.createElement("figcaption"), pen = canvas.getContext("2d");
  figure.className = "promise-page";
  canvas.width = 480;
  canvas.height = 170;
  pen.strokeStyle = paint.palauPromise.leafEdge;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(30, 142);
  pen.lineTo(450, 142);
  pen.stroke();
  drawName(pen, lines, 40, 14, 400, 120, 7);
  canvas.setAttribute("aria-hidden", "true");
  says.textContent = promise.lines.join(" ");
  figure.append(canvas, says);
  return figure;
}
