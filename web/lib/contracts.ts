export type Deployment = {
  cooperativeName: string;
  token: `0x${string}`;
  governor: `0x${string}`;
};

export async function getDeployment(): Promise<Deployment | null> {
  try {
    const res = await fetch('/deployment.json', { cache: 'no-store' });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function formatTokens(v: bigint) {
  return (Number(v / 10n ** 18n)).toLocaleString('de-DE');
}
