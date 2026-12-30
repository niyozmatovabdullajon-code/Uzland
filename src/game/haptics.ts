export type HapticPattern =
  | 'coin'
  | 'jump'
  | 'dash'
  | 'splash'
  | 'pillow_light'
  | 'pillow_heavy'
  | 'hit'
  | 'win';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  coin: 12,
  jump: 18,
  dash: [24, 16, 36],
  splash: [14, 22, 16],
  pillow_light: 32,
  pillow_heavy: [55, 25, 80],
  hit: [75, 28, 55],
  win: [40, 28, 40, 28, 95],
};

export function triggerHaptic(pattern: HapticPattern): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(PATTERNS[pattern]);
    }
  } catch {
    // Ignore vibration errors on unsupported browsers
  }
}
