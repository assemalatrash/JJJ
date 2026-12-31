/**
 * JJJ v2.1 Gamification Service: XP, Levels, Badges, Micro-SFX (zero BGM), Subtle Confetti
 */
import { Store } from '../store.js';
import { EventBus } from '../event-bus.js';
import { showToast } from '../math-ui.js';

let audioCtx = null;

function playTone(freq, durationMs, type = 'sine') {
  if (Store.getPrefs().muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durationMs / 1000);
  } catch {
    // Ignore autoplay restrictions gracefully
  }
}

export const Gamification = {
  playCorrect() {
    playTone(587.33, 90, 'triangle');
    setTimeout(() => playTone(880, 140, 'triangle'), 75);
  },

  playWrong() {
    playTone(220, 150, 'sawtooth');
  },

  playCelebration() {
    playTone(523.25, 100, 'triangle');
    setTimeout(() => playTone(659.25, 100, 'triangle'), 90);
    setTimeout(() => playTone(783.99, 180, 'triangle'), 180);
    this.burstConfetti();
  },

  burstConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9'];
    const wrap = document.createElement('div');
    wrap.className = 'confetti-wrap';
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      wrap.appendChild(piece);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1900);
  },

  init() {
    EventBus.on('lesson:completed', ({ topicKey }) => {
      Store.updateTopicProgress(topicKey, { lessonDone: true });
      Store.enqueueSync('lesson_progress', topicKey, { done: true });
      this.playCorrect();
      showToast('Ders tamamlandı! +20 XP');
    });

    EventBus.on('practice:completed', ({ topicKey }) => {
      Store.updateTopicProgress(topicKey, { practiceDone: true });
      Store.enqueueSync('practice_progress', topicKey, { done: true });
      this.playCelebration();
      showToast('Alıştırmalar tamamlandı! +30 XP');
    });

    EventBus.on('quiz:completed', ({ topicKey, scorePct, passed75, durationSec }) => {
      const prev = Store.getTopicProgress(topicKey);
      const badges = new Set(prev.badges || []);
      if (passed75) badges.add('quiz-mastery');
      Store.updateTopicProgress(topicKey, {
        quizBest: Math.max(prev.quizBest || 0, scorePct),
        badges: [...badges]
      });
      Store.enqueueSync('quiz_result', topicKey, { scorePct, passed75, durationSec });
      if (passed75) {
        this.playCelebration();
        showToast(`Harika! %${scorePct} ile Ustalık Rozeti kazandın! +40 XP`);
      } else {
        showToast(`Quiz tamamlandı (%${scorePct}). +15 XP`);
      }
    });

    EventBus.on('senaryo:completed', ({ topicKey, score100, breakdown, durationSec }) => {
      const prev = Store.getTopicProgress(topicKey);
      const badges = new Set(prev.badges || []);
      if (score100 >= 75) badges.add('senaryo-mastery');
      Store.updateTopicProgress(topicKey, {
        senaryoBest: Math.max(prev.senaryoBest || 0, score100),
        badges: [...badges]
      });
      Store.enqueueSync('senaryo_result', topicKey, { score100, breakdown, durationSec });
      this.playCelebration();
      showToast(`Yazılı Sınav: ${score100}/100! +50 XP`);
    });

    EventBus.on('game:completed', ({ topicKey, gameType, score, attempts }) => {
      Store.enqueueSync('game_result', topicKey, { gameType, score, attempts });
      this.playCorrect();
      showToast('Oyun tamamlandı! +15 XP');
    });
  }
};
