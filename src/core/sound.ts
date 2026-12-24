import { sfxr } from 'jsfxr';

const base = { oldParams: true, wave_type: 0, p_env_attack: 0, p_env_punch: 0, p_freq_limit: 0, p_freq_ramp: 0, p_freq_dramp: 0,
  p_vib_strength: 0, p_vib_speed: 0, p_arp_mod: 0, p_arp_speed: 0, p_duty: 0.5, p_duty_ramp: 0, p_repeat_speed: 0,
  p_pha_offset: 0, p_pha_ramp: 0, p_lpf_freq: 0.6, p_lpf_ramp: 0, p_lpf_resonance: 0, p_hpf_freq: 0, p_hpf_ramp: 0,
  sound_vol: 0.16, sample_rate: 44100, sample_size: 16 };
const SOUNDS = {
  coin: { ...base, p_env_sustain: 0.05, p_env_punch: 0.35, p_env_decay: 0.32, p_base_freq: 0.5, p_arp_mod: 0.38, p_arp_speed: 0.6 },
  levelUp: { ...base, p_env_sustain: 0.24, p_env_punch: 0.25, p_env_decay: 0.45, p_base_freq: 0.34, p_freq_ramp: 0.2, p_repeat_speed: 0.55 },
};
const ready: Partial<Record<keyof typeof SOUNDS, HTMLAudioElement>> = {};

/** A sound that can't play must never get in the way of logging a point. */
export function play(name: keyof typeof SOUNDS, on: boolean) {
  if (!on) return;
  try {
    const a = (ready[name] ??= new Audio(sfxr.toWave(SOUNDS[name]).dataURI));
    a.currentTime = 0;
    a.play().catch(() => {});
  } catch { /* silent */ }
}
