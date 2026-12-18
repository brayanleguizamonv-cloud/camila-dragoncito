// Retos de las puertas mágicas: letras, sílabas, leer y números (3º de infantil)
const Retos = (() => {
  // palabra, dibujo, primera sílaba (sílabas directas, como en el cole)
  const PALABRAS = [
    ['GATO', '🐱', 'GA'], ['PATO', '🦆', 'PA'], ['MONO', '🐒', 'MO'], ['LUNA', '🌙', 'LU'], ['RANA', '🐸', 'RA'],
    ['PERA', '🍐', 'PE'], ['UVA', '🍇', 'U'], ['CASA', '🏠', 'CA'], ['ROSA', '🌹', 'RO'], ['NUBE', '☁️', 'NU'],
    ['DADO', '🎲', 'DA'], ['BOTA', '👢', 'BO'], ['VACA', '🐄', 'VA'], ['LOBO', '🐺', 'LO'], ['PIÑA', '🍍', 'PI'],
    ['FOCA', '🦭', 'FO'], ['TOMATE', '🍅', 'TO'], ['MANO', '✋', 'MA'], ['PELOTA', '⚽', 'PE'], ['LIMÓN', '🍋', 'LI'],
    ['TAZA', '☕', 'TA'], ['MOTO', '🏍️', 'MO'], ['SETA', '🍄', 'SE'], ['SOL', '☀️', 'SOL'], ['PEZ', '🐟', 'PEZ'],
    ['OSO', '🐻', 'O'], ['ABEJA', '🐝', 'A'], ['OVEJA', '🐑', 'O'], ['CONEJO', '🐰', 'CO'], ['LEÓN', '🦁', 'LE'],
    ['CAMA', '🛏️', 'CA'], ['MARIPOSA', '🦋', 'MA'], ['PALOMA', '🕊️', 'PA'], ['COCHE', '🚗', 'CO'], ['DEDO', '☝️', 'DE'],
  ];
  // dibujo, nombre, es femenino (para decir "cuántas" o "cuántos")
  const COSAS = [
    ['🍓', 'fresas', 1], ['⭐', 'estrellas', 1], ['🌸', 'flores', 1], ['🦋', 'mariposas', 1], ['🐞', 'mariquitas', 1],
    ['🍎', 'manzanas', 1], ['🐟', 'peces', 0], ['🎈', 'globos', 0], ['🧁', 'magdalenas', 1], ['🐥', 'pollitos', 0],
  ];
  const SERIE = ['🩷', '💜', '💛', '💙', '💚', '⭐', '🌸', '🍓'];
  const LETRAS = 'AEIOUMPSLTNDCRBGV';

  const azar = l => l[Math.floor(Math.random() * l.length)];
  const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const barajar = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const distintos = (ok, sacar, n = 3) => { // ok y otros n-1 distintos sacados de la función sacar()
    const s = new Set([ok]);
    for (let i = 0; s.size < n && i < 200; i++) s.add(sacar());
    return barajar([...s]);
  };
  const numeros = (ok, max) => distintos(ok, () => Math.min(max + 2, Math.max(1, ok + entre(-2, 2))));
  const cuantos = c => c[2] ? 'Cuántas' : 'Cuántos';
  const fila = (emoji, n, tachados = 0) => Array.from({ length: n }, (_, i) =>
    `<span class="${i >= n - tachados ? 'tachado' : ''}">${emoji}</span>`).join('');
  const minus = s => s.toLowerCase();

  const GENERAR = {
    contar(nivel) {
      const c = azar(COSAS), n = entre(2, nivel < 7 ? 5 : 10);
      return {
        pregunta: c[2] ? '¿CUÁNTAS HAY?' : '¿CUÁNTOS HAY?', dibujo: `<div class="grupo">${fila(c[0], n)}</div>`,
        voz: `¿${cuantos(c)} ${c[1]} hay? ¡${c[2] ? 'Cuéntalas' : 'Cuéntalos'} con el dedo!`,
        opciones: numeros(n, 10).map(v => ({ html: v, valor: v })), correcta: n,
        bien: `¡Muy bien! Hay ${n} ${c[1]}.`, mal: o => `No son ${o.valor}. Cuenta otra vez, despacito.`,
      };
    },
    letra() {
      const [p, e] = azar(PALABRAS), ok = p[0];
      return {
        pregunta: '¿CON QUÉ LETRA EMPIEZA?', dibujo: `<div class="emoji">${e}</div>`,
        voz: `¿Con qué letra empieza ${minus(p)}?`,
        opciones: distintos(ok, () => azar([...LETRAS])).map(v => ({ html: v, valor: v })), correcta: ok,
        despues: `<div class="emoji">${e}</div><div class="leer"><b>${p[0]}</b>${p.slice(1)}</div>`,
        bien: `¡Sí! ${minus(p)} empieza por la ${ok}.`, mal: o => `Esa es la ${o.valor}. Escucha otra vez: ${minus(p)}.`,
      };
    },
    silaba() {
      const lista = PALABRAS.filter(w => w[2] !== w[0] && w[2].length === 2);
      const [p, e, ok] = azar(lista);
      return {
        pregunta: '¿CÓMO EMPIEZA?', dibujo: `<div class="emoji">${e}</div>`,
        voz: `¿Cómo empieza ${minus(p)}?`,
        opciones: distintos(ok, () => azar(lista)[2]).map(v => ({ html: v, valor: v })), correcta: ok,
        despues: `<div class="emoji">${e}</div><div class="leer"><b>${ok}</b>${p.slice(ok.length)}</div>`,
        bien: `¡Muy bien! ${minus(p)} empieza por ${minus(ok)}.`, mal: o => `Esa es ${minus(o.valor)}. Escucha: ${minus(p)}.`,
      };
    },
    palabra() {
      const w = azar(PALABRAS), otras = distintos(w, () => azar(PALABRAS));
      return {
        pregunta: '¿QUÉ PONE?', dibujo: `<div class="leer grande">${w[0]}</div>`,
        voz: 'Lee la palabra y toca su dibujo.',
        opciones: otras.map(v => ({ html: v[1], valor: v[0] })), correcta: w[0],
        bien: `¡Sí! Pone ${minus(w[0])}.`, mal: o => `Ese dibujo es ${minus(o.valor)}. ¡Lee otra vez, despacito!`,
      };
    },
    sumar(nivel) {
      const max = nivel < 14 ? 5 : 10, c = azar(COSAS), a = entre(1, max - 1), b = entre(1, max - a);
      return {
        pregunta: `${a} + ${b} = ?`,
        dibujo: `<div class="cuenta"><div class="grupo">${fila(c[0], a)}<b>${a}</b></div><span class="signo">+</span><div class="grupo">${fila(c[0], b)}<b>${b}</b></div></div>`,
        voz: `Tengo ${a} ${c[1]} y me dan ${b} más. ¿${cuantos(c)} tengo ahora?`,
        opciones: numeros(a + b, max).map(v => ({ html: v, valor: v })), correcta: a + b,
        bien: `¡Muy bien! ${a} más ${b} son ${a + b}.`, mal: () => 'Casi. Cuenta todos los dibujos juntos otra vez.',
      };
    },
    restar(nivel) {
      const c = azar(COSAS), a = entre(2, nivel < 17 ? 5 : 8), b = entre(1, a - 1);
      return {
        pregunta: `${a} − ${b} = ?`, dibujo: `<div class="grupo">${fila(c[0], a, b)}</div>`,
        voz: `Hay ${a} ${c[1]} y se van ${b}. ¿${cuantos(c)} quedan?`,
        opciones: numeros(a - b, a).map(v => ({ html: v, valor: v })), correcta: a - b,
        bien: `¡Muy bien! ${a} menos ${b} son ${a - b}.`, mal: () => 'No. Cuenta solo los dibujos que no están tachados.',
      };
    },
    serie(nivel) {
      const forma = nivel < 14 ? 'ABAB' : azar(['ABAB', 'AABAAB', 'ABCABC']);
      const [a, b, cc] = barajar(SERIE), dibujos = { A: a, B: b, C: cc };
      const serie = [...forma].map(l => dibujos[l]), ok = serie[0]; // lo que va después es el principio otra vez
      return {
        pregunta: '¿QUÉ VA AHORA?', dibujo: `<div class="grupo serie">${serie.join('')}<span class="hueco">?</span></div>`,
        voz: 'Mira la serie. ¿Qué va ahora?',
        opciones: distintos(ok, () => azar([a, b, cc, ...SERIE])).map(v => ({ html: v, valor: v })), correcta: ok,
        bien: '¡Muy bien! Has completado la serie.', mal: () => 'Esa no. Mira cómo se repiten los dibujos.',
      };
    },
  };

  let reto, alAcertar;
  function elegir(b, o) {
    if (o.valor === reto.correcta) {
      b.classList.add('bien');
      document.querySelectorAll('#reto-opciones button').forEach(x => { x.disabled = true; });
      if (reto.despues) $('#reto-dibujo').innerHTML = reto.despues;
      sonido('bien');
      decir(reto.bien);
      setTimeout(() => { $('#reto').hidden = true; alAcertar(); }, 2000);
    } else { // la que falla se apaga, así siempre acaba acertando
      b.classList.add('mal');
      b.disabled = true;
      sonido('uy');
      decir(reto.mal(o));
    }
  }

  return {
    // Enseña el reto (tipo: contar, letra, silaba, palabra, sumar, restar o serie) y llama a ok() al acertarlo
    mostrar(tipo, nivel, ok) {
      reto = GENERAR[tipo](nivel);
      alAcertar = ok;
      $('#reto-pregunta').textContent = reto.pregunta;
      $('#reto-dibujo').innerHTML = reto.dibujo;
      $('#reto-opciones').innerHTML = '';
      reto.opciones.forEach(o => {
        const b = document.createElement('button');
        b.className = 'opcion';
        b.innerHTML = o.html;
        b.onclick = () => elegir(b, o);
        $('#reto-opciones').append(b);
      });
      $('#reto-oir').onclick = () => decir(reto.voz);
      $('#reto').hidden = false;
      decir(reto.voz);
    },
    GENERAR, // para probarlos
  };
})();
