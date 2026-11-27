/* ============================================================
   SISTEMA DE AUDIO: WEB AUDIO API & SÍNTESIS DE VOZ
   Efectos sintetizados por software (sin archivos externos rotos)
   y narración en español nativo con SpeechSynthesis.
   ============================================================ */

class SoundController {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.isMuted = false;
    this.isMusicPlaying = false;
    this.musicTimer = null;
    this.currentMusicStep = 0;
    this.voicesLoaded = false;
    this.spanishVoice = null;

    this.initVoices();
  }

  // Inicializa el contexto de audio tras la primera interacción del usuario
  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        this.musicGain.connect(this.masterGain);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Carga y detecta voces en español del navegador
  initVoices() {
    if ('speechSynthesis' in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices && voices.length > 0) {
          this.voicesLoaded = true;
          // Priorizar voces en español amigables
          this.spanishVoice = voices.find(v => v.lang.startsWith('es') && (v.name.includes('Natural') || v.name.includes('Sabina') || v.name.includes('Helena') || v.name.includes('Monica') || v.name.includes('Laura') || v.name.includes('Lucia') || v.name.includes('Mia'))) ||
                              voices.find(v => v.lang.startsWith('es')) ||
                              voices[0];
        }
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.ctx.currentTime);
    }
    if (this.isMuted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.isMuted;
  }

  // Narración en voz alta con SpeechSynthesis
  speak(text, onEnd = null) {
    if (this.isMuted || !('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Detener frases previas
      const utterance = new SpeechSynthesisUtterance(text);
      if (this.spanishVoice) {
        utterance.voice = this.spanishVoice;
      }
      utterance.lang = 'es-ES';
      utterance.rate = 0.95; // Ritmo cariñoso y pausado para un cuento infantil
      utterance.pitch = 1.15; // Tono cálido y agradable
      utterance.volume = 1.0;

      utterance.onend = () => {
        if (onEnd) onEnd();
      };
      utterance.onerror = () => {
        if (onEnd) onEnd();
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
      if (onEnd) onEnd();
    }
  }

  // EFECTOS DE SONIDO SINTETIZADOS

  // 1. Salto de Linda
  playJump() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.18);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.24);
  }

  // 2. Recoger Lápiz de Color (Arpegio cristalino)
  playPencil() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const t = this.ctx.currentTime + index * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  // 3. Estrella Mágica de Vuelo (Destellos celestiales)
  playStar() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98]; // D5, F#5, A5, D6, F#6

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.05, t + idx * 0.04 + 0.25);

      gain.gain.setValueAtTime(0.28, t + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.04 + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t + idx * 0.04);
      osc.stop(t + idx * 0.04 + 0.42);
    });
  }

  // 4. Libro Mágico (Acorde místico de cuento)
  playBook() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const freqs = [392.00, 493.88, 587.33, 783.99]; // G4, B4, D5, G5

    freqs.forEach(freq => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  // 5. Eclosión de Huevo (Pop + cascada mágica)
  playEgg() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Pop de cascarón
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(140, t);
    popOsc.frequency.exponentialRampToValueAtTime(450, t + 0.08);

    popGain.gain.setValueAtTime(0.5, t);
    popGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

    popOsc.connect(popGain);
    popGain.connect(this.sfxGain);
    popOsc.start(t);
    popOsc.stop(t + 0.12);

    // Campanillas
    setTimeout(() => {
      this.playBabyMeow();
    }, 120);
  }

  // 6. Miau del Gato Acompañante Principal (Modulación acústica felina)
  playCatMeow() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    // Curva tonal del "Miau": empieza medio, sube agudo y decae suave
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(740, t + 0.16);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.42);

    // Filtro formante vocal
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(1600, t + 0.2);
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.42);
    filter.Q.value = 3.5;

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.48);
  }

  // 7. Miau de Gatito Bebé (Tierno y muy agudo)
  playBabyMeow() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(950, t);
    osc.frequency.exponentialRampToValueAtTime(1300, t + 0.1);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.28);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.32);
  }

  // 8. Choque con Niño / Desánimo (Sonido cómico de desaturación)
  playKidBump() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.3);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.32);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.35);
  }

  // 9. Nivel Superado (Fanfarria alegre)
  playLevelComplete() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  // 10. Gran Fanfarria de Graduación (Ceremonia majestuosa triunfal)
  playGraduationFanfare() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    // Melodía pomposa y alegre de triunfo
    const fanfareNotes = [
      { f: 523.25, d: 0.25 }, // Do
      { f: 523.25, d: 0.25 }, // Do
      { f: 523.25, d: 0.25 }, // Do
      { f: 659.25, d: 0.45 }, // Mi
      { f: 783.99, d: 0.30 }, // Sol
      { f: 1046.5, d: 0.80 }, // Do alto triunfante
      { f: 880.00, d: 0.35 }, // La
      { f: 1046.5, d: 1.20 }  // Do prolongado
    ];

    let currentOffset = 0;
    fanfareNotes.forEach((note) => {
      const t = this.ctx.currentTime + currentOffset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note.f, t);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, t);

      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + note.d + 0.05);

      currentOffset += note.d * 0.9;
    });
  }

  // MÚSICA AMBIENTAL: Arpegio de arpa/caja musical del bosque mágico
  startBackgroundMusic() {
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    this.initContext();

    // Notas de escala pentatónica mágica (Sol mayor pentatónica)
    const melody = [
      392.00, 440.00, 493.88, 587.33, 659.25, 783.99,
      659.25, 587.33, 493.88, 440.00, 392.00, 329.63,
      392.00, 493.88, 587.33, 783.99, 880.00, 783.99
    ];

    this.currentMusicStep = 0;

    const playNote = () => {
      if (!this.isMusicPlaying || !this.ctx || this.isMuted) {
        this.musicTimer = setTimeout(playNote, 340);
        return;
      }

      const freq = melody[this.currentMusicStep % melody.length];
      this.currentMusicStep++;

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

      osc.connect(gain);
      gain.connect(this.musicGain);

      osc.start(t);
      osc.stop(t + 0.85);

      this.musicTimer = setTimeout(playNote, 340);
    };

    playNote();
  }

  stopBackgroundMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

// Instancia global
window.soundController = new SoundController();
