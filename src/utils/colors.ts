export interface ProcessColor {
  bg: string;
  solid: string;
  text: string;
  border: string;
}

const PALETTE: ProcessColor[] = [
  { bg: 'rgba(34, 211, 238, 0.20)', solid: '#22D3EE', text: '#083344', border: '#06B6D4' },
  { bg: 'rgba(52, 211, 153, 0.20)', solid: '#34D399', text: '#052E16', border: '#10B981' },
  { bg: 'rgba(167, 139, 250, 0.22)', solid: '#A78BFA', text: '#1E1B4B', border: '#8B5CF6' },
  { bg: 'rgba(251, 191, 36, 0.22)', solid: '#FBBF24', text: '#451A03', border: '#F59E0B' },
  { bg: 'rgba(251, 113, 133, 0.22)', solid: '#FB7185', text: '#4C0519', border: '#F43F5E' },
  { bg: 'rgba(96, 165, 250, 0.22)', solid: '#60A5FA', text: '#172554', border: '#3B82F6' },
  { bg: 'rgba(45, 212, 191, 0.22)', solid: '#2DD4BF', text: '#042F2E', border: '#14B8A6' },
  { bg: 'rgba(244, 114, 182, 0.22)', solid: '#F472B6', text: '#500724', border: '#EC4899' },
  { bg: 'rgba(163, 230, 53, 0.22)', solid: '#A3E635', text: '#1A2E05', border: '#84CC16' },
  { bg: 'rgba(251, 146, 60, 0.22)', solid: '#FB923C', text: '#431407', border: '#F97316' },
];

export function getProcessColor(pid: string): ProcessColor {
  const numMatch = pid.match(/\d+/);
  if (numMatch) {
    const idx = Math.max(0, Number(numMatch[0]) - (pid.toUpperCase().startsWith('P') && Number(numMatch[0]) > 0 ? 1 : 0));
    return PALETTE[idx % PALETTE.length];
  }
  let hash = 0;
  for (let i = 0; i < pid.length; i++) {
    hash = (hash * 31 + pid.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}
