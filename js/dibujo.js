// Dibujos del juego, hechos con el canvas (sin imágenes).
// Todo se dibuja en "casillas": 1 = una casilla del nivel. Quien llama pone la escala.
const Dibujo = (() => {
  let ctx;
  const usar = c => { ctx = c; };
  const PI2 = Math.PI * 2;
  const azar = (x, y, n = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };

  function circulo(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill(); }
  function elipse(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, PI2); ctx.fill(); }
  function poligono(puntos, color) { ctx.fillStyle = color; ctx.beginPath(); puntos.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); }
  function rect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function degradado(y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
  function estrella(x, y, r, color) {
    poligono(Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI / 5 * i - Math.PI / 2, d = i % 2 ? r * 0.42 : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }), color);
  }
  function corazon(x, y, s, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y + s);
    ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s);
    ctx.fill();
  }
  // Texto en píxeles reales (el texto diminuto escalado se ve mal en algunas tablets)
  function texto(str, x, y, tam, color, ancho) {
    const m = ctx.getTransform();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = `900 ${m.a * tam}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
    ctx.fillText(str, m.a * x + m.e, m.d * y + m.f, ancho ? m.a * ancho : undefined);
    ctx.restore();
  }

  // ---------- FONDO: cielo, sol, montañas y castillo lejano (se pinta una vez) ----------
  let fondoImg = null, fondoClave = '';
  function pintarFondo(w, h, dpr) {
    const c = document.createElement('canvas');
    c.width = w * dpr; c.height = h * dpr;
    const anterior = ctx; ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.fillStyle = degradado(0, h, '#ffc4e4', '#fff0e6'); ctx.fillRect(0, 0, w, h);
    const sol = ctx.createRadialGradient(w * 0.82, h * 0.18, 0, w * 0.82, h * 0.18, h * 0.32);
    sol.addColorStop(0, 'rgba(255,252,225,1)'); sol.addColorStop(0.25, 'rgba(255,240,210,.8)'); sol.addColorStop(1, 'rgba(255,220,240,0)');
    ctx.fillStyle = sol; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) circulo(azar(i, 1) * w, azar(i, 2) * h * 0.5, 1 + azar(i, 3) * 1.5, 'rgba(255,255,255,.7)');
    // montañas lejanas
    ctx.fillStyle = '#e8cdf3'; ctx.beginPath(); ctx.moveTo(0, h);
    for (let i = 0; i <= 8; i++) ctx.lineTo(w * i / 8, h * (0.5 + (i % 2 ? 0.02 : 0.12) + azar(i, 4) * 0.06));
    ctx.lineTo(w, h); ctx.fill();
    // castillo lejano
    const bx = w * 0.14, by = h * 0.6, s = h * 0.09;
    ctx.fillStyle = '#dcb4e6';
    [[-1.4, 1.6], [-0.5, 2.4], [0.5, 2.4], [1.4, 1.6]].forEach(([dx, alto]) => {
      ctx.fillRect(bx + dx * s - s * 0.3, by - alto * s, s * 0.6, alto * s);
      poligono([[bx + dx * s - s * 0.4, by - alto * s], [bx + dx * s, by - alto * s - s * 0.9], [bx + dx * s + s * 0.4, by - alto * s]], '#d1a2df');
    });
    ctx.fillStyle = '#dcb4e6'; ctx.fillRect(bx - s * 1.4, by - s * 1.1, s * 2.8, s * 1.1);
    // colinas
    [['#ffc6e2', 0.7, 0.05, 3], ['#ffd9ec', 0.82, 0.04, 5]].forEach(([color, base, ola, f]) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) ctx.lineTo(x, h * (base + Math.sin(x / w * Math.PI * f) * ola));
      ctx.lineTo(w, h); ctx.fill();
    });
    ctx = anterior;
    return c;
  }
  function nube(x, y, s) {
    circulo(x, y + s * 0.12, s * 0.42, '#ffe3f1');
    [[0, 0, 0.42], [0.42, 0.08, 0.32], [-0.42, 0.1, 0.3], [0.18, -0.2, 0.34]].forEach(([dx, dy, r]) => circulo(x + dx * s, y + dy * s, r * s, '#fff'));
  }
  function fondo(w, h, dpr, t) { // en píxeles CSS
    if (fondoClave !== `${w}x${h}x${dpr}`) { fondoImg = pintarFondo(w, h, dpr); fondoClave = `${w}x${h}x${dpr}`; }
    ctx.drawImage(fondoImg, 0, 0, w, h);
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 4; i++) {
      const x = ((azar(i, 7) + t / (90000 + i * 30000)) % 1.3 - 0.15) * w;
      nube(x, h * (0.1 + azar(i, 8) * 0.3), h * (0.07 + azar(i, 9) * 0.05));
    }
    ctx.globalAlpha = 1;
  }

  // ---------- CASILLAS ----------
  function piedra(x, y, cesped) {
    rect(x + 0.02, y + 0.02, 0.96, 0.96, 0.12);
    ctx.fillStyle = degradado(y, y + 1, '#f6cde4', '#dca4ca'); ctx.fill();
    ctx.fillStyle = 'rgba(150,60,110,.13)'; ctx.fillRect(x + 0.06, y + 0.86, 0.88, 0.1);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.035; ctx.beginPath();
    ctx.moveTo(x + 0.08, y + 0.5); ctx.lineTo(x + 0.92, y + 0.5);
    const d = y % 2 ? 0.25 : 0;
    ctx.moveTo(x + 0.5 - d, y + 0.08); ctx.lineTo(x + 0.5 - d, y + 0.48);
    ctx.moveTo(x + 0.25 + d, y + 0.52); ctx.lineTo(x + 0.25 + d, y + 0.92);
    ctx.stroke();
    if (!cesped) return;
    ctx.fillStyle = '#7fd77c'; ctx.beginPath(); ctx.moveTo(x, y + 0.24);
    for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(x + i * 0.25 - 0.125, y - 0.06, x + i * 0.25, y + (i % 2 ? 0.02 : 0.06));
    ctx.lineTo(x + 1, y + 0.24); ctx.quadraticCurveTo(x + 0.5, y + 0.32, x, y + 0.24); ctx.fill();
    if (azar(x, y) > 0.45) { // florecita
      const fx = x + 0.2 + azar(x, y, 1) * 0.6, color = azar(x, y, 2) > 0.5 ? '#fff' : '#ff9fd0';
      for (let i = 0; i < 5; i++) circulo(fx + Math.cos(i * 1.26) * 0.06, y - 0.03 + Math.sin(i * 1.26) * 0.06, 0.05, color);
      circulo(fx, y - 0.03, 0.04, '#ffd34d');
    }
  }
  function lava(x, y, t) {
    ctx.save(); ctx.shadowColor = '#ff8a3d'; ctx.shadowBlur = 12;
    const ola = Math.sin(t / 300 + x * 1.7) * 0.05;
    ctx.fillStyle = degradado(y, y + 1, '#ffb347', '#e8392b');
    ctx.beginPath(); ctx.moveTo(x, y + 0.12 + ola);
    ctx.quadraticCurveTo(x + 0.5, y + 0.02 - ola, x + 1.02, y + 0.12 + ola);
    ctx.lineTo(x + 1.02, y + 1); ctx.lineTo(x, y + 1); ctx.fill(); ctx.restore();
    for (let i = 0; i < 2; i++) { // burbujas
      const f = (t / 1400 + azar(x, y, i)) % 1;
      circulo(x + 0.25 + i * 0.45, y + 0.85 - f * 0.65, 0.06 * (1 - f) + 0.02, 'rgba(255,230,120,.85)');
    }
  }
  function agua(x, y, t) {
    const ola = Math.sin(t / 380 + x * 1.3) * 0.05;
    ctx.fillStyle = degradado(y, y + 1, '#8fdcff', '#2f86e0');
    ctx.beginPath(); ctx.moveTo(x, y + 0.14 + ola);
    ctx.quadraticCurveTo(x + 0.5, y + 0.04 - ola, x + 1.02, y + 0.14 + ola);
    ctx.lineTo(x + 1.02, y + 1); ctx.lineTo(x, y + 1); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.05; ctx.beginPath();
    ctx.moveTo(x + 0.1, y + 0.2 + ola); ctx.quadraticCurveTo(x + 0.3, y + 0.14, x + 0.45, y + 0.2 + ola); ctx.stroke();
    if ((t / 900 + azar(x, y)) % 1 < 0.15) estrella(x + 0.7, y + 0.35, 0.07, '#fff');
  }
  function zarzas(x, y) {
    piedra(x, y, false);
    [[0.2, 0.05], [0.5, -0.02], [0.8, 0.05]].forEach(([dx, dy]) => circulo(x + dx, y + 0.12 + dy, 0.2, '#4fae5a'));
    for (let i = 0; i < 5; i++) {
      const px = x + 0.1 + i * 0.2;
      poligono([[px - 0.06, y + 0.02], [px, y - 0.2 - azar(x, i) * 0.06], [px + 0.06, y + 0.02]], '#ff4f9e');
    }
  }
  function hielo(x, y) {
    rect(x + 0.03, y + 0.03, 0.94, 0.94, 0.12);
    ctx.fillStyle = degradado(y, y + 1, 'rgba(235,250,255,.97)', 'rgba(140,210,255,.95)'); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.05; ctx.stroke();
    poligono([[x + 0.15, y + 0.12], [x + 0.35, y + 0.12], [x + 0.12, y + 0.6], [x + 0.08, y + 0.4]], 'rgba(255,255,255,.75)');
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.025; ctx.beginPath();
    ctx.moveTo(x + 0.6, y + 0.3); ctx.lineTo(x + 0.72, y + 0.5); ctx.lineTo(x + 0.66, y + 0.7); ctx.moveTo(x + 0.72, y + 0.5); ctx.lineTo(x + 0.86, y + 0.56);
    ctx.stroke();
  }
  function cajaMadera(x, y) {
    rect(x + 0.04, y + 0.04, 0.92, 0.92, 0.08);
    ctx.fillStyle = degradado(y, y + 1, '#dc9e62', '#a96a3a'); ctx.fill();
    ctx.strokeStyle = '#7a4524'; ctx.lineWidth = 0.06; ctx.stroke();
    ctx.lineWidth = 0.04; ctx.beginPath();
    ctx.moveTo(x + 0.1, y + 0.36); ctx.lineTo(x + 0.9, y + 0.36); ctx.moveTo(x + 0.1, y + 0.66); ctx.lineTo(x + 0.9, y + 0.66);
    ctx.moveTo(x + 0.14, y + 0.86); ctx.lineTo(x + 0.86, y + 0.14); ctx.stroke();
    [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]].forEach(([dx, dy]) => circulo(x + dx, y + dy, 0.035, '#5c3218'));
  }
  function puertaMagica(x, y, t, cerradura) {
    ctx.save(); ctx.shadowColor = '#c9a4ff'; ctx.shadowBlur = 14;
    rect(x + 0.06, y, 0.88, 1, 0.08); ctx.fillStyle = degradado(y, y + 1, '#b98bff', '#7a4fe0'); ctx.fill(); ctx.restore();
    for (let i = 0; i < 3; i++) { rect(x + 0.2 + i * 0.25, y + 0.03, 0.09, 0.94, 0.04); ctx.fillStyle = '#ffd34d'; ctx.fill(); }
    if (cerradura) {
      circulo(x + 0.5, y + 0.55, 0.24, '#ffd34d');
      circulo(x + 0.5, y + 0.55, 0.19, '#ff5fa8');
      texto('?', x + 0.5, y + 0.57, 0.3, '#fff');
    }
    const brillo = (Math.sin(t / 300 + x) + 1) / 2;
    estrella(x + 0.78, y + 0.18, 0.06 + brillo * 0.05, `rgba(255,255,255,${0.4 + brillo * 0.6})`);
  }
  function gema(x, y, t) {
    const cx = x + 0.5, cy = y + 0.5 + Math.sin(t / 300 + x) * 0.07;
    ctx.save(); ctx.shadowColor = '#ff7ac0'; ctx.shadowBlur = 10;
    poligono([[cx, cy - 0.3], [cx + 0.26, cy - 0.08], [cx, cy + 0.32], [cx - 0.26, cy - 0.08]], '#ff4fa3'); ctx.restore();
    poligono([[cx, cy - 0.3], [cx + 0.26, cy - 0.08], [cx, cy - 0.02], [cx - 0.26, cy - 0.08]], '#ff9fd0');
    poligono([[cx - 0.1, cy - 0.22], [cx, cy - 0.3], [cx + 0.02, cy - 0.12]], 'rgba(255,255,255,.85)');
    const b = (Math.sin(t / 250 + x * 3) + 1) / 2;
    estrella(cx + 0.22, cy - 0.25, 0.04 + b * 0.06, `rgba(255,255,255,${b})`);
  }
  function salida(x, y, t, abierta) {
    // torrecitas y tejado
    ctx.fillStyle = '#f6cde4'; ctx.fillRect(x - 0.2, y - 0.55, 0.22, 1.55); ctx.fillRect(x + 0.98, y - 0.55, 0.22, 1.55);
    poligono([[x - 0.26, y - 0.55], [x - 0.09, y - 0.95], [x + 0.08, y - 0.55]], '#b98bff');
    poligono([[x + 0.92, y - 0.55], [x + 1.09, y - 0.95], [x + 1.26, y - 0.55]], '#b98bff');
    poligono([[x - 0.09, y - 0.95], [x + 0.08, y - 0.9], [x - 0.09, y - 0.85]], '#ff5fa8');
    // arco
    ctx.fillStyle = '#ffd9ec'; ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.lineTo(x, y - 0.1); ctx.arc(x + 0.5, y - 0.1, 0.5, Math.PI, 0); ctx.lineTo(x + 1, y + 1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 0.12, y + 1); ctx.lineTo(x + 0.12, y); ctx.arc(x + 0.5, y, 0.38, Math.PI, 0); ctx.lineTo(x + 0.88, y + 1);
    if (abierta) {
      const g = ctx.createRadialGradient(x + 0.5, y + 0.4, 0, x + 0.5, y + 0.4, 0.6);
      g.addColorStop(0, '#fff7d6'); g.addColorStop(1, '#ffb3dc');
      ctx.fillStyle = g; ctx.fill();
      for (let i = 0; i < 3; i++) { const f = (t / 900 + i / 3) % 1; estrella(x + 0.3 + i * 0.2, y + 0.9 - f * 0.9, 0.06 * (1 - f) + 0.02, '#fff'); }
    } else {
      ctx.fillStyle = degradado(y, y + 1, '#d0548f', '#9e2f6b'); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 0.03; ctx.beginPath();
      ctx.moveTo(x + 0.37, y - 0.2); ctx.lineTo(x + 0.37, y + 1); ctx.moveTo(x + 0.63, y - 0.2); ctx.lineTo(x + 0.63, y + 1); ctx.stroke();
      circulo(x + 0.75, y + 0.55, 0.05, '#ffd34d');
    }
  }
  function cartel(x, y, palabra) {
    ctx.fillStyle = '#9a6038'; ctx.fillRect(x + 0.44, y + 0.3, 0.12, 0.7);
    rect(x - 0.45, y - 0.12, 1.9, 0.52, 0.1); ctx.fillStyle = '#ffe9c7'; ctx.fill();
    ctx.strokeStyle = '#b07444'; ctx.lineWidth = 0.05; ctx.stroke();
    texto(palabra, x + 0.5, y + 0.15, 0.3, '#7a3d22', 1.75);
  }

  // ---------- PERSONAJES ----------
  // p: { x, y (esquina de arriba de su caja de 0.7 x 0.85), mira (1 o -1), suelo, vx }
  function princesa(p, t) {
    const anda = p.suelo && p.vx !== 0, paso = anda ? Math.sin(t / 70) : 0, aire = !p.suelo;
    ctx.save(); ctx.translate(p.x + 0.35, p.y + 0.85); ctx.scale(p.mira, 1);
    if (p.suelo) elipse(0, 0, 0.3, 0.06, 'rgba(120,40,90,.2)');
    circulo(-0.1 + paso * 0.07, -0.05, 0.07, '#c23b7d'); circulo(0.1 - paso * 0.07, -0.05, 0.07, '#c23b7d');
    // falda con volantes
    const vuelo = aire ? 0.07 : 0, b = paso * 0.03;
    ctx.fillStyle = degradado(-0.55, -0.05, '#ff9fd0', '#ff4f9e'); ctx.beginPath();
    ctx.moveTo(-0.12, -0.52); ctx.lineTo(0.12, -0.52);
    ctx.quadraticCurveTo(0.24 + vuelo, -0.3, 0.33 + vuelo + b, -0.1);
    ctx.lineTo(-0.33 - vuelo + b, -0.1); ctx.quadraticCurveTo(-0.24 - vuelo, -0.3, -0.12, -0.52); ctx.fill();
    for (let i = 0; i < 5; i++) circulo(-0.28 - vuelo + b + i * (0.56 + vuelo * 2) / 4, -0.1, 0.065, '#fff');
    // cuerpo y brazos
    rect(-0.12, -0.7, 0.24, 0.22, 0.07); ctx.fillStyle = '#ff4f9e'; ctx.fill();
    corazon(0, -0.6, 0.04, '#fff');
    ctx.strokeStyle = '#ffd2b8'; ctx.lineWidth = 0.07; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(-0.11, -0.64); ctx.lineTo(-0.22, aire ? -0.82 : -0.42 + paso * 0.06);
    ctx.moveTo(0.11, -0.64); ctx.lineTo(0.22, aire ? -0.82 : -0.42 - paso * 0.06); ctx.stroke();
    // cabeza
    circulo(-0.04, -0.88, 0.21, '#7a3d22');
    elipse(-0.24, -0.78, 0.09, 0.15, '#7a3d22');
    circulo(0.02, -0.86, 0.18, '#ffdcc4');
    ctx.fillStyle = '#7a3d22'; ctx.beginPath(); ctx.arc(0, -0.9, 0.19, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(0.05, -0.92, -0.18, -0.86); ctx.fill();
    circulo(0.05, -0.86, 0.035, '#3a1450'); circulo(0.13, -0.86, 0.035, '#3a1450');
    circulo(0.06, -0.875, 0.012, '#fff'); circulo(0.14, -0.875, 0.012, '#fff');
    circulo(0.15, -0.79, 0.035, 'rgba(255,110,160,.45)');
    ctx.strokeStyle = '#b03a6a'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.arc(0.09, -0.8, 0.045, 0.2, Math.PI - 0.2); ctx.stroke();
    // corona
    poligono([[-0.13, -1.02], [-0.14, -1.16], [-0.07, -1.08], [0, -1.19], [0.07, -1.08], [0.14, -1.16], [0.13, -1.02]], '#ffc531');
    circulo(0, -1.07, 0.025, '#ff4f9e');
    ctx.restore();
  }

  function ala(x, y, giro, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-0.12, -0.34, -0.42, -0.32);
    ctx.quadraticCurveTo(-0.36, -0.2, -0.4, -0.12); ctx.quadraticCurveTo(-0.28, -0.1, -0.3, 0.0);
    ctx.quadraticCurveTo(-0.15, -0.04, 0, 0); ctx.fill();
    ctx.restore();
  }
  function dragon(d, t) {
    const vuela = d.volando || !d.suelo, aleteo = Math.sin(t / (vuela ? 55 : 320)) * (vuela ? 0.6 : 0.15);
    const anda = d.suelo && d.vx !== 0, paso = anda ? Math.sin(t / 70) : 0;
    ctx.save(); ctx.translate(d.x + 0.35, d.y + 0.85 + (d.volando ? Math.sin(t / 200) * 0.06 : 0)); ctx.scale(d.mira, 1);
    if (d.suelo) elipse(0, 0, 0.3, 0.06, 'rgba(80,40,120,.2)');
    // cola
    ctx.strokeStyle = '#9a6bff'; ctx.lineWidth = 0.11; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(-0.18, -0.25); ctx.quadraticCurveTo(-0.45, -0.18 + paso * 0.04, -0.5, -0.42); ctx.stroke();
    poligono([[-0.5, -0.4], [-0.62, -0.5], [-0.48, -0.6], [-0.42, -0.48]], '#ff7ac0');
    ala(-0.05, -0.5, -0.4 - aleteo, '#d9b8ff');
    // cuerpo, barriga y patas
    ctx.fillStyle = degradado(-0.6, 0, '#c9a4ff', '#8f5ee8'); ctx.beginPath(); ctx.ellipse(0, -0.3, 0.3, 0.27, 0, 0, PI2); ctx.fill();
    elipse(0.07, -0.26, 0.17, 0.19, '#ffd6ec');
    ctx.strokeStyle = 'rgba(255,140,190,.5)'; ctx.lineWidth = 0.025; ctx.beginPath();
    for (let i = 0; i < 3; i++) { ctx.moveTo(-0.04, -0.36 + i * 0.09); ctx.lineTo(0.18, -0.36 + i * 0.09); }
    ctx.stroke();
    elipse(-0.13 + paso * 0.05, -0.04, 0.09, 0.06, '#8f5ee8'); elipse(0.13 - paso * 0.05, -0.04, 0.09, 0.06, '#8f5ee8');
    // cabeza
    poligono([[0.08, -0.78], [0.03, -0.96], [0.15, -0.81]], '#ffd34d');
    poligono([[0.22, -0.82], [0.25, -0.99], [0.31, -0.79]], '#ffd34d');
    circulo(0.2, -0.63, 0.21, '#b98bff');
    elipse(0.36, -0.57, 0.13, 0.1, '#cfb0ff');
    circulo(0.42, -0.6, 0.015, '#6b3fb0'); circulo(0.37, -0.6, 0.015, '#6b3fb0');
    circulo(0.23, -0.67, 0.07, '#fff'); circulo(0.25, -0.67, 0.04, '#3a1450'); circulo(0.265, -0.685, 0.014, '#fff');
    circulo(0.3, -0.55, 0.035, 'rgba(255,120,180,.6)');
    ctx.strokeStyle = '#6b3fb0'; ctx.lineWidth = 0.022; ctx.beginPath(); ctx.arc(0.36, -0.53, 0.05, 0.3, Math.PI - 0.6); ctx.stroke();
    ala(0.02, -0.47, -0.25 - aleteo * 1.2, '#ead8ff');
    ctx.restore();
  }

  // ---------- PARTÍCULAS ----------
  function particulas(lista) {
    for (const q of lista) {
      const a = q.vida / q.max;
      if (q.tipo === 'chispa') estrella(q.x, q.y, q.r * (0.4 + a * 0.6), q.color || `rgba(255,220,90,${a})`);
      else if (q.tipo === 'vapor') circulo(q.x, q.y, q.r * (1.6 - a), `rgba(255,255,255,${a * 0.7})`);
      else if (q.tipo === 'fuego') circulo(q.x, q.y, q.r * (0.5 + a * 0.5), a > 0.6 ? '#fff1a8' : a > 0.3 ? '#ffb347' : `rgba(255,80,60,${a * 2})`);
      else circulo(q.x, q.y, q.r * a, q.color || 'rgba(255,255,255,.8)');
    }
  }

  return { usar, fondo, piedra, lava, agua, zarzas, hielo, cajaMadera, puertaMagica, gema, salida, cartel, princesa, dragon, particulas, estrella };
})();
