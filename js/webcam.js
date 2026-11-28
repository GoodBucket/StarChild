// Webcam stand-in for the Kinect: live body landmarks + a segmentation mask of the person,
// using Google's MediaPipe Pose Landmarker (runs locally in the browser).
// Produces the same joint names as the simulated figure, in stage pixels (1280×720), mirrored.

import { JOINTS } from './person.js';

const VER = '0.10.14';
const LIB = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}/vision_bundle.mjs`;
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}/wasm`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const IDX = { head: 0, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28 };

export class WebcamBody {
  constructor() {
    this.J = {}; JOINTS.forEach(j => this.J[j] = { x: 640, y: 400 });
    this.present = false; this.lastSeen = -1e9; this.scale = 1; this.headR = 36;
    this.maskCv = document.createElement('canvas'); this.mctx = this.maskCv.getContext('2d');
    this.hasMask = false; this.rect = { x: 0, y: 0, w: 1280, h: 720 };
  }
  async start() {
    this.video = document.createElement('video'); this.video.playsInline = true; this.video.muted = true;
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 } } });
    this.video.srcObject = stream; await this.video.play();
    const vision = await import(LIB);
    const files = await vision.FilesetResolver.forVisionTasks(WASM);
    const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: true });
    try { this.lm = await vision.PoseLandmarker.createFromOptions(files, opts('GPU')); }
    catch { this.lm = await vision.PoseLandmarker.createFromOptions(files, opts('CPU')); }
  }
  stop() { this.video?.srcObject?.getTracks().forEach(t => t.stop()); this.lm?.close?.(); }

  update(now, dt) {
    const v = this.video; if (!this.lm || !v || v.readyState < 2) return this;
    const vw = v.videoWidth, vh = v.videoHeight;
    const sc = Math.max(1280 / vw, 720 / vh), dw = vw * sc, dh = vh * sc;
    this.rect = { x: (1280 - dw) / 2, y: (720 - dh) / 2, w: dw, h: dh };
    if (v.currentTime === this.lastT) return this;
    this.lastT = v.currentTime;
    let res;
    try { res = this.lm.detectForVideo(v, now); } catch { return this; }
    const L = res.landmarks?.[0];
    if (L) {
      const map = p => ({ x: this.rect.x + (1 - p.x) * dw, y: this.rect.y + p.y * dh });
      const k = Math.min(1, dt * 14);
      for (const [j, i] of Object.entries(IDX)) {
        const p = L[i]; if (!p || (p.visibility ?? 1) < 0.3) continue;
        const q = map(p); this.J[j].x += (q.x - this.J[j].x) * k; this.J[j].y += (q.y - this.J[j].y) * k;
      }
      this.J.neck.x = (this.J.shL.x + this.J.shR.x) / 2; this.J.neck.y = (this.J.shL.y + this.J.shR.y) / 2 - 12 * this.scale;
      const shw = Math.hypot(this.J.shL.x - this.J.shR.x, this.J.shL.y - this.J.shR.y);
      this.scale += (Math.max(0.3, shw / 116) - this.scale) * k;
      // the nose sits low in the head: lift the head centre a little
      this.J.head.y -= 0; this.headR = 36;
      this.present = true; this.lastSeen = now;
    } else if (now - this.lastSeen > 800) this.present = false;

    const M = res.segmentationMasks?.[0];
    if (M) {
      const w = M.width, h = M.height, a = M.getAsFloat32Array();
      if (this.maskCv.width !== w) { this.maskCv.width = w; this.maskCv.height = h; this.img = this.mctx.createImageData(w, h); }
      const d = this.img.data;
      for (let i = 0; i < a.length; i++) { const o = i * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.min(255, Math.max(0, (a[i] - 0.15) * 340)); }
      this.mctx.putImageData(this.img, 0, 0); this.hasMask = true;
      M.close?.();
    }
    return this;
  }
  // Draw the mask (white, alpha) into ctx, mirrored to match the landmarks.
  drawMask(ctx) {
    if (!this.hasMask) return;
    const r = this.rect; ctx.save(); ctx.translate(r.x + r.w, r.y); ctx.scale(-1, 1); ctx.drawImage(this.maskCv, 0, 0, r.w, r.h); ctx.restore();
  }
}
