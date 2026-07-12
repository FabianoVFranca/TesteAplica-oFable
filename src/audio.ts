// AudioContext compartilhado. Navegadores mobile bloqueiam áudio criado fora
// de um gesto do usuário; chame unlockAudio() num clique (ex.: concluir série)
// para que o beep do timer funcione depois, sem gesto.

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    ctx = new Ctx();
    return ctx;
  } catch {
    return null;
  }
}

export function unlockAudio(): void {
  const c = getContext();
  if (c && c.state === 'suspended') {
    c.resume().catch(() => {});
  }
}

export function beep(): void {
  const c = getContext();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.001, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, c.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.6);
    osc.start();
    osc.stop(c.currentTime + 0.6);
  } catch {
    /* áudio não suportado */
  }
}
