// полоска стакана: объёмный брусок с верхней и боковой гранью
T.bar = (ctx, x, y, w, h, color) => {
  const d = 7, face = (alpha, P) => { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); P.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.fill(); };
  face(0.55, [[x, y], [x + d, y - d + 1], [x + w + d, y - d + 1], [x + w, y]]);
  face(0.32, [[x + w, y], [x + w + d, y - d + 1], [x + w + d, y + h - d + 1], [x + w, y + h]]);
  face(1, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); ctx.globalAlpha = 1;
};
