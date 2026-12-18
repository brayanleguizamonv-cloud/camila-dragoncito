// Motor de Camila y el Dragoncito: física, poderes, cajas, puertas mágicas y dibujo de cada nivel
const Juego = (() => {
  const COLS = 20, FILAS = 12, W = 0.7, H = 0.85;               // medidas en casillas
  const VEL = 4.5, GRAVEDAD = 28, SALTO = 12, SALTO2 = 10;      // SALTO2: el segundo salto del dragón
  const SOLIDO = '#LWXICQ';
  const TECLAS = { KeyA: 'izq', KeyD: 'der', KeyW: 'arriba', ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arriba' };

  let mapa, modo, princesa, dragon, pjs, gemas, totalGemas, carteles, puertas, leidos, parts, anim, tarea;
  let canvas, ctx, estatica, sucia, raf, ultimo, fin, pausa, caida, espera, avisoGemas, cb, T, ox, oy, dpr;

  const dentro = (x, y) => x >= 0 && y >= 0 && x < COLS && y < FILAS;
  const solido = (x, y) => !dentro(x, y) || SOLIDO.includes(mapa[y][x]);
  const hayPj = (x, y) => pjs.some(p => !p.volando && p.x < x + 1 && p.x + W > x && p.y < y + 1 && p.y + H > y);
  const ensuciar = () => { sucia = true; };

  // Recorre las casillas que toca un personaje; para si fn devuelve true
  function casillas(p, fn) {
    for (let y = Math.floor(p.y); y <= Math.floor(p.y + H - 1e-6); y++)
      for (let x = Math.floor(p.x); x <= Math.floor(p.x + W - 1e-6); x++)
        if (fn(x, y)) return;
  }

  function crearPj(letra, tipo) {
    const y = mapa.findIndex(f => f.includes(letra)), x = mapa[y].indexOf(letra);
    mapa[y][x] = '.';
    const sx = x + (1 - W) / 2, sy = y + 1 - H;
    return { tipo, sx, sy, x: sx, y: sy, vx: 0, vy: 0, mira: 1, suelo: false, saltos: 0, antes: false,
      izq: false, der: false, arriba: false, empuje: 0, soplo: 0, enSalida: false, volando: false };
  }

  // Prepara el nivel n (también lo usan las pruebas, sin pantalla)
  function cargar(n, m) {
    const nivel = NIVELES[n];
    mapa = nivel.mapa.map(f => [...f]);
    modo = m;
    princesa = crearPj('P', 'princesa');
    dragon = crearPj('D', 'dragon');
    dragon.volando = modo === 1; // jugando sola, el dragoncito vuela detrás de ella
    pjs = [princesa, dragon];
    gemas = 0; totalGemas = 0; carteles = {}; puertas = []; leidos = new Set(); parts = []; anim = {}; tarea = null;
    fin = false; pausa = false; caida = 0; avisoGemas = 0;
    let s = 0;
    mapa.forEach((f, y) => f.forEach((c, x) => {
      if (c === 'G') totalGemas++;
      if (c === 'S') carteles[x + ',' + y] = nivel.carteles[s++];
      if (c === 'Q' && mapa[y - 1][x] !== 'Q') puertas.push({ x, y });
    }));
    sucia = true;
  }

  function particula(tipo, x, y, n, opc = {}) {
    for (let i = 0; i < n; i++) parts.push({ tipo, x: x + (Math.random() - 0.5) * (opc.ancho || 0.4), y,
      vx: (Math.random() - 0.5) * (opc.vx || 3), vy: -(opc.vy || 1.5) * Math.random() - 0.3,
      r: opc.r || 0.12, vida: opc.vida || 0.7, max: opc.vida || 0.7, color: opc.color });
  }

  function volver(p, c) {
    particula('vapor', p.x + 0.35, p.y + 0.5, 8, { r: 0.18 });
    Object.assign(p, { x: p.sx, y: p.sy, vy: 0 });
    sonido('uy');
    decir(c === 'X' ? '¡Uy! ¡Las zarzas pinchan! Nadie puede tocarlas.'
      : p.tipo === 'princesa' ? '¡Uy! La princesa no puede tocar la lava.' : '¡Uy! El dragoncito no puede tocar el agua.');
  }

  function recoger(p) {
    casillas(p, (x, y) => {
      const c = mapa[y][x];
      if (c === 'G') {
        mapa[y][x] = '.'; gemas++;
        sonido('gema'); particula('chispa', x + 0.5, y + 0.5, 10, { vx: 4, vy: 3 });
        cb?.gemas?.(gemas, totalGemas);
      } else if (c === 'S' && !leidos.has(x + ',' + y)) {
        leidos.add(x + ',' + y);
        decir(carteles[x + ',' + y].toLowerCase());
      }
    });
    p.enSalida = mapa[Math.floor(p.y + H / 2)]?.[Math.floor(p.x + W / 2)] === 'E';
  }

  function empujar(x, y, dir) {
    const nx = x + dir;
    if (!dentro(nx, y) || mapa[y][nx] !== '.' || hayPj(nx, y)) return;
    mapa[y][x] = '.'; mapa[y][nx] = 'C';
    anim[nx + ',' + y] = { ox: -dir, oy: 0 };
    sonido('pop');
  }

  // Física de un personaje que anda (la princesa siempre; el dragón cuando lo maneja otro jugador)
  function mover(p, dt) {
    p.vx = (p.der - p.izq) * VEL;
    if (p.vx) p.mira = Math.sign(p.vx);
    if (p.arriba && p.suelo) { p.vy = -SALTO; p.saltos = 1; }
    else if (p.arriba && !p.antes && p.tipo === 'dragon' && p.saltos < 2) { // el dragón vuela un poquito: doble salto
      p.vy = -SALTO2; p.saltos = 2;
      particula('chispa', p.x + 0.35, p.y + 0.8, 5, { color: '#e4cfff' });
    }
    p.antes = p.arriba;
    p.vy = Math.min(p.vy + GRAVEDAD * dt, 18);

    let empujando = false;
    p.x += p.vx * dt;
    if (p.vx) casillas(p, (x, y) => {
      if (!solido(x, y)) return false;
      p.x = p.vx > 0 ? x - W : x + 1;
      const c = mapa[y][x];
      if (c === 'Q') cb?.puerta?.(puertaDe(x, y));
      if (c === 'C' && p.suelo) {
        empujando = true;
        p.empuje += dt;
        if (p.empuje > 0.18) { p.empuje = 0; empujar(x, y, Math.sign(p.vx)); }
      }
      return true;
    });
    if (!empujando) p.empuje = 0;

    p.y += p.vy * dt;
    p.suelo = false;
    casillas(p, (x, y) => {
      if (!solido(x, y)) return false;
      if (p.vy > 0) { p.y = y - H; p.suelo = true; p.saltos = 0; } else p.y = y + 1;
      p.vy = 0;
      return true;
    });

    if (p.suelo) { // ¿pisa algo que no puede? (con margen, para que no sea injusto)
      const y = Math.round(p.y + H), malas = p.tipo === 'princesa' ? 'LX' : 'WX';
      for (let x = Math.floor(p.x + 0.2); x <= Math.floor(p.x + W - 0.2); x++) {
        const c = mapa[y]?.[x];
        if (c && malas.includes(c)) return volver(p, c);
      }
    }
    recoger(p);
  }

  // ---------- poderes ----------
  function derretir(x, y) {
    if (mapa[y]?.[x] !== 'I') return;
    mapa[y][x] = '.';
    particula('vapor', x + 0.5, y + 0.6, 6, { r: 0.2, vida: 1 });
    // el agua del hielo cae: si llega a la lava, la enfría y se vuelve piedra
    let abajo = y + 1;
    while (abajo < FILAS && mapa[abajo][x] === '.') abajo++;
    if (mapa[abajo]?.[x] === 'L') { mapa[abajo][x] = '#'; particula('vapor', x + 0.5, abajo, 10, { r: 0.25, vida: 1.2 }); }
    ensuciar();
  }
  // Derrite el hielo pegado (hasta 8 bloques) para que una pared de hielo se vaya de una vez
  function derretirGrupo(x, y) {
    const pila = [[x, y]];
    for (let n = 0; pila.length && n < 8; n++) {
      const [a, b] = pila.pop();
      if (mapa[b]?.[a] !== 'I') { n--; continue; }
      derretir(a, b);
      pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    sonido('fuego');
  }
  function llamas(d) {
    particula('fuego', d.x + 0.35 + d.mira * 0.5, d.y + 0.3, 3, { vx: 1, vy: 0.5, r: 0.13, vida: 0.4, ancho: 0.1 });
    parts.slice(-3).forEach(q => { q.vx += d.mira * 4; });
  }
  // Dos jugadores: el dragón echa fuego y derrite el hielo que tenga cerca
  function soplar() {
    const d = dragon;
    if (d.soplo > 0) return;
    d.soplo = 0.5;
    for (let i = 0; i < 5; i++) llamas(d);
    const cx = d.x + 0.35, cy = d.y + 0.45;
    let alguno = false;
    mapa.forEach((f, y) => f.forEach((c, x) => {
      if (c === 'I' && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 2.2) { derretir(x, y); alguno = true; }
    }));
    sonido(alguno ? 'fuego' : 'pop');
  }
  // Un jugador: el dragoncito vuela hasta el hielo y lo derrite
  function encargar(x, y) {
    if (mapa[y]?.[x] !== 'I') return;
    tarea = { x, y, lado: Math.sign(x + 0.5 - (princesa.x + 0.35)) || 1, t: 0 };
  }
  function hieloCercano() {
    let mejor = null, dist = 7;
    mapa.forEach((f, y) => f.forEach((c, x) => {
      const d = Math.hypot(x + 0.5 - princesa.x - 0.35, y + 0.5 - princesa.y - 0.4);
      if (c === 'I' && d < dist) { dist = d; mejor = [x, y]; }
    }));
    if (mejor) encargar(...mejor); else decir('No hay hielo cerca.');
  }
  function ayudante(dt) {
    const d = dragon, p = princesa;
    let tx = p.x - p.mira * 0.9, ty = p.y - 0.9, rapidez = 3;
    if (tarea) {
      tx = tarea.x + 0.5 - tarea.lado * 1.05 - 0.35; ty = tarea.y + 0.1 - 0.425; rapidez = 5;
      if (Math.hypot(d.x - tx, d.y - ty) < 0.35) {
        d.mira = tarea.lado; llamas(d); tarea.t += dt;
        if (tarea.t > 0.5) { derretirGrupo(tarea.x, tarea.y); tarea = null; }
      }
    } else if (Math.abs(p.x - d.x) > 0.2) d.mira = Math.sign(p.x - d.x);
    d.x += (tx - d.x) * Math.min(1, dt * rapidez);
    d.y += (ty - d.y) * Math.min(1, dt * rapidez);
    d.vx = 1; // para que mueva las alas
    recoger(d); // también coge gemas al pasar
  }

  // ---------- cajas y puertas ----------
  function cajas(dt) {
    for (const k in anim) {
      const a = anim[k];
      a.ox -= Math.sign(a.ox) * Math.min(Math.abs(a.ox), dt * 8);
      a.oy -= Math.sign(a.oy) * Math.min(Math.abs(a.oy), dt * 14);
      if (!a.ox && !a.oy) delete anim[k];
    }
    caida += dt;
    if (caida < 0.07) return;
    caida = 0;
    for (let y = FILAS - 2; y >= 0; y--) for (let x = 0; x < COLS; x++)
      if (mapa[y][x] === 'C' && mapa[y + 1][x] === '.' && !hayPj(x, y + 1)) {
        mapa[y][x] = '.'; mapa[y + 1][x] = 'C';
        anim[x + ',' + (y + 1)] = { ox: 0, oy: -1 };
      }
  }
  function puertaDe(x, y) {
    while (mapa[y - 1]?.[x] === 'Q') y--;
    return puertas.findIndex(q => q.x === x && q.y === y);
  }
  function abrirPuerta(i) {
    const { x } = puertas[i];
    for (let y = puertas[i].y; mapa[y]?.[x] === 'Q'; y++) {
      mapa[y][x] = '.';
      particula('chispa', x + 0.5, y + 0.5, 8, { vx: 4, vy: 3, color: '#ffd34d' });
    }
    ensuciar();
    pausa = false;
  }

  function comprobarSalida() {
    const quienes = modo === 1 ? [princesa] : pjs;
    if (!quienes.every(p => p.enSalida)) return;
    if (gemas < totalGemas) {
      const ahora = performance.now();
      if (ahora - avisoGemas > 5000) {
        avisoGemas = ahora;
        const faltan = totalGemas - gemas;
        decir(faltan === 1 ? '¡Te falta una gema! Búscala.' : `¡Te faltan ${faltan} gemas! Búscalas.`);
      }
      return;
    }
    fin = true;
    sonido('bien');
    particula('chispa', princesa.x + 0.35, princesa.y, 20, { vx: 6, vy: 4, color: '#ffd34d' });
    espera = setTimeout(() => cb?.ganar?.(), 900);
  }

  // ---------- bucle y dibujo ----------
  function paso(t) {
    const dt = Math.max(0, Math.min((t - ultimo) / 1000, 1 / 30));
    ultimo = t;
    if (!pausa && !fin) {
      mover(princesa, dt);
      if (modo === 2) { mover(dragon, dt); dragon.soplo = Math.max(0, dragon.soplo - dt); }
      else ayudante(dt);
      cajas(dt);
      comprobarSalida();
    }
    for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vida -= dt; }
    parts = parts.filter(q => q.vida > 0);
    dibujar(t);
    raf = requestAnimationFrame(paso);
  }

  function medir() {
    dpr = devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); sucia = true;
    }
    T = Math.min(w / COLS, h / FILAS);
    ox = (w - COLS * T) / 2; oy = (h - FILAS * T) / 2;
    return [w, h];
  }

  // Lo que casi nunca cambia (piedras, hielo, puertas, carteles) se pinta aparte una vez
  function pintarEstatica() {
    estatica = estatica || document.createElement('canvas');
    estatica.width = Math.ceil(COLS * T * dpr); estatica.height = Math.ceil(FILAS * T * dpr);
    const c = estatica.getContext('2d');
    c.setTransform(T * dpr, 0, 0, T * dpr, 0, 0);
    Dibujo.usar(c);
    mapa.forEach((f, y) => f.forEach((ch, x) => {
      if (ch === '#') Dibujo.piedra(x, y, y > 0 && !solido(x, y - 1));
      else if (ch === 'X') Dibujo.zarzas(x, y);
      else if (ch === 'I') Dibujo.hielo(x, y);
      else if (ch === 'Q') Dibujo.puertaMagica(x, y, 0, mapa[y + 1]?.[x] !== 'Q');
      else if (ch === 'S') Dibujo.cartel(x, y, carteles[x + ',' + y]);
    }));
    Dibujo.usar(ctx);
    sucia = false;
  }

  function dibujar(t) {
    const [w, h] = medir();
    Dibujo.usar(ctx);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Dibujo.fondo(w, h, dpr, t);
    if (sucia) pintarEstatica();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(estatica, Math.round(ox * dpr), Math.round(oy * dpr));
    ctx.setTransform(T * dpr, 0, 0, T * dpr, ox * dpr, oy * dpr);
    mapa.forEach((f, y) => f.forEach((c, x) => {
      if (c === 'L') Dibujo.lava(x, y, t);
      else if (c === 'W') Dibujo.agua(x, y, t);
      else if (c === 'G') Dibujo.gema(x, y, t);
      else if (c === 'E') Dibujo.salida(x, y, t, gemas >= totalGemas);
      else if (c === 'C') { const a = anim[x + ',' + y] || { ox: 0, oy: 0 }; Dibujo.cajaMadera(x + a.ox, y + a.oy); }
    }));
    if (modo === 1) { Dibujo.dragon(dragon, t); Dibujo.princesa(princesa, t); }
    else { Dibujo.princesa(princesa, t); Dibujo.dragon(dragon, t); }
    Dibujo.particulas(parts);
  }

  // ---------- controles ----------
  function control(quien, accion, valor) { // quien: 0 princesa, 1 dragón
    const p = modo === 1 ? princesa : pjs[quien];
    p[accion] = valor;
  }
  function fuego() { if (fin || pausa) return; modo === 1 ? hieloCercano() : soplar(); }

  function tecla(e) {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') { if (e.type === 'keydown' && !e.repeat) fuego(); e.preventDefault(); return; }
    const accion = TECLAS[e.code];
    if (!accion) return;
    control(modo === 2 && e.code.startsWith('Arrow') ? 1 : 0, accion, e.type === 'keydown');
    e.preventDefault();
  }
  function tocar(e) { // tocar el hielo (un jugador) o un cartel (para oírlo)
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - ox) / T), y = Math.floor((e.clientY - r.top - oy) / T);
    const c = mapa[y]?.[x];
    if (c === 'I' && modo === 1) encargar(x, y);
    else if (c === 'S') decir(carteles[x + ',' + y].toLowerCase());
  }

  return {
    empezar(n, m, zona, callbacks) {
      cargar(n, m);
      cb = callbacks;
      zona.innerHTML = '<canvas class="lienzo"></canvas>';
      canvas = zona.querySelector('canvas');
      ctx = canvas.getContext('2d');
      canvas.onpointerdown = tocar;
      addEventListener('keydown', tecla);
      addEventListener('keyup', tecla);
      cb.gemas?.(gemas, totalGemas);
      ultimo = performance.now();
      raf = requestAnimationFrame(paso);
    },
    parar() {
      cancelAnimationFrame(raf);
      clearTimeout(espera);
      removeEventListener('keydown', tecla);
      removeEventListener('keyup', tecla);
    },
    pausar() { pausa = true; },
    control, fuego, abrirPuerta,
    tieneHielo: () => mapa.some(f => f.includes('I')),
    prueba: { cargar, mover, derretir, estado: () => ({ mapa, princesa, dragon, totalGemas }) }, // para comprobar los niveles
  };
})();
