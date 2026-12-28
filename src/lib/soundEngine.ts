/**
 * Original procedural 80 BPM dark warm cinematic ambient score via Web Audio API.
 * - Zero audio files, zero external libraries.
 * - ON by default (unless muted earlier); shows "Tap for sound"
 *   if the browser blocks autoplay without a user gesture (zero console errors).
 * - Syncs mid-intro music when enabled late without restarting the visual sequence.
 * - Pauses automatically when the tab is hidden.
 */

const SOUND_STORAGE_KEY = 'rack_sound_pref';
const MASTER_TARGET = 0.22; // warm, low, never tiring
const BPM = 80;
const BEAT_SEC = 60 / BPM; // 0.75s

// Warm dark D-minor / D-dorian ambient chord cycle (Hz): Dm9 -> Bbmaj7 -> Gm9 -> A7sus4
const CHORDS: readonly number[][] = [
  [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
  [116.54, 174.61, 220.0, 293.66],         // Bbmaj7
  [98.0, 146.83, 174.61, 220.0, 293.66],   // Gm9
  [110.0, 164.81, 196.0, 293.66],          // A7sus4
];

const ARP_PATTERNS: readonly number[][] = [
  [293.66, 329.63, 440.0, 329.63],
  [293.66, 349.23, 440.0, 349.23],
  [293.66, 349.23, 392.0, 349.23],
  [293.66, 329.63, 392.0, 329.63],
];

type IntroCue = 'idle' | 'pad' | 'pulse' | 'rise' | 'chime' | 'loop';
export type SoundStatus = 'pending' | 'on' | 'muted' | 'blocked';

function readPref(): 'on' | 'off' {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

function savePref(val: 'on' | 'off'): void {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, val);
  } catch {
    // Ignore storage failures
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private reverbInput: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private loopTimer: number | null = null;
  private beatStep = 0;
  private active = false;
  private status: SoundStatus = 'pending';
  private userWantsOn = true;
  private currentCue: IntroCue = 'idle';
  private listeners = new Set<(status: SoundStatus) => void>();
  private visibilityBound = false;

  public subscribe(fn: (status: SoundStatus) => void): () => void {
    this.listeners.add(fn);
    fn(this.status);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private setStatus(next: SoundStatus): void {
    this.status = next;
    for (const fn of this.listeners) fn(this.status);
  }

  public getStatus(): SoundStatus {
    return this.status;
  }

  public isActive(): boolean {
    return this.active;
  }

  public getPreferredOn(): boolean {
    return readPref() === 'on';
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (this.userWantsOn && this.active) {
        void this.ctx.resume().catch(() => {});
      }
    });
  }

  private buildGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (!this.master) {
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);

      // Gentle algorithmic warm delay/reverb tail
      const reverbInput = ctx.createGain();
      reverbInput.gain.value = 0.36;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = BEAT_SEC * 0.5; // dotted/eighth warm echo at 80 BPM
      const fbFilter = ctx.createBiquadFilter();
      fbFilter.type = 'lowpass';
      fbFilter.frequency.value = 1100;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;

      reverbInput.connect(delay);
      delay.connect(fbFilter);
      fbFilter.connect(fb);
      fb.connect(delay);
      fbFilter.connect(master);

      // Warm dark lowpad bus
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(240, ctx.currentTime);
      padFilter.Q.value = 0.9;

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      padFilter.connect(padGain);
      padGain.connect(master);
      padGain.connect(reverbInput);

      // 3 detuned warm oscillators for organic cinematic pad
      const freqs = [73.42, 110.0, 146.83]; // D2, A2, D3
      const types: OscillatorType[] = ['sine', 'triangle', 'sawtooth'];
      const gains = [0.42, 0.24, 0.08];

      this.padOscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = types[idx];
        osc.frequency.value = f;
        osc.detune.value = (idx - 1) * 5;
        og.gain.value = gains[idx];
        osc.connect(og);
        og.connect(padFilter);
        osc.start();
        return osc;
      });

      this.master = master;
      this.padFilter = padFilter;
      this.padGain = padGain;
      this.delayNode = delay;
      this.reverbInput = reverbInput;
      void this.delayNode;

      // Sync automatically if the browser transitions AudioContext to running slightly after our timeout
      this.ctx.onstatechange = () => {
        if (!this.ctx || document.hidden) return;
        if (this.ctx.state === 'running' && this.userWantsOn && !this.active && readPref() === 'on') {
          this.active = true;
          this.fadeMasterIn();
          this.applyCue(this.currentCue, true);
          this.setStatus('on');
        }
      };
    }

    this.bindVisibility();
    return this.ctx;
  }

  /**
   * Called once on app mount (default ON). Races ctx.resume() against a short timeout
   * because browsers can leave resume() pending indefinitely when autoplay is blocked.
   */
  public async tryAutoStart(initialCue: IntroCue): Promise<boolean> {
    this.currentCue = initialCue;
    this.userWantsOn = readPref() === 'on';
    if (!this.userWantsOn) {
      this.active = false;
      this.setStatus('muted');
      return false;
    }
    const ctx = this.buildGraph();
    if (!ctx) {
      this.active = false;
      this.setStatus('muted');
      return false;
    }
    if (ctx.state !== 'running') {
      // Keep status 'pending' during this brief check so "Tap for sound" never flashes when autoplay IS allowed
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 220)),
        ]);
      } catch {
        // Blocked silently — no console error
      }
    }
    if (ctx.state !== 'running') {
      this.active = false;
      this.setStatus('blocked');
      return false;
    }
    this.active = true;
    this.fadeMasterIn();
    this.applyCue(initialCue, true);
    this.setStatus('on');
    return true;
  }

  /**
   * Called from the first tap, click, or key press anywhere when status === 'blocked'.
   * Joins the current cue/phase without restarting the visual animation.
   */
  public async unlockFromGesture(): Promise<boolean> {
    if (this.active || !this.userWantsOn || readPref() === 'off') return false;
    const ctx = this.buildGraph();
    if (!ctx) return false;
    try {
      await ctx.resume();
    } catch {
      return false;
    }
    if (ctx.state !== 'running') {
      this.setStatus('blocked');
      return false;
    }
    this.active = true;
    this.fadeMasterIn();
    this.applyCue(this.currentCue, true);
    this.setStatus('on');
    return true;
  }

  /** Explicit user toggle (persists mute choice across refreshes via localStorage). */
  public async toggle(cueNow?: IntroCue): Promise<boolean> {
    if (cueNow) this.currentCue = cueNow;
    if (this.active) {
      this.userWantsOn = false;
      savePref('off');
      this.active = false;
      this.fadeMasterOut();
      this.stopLoop();
      this.setStatus('muted');
      return false;
    }

    this.userWantsOn = true;
    savePref('on');
    const ctx = this.buildGraph();
    if (!ctx) {
      this.active = false;
      this.setStatus('muted');
      return false;
    }
    try {
      await ctx.resume();
    } catch {
      this.active = false;
      this.setStatus('blocked');
      return false;
    }
    if (ctx.state !== 'running') {
      this.active = false;
      this.setStatus('blocked');
      return false;
    }
    this.active = true;
    this.fadeMasterIn();
    this.applyCue(this.currentCue, true);
    this.playClick(520);
    this.setStatus('on');
    return true;
  }

  /** Called by OpeningSequence whenever its timed phase changes. */
  public setIntroCue(cue: IntroCue): void {
    if (this.currentCue === cue) return;
    this.currentCue = cue;
    if (this.active) {
      this.applyCue(cue, false);
    }
  }

  private fadeMasterIn(): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.linearRampToValueAtTime(MASTER_TARGET, now + 0.55);
  }

  private fadeMasterOut(): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  }

  private applyCue(cue: IntroCue, joiningMidway: boolean): void {
    if (!this.ctx || !this.padFilter || !this.padGain) return;
    const now = this.ctx.currentTime;

    if (cue === 'pad') {
      this.stopLoop();
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setTargetAtTime(0.32, now, joiningMidway ? 0.25 : 0.6);
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setTargetAtTime(280, now, 0.7);
    } else if (cue === 'pulse') {
      this.padGain.gain.setTargetAtTime(0.42, now, 0.3);
      this.padFilter.frequency.setTargetAtTime(420, now, 0.45);
      this.startLoop(true); // soft 80 BPM pulse enters as face forms
    } else if (cue === 'rise') {
      this.padGain.gain.setTargetAtTime(0.55, now, 0.35);
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setValueAtTime(Math.max(320, this.padFilter.frequency.value), now);
      this.padFilter.frequency.exponentialRampToValueAtTime(1450, now + 2.05);
      this.playRiseSwell(2.05);
    } else if (cue === 'chime') {
      this.playLandingChime();
      this.padGain.gain.setTargetAtTime(0.28, now, 0.8);
      this.padFilter.frequency.setTargetAtTime(340, now, 0.9);
      this.startLoop(false);
    } else if (cue === 'loop') {
      this.padGain.gain.setTargetAtTime(0.26, now, 0.55);
      this.padFilter.frequency.setTargetAtTime(320, now, 0.7);
      this.startLoop(false);
    }
  }

  private startLoop(isIntroPulse: boolean): void {
    if (this.loopTimer !== null) return;
    const stepMs = BEAT_SEC * 1000; // 750ms per beat (80 BPM)
    const runStep = () => {
      if (!this.active || !this.ctx || document.hidden) return;
      const barIdx = Math.floor(this.beatStep / 4) % CHORDS.length;
      const beatInBar = this.beatStep % 4;
      const chord = CHORDS[barIdx];

      // Update warm pad root note smoothly every bar
      if (beatInBar === 0 && this.padOscs.length >= 3) {
        const now = this.ctx.currentTime;
        const root = chord[0] * 0.5;
        this.padOscs[0].frequency.setTargetAtTime(root, now, 0.45);
        this.padOscs[1].frequency.setTargetAtTime(root * 1.5, now, 0.45);
        this.padOscs[2].frequency.setTargetAtTime(root * 2, now, 0.45);
      }

      // Soft warm muted heartbeat pulse on beats 0 and 2 (gentle during loop, slightly clearer as face forms)
      if (beatInBar === 0 || beatInBar === 2) {
        this.playSoftPulse(isIntroPulse ? 0.24 : 0.14);
      }

      // Quiet warm ambient arpeggio note (sparse & non-tiring)
      if (!isIntroPulse && (beatInBar === 0 || beatInBar === 3)) {
        const arpNote = ARP_PATTERNS[barIdx][beatInBar];
        this.playSoftBell(arpNote, 0.055, 1.35);
      }

      this.beatStep++;
    };
    runStep();
    this.loopTimer = window.setInterval(runStep, stepMs);
  }

  private stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playSoftPulse(level: number): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  private playRiseSwell(durationSec: number): void {
    if (!this.ctx || !this.master || !this.reverbInput) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + durationSec);
    filter.Q.value = 1.6;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(146.83, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + durationSec);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + durationSec * 0.78);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.18);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    g.connect(this.reverbInput);
    osc.start(now);
    osc.stop(now + durationSec + 0.22);
  }

  private playLandingChime(): void {
    // One gentle shimmering fifth chime when the 3D rack lands
    this.playSoftBell(587.33, 0.18, 2.2); // D5
    window.setTimeout(() => this.playSoftBell(880.0, 0.11, 2.0), 90); // A5
  }

  private playSoftBell(freq: number, level: number, decaySec: number): void {
    if (!this.ctx || !this.master || !this.reverbInput) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);
    osc.connect(g);
    g.connect(this.master);
    g.connect(this.reverbInput);
    osc.start(now);
    osc.stop(now + decaySec + 0.05);
  }

  /** Soft mechanical slide + warm click when opening/closing a rack blade. */
  public playBladePull(): void {
    if (!this.active || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Short muted low descending fault alert for Failure Lab. */
  public playFault(): void {
    if (!this.active || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [220, 174.61].forEach((freq, i) => {
      const t = now + i * 0.1;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /** Short gentle rising chime when Failure Lab recovers. */
  public playRecover(): void {
    if (!this.active) return;
    this.playSoftBell(440.0, 0.11, 0.75);
    window.setTimeout(() => this.playSoftBell(587.33, 0.13, 1.1), 85);
  }

  public playClick(freq = 440): void {
    if (!this.active || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.05);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public dispose(): void {
    this.stopLoop();
    try {
      for (const o of this.padOscs) o.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.padOscs = [];
    this.master = null;
    this.padFilter = null;
    this.padGain = null;
    this.reverbInput = null;
    this.ctx = null;
    this.active = false;
  }
}

export const soundEngine = new SoundEngine();
