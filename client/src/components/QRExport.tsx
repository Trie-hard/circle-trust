// client/src/components/QRExport.tsx
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ScoreData } from '../lib/api';


interface Props {
  scoreData: ScoreData;
}

export default function QRExport({ scoreData }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');

  // The QR encodes a compact JSON summary (not a URL with real data — demo)
  const payload = JSON.stringify({
    name: scoreData.member.name,
    score: scoreData.score,
    onTimeRate: Math.round(scoreData.onTimeRate * 100),
    streak: scoreData.longestStreak,
    tenureMonths: scoreData.tenureMonths,
    totalContributions: scoreData.totalContributions,
    generatedAt: new Date().toISOString(),
    source: 'CircleTrust',
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, payload, {
      width: 240,
      margin: 2,
      color: { dark: '#1e293b', light: '#ffffff' },
    }).catch((e) => setError('Failed to generate QR: ' + e.message));
  }, [payload]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `circletrust-score-${scoreData.member.name.replace(/\s+/g, '-').toLowerCase()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <div className="card text-center animate-fade-in">
      <p className="text-sm font-semibold text-slate-700 mb-3">CircleTrust Score Card</p>

      <div className="flex justify-center mb-3">
        <canvas
          ref={canvasRef}
          className="rounded-xl border border-slate-100 shadow-sm"
          id="qr-canvas"
        />
      </div>

      <div className="text-xs text-slate-500 space-y-0.5 mb-4">
        <p><span className="font-medium text-slate-700">{scoreData.member.name}</span></p>
        <p>Score: <span className="font-medium text-brand-600">{scoreData.score}/100</span> · {Math.round(scoreData.onTimeRate * 100)}% on-time · {scoreData.longestStreak} streak</p>
      </div>

      {error && <p className="text-red-500 text-xs mb-3">{error}</p>}

      <button
        id="download-qr-btn"
        onClick={handleDownload}
        className="btn-primary text-sm w-full"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        Download PNG
      </button>

      <p className="text-xs text-slate-400 mt-3">
        This QR encodes a verifiable summary. Share it with a lender to demonstrate your savings history.
      </p>
    </div>
  );
}
