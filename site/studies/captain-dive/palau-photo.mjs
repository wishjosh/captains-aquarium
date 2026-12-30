// The picture that comes at the end of the day in Palau: white dots, like a sky. It is held up to the real sky after the deepest dive.
import { paint } from "./palette.mjs?v=kid63";

export function spotsPhoto() {
  const picture = document.createElement("canvas"), pen = picture.getContext("2d"), look = paint.palauPhoto;
  picture.className = "far-photo";
  picture.width = 600;
  picture.height = 380;
  const sky = pen.createLinearGradient(0, 0, 600, 380);
  sky.addColorStop(0, look.high);
  sky.addColorStop(1, look.low);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 600, 380);
  pen.fillStyle = look.dot;
  for (let row = 0; row < 7; row++) for (let i = 0; i < 11; i++) {
    const wave = Math.sin(row * 2.1 + i * 1.7), size = 5.5 + 3.5 * Math.abs(Math.sin(i * 3.3 + row * 1.9));
    pen.beginPath();
    pen.ellipse(28 + i * 56 + (row % 2) * 26 + 6 * wave, 34 + row * 53 + 7 * Math.cos(i * 1.3 + row), size * 1.15, size, .3 * wave, 0, 7);
    pen.fill();
  }
  return picture;
}
