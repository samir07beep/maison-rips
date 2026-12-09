export const INTENSITY: Record<string, number> = {
  COMMUN: 0, PEU_COMMUN: 1, RARE: 2, EPIQUE: 3, LEGENDAIRE: 4, MYTHIQUE: 5,
};

export const GLOW: Record<string, string> = {
  COMMUN: "shadow-[0_40px_80px_-40px_#000]",
  PEU_COMMUN: "shadow-[0_40px_90px_-40px_#000,0_0_50px_-18px_rgba(52,211,153,.5)]",
  RARE: "shadow-[0_40px_90px_-40px_#000,0_0_60px_-16px_rgba(56,189,248,.6)]",
  EPIQUE: "shadow-[0_40px_100px_-40px_#000,0_0_80px_-14px_rgba(167,139,250,.7)]",
  LEGENDAIRE: "shadow-[0_40px_110px_-40px_#000,0_0_100px_-10px_rgba(201,169,97,.8)]",
  MYTHIQUE: "shadow-[0_40px_120px_-40px_#000,0_0_120px_-8px_rgba(251,113,133,.85)]",
};

export const SPARKS: Record<string, number> = {
  COMMUN: 8, PEU_COMMUN: 14, RARE: 22, EPIQUE: 34, LEGENDAIRE: 48, MYTHIQUE: 64,
};
