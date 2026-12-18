// Camila y el Dragoncito: pantallas, voz, sonidos y progreso
const NOMBRE = 'CAMILA';
const NOMBRE_VOZ = NOMBRE[0] + NOMBRE.slice(1).toLowerCase(); // en mayúsculas la voz lo deletrearía
const $ = s => document.querySelector(s);
const azar = lista => lista[Math.floor(Math.random() * lista.length)];

let progreso = +localStorage.getItem('camilaDragon') || 0; // niveles superados
let modo = 1, nivel = 0, vozNivel = '';

// ---------- voz ----------
const vocesEs = () => window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)) : [];
// Las voces "naturales" o "mejoradas" suenan mucho menos a robot
const calidad = v => (/natural|neural|online/i.test(v.name) ? 8 : 0) + (/premium|enhanced|mejorad/i.test(v.name) ? 6 : 0) +
  (/google/i.test(v.name) ? 4 : 0) + (/es[-_]ES/i.test(v.lang) ? 1 : 0);
const vocesOrdenadas = () => vocesEs().sort((a, b) => calidad(b) - calidad(a));
const vozElegida = () => vocesEs().find(v => v.name === localStorage.getItem('voz')) || vocesOrdenadas()[0];

function decir(texto) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.voice = vozElegida() || null;
  u.lang = u.voice ? u.voice.lang : 'es-ES';
  u.rate = 1;
  u.pitch = 1; // subir el tono la hace sonar a robot
  speechSynthesis.speak(u);
}
function pintarVoz() {
  const v = vozElegida();
  $('#btn-voz').textContent = '🔊 VOZ: ' + (v ? (v.name.replace(/microsoft|google|online|\(.*?\)|\s-\s.*$/gi, '').trim() || v.name).toUpperCase() : '—');
}
function cambiarVoz() { // pasa por las voces en español que tenga la tablet
  const voces = vocesOrdenadas();
  if (!voces.length) return;
  localStorage.setItem('voz', voces[(voces.indexOf(vozElegida()) + 1) % voces.length].name);
  pintarVoz();
  decir(`¡Hola, ${NOMBRE_VOZ}! ¿Te gusta mi voz?`);
}

// ---------- sonidos y confeti ----------
let audio;
function sonido(tipo) {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const notas = { pop: [660, 990], bien: [523, 659, 784, 1047], uy: [300, 200], gema: [1175, 1568], fuego: [220, 330, 440] }[tipo];
  notas.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
    o.type = tipo === 'fuego' ? 'sawtooth' : 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(tipo === 'fuego' ? 0.08 : 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + 0.3);
  });
}
function confeti() {
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('span');
    c.className = 'confeti';
    c.textContent = azar(['💖', '⭐', '✨', '🌸', '👑', '💎']);
    c.style.left = Math.random() * 100 + 'vw';
    c.style.animationDelay = Math.random() * 0.8 + 's';
    c.style.setProperty('--giro', Math.random() * 720 - 360 + 'deg');
    c.onanimationend = () => c.remove();
    document.body.append(c);
  }
}
const pegatina = texto => texto.split(' ')
  .map(p => `<span class="palabra">${[...p].map(l => `<span>${l}</span>`).join('')}</span>`).join(' ');

function mostrar(id) { document.querySelectorAll('.pantalla').forEach(p => { p.hidden = p.id !== id; }); }

// Abierto en el navegador: que ocupe toda la pantalla y en horizontal, como una app
function pantallaCompleta() {
  const d = document.documentElement, pedir = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!pedir || document.fullscreenElement || document.webkitFullscreenElement) return;
  Promise.resolve(pedir.call(d))
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {}); // si la tablet no deja, se juega igual
}

// ---------- inicio: elegir 1 o 2 jugadores ----------
function animarInicio(t) {
  const c = $('#vista'), dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const x = c.getContext('2d'), T = h / 1.5;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  x.setTransform(T * dpr, 0, 0, T * dpr, (w / 2 - T * 1.25) * dpr, 0);
  Dibujo.usar(x);
  Dibujo.princesa({ x: 0.3, y: 0.55 + Math.abs(Math.sin(t / 350)) * -0.08, mira: 1, suelo: true, vx: 0 }, t);
  Dibujo.dragon({ x: 1.55, y: 0.45, mira: -1, suelo: false, volando: true, vx: 1 }, t);
  if (!$('#inicio').hidden) requestAnimationFrame(animarInicio);
}
function irAlInicio() { Juego.parar(); mostrar('inicio'); requestAnimationFrame(animarInicio); }

// ---------- camino de niveles ----------
function abrirCamino() {
  Juego.parar();
  mostrar('camino');
  pintarCamino();
}
function pintarCamino() {
  const n = NIVELES.length, zona = $('#camino-mapa');
  // fondo dibujado como el del juego
  const f = $('#camino-fondo'), dpr = devicePixelRatio || 1, w = f.clientWidth, h = f.clientHeight;
  f.width = Math.round(w * dpr); f.height = Math.round(h * dpr);
  const c = f.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); Dibujo.usar(c); Dibujo.fondo(w, h, dpr, 0);
  // serpiente de abajo a arriba: 5 por fila en horizontal, 4 en vertical
  const cols = zona.clientWidth > zona.clientHeight ? 5 : 4, filas = Math.ceil(n / cols);
  const pts = Array.from({ length: n }, (_, i) => {
    const fi = Math.floor(i / cols), co = fi % 2 ? cols - 1 - i % cols : i % cols;
    return [(co + 0.5) / cols * 100, 100 - (fi + 0.5) / filas * 100];
  });
  let d = 'M' + pts[0];
  for (let i = 1; i < n; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], curva = (x0 > 50 ? 1 : -1) * 50 / cols;
    d += y0 === y1 ? ` L${x1} ${y1}` : ` C${x0 + curva} ${y0} ${x1 + curva} ${y1} ${x1} ${y1}`;
  }
  zona.innerHTML = `<svg class="camino" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path class="base" pathLength="100" d="${d}"/><path class="puntos" pathLength="100" d="${d}"/></svg>` +
    pts.map(([x, y], i) => {
      const estado = i < progreso ? 'hecho' : i === progreso ? 'siguiente' : 'bloqueado';
      const marca = i < progreso ? '⭐' : i === n - 1 ? '👑' : i > progreso ? '🔒' : '';
      return `<button class="nivel ${estado}" style="left:${x}%; top:${y}%" data-i="${i}" ${i > progreso ? 'disabled' : ''} aria-label="Nivel ${i + 1}">
        ${i + 1}<span class="marca">${marca}</span>
        ${i === progreso ? '<span class="caras"><i class="cara princesa"></i><i class="cara dragon"></i></span>' : ''}</button>`;
    }).join('');
  zona.querySelectorAll('.nivel').forEach(b => b.onclick = () => abrirNivel(+b.dataset.i));
  $('#camino-estrellas').textContent = `⭐ ${Math.min(progreso, n)}/${n}`;
}

// ---------- jugar un nivel ----------
function pintarMandos() {
  const b = (quien, accion, txt, clase = '') =>
    `<button class="mando ${clase}" data-q="${quien}" data-a="${accion}" aria-label="${accion}">${txt}</button>`;
  const fuego = q => Juego.tieneHielo() ? b(q, 'fuego', '🔥', 'fuego') : '';
  $('#mandos').innerHTML = modo === 1
    ? `<div class="grupo-mandos">${b(0, 'izq', '◀')}${b(0, 'der', '▶')}</div>
       <div class="grupo-mandos">${fuego(0)}${b(0, 'arriba', '▲', 'saltar')}</div>`
    : `<div class="grupo-mandos"><span class="quien">👑</span>${b(0, 'izq', '◀')}${b(0, 'arriba', '▲')}${b(0, 'der', '▶')}</div>
       <div class="grupo-mandos lila">${fuego(1)}${b(1, 'izq', '◀')}${b(1, 'arriba', '▲')}${b(1, 'der', '▶')}<span class="quien">🐉</span></div>`;
  $('#mandos').querySelectorAll('.mando').forEach(m => {
    const soltar = () => { m.classList.remove('pulsado'); if (m.dataset.a !== 'fuego') Juego.control(+m.dataset.q, m.dataset.a, false); };
    m.onpointerdown = e => {
      e.preventDefault();
      m.setPointerCapture(e.pointerId);
      m.classList.add('pulsado');
      if (m.dataset.a === 'fuego') Juego.fuego(); else Juego.control(+m.dataset.q, m.dataset.a, true);
    };
    m.onpointerup = m.onpointercancel = m.onlostpointercapture = soltar;
  });
}

// Lo que explica la voz al empezar: el nombre, lo nuevo de este nivel y cuántas gemas hay
function explicar(n) {
  const aqui = NIVELES[n].mapa.join(''), antes = NIVELES.slice(0, n).map(l => l.mapa.join('')).join('');
  const nuevo = c => aqui.includes(c) && !antes.includes(c);
  const frases = [`Nivel ${n + 1}: ${NIVELES[n].nombre.toLowerCase()}.`];
  if (nuevo('Q')) frases.push('Para abrir la puerta mágica, tócala y resuelve el reto.');
  if (nuevo('L')) frases.push('¡Cuidado! La princesa no puede tocar la lava. Salta por encima.');
  if (nuevo('W')) frases.push(modo === 2 ? 'El dragoncito no puede tocar el agua.' : 'La princesa sí puede pisar el agua.');
  if (nuevo('I')) frases.push(modo === 1 ? 'Toca el hielo, o el botón de fuego, y el dragoncito lo derretirá.' : 'Dragoncito: derrite el hielo con el botón de fuego.');
  if (nuevo('C')) frases.push('Empuja la caja para poder subir.');
  if (nuevo('X')) frases.push('Nadie puede tocar las zarzas, ¡pinchan!');
  const gemas = (aqui.match(/G/g) || []).length;
  frases.push(`Coge las ${gemas} gemas y ve a la puerta del castillo.`);
  return frases.join(' ');
}

function pintarGemas(g, total) {
  $('#gemas').innerHTML = '<i class="si">💎</i>'.repeat(g) + '<i>💎</i>'.repeat(total - g);
}

function abrirNivel(n) {
  Juego.parar();
  nivel = n;
  mostrar('juego');
  $('#premio').hidden = $('#reto').hidden = true;
  $('#nombre-nivel').innerHTML = pegatina(NIVELES[n].nombre);
  Juego.empezar(n, modo, $('#lienzo'), {
    gemas: pintarGemas,
    puerta(i) {
      if (!$('#reto').hidden || i < 0) return;
      Juego.pausar();
      Retos.mostrar(NIVELES[n].retos[i], n, () => Juego.abrirPuerta(i));
    },
    ganar,
  });
  pintarMandos();
  vozNivel = explicar(n);
  decir(vozNivel);
}

function ganar() {
  progreso = Math.max(progreso, nivel + 1);
  localStorage.setItem('camilaDragon', progreso);
  Juego.parar();
  $('#btn-siguiente').hidden = nivel + 1 >= NIVELES.length;
  $('#premio-texto').innerHTML = pegatina(nivel + 1 >= NIVELES.length ? '¡ERES LA REINA DEL CASTILLO!' : '¡MUY BIEN!');
  $('#premio').hidden = false;
  sonido('bien');
  confeti();
  decir(nivel + 1 >= NIVELES.length
    ? `¡Lo has conseguido, ${NOMBRE_VOZ}! ¡Has llegado al castillo! ¡Eres la reina!`
    : azar(['¡Muy bien', '¡Genial', '¡Eres una campeona', '¡Fantástico']) + ', ' + NOMBRE_VOZ + '!');
}

addEventListener('DOMContentLoaded', () => {
  $('#titulo').innerHTML = pegatina(`${NOMBRE} Y EL DRAGONCITO`);
  document.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => {
    modo = +b.dataset.modo;
    pantallaCompleta();
    sonido('bien');
    decir(modo === 1 ? `¡Vamos, ${NOMBRE_VOZ}! El dragoncito te ayuda.` : '¡A jugar los dos juntos!');
    abrirCamino();
  });
  $('#btn-voz').onclick = cambiarVoz;
  $('#btn-camino-casa').onclick = irAlInicio;
  $('#btn-nivel-casa').onclick = $('#btn-camino').onclick = abrirCamino;
  $('#btn-reiniciar').onclick = $('#btn-otra').onclick = () => abrirNivel(nivel);
  $('#btn-siguiente').onclick = () => abrirNivel(nivel + 1);
  $('#btn-oir').onclick = () => decir(vozNivel);
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = pintarVoz; // las voces llegan un poco tarde
  pintarVoz();
  irAlInicio();
});
addEventListener('resize', () => { if (!$('#camino').hidden) pintarCamino(); }); // al girar la tablet
document.addEventListener('contextmenu', e => e.preventDefault()); // sin menú al mantener pulsado

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {}); // para que funcione sin internet
}
