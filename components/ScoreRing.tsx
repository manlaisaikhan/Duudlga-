type Props = {
  score: number;
  size?: number;
  caption?: string;
};

export default function ScoreRing({ score, size = 148, caption }: Props) {
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const color = clamped >= 85 ? "#4ade80" : clamped >= 70 ? "#6ec1ff" : clamped >= 50 ? "#fbbf24" : "#ff6b81";

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.09)" strokeWidth={11} fill="none" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={11}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold leading-none" style={{ color }}>
            {Math.round(clamped)}
          </span>
          <span className="mt-1 text-xs text-slate-400">/ 100</span>
        </div>
      </div>
      {caption ? <span className="mt-2 text-sm text-slate-300">{caption}</span> : null}
    </div>
  );
}
