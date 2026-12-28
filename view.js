'use strict';
// One picture on a canvas: drag to move, wheel, pinch or + and - to zoom. onPoint(x, y) makes it clickable; positions are pixels of the picture.
class View {
  constructor(canvas, { onPoint, draw } = {}) {
    Object.assign(this, { canvas, onPoint, draw, pic: null, zoom: 1, x: 0, y: 0, cursor: null, touched: false });
    const down = new Map();
    let moved = 0;
    new ResizeObserver(() => (this.touched ? this.paint() : this.whole())).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.offsetX, e.offsetY]); moved = down.size > 1 ? 99 : 0; });
    canvas.addEventListener('pointermove', (e) => {
      const was = down.get(e.pointerId);
      if (!was) return;
      const now = [e.offsetX, e.offsetY], other = [...down].find(([id]) => id !== e.pointerId)?.[1];
      moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
      down.set(e.pointerId, now);
      if (other) this.zoomBy(Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(1, Math.hypot(was[0] - other[0], was[1] - other[1])), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      else if (moved > 5) { this.x -= (now[0] - was[0]) / this.zoom; this.y -= (now[1] - was[1]) / this.zoom; this.touched = true; this.paint(); }
    });
    canvas.addEventListener('pointerup', (e) => { if (down.delete(e.pointerId) && !down.size && moved <= 5) { this.cursor = null; this.point(this.x + e.offsetX / this.zoom, this.y + e.offsetY / this.zoom); } });
    canvas.addEventListener('pointercancel', (e) => down.delete(e.pointerId));
    canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && document.activeElement !== canvas) return; e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false }); // the page itself scrolls until the picture is clicked
    canvas.addEventListener('blur', () => { this.cursor = null; this.paint(); });
    canvas.addEventListener('keydown', (e) => {
      if (!this.pic || e.ctrlKey || e.metaKey || e.altKey) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], w = canvas.clientWidth / this.zoom, h = canvas.clientHeight / this.zoom;
      if (step && this.onPoint) {
        const far = (e.shiftKey ? 24 : 5) / this.zoom, c = this.cursor ?? [this.x + w / 2, this.y + h / 2];
        this.cursor = [Math.max(this.x, Math.min(this.x + w, c[0] + step[0] * far)), Math.max(this.y, Math.min(this.y + h, c[1] + step[1] * far))];
        this.paint();
      } else if (step) { this.x += (step[0] * 40) / this.zoom; this.y += (step[1] * 40) / this.zoom; this.touched = true; this.paint(); }
      else if (e.key === 'Enter' && this.cursor) this.point(...this.cursor);
      else if (e.key === '+' || e.key === '=') this.zoomBy(1.3);
      else if (e.key === '-') this.zoomBy(1 / 1.3);
      else return;
      e.preventDefault(); e.stopPropagation();
    });
  }
  point(x, y) { if (this.onPoint && this.pic && x >= 0 && y >= 0 && x < this.pic.w && y < this.pic.h) this.onPoint(x, y); }
  show(pic) {
    if (pic !== this.pic) {
      this.pic = pic; this.touched = false;
      this.image = Object.assign(document.createElement('canvas'), { width: pic.w, height: pic.h });
      this.image.getContext('2d').putImageData(new ImageData(pic.data, pic.w, pic.h), 0, 0);
    }
    this.whole();
  }
  whole() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!this.pic || !w || !h) return;
    this.least = Math.min(w / this.pic.w, h / this.pic.h);
    this.zoom = this.least; this.touched = false;
    this.x = this.pic.w / 2 - w / this.zoom / 2; this.y = this.pic.h / 2 - h / this.zoom / 2;
    this.paint();
  }
  zoomBy(by, px = this.canvas.clientWidth / 2, py = this.canvas.clientHeight / 2) {
    const zoom = Math.max(this.least, Math.min(6, this.zoom * by));
    this.x += px / this.zoom - px / zoom; this.y += py / this.zoom - py / zoom; this.zoom = zoom; this.touched = true;
    this.paint();
  }
  paint() { this.waiting ||= requestAnimationFrame(() => { this.waiting = 0; this.paintNow(); }); }
  paintNow() {
    const { canvas, zoom, pic } = this, dpr = devicePixelRatio || 1, cw = canvas.clientWidth, ch = canvas.clientHeight, c = canvas.getContext('2d');
    if (!cw || !ch) return;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    if (!pic) return;
    // Always keep some of the picture in sight.
    this.x = Math.max(-0.7 * cw / zoom, Math.min(pic.w - 0.3 * cw / zoom, this.x)); this.y = Math.max(-0.7 * ch / zoom, Math.min(pic.h - 0.3 * ch / zoom, this.y));
    c.setTransform(dpr * zoom, 0, 0, dpr * zoom, -this.x * zoom * dpr, -this.y * zoom * dpr);
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.image, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const both = (path, colour, wide = 2.5) => { for (const [s, w] of [['#fff', wide + 3], [colour, wide]]) { c.beginPath(); path(); c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
    const at = (x, y) => [(x - this.x) * zoom, (y - this.y) * zoom];
    this.draw?.({ ring: (x, y, colour, r = 9) => { const [a, b] = at(x, y); both(() => c.arc(a, b, r, 0, 7), colour); }, dash: (x0, x1, y, colour) => { const [a, b] = at(x0, y), [d] = at(x1, y); both(() => { c.moveTo(a, b); c.lineTo(d, b); }, colour); } });
    if (this.cursor) { const [a, b] = at(...this.cursor); both(() => { c.moveTo(a - 14, b); c.lineTo(a - 4, b); c.moveTo(a + 4, b); c.lineTo(a + 14, b); c.moveTo(a, b - 14); c.lineTo(a, b - 4); c.moveTo(a, b + 4); c.lineTo(a, b + 14); }, '#b3261e', 2); }
  }
}
globalThis.View = View;
