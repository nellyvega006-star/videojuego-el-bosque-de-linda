/* ============================================================
   EL BOSQUE DE LINDA - MOTOR PRINCIPAL DEL JUEGO (CANVAS 2D)
   Estilo: Storybook 2D Digital Painting, Grayscale-to-Color,
   Física fluida, Parallax multicapa, Compañeros y Graduación.
   ============================================================ */

(function () {
  'use strict';

  // --- REFERENCIAS AL DOM ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const portraitCanvas = document.getElementById('portraitCanvas');
  const portraitCtx = portraitCanvas.getContext('2d');
  const gradCanvas = document.getElementById('graduationCanvas');
  const gradCtx = gradCanvas.getContext('2d');

  const levelIndicator = document.getElementById('level-indicator');
  const colorPercentText = document.getElementById('color-percent-text');
  const colorProgressFill = document.getElementById('color-progress-fill');
  const pencilsCounter = document.getElementById('pencils-counter');
  const starsCounter = document.getElementById('stars-counter');
  const kittensCounter = document.getElementById('kittens-counter');
  const flightBarContainer = document.getElementById('flight-bar-container');
  const flightProgressFill = document.getElementById('flight-progress-fill');
  const flightTimeText = document.getElementById('flight-time-text');
  const btnAudio = document.getElementById('btn-audio');
  const audioIcon = document.getElementById('audio-icon');

  const startScreen = document.getElementById('start-screen');
  const btnStartGame = document.getElementById('btn-start-game');
  const bookModal = document.getElementById('book-modal');
  const bookMessageText = document.getElementById('book-message-text');
  const btnCloseBook = document.getElementById('btn-close-book');
  const victoryModal = document.getElementById('victory-modal');
  const btnReplay = document.getElementById('btn-replay');
  const toastBanner = document.getElementById('toast-banner');
  const toastText = document.getElementById('toast-text');
  const toastIcon = document.getElementById('toast-icon');

  // Controles táctiles
  const touchLeft = document.getElementById('touch-left');
  const touchRight = document.getElementById('touch-right');
  const touchJump = document.getElementById('touch-jump');

  // --- ESTADO GENERAL DEL JUEGO ---
  const GAME_WIDTH = 1280;
  const GAME_HEIGHT = 720;
  const GROUND_Y = 560; // Nivel base del suelo

  const gameState = {
    currentLevel: 1,
    maxLevels: 3,
    isPaused: false,
    inBookModal: false,
    isGameOver: false,
    isVictory: false,

    // Mecánica de Color
    currentGrayscale: 100, // 100% = Blanco y Negro, 0% = Full Color
    targetGrayscale: 100,
    pencilsCollected: 0,
    pencilsTotalInLevel: 5,

    // Coleccionables acumulados
    starsCollected: 0,
    activeBabyKittens: 0, // Máximo 3

    // Poder de vuelo
    isFlying: false,
    flightTimer: 0,
    maxFlightDuration: 9.0, // segundos

    // Cámara
    cameraX: 0,
    levelLength: 2800,

    // Partículas y efectos
    particles: [],
    confetti: [],
    butterflies: [],
    birds: [],

    // Burbuja de diálogo del gato
    catSpeech: {
      text: '',
      timer: 0,
      duration: 4.5
    }
  };

  // Frases de ánimo y ocurrencias del gato parlanchín
  const CAT_QUIPS = [
    "¡Miau! ¡Qué bien saltas, Linda!",
    "¡Huelo a flores frescas y a victoria!",
    "¡Mira cómo se encienden los colores!",
    "¡Cuidado con ese lodo, Linda, que mis patitas son de seda!",
    "¡Vamos con todo! ¡Nadie detiene a nuestra niña campeona!",
    "¡Miau! ¿Viste qué lindo nos siguen los gatitos bebés?",
    "¡Una estrella! ¡Siento que podemos tocar el arcoíris!",
    "¡Ese salto tuvo un diez de calificación felina!",
    "¡Tú eres la niña más lista y valiente de todo el bosque!",
    "¡Qué rica la brisa mágica en mis bigotes!"
  ];

  // Frases motivacionales de los Libros Mágicos (orientadas a una niña de 11 años)
  const MOTIVATIONAL_QUOTES = [
    "Tu inteligencia, tu bondad y tu curiosidad son tus mayores superpoderes. ¡Nunca dejes de aprender y soñar en grande!",
    "Cada reto que parece difícil es solo una lección esperando ser descubierta. Cree siempre en tu talento, Linda.",
    "El esfuerzo constante convierte los pequeños pasos de hoy en los grandes triunfos de mañana. ¡Tú puedes lograrlo todo!",
    "Tu voz y tus ideas tienen un valor inmenso. Confía en lo que sientes y camina siempre con la frente en alto.",
    "Aprender es la aventura más mágica de la vida: ilumina el mundo a tu alrededor y te da alas para volar hacia tus metas."
  ];

  // --- ENTRADA DE TECLADO Y TOUCH ---
  const keys = {
    left: false,
    right: false,
    jump: false,
    flyUp: false
  };

  window.addEventListener('keydown', (e) => {
    if (gameState.inBookModal) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      keys.jump = true;
      keys.flyUp = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      keys.jump = false;
      keys.flyUp = false;
    }
  });

  // Eventos táctiles
  const setupTouchBtn = (elem, onDown, onUp) => {
    elem.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onDown();
    });
    elem.addEventListener('pointerup', (e) => {
      e.preventDefault();
      onUp();
    });
    elem.addEventListener('pointercancel', (e) => {
      e.preventDefault();
      onUp();
    });
  };

  setupTouchBtn(touchLeft, () => { keys.left = true; }, () => { keys.left = false; });
  setupTouchBtn(touchRight, () => { keys.right = true; }, () => { keys.right = false; });
  setupTouchBtn(touchJump, () => { keys.jump = true; keys.flyUp = true; }, () => { keys.jump = false; keys.flyUp = false; });

  // --- PERSONAJES Y COMPAÑEROS ---

  // Linda (Protagonista: Niña de 11 años, pelo negro largo, vestido colorido)
  const linda = {
    x: 100,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    width: 48,
    height: 78,
    facing: 1, // 1: derecha, -1: izquierda
    isGrounded: true,
    walkFrame: 0,
    hairPhysics: 0,
    dressFlutter: 0,
    auraGlow: 0,
    speed: 5.2,
    jumpPower: -13.5
  };

  // Gato atigrado oscuro parlanchín
  const companionCat = {
    x: 50,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    width: 38,
    height: 32,
    facing: 1,
    isGrounded: true,
    walkFrame: 0,
    tailWag: 0,
    meowCooldown: 7.0
  };

  // Gatitos bebés desbloqueables (hasta 3)
  const babyKittens = [
    { x: 20, y: GROUND_Y, color: '#f39c12', spots: '#d35400', hopTimer: 0 },
    { x: 0, y: GROUND_Y, color: '#ecf0f1', spots: '#bdc3c7', hopTimer: 0.3 },
    { x: -20, y: GROUND_Y, color: '#e67e22', spots: '#ba4a00', hopTimer: 0.6 }
  ];

  // Historial de posiciones de Linda para seguimiento natural del gato y bebés
  const trailHistory = [];
  const MAX_TRAIL = 120;

  // --- ELEMENTOS DEL MUNDO (Niveles) ---
  let levelEntities = {
    platforms: [],
    bridges: [],
    rivers: [],
    puddles: [],
    logs: [],
    kids: [],
    pencils: [],
    stars: [],
    books: [],
    eggs: [],
    goalArch: { x: 2700, y: GROUND_Y, width: 120, height: 160 }
  };

  // --- INICIALIZACIÓN DE NIVELES ---
  function initLevel(lvlNumber) {
    gameState.currentLevel = lvlNumber;
    gameState.pencilsCollected = 0;
    gameState.currentGrayscale = 100;
    gameState.targetGrayscale = 100;
    gameState.isFlying = false;
    gameState.flightTimer = 0;
    trailHistory.length = 0;

    // Configuración progresiva según nivel
    if (lvlNumber === 1) {
      gameState.levelLength = 2900;
      gameState.pencilsTotalInLevel = 5;
    } else if (lvlNumber === 2) {
      gameState.levelLength = 3900;
      gameState.pencilsTotalInLevel = 6;
    } else {
      gameState.levelLength = 4900;
      gameState.pencilsTotalInLevel = 7;
    }

    // Posición inicial de Linda y compañeros
    linda.x = 120;
    linda.y = GROUND_Y;
    linda.vx = 0;
    linda.vy = 0;
    companionCat.x = 70;
    companionCat.y = GROUND_Y;

    for (let i = 0; i < 3; i++) {
      babyKittens[i].x = companionCat.x - (i + 1) * 25;
      babyKittens[i].y = GROUND_Y;
    }

    levelIndicator.innerText = `Nivel ${lvlNumber}/${gameState.maxLevels}`;
    updateHUDStats();
    applyGrayscaleFilter(100);

    // Generar entidades del nivel
    generateLevelContent(lvlNumber);

    // Reiniciar fauna ambiental
    spawnButterflies(12);
    spawnBirds(5);

    // Notificación de inicio de nivel
    showToast(`🌸 ¡Nivel ${lvlNumber}: ${getLevelName(lvlNumber)}!`, '✨');

    // Comentario inicial del gato
    triggerCatQuip(lvlNumber === 1 ? "¡Qué lindo día para pasear! Recojamos esos lápices, Linda." :
                    lvlNumber === 2 ? "¡Miau! Este bosque tiene puentes más largos y hermosos." :
                    "¡Es la última etapa hacia la Gran Meta de Graduación! ¡A darlo todo!");
  }

  function getLevelName(lvl) {
    if (lvl === 1) return "El Despertar del Bosque";
    if (lvl === 2) return "El Río de las Mariposas";
    return "El Sendero a la Graduación";
  }

  // Generación detallada de elementos de juego para cada nivel
  function generateLevelContent(lvl) {
    const len = gameState.levelLength;
    levelEntities.platforms = [];
    levelEntities.bridges = [];
    levelEntities.rivers = [];
    levelEntities.puddles = [];
    levelEntities.logs = [];
    levelEntities.kids = [];
    levelEntities.pencils = [];
    levelEntities.stars = [];
    levelEntities.books = [];
    levelEntities.eggs = [];

    // Meta Final (Arco triunfal al final del nivel)
    levelEntities.goalArch = {
      x: len - 220,
      y: GROUND_Y,
      width: 140,
      height: 180
    };

    // 1. Ríos y Puentes de Madera
    if (lvl === 1) {
      levelEntities.rivers.push({ x: 1200, width: 240 });
      levelEntities.bridges.push({ x: 1180, y: GROUND_Y, width: 280, height: 26 });
    } else if (lvl === 2) {
      levelEntities.rivers.push({ x: 1000, width: 280 });
      levelEntities.bridges.push({ x: 980, y: GROUND_Y, width: 320, height: 26 });

      levelEntities.rivers.push({ x: 2300, width: 320 });
      levelEntities.bridges.push({ x: 2280, y: GROUND_Y, width: 360, height: 26 });
    } else {
      levelEntities.rivers.push({ x: 1100, width: 320 });
      levelEntities.bridges.push({ x: 1080, y: GROUND_Y, width: 360, height: 26 });

      levelEntities.rivers.push({ x: 2500, width: 360 });
      levelEntities.bridges.push({ x: 2480, y: GROUND_Y, width: 400, height: 26 });

      // Plataformas flotantes de cristal en nivel 3
      levelEntities.platforms.push({ x: 3200, y: GROUND_Y - 100, width: 140, height: 24 });
      levelEntities.platforms.push({ x: 3420, y: GROUND_Y - 140, width: 140, height: 24 });
      levelEntities.platforms.push({ x: 3640, y: GROUND_Y - 100, width: 140, height: 24 });
    }

    // 2. Obstáculos (Charcos de lodo y Troncos caídos)
    const puddleCount = lvl * 2 + 1;
    for (let i = 0; i < puddleCount; i++) {
      const px = 400 + i * (len / (puddleCount + 2)) + Math.sin(i * 3) * 60;
      // Evitar colocar en ríos
      if (!isInsideRiver(px, 120)) {
        levelEntities.puddles.push({ x: px, y: GROUND_Y + 4, width: 90, height: 16 });
      }
    }

    const logCount = lvl + 1;
    for (let i = 0; i < logCount; i++) {
      const lx = 650 + i * 850;
      if (!isInsideRiver(lx, 80)) {
        levelEntities.logs.push({ x: lx, y: GROUND_Y - 34, width: 55, height: 36 });
      }
    }

    // 3. Niños en el camino (Obstáculo especial: al tocarlo el bosque se pone en B/N)
    const kidsCount = lvl; // 1 en nivel 1, 2 en nivel 2, 3 en nivel 3
    for (let i = 0; i < kidsCount; i++) {
      const kx = 800 + i * 1100 + (lvl === 3 ? 300 : 0);
      if (!isInsideRiver(kx, 100)) {
        levelEntities.kids.push({
          x: kx,
          y: GROUND_Y,
          width: 44,
          height: 74,
          walkCycle: 0,
          facing: -1,
          patrolLeft: kx - 70,
          patrolRight: kx + 70,
          speed: 0.9,
          bubbleTimer: 0
        });
      }
    }

    // 4. Lápices de Colores (Pintan el mundo progresivamente)
    const pencilStep = (len - 500) / (gameState.pencilsTotalInLevel + 1);
    for (let i = 0; i < gameState.pencilsTotalInLevel; i++) {
      const pColor = ['#ff2a6d', '#05d9e8', '#ffea00', '#00e676', '#ff9f1c', '#a64ac9', '#ff6b6b'][i % 7];
      const pX = 350 + i * pencilStep + (i % 2 === 0 ? 0 : 40);
      const pY = (i % 2 === 0) ? GROUND_Y - 45 : GROUND_Y - 110;
      levelEntities.pencils.push({
        x: pX,
        y: pY,
        baseY: pY,
        color: pColor,
        hoverOffset: Math.random() * Math.PI * 2,
        collected: false
      });
    }

    // 5. Estrellas Mágicas de Vuelo
    const starCount = lvl === 1 ? 2 : 3;
    for (let i = 0; i < starCount; i++) {
      const sx = 750 + i * 1150;
      levelEntities.stars.push({
        x: sx,
        y: GROUND_Y - 120,
        baseY: GROUND_Y - 120,
        hoverOffset: i * 1.5,
        collected: false
      });
    }

    // 6. Libros Mágicos Inspiradores
    const bookCount = lvl === 1 ? 1 : 2;
    for (let i = 0; i < bookCount; i++) {
      const bx = 1100 + i * 1350;
      levelEntities.books.push({
        x: bx,
        y: GROUND_Y - 50,
        baseY: GROUND_Y - 50,
        hoverOffset: i * 2,
        collected: false,
        quoteIndex: (lvl * 2 + i) % MOTIVATIONAL_QUOTES.length
      });
    }

    // 7. Huevos de Colores (Eclosionan gatitos bebés si aún no hay 3)
    const eggCount = 1; // 1 por nivel para completar los 3 gatitos
    const ex = 550 + (lvl - 1) * 900;
    levelEntities.eggs.push({
      x: ex,
      y: GROUND_Y - 14,
      collected: false,
      pattern: lvl % 3
    });
  }

  function isInsideRiver(x, margin = 60) {
    for (let r of levelEntities.rivers) {
      if (x >= r.x - margin && x <= r.x + r.width + margin) return true;
    }
    return false;
  }

  // --- FAUNA AMBIENTAL ---
  function spawnButterflies(count) {
    gameState.butterflies = [];
    for (let i = 0; i < count; i++) {
      gameState.butterflies.push({
        x: Math.random() * gameState.levelLength,
        y: GROUND_Y - 50 - Math.random() * 220,
        baseY: GROUND_Y - 50 - Math.random() * 220,
        color: ['#ff69b4', '#00e5ff', '#ffd700', '#b388ff', '#ffab91'][i % 5],
        angle: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.8,
        wingPhase: Math.random() * Math.PI
      });
    }
  }

  function spawnBirds(count) {
    gameState.birds = [];
    for (let i = 0; i < count; i++) {
      gameState.birds.push({
        x: Math.random() * gameState.levelLength,
        y: 80 + Math.random() * 140,
        vx: 1.8 + Math.random() * 1.2,
        flapPhase: Math.random() * Math.PI,
        color: '#4fc3f7'
      });
    }
  }

  // --- FILTROS DE COLOR Y EFECTO B/N ---
  function applyGrayscaleFilter(percent) {
    gameState.currentGrayscale = percent;
    canvas.style.filter = `grayscale(${percent}%) contrast(${100 + (100 - percent) * 0.15}%)`;
    colorProgressFill.style.width = `${100 - percent}%`;
    colorPercentText.innerText = `${Math.round(100 - percent)}%`;
  }

  function addColorFromPencil() {
    gameState.pencilsCollected++;
    pencilsCounter.innerText = `${gameState.pencilsCollected} / ${gameState.pencilsTotalInLevel}`;

    const percentPerPencil = 100 / gameState.pencilsTotalInLevel;
    gameState.targetGrayscale = Math.max(0, 100 - (gameState.pencilsCollected * percentPerPencil));

    // Partículas de pintura mágica
    spawnBurstParticles(linda.x, linda.y - 30, ['#ff1744', '#ffea00', '#00e676', '#00b0ff', '#d500f9'], 30);
    showToast("✨ ¡Pintaste más vida en el bosque!", "✏️");

    if (gameState.pencilsCollected >= gameState.pencilsTotalInLevel) {
      showToast("🌈 ¡El bosque ha recuperado todo su color radiante!", "🎨");
      triggerCatQuip("¡Increíble, Linda! ¡Todo el bosque resplandece con tus colores!");
    }
  }

  function resetColorToGrayscale() {
    // Al tocar a un niño: desánimo momentáneo
    gameState.targetGrayscale = 100;
    gameState.pencilsCollected = 0;
    pencilsCounter.innerText = `0 / ${gameState.pencilsTotalInLevel}`;

    // Reactivar los lápices del nivel para que pueda volver a recogerlos
    levelEntities.pencils.forEach(p => p.collected = false);

    window.soundController.playKidBump();
    spawnBurstParticles(linda.x, linda.y - 30, ['#7f8c8d', '#bdc3c7', '#95a5a6'], 25);
    showToast("⚠️ ¡El camino te distrajo! Recoge los lápices para devolver el color.", "✏️");
    triggerCatQuip("¡Ánimo Linda! No te distraigas, ¡volvamos a pintar el bosque!");
  }

  // --- MENSAJES Y DIÁLOGOS DEL GATO ---
  function triggerCatQuip(customText = null) {
    const text = customText || CAT_QUIPS[Math.floor(Math.random() * CAT_QUIPS.length)];
    gameState.catSpeech.text = text;
    gameState.catSpeech.timer = gameState.catSpeech.duration;
    window.soundController.playCatMeow();
  }

  // --- MODAL DE LIBROS MÁGICOS ---
  function openBookModal(quoteIndex) {
    gameState.inBookModal = true;
    gameState.isPaused = true;
    keys.left = false;
    keys.right = false;
    keys.jump = false;

    const quote = MOTIVATIONAL_QUOTES[quoteIndex] || MOTIVATIONAL_QUOTES[0];
    bookMessageText.innerText = `"${quote}"`;
    bookModal.classList.remove('hidden');

    window.soundController.playBook();

    // Narrar en voz alta en español
    window.soundController.speak(quote);
  }

  btnCloseBook.addEventListener('click', () => {
    bookModal.classList.add('hidden');
    gameState.inBookModal = false;
    gameState.isPaused = false;
    triggerCatQuip("¡Qué hermosas palabras sabias, Linda! ¡Sigamos!");
  });

  // --- PODER DE VUELO (ESTRELLA MÁGICA) ---
  function activateStarFlight() {
    gameState.isFlying = true;
    gameState.flightTimer = gameState.maxFlightDuration;
    gameState.starsCollected++;
    starsCounter.innerText = gameState.starsCollected;

    flightBarContainer.classList.remove('hidden');
    window.soundController.playStar();
    spawnBurstParticles(linda.x, linda.y - 30, ['#ffd700', '#ffea00', '#fff', '#ff69b4'], 40);
    showToast("⭐ ¡Poder de vuelo activado! Mantén presionado SALTAR.", "🕊️");
    triggerCatQuip("¡Miau! ¡Estamos volando como las aves del bosque!");
  }

  // --- ECLOSIÓN DE HUEVO Y NUEVO GATITO ---
  function hatchBabyKitten() {
    if (gameState.activeBabyKittens < 3) {
      gameState.activeBabyKittens++;
      kittensCounter.innerText = `${gameState.activeBabyKittens} / 3`;
      window.soundController.playEgg();
      spawnBurstParticles(linda.x, linda.y, ['#ff69b4', '#ffd700', '#00e5ff', '#fff'], 35);
      showToast("🐣 ¡Eclosionó un gatito bebé! ¡Ahora camina contigo!", "🐱");
      triggerCatQuip("¡Miren qué ternura de hermanito felino tenemos ahora!");
    }
  }

  // --- NOTIFICACIÓN FLOTANTE (TOAST) ---
  let toastTimeout = null;
  function showToast(msg, icon = "✨") {
    toastIcon.innerText = icon;
    toastText.innerText = msg;
    toastBanner.classList.remove('hidden');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastBanner.classList.add('hidden');
    }, 3800);
  }

  // --- FÍSICA Y ACTUALIZACIÓN DEL JUEGO ---
  function update(dt) {
    if (gameState.isPaused || gameState.isGameOver) return;

    // 1. Suavizado del filtro de escala de grises
    if (Math.abs(gameState.currentGrayscale - gameState.targetGrayscale) > 0.4) {
      gameState.currentGrayscale += (gameState.targetGrayscale - gameState.currentGrayscale) * 0.08;
      applyGrayscaleFilter(gameState.currentGrayscale);
    }

    // 2. Control de tiempo de vuelo
    if (gameState.isFlying) {
      gameState.flightTimer -= dt;
      const pct = Math.max(0, (gameState.flightTimer / gameState.maxFlightDuration) * 100);
      flightProgressFill.style.width = `${pct}%`;
      flightTimeText.innerText = `${Math.ceil(gameState.flightTimer)}s`;

      if (gameState.flightTimer <= 0) {
        gameState.isFlying = false;
        flightBarContainer.classList.add('hidden');
        showToast("El poder de vuelo se ha disipado.", "⭐");
      }
    }

    // 3. Movimiento de Linda
    const moveSpeed = linda.speed;
    if (keys.left) {
      linda.vx = -moveSpeed;
      linda.facing = -1;
      linda.walkFrame += 0.25;
    } else if (keys.right) {
      linda.vx = moveSpeed;
      linda.facing = 1;
      linda.walkFrame += 0.25;
    } else {
      linda.vx *= 0.8;
      linda.walkFrame = 0;
    }

    // Salto o Vuelo
    if (gameState.isFlying) {
      // Vuelo libre y suave
      if (keys.flyUp) {
        linda.vy = -5.5;
      } else {
        linda.vy = 1.8; // Descenso suave
      }
      // Partículas de estela de estrellas
      if (Math.random() < 0.6) {
        spawnFlightParticle(linda.x, linda.y - 20);
      }
    } else {
      // Gravedad normal
      linda.vy += 0.68;
      if (keys.jump && linda.isGrounded) {
        linda.vy = linda.jumpPower;
        linda.isGrounded = false;
        window.soundController.playJump();
      }
    }

    // Aplicar velocidades
    linda.x += linda.vx;
    linda.y += linda.vy;

    // Colisión con el suelo y puentes
    let targetGround = GROUND_Y;

    // Verificar si está sobre un puente o plataforma
    let onPlatform = false;
    for (let b of levelEntities.bridges) {
      if (linda.x >= b.x && linda.x <= b.x + b.width) {
        if (linda.y >= b.y && linda.y <= b.y + 20 && linda.vy >= 0) {
          targetGround = b.y;
          onPlatform = true;
          break;
        }
      }
    }

    for (let p of levelEntities.platforms) {
      if (linda.x >= p.x && linda.x <= p.x + p.width) {
        if (linda.y >= p.y && linda.y <= p.y + 20 && linda.vy >= 0) {
          targetGround = p.y;
          onPlatform = true;
          break;
        }
      }
    }

    // Si cae al río sin puente y no está volando
    if (!onPlatform && !gameState.isFlying) {
      for (let r of levelEntities.rivers) {
        if (linda.x >= r.x + 20 && linda.x <= r.x + r.width - 20) {
          // El río la hace reaparecer en la orilla anterior
          linda.x = r.x - 40;
          linda.y = GROUND_Y;
          linda.vy = 0;
          showToast("¡Cuidado con el río! Vuela o cruza por el puente de madera.", "🌊");
          triggerCatQuip("¡Uf, el agua está helada! Menos mal te sujetaste a tiempo.");
          break;
        }
      }
    }

    if (linda.y >= targetGround) {
      linda.y = targetGround;
      linda.vy = 0;
      linda.isGrounded = true;
    } else {
      linda.isGrounded = false;
    }

    // Efecto de ralentización en charcos de lodo (si camina sobre ellos)
    if (linda.isGrounded && !gameState.isFlying) {
      for (let pud of levelEntities.puddles) {
        if (linda.x >= pud.x && linda.x <= pud.x + pud.width) {
          linda.vx *= 0.45;
          if (Math.random() < 0.15) {
            spawnMudSplash(linda.x, linda.y);
          }
          break;
        }
      }
    }

    // Troncos caídos (bloquean avance lateral a ras de suelo)
    for (let log of levelEntities.logs) {
      if (linda.x >= log.x - 20 && linda.x <= log.x + log.width + 20) {
        if (linda.y > log.y) {
          if (linda.facing === 1 && linda.x < log.x) linda.x = log.x - 20;
          if (linda.facing === -1 && linda.x > log.x + log.width) linda.x = log.x + log.width + 20;
        }
      }
    }

    // Limites del nivel
    if (linda.x < 40) linda.x = 40;
    if (linda.x > gameState.levelLength - 80) linda.x = gameState.levelLength - 80;

    // Física de cabello y vestido
    linda.hairPhysics += (-linda.vx * 1.5 - linda.hairPhysics) * 0.15;
    linda.dressFlutter = Math.sin(Date.now() * 0.012) * (Math.abs(linda.vx) > 0.5 ? 4 : 1.5);

    // 4. Registro de historial de Linda para la fila de compañeros
    trailHistory.unshift({ x: linda.x, y: linda.y, facing: linda.facing });
    if (trailHistory.length > MAX_TRAIL) trailHistory.pop();

    // Actualización del gato principal (sigue el historial a ~20 pasos)
    const catTarget = trailHistory[18] || { x: linda.x - 45 * linda.facing, y: linda.y, facing: linda.facing };
    companionCat.x += (catTarget.x - companionCat.x) * 0.18;
    companionCat.y += (catTarget.y - companionCat.y) * 0.25;
    companionCat.facing = (catTarget.x >= companionCat.x) ? 1 : -1;
    companionCat.walkFrame += Math.abs(catTarget.x - companionCat.x) * 0.08;
    companionCat.tailWag = Math.sin(Date.now() * 0.008) * 6;

    // Actualización de los gatitos bebés (en fila)
    for (let i = 0; i < gameState.activeBabyKittens; i++) {
      const idx = 35 + i * 18;
      const kTarget = trailHistory[idx] || { x: companionCat.x - (i + 1) * 25, y: companionCat.y };
      const bk = babyKittens[i];
      bk.x += (kTarget.x - bk.x) * 0.16;
      bk.y += (kTarget.y - bk.y) * 0.22;
      bk.hopTimer = Math.sin(Date.now() * 0.01 + i) * 3;
    }

    // Cooldown para maullidos y comentarios periódicos del gato
    companionCat.meowCooldown -= dt;
    if (companionCat.meowCooldown <= 0) {
      companionCat.meowCooldown = 12 + Math.random() * 8;
      triggerCatQuip();
    }

    // Tiempo de burbuja de diálogo
    if (gameState.catSpeech.timer > 0) {
      gameState.catSpeech.timer -= dt;
    }

    // 5. Patrulla e interacción de los Niños (Obstáculos)
    levelEntities.kids.forEach(kid => {
      kid.x += kid.speed * kid.facing;
      kid.walkCycle += 0.1;
      if (kid.x < kid.patrolLeft) {
        kid.x = kid.patrolLeft;
        kid.facing = 1;
      } else if (kid.x > kid.patrolRight) {
        kid.x = kid.patrolRight;
        kid.facing = -1;
      }

      // Colisión con Linda
      const dist = Math.hypot(linda.x - kid.x, (linda.y - 30) - (kid.y - 30));
      if (dist < 42 && !gameState.isFlying) {
        resetColorToGrayscale();
        // Separar levemente para evitar colisión continua
        linda.x += (linda.x > kid.x ? 45 : -45);
      }
    });

    // 6. Coleccionables: Lápices de Colores
    levelEntities.pencils.forEach(p => {
      if (!p.collected) {
        p.hoverOffset += 0.05;
        p.y = p.baseY + Math.sin(p.hoverOffset) * 8;

        if (Math.hypot(linda.x - p.x, (linda.y - 35) - p.y) < 45) {
          p.collected = true;
          window.soundController.playPencil();
          addColorFromPencil();
        }
      }
    });

    // 7. Coleccionables: Estrellas de Vuelo
    levelEntities.stars.forEach(s => {
      if (!s.collected) {
        s.hoverOffset += 0.06;
        s.y = s.baseY + Math.sin(s.hoverOffset) * 10;

        if (Math.hypot(linda.x - s.x, (linda.y - 35) - s.y) < 45) {
          s.collected = true;
          activateStarFlight();
        }
      }
    });

    // 8. Coleccionables: Libros Mágicos
    levelEntities.books.forEach(b => {
      if (!b.collected) {
        b.hoverOffset += 0.04;
        b.y = b.baseY + Math.sin(b.hoverOffset) * 6;

        if (Math.hypot(linda.x - b.x, (linda.y - 35) - b.y) < 45) {
          b.collected = true;
          openBookModal(b.quoteIndex);
        }
      }
    });

    // 9. Coleccionables: Huevos Mágicos
    levelEntities.eggs.forEach(egg => {
      if (!egg.collected) {
        if (Math.hypot(linda.x - egg.x, (linda.y - 20) - egg.y) < 40) {
          egg.collected = true;
          hatchBabyKitten();
        }
      }
    });

    // 10. Meta Final de Nivel (Arco)
    const arch = levelEntities.goalArch;
    if (linda.x >= arch.x && linda.x <= arch.x + arch.width) {
      if (gameState.currentLevel < gameState.maxLevels) {
        // Pasar al siguiente nivel
        window.soundController.playLevelComplete();
        initLevel(gameState.currentLevel + 1);
      } else {
        // ¡VICTORIA FINAL! Nivel 3 completado -> Escena de Graduación
        triggerVictoryGraduation();
      }
    }

    // 11. Cámara dinámica centrada en Linda
    const targetCamX = linda.x - GAME_WIDTH * 0.38;
    gameState.cameraX += (targetCamX - gameState.cameraX) * 0.08;
    if (gameState.cameraX < 0) gameState.cameraX = 0;
    if (gameState.cameraX > gameState.levelLength - GAME_WIDTH) {
      gameState.cameraX = gameState.levelLength - GAME_WIDTH;
    }

    // 12. Actualización de Mariposas y Aves
    gameState.butterflies.forEach(b => {
      b.angle += 0.04;
      b.x += Math.cos(b.angle) * b.speed;
      b.y = b.baseY + Math.sin(b.angle * 1.5) * 25;
      b.wingPhase += 0.35;
    });

    gameState.birds.forEach(bird => {
      bird.x += bird.vx;
      bird.flapPhase += 0.2;
      if (bird.x > gameState.levelLength + 200) bird.x = -100;
    });

    // 13. Partículas
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
      const pt = gameState.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.alpha -= pt.decay;
      if (pt.alpha <= 0) gameState.particles.splice(i, 1);
    }
  }

  // --- RENDERIZADO DEL ARTE DIGITAL STORYBOOK 2D EN CANVAS ---
  function render() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const camX = gameState.cameraX;

    // CAPA 0: Cielo Mágico con Degradado Volumétrico (Parallax 0.05)
    renderSkyAndMountains(camX * 0.05);

    // CAPA 1: Bosque Lejano y Casas de Hongo (Parallax 0.2)
    renderFarForest(camX * 0.2);

    // CAPA 2: Cascadas y Árboles Gigantes Medios (Parallax 0.5)
    renderMidForest(camX * 0.5);

    // CAPA 3: PLANO DE JUEGO (Parallax 1.0)
    ctx.save();
    ctx.translate(-camX, 0);

    // Suelo base y camino empedrado
    renderGroundAndPath();

    // Ríos cristalinos en movimiento
    renderRivers();

    // Puentes de madera tallada
    renderBridges();

    // Charcos de lodo y Troncos
    renderObstacles();

    // Meta / Arco floral dorado
    renderGoalArch();

    // Coleccionables (Lápices, Estrellas, Libros, Huevos)
    renderCollectibles();

    // Niños en el camino
    renderKids();

    // Gatitos Bebés
    renderBabyKittens();

    // Gato Acompañante
    renderCompanionCat();

    // Linda (Protagonista Chibi)
    renderLinda();

    // Burbuja de diálogo del gato
    renderCatSpeechBubble();

    // Partículas del mundo
    renderParticles();

    ctx.restore();

    // CAPA 4: Luces Volumétricas (God Rays) y Brillo Mágico
    renderVolumetricGodRays();

    // CAPA 5: Mariposas y Aves
    renderFauna(camX);

    // CAPA 6: Primer Plano / Enmarcado con Hojas Desenfocadas (Parallax 1.3)
    renderForegroundVines(camX * 1.3);
  }

  // 1. Cielo y Montañas
  function renderSkyAndMountains(offset) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.7);
    skyGrad.addColorStop(0, '#311b92');
    skyGrad.addColorStop(0.35, '#6a1b9a');
    skyGrad.addColorStop(0.7, '#ff8a65');
    skyGrad.addColorStop(1, '#ffe082');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Sol dorado suave de cuento
    const sunGrad = ctx.createRadialGradient(GAME_WIDTH * 0.75, 130, 10, GAME_WIDTH * 0.75, 130, 180);
    sunGrad.addColorStop(0, 'rgba(255, 253, 231, 0.9)');
    sunGrad.addColorStop(0.4, 'rgba(255, 224, 130, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(GAME_WIDTH * 0.75, 130, 180, 0, Math.PI * 2);
    ctx.fill();

    // Montañas brumosas lejanas
    ctx.fillStyle = 'rgba(74, 35, 90, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= GAME_WIDTH; x += 60) {
      const y = 330 + Math.sin((x + offset) * 0.005) * 60 + Math.cos((x + offset) * 0.01) * 30;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(GAME_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Bosque Lejano y Casas de Hongo
  function renderFarForest(offset) {
    ctx.fillStyle = 'rgba(46, 117, 89, 0.55)';
    for (let x = -100; x < GAME_WIDTH + 150; x += 110) {
      const treeX = x - (offset % 110);
      const h = 260 + Math.sin(treeX * 0.05) * 40;
      ctx.beginPath();
      ctx.moveTo(treeX, GROUND_Y);
      ctx.lineTo(treeX + 45, GROUND_Y - h);
      ctx.lineTo(treeX + 90, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Bosque Medio con Casas de Hongo y Árboles Retorcidos
  function renderMidForest(offset) {
    ctx.fillStyle = '#22543d';
    for (let i = 0; i < 15; i++) {
      const tx = i * 280 - (offset % 280);
      drawMushroomHouse(tx + 60, GROUND_Y - 140, 0.75);

      // Árboles con copa esponjosa tipo acuarela
      drawFairyTree(tx + 180, GROUND_Y, 220);
    }
  }

  function drawMushroomHouse(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Tallo de madera clara
    ctx.fillStyle = '#fbe9e7';
    ctx.beginPath();
    ctx.ellipse(0, 70, 32, 55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sombrero de hongo rojo con manchas blancas
    const capGrad = ctx.createLinearGradient(0, 0, 0, 50);
    capGrad.addColorStop(0, '#e53935');
    capGrad.addColorStop(1, '#b71c1c');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.ellipse(0, 25, 65, 42, 0, Math.PI, 0, false);
    ctx.fill();

    // Lunares blancos
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-25, 15, 8, 0, Math.PI * 2);
    ctx.arc(20, 18, 9, 0, Math.PI * 2);
    ctx.arc(0, 6, 7, 0, Math.PI * 2);
    ctx.fill();

    // Puertita redonda de madera y ventana iluminada
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.arc(0, 95, 14, Math.PI, 0, false);
    ctx.fill();

    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath();
    ctx.arc(0, 60, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFairyTree(x, y, height) {
    ctx.save();
    // Tronco retorcido de roble
    const trunkGrad = ctx.createLinearGradient(x - 25, y, x + 25, y);
    trunkGrad.addColorStop(0, '#4e342e');
    trunkGrad.addColorStop(0.5, '#6d4c41');
    trunkGrad.addColorStop(1, '#3e2723');
    ctx.fillStyle = trunkGrad;

    ctx.beginPath();
    ctx.moveTo(x - 30, y);
    ctx.quadraticCurveTo(x - 10, y - height * 0.5, x - 15, y - height);
    ctx.lineTo(x + 15, y - height);
    ctx.quadraticCurveTo(x + 10, y - height * 0.5, x + 30, y);
    ctx.closePath();
    ctx.fill();

    // Follaje esponjoso con capas de verde cálido
    const leavesColors = ['#1b5e20', '#2e7d32', '#43a047', '#66bb6a'];
    leavesColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x - 35 + idx * 22, y - height - 15 + (idx % 2) * 12, 45 - idx * 4, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // 4. Suelo y Camino Empedrado Detallado
  function renderGroundAndPath() {
    const len = gameState.levelLength;

    // Capa de tierra profunda
    const dirtGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GAME_HEIGHT);
    dirtGrad.addColorStop(0, '#3e2723');
    dirtGrad.addColorStop(0.4, '#2d1b11');
    dirtGrad.addColorStop(1, '#1b0d06');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, GROUND_Y, len, GAME_HEIGHT - GROUND_Y);

    // Hierba superior esponjosa
    const grassGrad = ctx.createLinearGradient(0, GROUND_Y - 18, 0, GROUND_Y + 12);
    grassGrad.addColorStop(0, '#7cb342');
    grassGrad.addColorStop(0.6, '#558b2f');
    grassGrad.addColorStop(1, '#33691e');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, GROUND_Y - 14, len, 22);

    // Camino Empedrado con piedras individuales
    for (let x = 0; x < len; x += 36) {
      // No dibujar camino sobre el agua abierta
      if (isInsideRiver(x, 20)) continue;

      ctx.fillStyle = (x % 72 === 0) ? '#cfd8dc' : '#b0bec5';
      ctx.beginPath();
      ctx.ellipse(x + 18, GROUND_Y + 2, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78909c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Flores silvestres entre las piedras
      if (x % 108 === 0) {
        drawWildFlower(x + 8, GROUND_Y - 14, ['#ff4081', '#7c4dff', '#ffeb3b', '#00e5ff'][Math.floor(x / 108) % 4]);
      }
    }
  }

  function drawWildFlower(x, y, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Centro dorado
    ctx.fillStyle = '#ffd600';
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Ríos de Agua Cristalina en Movimiento
  function renderRivers() {
    const t = Date.now() * 0.003;
    levelEntities.rivers.forEach(r => {
      // Fondo del río
      const waterGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GAME_HEIGHT);
      waterGrad.addColorStop(0, '#00b0ff');
      waterGrad.addColorStop(0.4, '#00838f');
      waterGrad.addColorStop(1, '#004d40');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(r.x, GROUND_Y - 4, r.width, GAME_HEIGHT - GROUND_Y + 10);

      // Olas y espuma brillante
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = r.x; x <= r.x + r.width; x += 10) {
        const y = GROUND_Y + Math.sin(x * 0.08 + t) * 4;
        if (x === r.x) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Destellos en el agua
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 4; i++) {
        const sx = r.x + 30 + ((i * 70 + t * 40) % (r.width - 60));
        const sy = GROUND_Y + 25 + i * 20;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 12, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 6. Puentes de Madera Tallada sobre los Ríos
  function renderBridges() {
    levelEntities.bridges.forEach(b => {
      ctx.save();

      // Pilares de soporte de madera
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(b.x + 30, b.y, 16, 60);
      ctx.fillRect(b.x + b.width - 46, b.y, 16, 60);

      // Arco y tablones del puente
      const bridgeGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.width, b.y);
      bridgeGrad.addColorStop(0, '#8d6e63');
      bridgeGrad.addColorStop(0.5, '#a1887f');
      bridgeGrad.addColorStop(1, '#6d4c41');
      ctx.fillStyle = bridgeGrad;

      // Tablas del piso
      for (let x = b.x; x < b.x + b.width; x += 18) {
        ctx.fillRect(x, b.y - 6, 16, 14);
        ctx.strokeStyle = '#4e342e';
        ctx.strokeRect(x, b.y - 6, 16, 14);
      }

      // Barandas de madera con cuerdas decorativas
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(b.x, b.y - 28, b.width, 6);
      for (let px = b.x + 10; px < b.x + b.width; px += 40) {
        ctx.fillRect(px, b.y - 28, 6, 26);
      }

      ctx.restore();
    });

    // Plataformas flotantes
    levelEntities.platforms.forEach(p => {
      ctx.save();
      const pGrad = ctx.createLinearGradient(p.x, p.y, p.x + p.width, p.y);
      pGrad.addColorStop(0, '#4fc3f7');
      pGrad.addColorStop(0.5, '#81d4fa');
      pGrad.addColorStop(1, '#29b6f6');
      ctx.fillStyle = pGrad;
      ctx.fillRect(p.x, p.y, p.width, p.height);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.width, p.height);
      ctx.restore();
    });
  }

  // 7. Obstáculos (Charcos de Lodo y Troncos Caídos)
  function renderObstacles() {
    // Charcos de lodo
    levelEntities.puddles.forEach(pud => {
      ctx.fillStyle = '#3e2723';
      ctx.beginPath();
      ctx.ellipse(pud.x + pud.width * 0.5, pud.y, pud.width * 0.5, pud.height * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brillo viscoso
      ctx.fillStyle = '#4e342e';
      ctx.beginPath();
      ctx.ellipse(pud.x + pud.width * 0.4, pud.y - 2, pud.width * 0.25, pud.height * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Troncos caídos
    levelEntities.logs.forEach(log => {
      ctx.save();
      // Corteza del tronco
      const logGrad = ctx.createLinearGradient(log.x, log.y, log.x + log.width, log.y);
      logGrad.addColorStop(0, '#4e342e');
      logGrad.addColorStop(0.5, '#6d4c41');
      logGrad.addColorStop(1, '#3e2723');
      ctx.fillStyle = logGrad;
      ctx.fillRect(log.x, log.y, log.width, log.height);

      // Anillos del corte del tronco
      ctx.fillStyle = '#d7ccc8';
      ctx.beginPath();
      ctx.ellipse(log.x + log.width, log.y + log.height * 0.5, 7, log.height * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8d6e63';
      ctx.stroke();

      // Musgo verde encima del tronco
      ctx.fillStyle = '#689f38';
      ctx.beginPath();
      ctx.ellipse(log.x + log.width * 0.4, log.y - 2, log.width * 0.35, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  // 8. Meta / Gran Arco Dorado Floral
  function renderGoalArch() {
    const arch = levelEntities.goalArch;
    ctx.save();
    ctx.translate(arch.x, arch.y);

    // Pilares dorados del arco
    const goldGrad = ctx.createLinearGradient(0, 0, arch.width, 0);
    goldGrad.addColorStop(0, '#ffd700');
    goldGrad.addColorStop(0.5, '#fff9c4');
    goldGrad.addColorStop(1, '#fbc02d');
    ctx.fillStyle = goldGrad;

    // Columna izquierda y derecha
    ctx.fillRect(0, -arch.height, 22, arch.height);
    ctx.fillRect(arch.width - 22, -arch.height, 22, arch.height);

    // Cúpula / Dintel superior del arco
    ctx.beginPath();
    ctx.arc(arch.width * 0.5, -arch.height, arch.width * 0.5, Math.PI, 0, false);
    ctx.lineWidth = 24;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();

    // Flores y enredaderas mágicas rodeando el arco
    ctx.fillStyle = '#ff4081';
    for (let i = 0; i < 7; i++) {
      const fx = (arch.width / 6) * i;
      const fy = -arch.height - Math.sin((i / 6) * Math.PI) * 50;
      drawWildFlower(fx, fy, ['#ff4081', '#7c4dff', '#ffd700', '#00e5ff'][i % 4]);
    }

    // Cartel de Meta
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(arch.width * 0.15, -arch.height - 40, arch.width * 0.7, 30);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.strokeRect(arch.width * 0.15, -arch.height - 40, arch.width * 0.7, 30);

    ctx.fillStyle = '#fff9c4';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(gameState.currentLevel === 3 ? "🎓 ¡GRAN META! 🎓" : "✨ META ✨", arch.width * 0.5, -arch.height - 20);

    ctx.restore();
  }

  // 9. Coleccionables (Lápices, Estrellas, Libros y Huevos)
  function renderCollectibles() {
    // A) Lápices de Colores
    levelEntities.pencils.forEach(p => {
      if (!p.collected) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(0.35);

        // Cuerpo del lápiz
        ctx.fillStyle = p.color;
        ctx.fillRect(-6, -22, 12, 34);

        // Punta de madera
        ctx.fillStyle = '#ffe0b2';
        ctx.beginPath();
        ctx.moveTo(-6, 12);
        ctx.lineTo(6, 12);
        ctx.lineTo(0, 24);
        ctx.closePath();
        ctx.fill();

        // Grafito coloreado
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-2, 18);
        ctx.lineTo(2, 18);
        ctx.lineTo(0, 24);
        ctx.closePath();
        ctx.fill();

        // Borrador superior y aro metálico
        ctx.fillStyle = '#b0bec5';
        ctx.fillRect(-6, -26, 12, 4);
        ctx.fillStyle = '#ff80ab';
        ctx.fillRect(-6, -34, 12, 8);

        // Halo de brillo
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    });

    // B) Estrellas Mágicas de Vuelo
    levelEntities.stars.forEach(s => {
      if (!s.collected) {
        ctx.save();
        ctx.translate(s.x, s.y);
        const pulse = 1 + Math.sin(Date.now() * 0.008) * 0.15;
        ctx.scale(pulse, pulse);

        // Halo dorado
        const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 28);
        glow.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        glow.addColorStop(0.5, 'rgba(255, 215, 0, 0.6)');
        glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();

        // Estrella de 5 puntas
        drawStarShape(0, 0, 5, 18, 9, '#ffd700', '#ff8f00');
        ctx.restore();
      }
    });

    // C) Libros Mágicos
    levelEntities.books.forEach(b => {
      if (!b.collected) {
        ctx.save();
        ctx.translate(b.x, b.y);

        // Halo místico
        ctx.fillStyle = 'rgba(124, 77, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.fill();

        // Cubierta de cuero del libro
        ctx.fillStyle = '#512da8';
        ctx.fillRect(-16, -14, 32, 28);

        // Páginas doradas
        ctx.fillStyle = '#fff9c4';
        ctx.fillRect(-12, -12, 24, 24);

        // Filigrana dorada en la portada
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-16, -14, 32, 28);

        ctx.fillStyle = '#ffd700';
        ctx.font = '12px serif';
        ctx.textAlign = 'center';
        ctx.fillText('📖', 0, 5);

        ctx.restore();
      }
    });

    // D) Huevos de Colores
    levelEntities.eggs.forEach(egg => {
      if (!egg.collected) {
        ctx.save();
        ctx.translate(egg.x, egg.y);

        // Nido de ramitas
        ctx.fillStyle = '#6d4c41';
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cascarón con patrón mágico
        const eggGrad = ctx.createLinearGradient(0, -18, 0, 8);
        eggGrad.addColorStop(0, '#ff80ab');
        eggGrad.addColorStop(0.5, '#ea80fc');
        eggGrad.addColorStop(1, '#8c9eff');
        ctx.fillStyle = eggGrad;

        ctx.beginPath();
        ctx.ellipse(0, -2, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lunares dorados
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(-3, -4, 2.5, 0, Math.PI * 2);
        ctx.arc(3, 2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    });
  }

  function drawStarShape(cx, cy, spikes, outerRadius, innerRadius, fillCol, strokeCol) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 10. Niños en el Camino (Obstáculos estilizados de 11 años)
  function renderKids() {
    levelEntities.kids.forEach(kid => {
      ctx.save();
      ctx.translate(kid.x, kid.y);
      ctx.scale(kid.facing, 1);

      // Mochila escolar
      ctx.fillStyle = '#e65100';
      ctx.fillRect(-18, -48, 8, 22);

      // Cuerpo / Ropa infantil casual
      ctx.fillStyle = '#1e88e5'; // Suéter azul
      ctx.fillRect(-8, -46, 16, 24);

      // Pantalón
      ctx.fillStyle = '#37474f';
      const legOffset = Math.sin(kid.walkCycle) * 4;
      ctx.fillRect(-7, -22, 6, 22 + legOffset);
      ctx.fillRect(1, -22, 6, 22 - legOffset);

      // Cabeza y rostro
      ctx.fillStyle = '#ffe0b2';
      ctx.beginPath();
      ctx.arc(0, -56, 13, 0, Math.PI * 2);
      ctx.fill();

      // Pelo castaño
      ctx.fillStyle = '#5d4037';
      ctx.beginPath();
      ctx.arc(0, -60, 14, Math.PI * 0.8, Math.PI * 2.2, false);
      ctx.fill();

      // Ojos
      ctx.fillStyle = '#263238';
      ctx.fillRect(2, -58, 3, 4);

      ctx.restore();
    });
  }

  // 11. Gatitos Bebés en Fila
  function renderBabyKittens() {
    for (let i = 0; i < gameState.activeBabyKittens; i++) {
      const bk = babyKittens[i];
      ctx.save();
      ctx.translate(bk.x, bk.y + bk.hopTimer);

      // Cuerpo miniatura
      ctx.fillStyle = bk.color;
      ctx.beginPath();
      ctx.ellipse(0, -8, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabecita tierna
      ctx.beginPath();
      ctx.arc(6, -14, 7, 0, Math.PI * 2);
      ctx.fill();

      // Orejitas
      ctx.fillStyle = bk.spots;
      ctx.beginPath();
      ctx.moveTo(3, -19);
      ctx.lineTo(6, -24);
      ctx.lineTo(8, -19);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(8, -19);
      ctx.lineTo(11, -24);
      ctx.lineTo(12, -19);
      ctx.fill();

      // Ojitos negros y patitas
      ctx.fillStyle = '#000';
      ctx.fillRect(8, -15, 2, 2);

      // Colita hacia arriba
      ctx.strokeStyle = bk.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.quadraticCurveTo(-11, -18, -7, -20);
      ctx.stroke();

      ctx.restore();
    }
  }

  // 12. Gato Acompañante Parlanchín (Atigrado oscuro)
  function renderCompanionCat() {
    ctx.save();
    ctx.translate(companionCat.x, companionCat.y);
    ctx.scale(companionCat.facing, 1);

    // Cuerpo atigrado carbón
    const catGrad = ctx.createLinearGradient(0, -25, 0, 0);
    catGrad.addColorStop(0, '#37474f');
    catGrad.addColorStop(1, '#212121');
    ctx.fillStyle = catGrad;

    ctx.beginPath();
    ctx.ellipse(0, -14, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rayas atigradas oscuras
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -22); ctx.lineTo(-6, -14);
    ctx.moveTo(0, -23); ctx.lineTo(0, -13);
    ctx.moveTo(6, -22); ctx.lineTo(6, -14);
    ctx.stroke();

    // Cabeza del gato
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.arc(14, -20, 11, 0, Math.PI * 2);
    ctx.fill();

    // Orejas triangulares
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.moveTo(8, -26); ctx.lineTo(12, -35); ctx.lineTo(16, -27); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -27); ctx.lineTo(20, -35); ctx.lineTo(23, -25); ctx.fill();

    // Interior de las orejas rosa suave
    ctx.fillStyle = '#ff80ab';
    ctx.beginPath();
    ctx.moveTo(10, -27); ctx.lineTo(12, -32); ctx.lineTo(15, -28); ctx.fill();

    // Ojos ámbar/verdes brillantes expresivos
    ctx.fillStyle = '#76ff03';
    ctx.beginPath();
    ctx.ellipse(17, -21, 3.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.fillRect(17, -24, 2, 6);

    // Hocico y bigotes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(22, -17, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(22, -17); ctx.lineTo(30, -19);
    ctx.moveTo(22, -16); ctx.lineTo(29, -15);
    ctx.stroke();

    // Patitas con guantes blancos
    ctx.fillStyle = '#ffffff';
    const pawCycle = Math.sin(companionCat.walkFrame) * 4;
    ctx.beginPath();
    ctx.ellipse(8 + pawCycle, -2, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(-8 - pawCycle, -2, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cola sinuosa con movimiento
    ctx.strokeStyle = '#212121';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.quadraticCurveTo(-24, -28 + companionCat.tailWag, -18, -36);
    ctx.stroke();

    ctx.restore();
  }

  // 13. Linda (Protagonista: Niña de 11 años, Chibi Ilustrado)
  function renderLinda() {
    ctx.save();
    ctx.translate(linda.x, linda.y);
    ctx.scale(linda.facing, 1);

    // Si tiene poder de estrella: aura dorada resplandeciente
    if (gameState.isFlying) {
      const aura = ctx.createRadialGradient(0, -40, 10, 0, -40, 50);
      aura.addColorStop(0, 'rgba(255, 215, 0, 0.7)');
      aura.addColorStop(0.6, 'rgba(255, 105, 180, 0.3)');
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -40, 50, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cabello largo negro y liso (Capa trasera)
    ctx.fillStyle = '#111116';
    ctx.beginPath();
    // El pelo cae liso y largo por debajo de la cintura con física fluida
    const hairSway = linda.hairPhysics + (gameState.isFlying ? -14 : 0);
    ctx.moveTo(-10, -62);
    ctx.quadraticCurveTo(-25 + hairSway, -30, -22 + hairSway * 1.5, -4);
    ctx.lineTo(2, -4);
    ctx.quadraticCurveTo(-6, -30, 2, -62);
    ctx.closePath();
    ctx.fill();

    // Piernas / Botitas
    ctx.fillStyle = '#fce4ec'; // Medias pastel
    const legOffset = Math.sin(linda.walkFrame) * 6;
    ctx.fillRect(-8, -20, 6, 20 + (linda.isGrounded ? legOffset : -4));
    ctx.fillRect(2, -20, 6, 20 - (linda.isGrounded ? legOffset : 4));

    // Botitas de cuero marrón con hebilla dorada
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(-9, -4 + (linda.isGrounded ? legOffset : -4), 9, 6);
    ctx.fillRect(1, -4 - (linda.isGrounded ? legOffset : 4), 9, 6);

    // Vestido infantil colorido de cuento (Falda acampanada con franjas)
    const dressGrad = ctx.createLinearGradient(-16, -45, 16, -15);
    dressGrad.addColorStop(0, '#e91e63');
    dressGrad.addColorStop(0.5, '#9c27b0');
    dressGrad.addColorStop(1, '#00bcd4');
    ctx.fillStyle = dressGrad;

    ctx.beginPath();
    ctx.moveTo(-9, -42);
    ctx.lineTo(9, -42);
    ctx.lineTo(18 + linda.dressFlutter, -16);
    ctx.lineTo(-18 - linda.dressFlutter, -16);
    ctx.closePath();
    ctx.fill();

    // Cuellito blanco festoneado
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -42, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brazos / Manos
    ctx.fillStyle = '#ffccbc';
    ctx.beginPath();
    if (gameState.isFlying) {
      // Brazos extendidos hacia adelante volando
      ctx.ellipse(14, -36, 4, 10, Math.PI * 0.35, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, -32 + Math.sin(linda.walkFrame) * 4, 4, 8, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // Cabeza y Rostro Chibi Expresivo
    ctx.fillStyle = '#fff0e8'; // Piel blanca suave
    ctx.beginPath();
    ctx.arc(0, -56, 17, 0, Math.PI * 2);
    ctx.fill();

    // Mejillas sonrosadas (Blush)
    ctx.fillStyle = 'rgba(255, 105, 180, 0.45)';
    ctx.beginPath();
    ctx.arc(-8, -52, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -52, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Ojos grandes, oscuros y brillantes estilo cuento
    ctx.fillStyle = '#1a1a24';
    ctx.beginPath();
    ctx.ellipse(6, -56, 3.8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Destellos blancos de luz en los ojos
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(7.2, -58, 2, 0, Math.PI * 2);
    ctx.arc(5.2, -54, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Sonrisa tierna
    ctx.strokeStyle = '#c2185b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(4, -50, 3.5, 0.2, Math.PI * 0.9);
    ctx.stroke();

    // Flequillo y parte frontal del cabello negro liso
    ctx.fillStyle = '#111116';
    ctx.beginPath();
    ctx.arc(0, -62, 18, Math.PI * 0.85, Math.PI * 2.15, false);
    ctx.lineTo(16, -56);
    ctx.quadraticCurveTo(8, -60, -10, -56);
    ctx.closePath();
    ctx.fill();

    // Flor decorativa en el cabello
    drawWildFlower(11, -66, '#ff4081');

    ctx.restore();
  }

  // 14. Burbuja de Diálogo sobre el Gato
  function renderCatSpeechBubble() {
    if (gameState.catSpeech.timer <= 0 || !gameState.catSpeech.text) return;

    ctx.save();
    const bx = companionCat.x;
    const by = companionCat.y - 58;

    ctx.font = 'bold 13px Georgia, serif';
    const textWidth = ctx.measureText(gameState.catSpeech.text).width;
    const boxW = Math.max(140, textWidth + 24);
    const boxH = 34;

    // Fondo blanco apergaminado
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;

    // Caja redondeada
    roundRect(ctx, bx - boxW * 0.5, by - boxH, boxW, boxH, 12, true, true);

    // Flecha apuntando a la cabeza del gato
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.lineTo(bx, by + 8);
    ctx.lineTo(bx + 6, by);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();

    // Texto del gato
    ctx.fillStyle = '#2c1a0e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gameState.catSpeech.text, bx, by - boxH * 0.5);

    ctx.restore();
  }

  function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // 15. Luces Volumétricas (God Rays)
  function renderVolumetricGodRays() {
    ctx.save();
    const rayCount = 4;
    const t = Date.now() * 0.0006;

    for (let i = 0; i < rayCount; i++) {
      const rx = (GAME_WIDTH * 0.25) + i * 220 + Math.sin(t + i) * 40;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 160, GAME_HEIGHT);
      rayGrad.addColorStop(0, 'rgba(255, 249, 196, 0.18)');
      rayGrad.addColorStop(0.5, 'rgba(255, 236, 179, 0.09)');
      rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 90, 0);
      ctx.lineTo(rx + 280, GAME_HEIGHT);
      ctx.lineTo(rx + 150, GAME_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 16. Mariposas y Aves
  function renderFauna(camX) {
    // Mariposas revoloteando
    gameState.butterflies.forEach(b => {
      const screenX = b.x - camX;
      if (screenX >= -30 && screenX <= GAME_WIDTH + 30) {
        ctx.save();
        ctx.translate(screenX, b.y);
        ctx.fillStyle = b.color;

        const wingScale = Math.sin(b.wingPhase);
        // Ala izquierda
        ctx.beginPath();
        ctx.ellipse(-4 * wingScale, -3, 6 * Math.abs(wingScale), 5, 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Ala derecha
        ctx.beginPath();
        ctx.ellipse(4 * wingScale, -3, 6 * Math.abs(wingScale), 5, -0.4, 0, Math.PI * 2);
        ctx.fill();

        // Cuerpo pequeño
        ctx.fillStyle = '#212121';
        ctx.fillRect(-1, -4, 2, 7);

        ctx.restore();
      }
    });

    // Aves lejanas planeando
    gameState.birds.forEach(bird => {
      const screenX = bird.x - camX * 0.4;
      if (screenX >= -50 && screenX <= GAME_WIDTH + 50) {
        ctx.save();
        ctx.translate(screenX, bird.y);
        ctx.strokeStyle = '#37474f';
        ctx.lineWidth = 2;

        const flap = Math.sin(bird.flapPhase) * 6;
        ctx.beginPath();
        ctx.moveTo(-10, flap);
        ctx.quadraticCurveTo(-4, -flap, 0, 0);
        ctx.quadraticCurveTo(4, -flap, 10, flap);
        ctx.stroke();

        ctx.restore();
      }
    });
  }

  // 17. Enmarcado con Enredaderas y Hojas Desenfocadas
  function renderForegroundVines(offset) {
    ctx.save();
    ctx.fillStyle = 'rgba(27, 94, 32, 0.75)';

    // Hojas colgantes desde las esquinas superiores
    for (let x = 0; x < GAME_WIDTH + 100; x += 90) {
      const leafX = x - (offset % 90);
      const vineLen = 45 + Math.sin(leafX * 0.08) * 20;

      ctx.beginPath();
      ctx.moveTo(leafX, 0);
      ctx.quadraticCurveTo(leafX + 15, vineLen * 0.5, leafX + 10, vineLen);
      ctx.lineTo(leafX + 2, vineLen);
      ctx.closePath();
      ctx.fill();

      // Hoja ovalada en la punta
      ctx.beginPath();
      ctx.ellipse(leafX + 10, vineLen, 12, 7, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 18. Partículas
  function renderParticles() {
    gameState.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function spawnBurstParticles(x, y, colors, count = 25) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      gameState.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color: colors[i % colors.length],
        radius: 2.5 + Math.random() * 3.5,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.025
      });
    }
  }

  function spawnFlightParticle(x, y) {
    gameState.particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 15,
      vx: (Math.random() - 0.5) * 1.5,
      vy: 1 + Math.random() * 2,
      color: ['#ffd700', '#ff69b4', '#00e5ff', '#fff'][Math.floor(Math.random() * 4)],
      radius: 2 + Math.random() * 2.5,
      alpha: 0.9,
      decay: 0.04
    });
  }

  function spawnMudSplash(x, y) {
    for (let i = 0; i < 4; i++) {
      gameState.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 2.5,
        vy: -1.5 - Math.random() * 2,
        color: '#4e342e',
        radius: 2.5,
        alpha: 0.8,
        decay: 0.05
      });
    }
  }

  // --- DIBUJADO DEL RETRATO DE LINDA EN EL HUD ---
  function drawPortrait() {
    portraitCtx.clearRect(0, 0, 64, 64);
    portraitCtx.save();

    // Fondo dorado suave
    const bgGrad = portraitCtx.createRadialGradient(32, 32, 10, 32, 32, 32);
    bgGrad.addColorStop(0, '#fff9c4');
    bgGrad.addColorStop(1, '#ffcc80');
    portraitCtx.fillStyle = bgGrad;
    portraitCtx.fillRect(0, 0, 64, 64);

    // Cabello negro liso de fondo
    portraitCtx.fillStyle = '#111116';
    portraitCtx.beginPath();
    portraitCtx.arc(32, 32, 22, 0, Math.PI * 2);
    portraitCtx.fill();

    // Rostro de Linda
    portraitCtx.fillStyle = '#fff0e8';
    portraitCtx.beginPath();
    portraitCtx.arc(32, 34, 15, 0, Math.PI * 2);
    portraitCtx.fill();

    // Mejillas rosadas
    portraitCtx.fillStyle = 'rgba(255, 105, 180, 0.4)';
    portraitCtx.beginPath();
    portraitCtx.arc(24, 38, 4, 0, Math.PI * 2);
    portraitCtx.arc(40, 38, 4, 0, Math.PI * 2);
    portraitCtx.fill();

    // Ojos
    portraitCtx.fillStyle = '#1a1a24';
    portraitCtx.beginPath();
    portraitCtx.ellipse(26, 33, 3, 4.5, 0, 0, Math.PI * 2);
    portraitCtx.ellipse(38, 33, 3, 4.5, 0, 0, Math.PI * 2);
    portraitCtx.fill();

    portraitCtx.fillStyle = '#ffffff';
    portraitCtx.beginPath();
    portraitCtx.arc(27, 32, 1.5, 0, Math.PI * 2);
    portraitCtx.arc(39, 32, 1.5, 0, Math.PI * 2);
    portraitCtx.fill();

    // Sonrisa
    portraitCtx.strokeStyle = '#c2185b';
    portraitCtx.lineWidth = 1.6;
    portraitCtx.beginPath();
    portraitCtx.arc(32, 39, 3.5, 0.1, Math.PI * 0.9);
    portraitCtx.stroke();

    // Flequillo negro y flor
    portraitCtx.fillStyle = '#111116';
    portraitCtx.beginPath();
    portraitCtx.arc(32, 27, 16, Math.PI * 0.9, Math.PI * 2.1, false);
    portraitCtx.fill();

    // Flor rosa en el pelo
    portraitCtx.fillStyle = '#ff4081';
    portraitCtx.beginPath();
    portraitCtx.arc(44, 23, 4.5, 0, Math.PI * 2);
    portraitCtx.fill();

    portraitCtx.restore();
  }

  // --- ESCENA DE VICTORIA FINAL: GRADUACIÓN DE LINDA ---
  function triggerVictoryGraduation() {
    gameState.isVictory = true;
    gameState.isPaused = true;
    victoryModal.classList.remove('hidden');

    // Reproducir fanfarria ceremonial triunfal
    window.soundController.playGraduationFanfare();

    // Narrar felicitación en voz alta en español
    const graduationMsg = "¡Felicitaciones Linda! Has completado el camino del bosque y alcanzado tu gran meta de graduación. ¡Tu esfuerzo, bondad y dedicación llenaron de color y magia el mundo entero!";
    window.soundController.speak(graduationMsg);

    // Dibujar escena artística de Linda Graduada en el canvas especial
    drawGraduationScene();

    // Iniciar lluvia continua de confeti
    startConfettiRain();
  }

  function drawGraduationScene() {
    gradCtx.clearRect(0, 0, 480, 340);
    gradCtx.save();

    // Fondo festivo de aula mágica / bosque de graduación
    const bg = gradCtx.createLinearGradient(0, 0, 0, 340);
    bg.addColorStop(0, '#e8eaf6');
    bg.addColorStop(0.6, '#c5cae9');
    bg.addColorStop(1, '#9fa8da');
    gradCtx.fillStyle = bg;
    gradCtx.fillRect(0, 0, 480, 340);

    // Guirnaldas y banderines festivos
    for (let i = 0; i < 9; i++) {
      gradCtx.fillStyle = ['#ff4081', '#ffd700', '#00e5ff', '#69f0ae'][i % 4];
      gradCtx.beginPath();
      gradCtx.moveTo(i * 55, 0);
      gradCtx.lineTo(i * 55 + 28, 35);
      gradCtx.lineTo((i + 1) * 55, 0);
      gradCtx.closePath();
      gradCtx.fill();
    }

    const cx = 240;
    const cy = 200;

    // --- LINDA GRADUADA (TOGA, BIRRETE Y DIPLOMA) ---

    // Pelo negro largo saliendo por debajo del birrete
    gradCtx.fillStyle = '#111116';
    gradCtx.beginPath();
    gradCtx.moveTo(cx - 30, cy - 60);
    gradCtx.quadraticCurveTo(cx - 50, cy, cx - 45, cy + 85);
    gradCtx.lineTo(cx - 15, cy + 85);
    gradCtx.quadraticCurveTo(cx - 30, cy, cx - 10, cy - 50);
    gradCtx.closePath();
    gradCtx.fill();

    gradCtx.beginPath();
    gradCtx.moveTo(cx + 30, cy - 60);
    gradCtx.quadraticCurveTo(cx + 50, cy, cx + 45, cy + 85);
    gradCtx.lineTo(cx + 15, cy + 85);
    gradCtx.quadraticCurveTo(cx + 30, cy, cx + 10, cy - 50);
    gradCtx.closePath();
    gradCtx.fill();

    // Toga Académica Azul Rey y Púrpura Elegante
    const togaGrad = gradCtx.createLinearGradient(cx - 45, cy - 40, cx + 45, cy + 90);
    togaGrad.addColorStop(0, '#1a237e');
    togaGrad.addColorStop(0.5, '#283593');
    togaGrad.addColorStop(1, '#0d47a1');
    gradCtx.fillStyle = togaGrad;

    gradCtx.beginPath();
    gradCtx.moveTo(cx - 32, cy - 35);
    gradCtx.lineTo(cx + 32, cy - 35);
    gradCtx.lineTo(cx + 55, cy + 95);
    gradCtx.lineTo(cx - 55, cy + 95);
    gradCtx.closePath();
    gradCtx.fill();

    // Estola o Banda Dorada de Graduación con Honores
    gradCtx.fillStyle = '#ffd700';
    gradCtx.beginPath();
    gradCtx.moveTo(cx - 14, cy - 35);
    gradCtx.lineTo(cx - 6, cy + 70);
    gradCtx.lineTo(cx + 6, cy + 70);
    gradCtx.lineTo(cx + 14, cy - 35);
    gradCtx.closePath();
    gradCtx.fill();

    // Rostro Radiante de Linda
    gradCtx.fillStyle = '#fff0e8';
    gradCtx.beginPath();
    gradCtx.arc(cx, cy - 55, 26, 0, Math.PI * 2);
    gradCtx.fill();

    // Mejillas sonrojadas de emoción
    gradCtx.fillStyle = 'rgba(255, 105, 180, 0.5)';
    gradCtx.beginPath();
    gradCtx.arc(cx - 14, cy - 48, 6.5, 0, Math.PI * 2);
    gradCtx.arc(cx + 14, cy - 48, 6.5, 0, Math.PI * 2);
    gradCtx.fill();

    // Ojos brillantes de orgullo
    gradCtx.fillStyle = '#1a1a24';
    gradCtx.beginPath();
    gradCtx.ellipse(cx - 10, cy - 56, 4.5, 6.5, 0, 0, Math.PI * 2);
    gradCtx.ellipse(cx + 10, cy - 56, 4.5, 6.5, 0, 0, Math.PI * 2);
    gradCtx.fill();

    gradCtx.fillStyle = '#ffffff';
    gradCtx.beginPath();
    gradCtx.arc(cx - 8.5, cy - 58, 2.5, 0, Math.PI * 2);
    gradCtx.arc(cx + 11.5, cy - 58, 2.5, 0, Math.PI * 2);
    gradCtx.fill();

    // Gran Sonrisa Triunfal
    gradCtx.strokeStyle = '#c2185b';
    gradCtx.lineWidth = 2.4;
    gradCtx.beginPath();
    gradCtx.arc(cx, cy - 47, 8, 0.1, Math.PI * 0.9);
    gradCtx.stroke();

    // Birrete de Graduación (Mortarboard)
    gradCtx.fillStyle = '#0d47a1';
    gradCtx.beginPath();
    gradCtx.moveTo(cx, cy - 105);
    gradCtx.lineTo(cx + 60, cy - 85);
    gradCtx.lineTo(cx, cy - 65);
    gradCtx.lineTo(cx - 60, cy - 85);
    gradCtx.closePath();
    gradCtx.fill();
    gradCtx.strokeStyle = '#ffd700';
    gradCtx.lineWidth = 2;
    gradCtx.stroke();

    // Borla / Tassel Dorado Colgando
    gradCtx.strokeStyle = '#ffd700';
    gradCtx.lineWidth = 2.5;
    gradCtx.beginPath();
    gradCtx.moveTo(cx, cy - 85);
    gradCtx.lineTo(cx + 45, cy - 70);
    gradCtx.lineTo(cx + 42, cy - 50);
    gradCtx.stroke();

    gradCtx.fillStyle = '#ffd700';
    gradCtx.beginPath();
    gradCtx.arc(cx + 42, cy - 48, 4.5, 0, Math.PI * 2);
    gradCtx.fill();

    // Diploma Enrollado con Lazo Rojo en las Manos
    gradCtx.save();
    gradCtx.translate(cx, cy + 20);
    gradCtx.rotate(-0.2);

    // Rollo blanco pergamino
    gradCtx.fillStyle = '#ffffff';
    gradCtx.fillRect(-35, -9, 70, 18);
    gradCtx.strokeStyle = '#e0e0e0';
    gradCtx.strokeRect(-35, -9, 70, 18);

    // Cinta roja del lazo
    gradCtx.fillStyle = '#d50000';
    gradCtx.fillRect(-8, -10, 16, 20);

    // Sellito de graduación
    gradCtx.fillStyle = '#ffd700';
    gradCtx.beginPath();
    gradCtx.arc(0, 0, 5, 0, Math.PI * 2);
    gradCtx.fill();

    gradCtx.restore();

    // --- GATO ACOMPAÑANTE CELEBRANDO CON MINI BIRRETE ---
    const catX = cx - 110;
    const catY = cy + 50;

    gradCtx.fillStyle = '#263238';
    gradCtx.beginPath();
    gradCtx.ellipse(catX, catY, 20, 14, 0, 0, Math.PI * 2);
    gradCtx.arc(catX + 14, catY - 12, 12, 0, Math.PI * 2);
    gradCtx.fill();

    // Mini birrete en el gato
    gradCtx.fillStyle = '#0d47a1';
    gradCtx.fillRect(catX + 8, catY - 30, 20, 5);
    gradCtx.strokeStyle = '#ffd700';
    gradCtx.strokeRect(catX + 8, catY - 30, 20, 5);

    // Ojos alegres del gato
    gradCtx.fillStyle = '#76ff03';
    gradCtx.beginPath();
    gradCtx.arc(catX + 18, catY - 14, 3.5, 0, Math.PI * 2);
    gradCtx.fill();

    // --- GATITOS BEBÉS CON CORBATITAS FESTIVAS ---
    const babyX = cx + 115;
    const babyY = cy + 60;
    gradCtx.fillStyle = '#f39c12';
    gradCtx.beginPath();
    gradCtx.arc(babyX, babyY, 12, 0, Math.PI * 2);
    gradCtx.fill();

    // Lazito rosa
    gradCtx.fillStyle = '#ff4081';
    gradCtx.fillRect(babyX - 5, babyY + 8, 10, 4);

    gradCtx.restore();
  }

  // Lluvia de Confeti Animado en Pantalla de Victoria
  let confettiInterval = null;
  function startConfettiRain() {
    const confettiContainer = document.getElementById('confetti-container');
    confettiContainer.innerHTML = '';

    const colors = ['#ffd700', '#ff4081', '#00e5ff', '#76ff03', '#e040fb', '#ffffff'];

    for (let i = 0; i < 70; i++) {
      const piece = document.createElement('div');
      piece.style.position = 'absolute';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `-${Math.random() * 20}%`;
      piece.style.width = `${6 + Math.random() * 8}px`;
      piece.style.height = `${10 + Math.random() * 12}px`;
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      piece.style.opacity = Math.random() * 0.9 + 0.1;
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      piece.style.transition = `top ${2.5 + Math.random() * 3}s linear, transform ${2 + Math.random() * 2}s infinite`;

      confettiContainer.appendChild(piece);

      setTimeout(() => {
        piece.style.top = '110%';
        piece.style.transform = `rotate(${Math.random() * 720}deg)`;
      }, 50);
    }

    if (confettiInterval) clearInterval(confettiInterval);
    confettiInterval = setInterval(() => {
      if (gameState.isVictory) {
        startConfettiRain();
      } else {
        clearInterval(confettiInterval);
      }
    }, 4000);
  }

  // --- BOTONES DEL DOM Y EVENTOS ---
  btnStartGame.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    window.soundController.initContext();
    window.soundController.startBackgroundMusic();
    initLevel(1);
    drawPortrait();
  });

  btnReplay.addEventListener('click', () => {
    victoryModal.classList.add('hidden');
    gameState.isVictory = false;
    gameState.isPaused = false;
    initLevel(1);
  });

  btnAudio.addEventListener('click', () => {
    const muted = window.soundController.toggleMute();
    audioIcon.innerText = muted ? '🔇' : '🔊';
  });

  function updateHUDStats() {
    pencilsCounter.innerText = `${gameState.pencilsCollected} / ${gameState.pencilsTotalInLevel}`;
    starsCounter.innerText = gameState.starsCollected;
    kittensCounter.innerText = `${gameState.activeBabyKittens} / 3`;
  }

  // --- BUCLE PRINCIPAL DEL JUEGO (GAME LOOP) ---
  let lastTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  // Inicio
  drawPortrait();
  requestAnimationFrame(gameLoop);

})();
