const KEY = 'uzland.player.v1';

export function loadPlayer() {
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch { /* Private browsing or damaged save. */ }
  return {
    playerName: typeof data.playerName === 'string' ? data.playerName : '',
    gender: data.gender === 'girl' ? 'girl' as const : 'boy' as const,
    coins: typeof data.coins === 'number' && Number.isSafeInteger(data.coins) && data.coins >= 0 ? data.coins : 50,
    outfit: data.outfit === 'chopon' ? 'chopon' as const : 'classic' as const,
    speedBoosted: data.speedBoosted === true,
    muted: data.muted === true,
  };
}

export function savePlayer(player: ReturnType<typeof loadPlayer>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(player));
    return true;
  } catch {
    return false;
  }
}

export function nextStage(completed: number[], total: number) {
  for (let i = 0; i < total; i++) {
    if (!completed.includes(i)) return i;
  }
  return -1;
}
