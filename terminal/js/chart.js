// График: свечи, шкалы, перекрестие, движение мышью и трекпадом.
// Слои добавляются снаружи: chart.layers.push((ctx, chart) => …), полосы под графиком: chart.panes.push({height, draw}).
// Для рисования: chart.x(номер свечи), chart.y(цена), chart.indexAt(время), chart.timeAt(номер), chart.bars.
T.Chart = class {
  constructor(canvas) {
    Object.assign(this, {canvas, ctx: canvas.getContext('2d'), symbol: 'EURUSD', tf: 15, barW: 9, right: 0, auto: true});
    Object.assign(this, {lo: 0, hi: 1, mouse: null, layers: [], panes: [], bars: {n: 0, t: []}, onChange() {}, onNeedPast() {}});
    this.anchor = {end: true, time: 0};                              // место, которое выбрал человек
    this.listen(); this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas.parentNode);
  }
  // ---- размеры и координаты ----
  resize() {
    const box = this.canvas.parentNode.getBoundingClientRect(), dpr = this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(box.width * dpr); this.canvas.height = Math.round(box.height * dpr);
    this.canvas.style.width = box.width + 'px'; this.canvas.style.height = box.height + 'px';
    this.W = box.width - 76; this.full = box.height - 28;
    this.draw();
  }
  get H() { return this.full - this.panes.reduce((s, p) => s + p.height, 0); }
  x(i) { return this.W - (this.right - i) * this.barW; }
  i(x) { return this.right - (this.W - x) / this.barW; }
  y(p) { return (this.hi - p) / (this.hi - this.lo) * this.H; }
  p(y) { return this.hi - y / this.H * (this.hi - this.lo); }
  timeAt(i) {
    const {t, n} = this.bars, k = Math.floor(i);
    if (!n) return 0;
    return i < 0 ? t[0] + i * this.tf : k >= n - 1 ? t[n - 1] + (i - n + 1) * this.tf : t[k] + (i - k) * this.tf;
  }
  indexAt(time) {
    const {t, n} = this.bars;
    if (!n) return 0;
    if (time >= t[n - 1]) return n - 1 + (time - t[n - 1]) / this.tf;
    let a = 0, b = n - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (t[m] <= time) a = m; else b = m - 1; }
    return a + Math.min(0.999, Math.max(0, (time - t[a]) / this.tf));
  }
  // ---- что показано ----
  get atEnd() { return this.right >= this.bars.n - 1; }
  get space() { return Math.min(10, this.W / this.barW * 0.12); }       // пустое место справа от последней свечи
  center() { return this.timeAt(this.right - this.W / 2 / this.barW); }
  view() { return {...this.anchor, barW: this.barW, auto: this.auto, lo: this.lo, hi: this.hi}; }
  // сменить актив или таймфрейм: в середине остаётся то же время, у последней свечи остаёмся у неё
  show(symbol, tf, view = this.view()) {
    this.symbol = symbol; this.tf = tf; this.bars = T.bars(symbol, tf); this.barW = view.barW; this.auto = view.auto;
    if (!view.auto) { this.lo = view.lo; this.hi = view.hi; }
    this.anchor = {end: view.end, time: view.time};
    this.right = view.end ? this.bars.n - 1 + this.space : this.indexAt(view.time) + this.W / 2 / this.barW;
    this.limit(); this.draw();
  }
  // приставили прошлый год слева: картинка на месте
  refresh() {
    const time = this.timeAt(this.right); this.bars = T.bars(this.symbol, this.tf); this.right = this.indexAt(time); this.limit(); this.draw();
  }
  toEnd() { this.right = this.bars.n - 1 + this.space; this.changed(); }
  limit() {
    const last = this.bars.n - 1;
    this.barW = Math.min(260, Math.max(0.6, this.barW));
    this.right = Math.max(3, Math.min(last + 0.85 * this.W / this.barW, this.right));
  }
  changed() { this.limit(); this.anchor = {end: this.atEnd, time: this.center()}; this.draw(); this.onChange(); }
  // ---- движение ----
  zone(e) { const b = this.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return {x, y, at: x > this.W ? 'price' : y > this.full ? 'time' : 'plot'}; }
  listen() {
    const c = this.canvas; let grab = null;
    c.addEventListener('wheel', e => {
      e.preventDefault();                                            // страница не прокручивается и не листает назад
      const m = this.zone(e);
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.right += e.deltaX / this.barW;
      else {                                                         // свеча под курсором остаётся под курсором
        const i = this.i(m.x);
        this.barW = Math.min(260, Math.max(0.6, this.barW * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
        this.right = i + (this.W - m.x) / this.barW;
      }
      this.mouse = m; this.changed();
    }, {passive: false});
    c.addEventListener('pointerdown', e => {
      if (e.button) return;
      c.setPointerCapture(e.pointerId);
      grab = {...this.zone(e), right: this.right, barW: this.barW, lo: this.lo, hi: this.hi};
    });
    c.addEventListener('pointermove', e => {
      this.mouse = this.zone(e);
      if (!grab) { c.style.cursor = {price: 'ns-resize', time: 'ew-resize', plot: 'crosshair'}[this.mouse.at]; return this.draw(); }
      const dx = this.mouse.x - grab.x, dy = this.mouse.y - grab.y;
      if (grab.at === 'plot') {                                      // свеча едет вместе с мышью
        this.right = grab.right - dx / this.barW;
        if (!this.auto) { const s = dy / this.H * (grab.hi - grab.lo); this.lo = grab.lo + s; this.hi = grab.hi + s; }
      } else if (grab.at === 'price') {                              // растянуть высоту вокруг середины
        const mid = (grab.hi + grab.lo) / 2, half = (grab.hi - grab.lo) / 2 * Math.exp(dy * 0.005);
        this.auto = false; this.lo = mid - half; this.hi = mid + half;
      } else this.barW = grab.barW * Math.exp(dx * 0.005);           // ширина свечей, правый край на месте
      this.changed();
    });
    const drop = () => { grab = null; };
    c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', drop);
    c.addEventListener('pointerleave', () => { if (!grab) { this.mouse = null; this.draw(); } });
    c.addEventListener('dblclick', e => { if (this.zone(e).at === 'price') { this.auto = true; this.changed(); } });
  }
  // ---- рисование: не чаще одного раза за кадр ----
  draw() { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.paint(); }); }
  color(name) { return getComputedStyle(document.body).getPropertyValue('--' + name).trim(); }
  paint() {
    const {ctx, bars: B, W, dpr} = this, H = this.H;
    if (!W || W < 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = '11px ' + getComputedStyle(document.body).fontFamily; ctx.textBaseline = 'middle';
    ctx.fillStyle = this.color('chart'); ctx.fillRect(0, 0, W + 76, this.full + 28);
    const a = this.from = Math.max(0, Math.floor(this.i(0)) - 1), z = this.to = Math.min(B.n - 1, Math.ceil(this.right) + 1);
    if (!B.n) return;
    if (a < 300) this.onNeedPast();
    if (this.auto) {
      let lo = Infinity, hi = -Infinity;
      for (let i = a; i <= z; i++) { if (B.l[i] < lo) lo = B.l[i]; if (B.h[i] > hi) hi = B.h[i]; }
      if (hi >= lo) { const pad = (hi - lo) * 0.1 || hi * 0.001; this.lo = lo - pad; this.hi = hi + pad; }
    }
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    this.candles(a, z);
    for (const layer of this.layers) { ctx.save(); layer(ctx, this); ctx.restore(); }
    ctx.restore();
    let top = H;
    for (const pane of this.panes) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, top, W + 76, pane.height); ctx.clip(); pane.draw(ctx, this, top, pane.height); ctx.restore(); top += pane.height;
    }
    this.scales(a, z); this.last(); this.cross();
  }
  candles(a, z) {                                                    // в целых пикселях экрана, поэтому чётко
    const {ctx, bars: B, dpr} = this, up = this.color('candle-up'), dn = this.color('candle-dn'), edge = this.color('candle-edge');
    let w = Math.max(1, Math.round(this.barW * 0.78 * dpr)); if (w % 2 === 0) w--;
    const thin = w <= 2 * dpr, line = Math.max(1, Math.floor(dpr));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = a; i <= z; i++) {
      const rise = B.c[i] >= B.o[i], x = Math.round(this.x(i) * dpr), h = Math.round(this.y(B.h[i]) * dpr), l = Math.round(this.y(B.l[i]) * dpr);
      const o = Math.round(this.y(Math.max(B.o[i], B.c[i])) * dpr), c = Math.round(this.y(Math.min(B.o[i], B.c[i])) * dpr), fill = rise ? up : dn;
      ctx.fillStyle = edge || fill; ctx.fillRect(x - (line >> 1), h, line, Math.max(1, l - h));
      if (thin) continue;
      ctx.fillRect(x - (w >> 1), o, w, Math.max(1, c - o));
      if (edge && rise && c - o > 2 * line) { ctx.fillStyle = up; ctx.fillRect(x - (w >> 1) + line, o + line, w - 2 * line, c - o - 2 * line); }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  step() {                                                           // ровный шаг шкалы, около 46 пикселей
    const raw = (this.hi - this.lo) / this.H * 46, ten = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map(m => m * ten).find(s => s >= raw) || 10 * ten;
  }
  scales(a, z) {
    const {ctx, W, bars: B} = this, H = this.H, s = this.step(), axis = this.color('axis'), strong = this.color('text');
    ctx.fillStyle = this.color('line'); ctx.fillRect(W, 0, 1, this.full + 28); ctx.fillRect(0, this.full, W + 76, 1);
    ctx.fillStyle = axis; ctx.textAlign = 'left';
    for (let p = Math.ceil(this.lo / s) * s; p < this.hi; p += s) { const y = this.y(p); if (y > 8 && y < H - 8) ctx.fillText(T.price(this.symbol, p), W + 9, y); }
    // время: сначала смена дня (на старших — месяца), потом часы между ними
    const need = 90 / this.barW * this.tf, day = need >= 1440, busy = [], y = this.full + 14; ctx.textAlign = 'center';
    const steps = [5, 15, 30, 60, 120, 180, 240, 360, 720], gap = steps.find(q => q >= need) || 720;
    const put = (i, text, bold) => {
      const x = this.x(i);
      if (x < 24 || x > W - 24 || busy.some(b => Math.abs(b - x) < 62)) return;
      busy.push(x); ctx.fillStyle = bold ? strong : axis; ctx.font = ctx.font.replace(/^(\d{3} )?/, bold ? '600 ' : ''); ctx.fillText(text, x, y);
    };
    const C = []; for (let i = Math.max(1, a); i <= z; i++) C.push([i, T.clock(B.t[i]), T.clock(B.t[i - 1])]);
    if (day) for (const [i, c, q] of C) if (c.mo !== q.mo) put(i, c.y !== q.y ? String(c.y) : T.MONTHS[c.mo], true);
    for (const [i, c, q] of C) if (c.d !== q.d) put(i, c.d + ' ' + T.MONTHS[c.mo], !day);
    if (!day) for (const [i, c, q] of C) if (Math.floor((c.h * 60 + c.m) / gap) !== Math.floor((q.h * 60 + q.m) / gap)) put(i, T.two(c.h) + ':' + T.two(c.m));
    ctx.font = ctx.font.replace(/^600 /, '');
  }
  tag(y, text, back, front) {
    const {ctx, W} = this;
    ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(W + 2, y - 10, 72, 20, 4); ctx.fill();
    ctx.fillStyle = front; ctx.textAlign = 'left'; ctx.fillText(text, W + 9, y + 0.5);
  }
  last() {                                                           // текущая цена
    const {ctx, bars: B, W} = this, n = B.n - 1, y = Math.round(this.y(B.c[n])) + 0.5, rise = B.c[n] >= B.o[n];
    if (y < 0 || y > this.H) return;
    const color = this.color('candle-edge') || this.color(rise ? 'up' : 'dn');
    ctx.strokeStyle = color; ctx.setLineDash([1, 3]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
    this.tag(y, T.price(this.symbol, B.c[n]), color, this.color('candle-edge') ? '#FFFFFF' : '#0A0A0A');
  }
  cross() {
    const {ctx, mouse: m, W} = this;
    if (!m || m.at !== 'plot') return;
    const i = Math.round(this.i(m.x)), x = Math.round(this.x(i)) + 0.5, y = Math.round(m.y) + 0.5, back = this.color('text'), front = this.color('chart');
    ctx.strokeStyle = this.color('faint'); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.full); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
    if (m.y < this.H) this.tag(y, T.price(this.symbol, this.p(m.y)), back, front);
    const c = T.clock(this.timeAt(i)), text = T.DAYS[c.wd] + ' ' + c.d + ' ' + T.MONTHS[c.mo] + ' ' + c.y + (this.tf < 1440 ? '  ' + T.two(c.h) + ':' + T.two(c.m) : '');
    const w = ctx.measureText(text).width + 16, left = Math.max(2, Math.min(W - w - 2, x - w / 2));
    ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(left, this.full + 4, w, 20, 4); ctx.fill();
    ctx.fillStyle = front; ctx.textAlign = 'left'; ctx.fillText(text, left + 8, this.full + 14.5);
  }
};
