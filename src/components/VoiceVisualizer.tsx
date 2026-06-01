import { useEffect, useRef } from 'react';

interface VoiceVisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  isListening: boolean;
  isThinking: boolean;
}

export default function VoiceVisualizer({
  analyser,
  isPlaying,
  isListening,
  isThinking,
}: VoiceVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let bufferLength = analyser ? analyser.frequencyBinCount : 0;
    let dataArray = analyser ? new Uint8Array(bufferLength) : null;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      ctx.clearRect(0, 0, width, height);

      // Extract frequency amplitude
      let amplitude = 12; // default idle amplitude
      if (analyser && dataArray && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        amplitude = Math.max(12, (average / 255) * height * 0.75);
      } else if (isListening) {
        amplitude = 25 + Math.sin(phaseRef.current * 2) * 10;
      } else if (isThinking) {
        amplitude = 15 + Math.sin(phaseRef.current * 4) * 5;
      } else {
        amplitude = 6 + Math.sin(phaseRef.current * 0.5) * 2; // subtle breathing when quiet
      }

      phaseRef.current += isListening ? 0.08 : isThinking ? 0.2 : 0.04;

      // Draw aesthetic layered waves
      const wavesCount = isPlaying ? 5 : isListening ? 4 : isThinking ? 3 : 2;
      const colors = isListening
        ? ['rgba(239, 68, 68, 0.45)', 'rgba(239, 110, 68, 0.3)', 'rgba(245, 158, 11, 0.2)'] // warm/listening orange-red
        : isThinking
        ? ['rgba(139, 92, 246, 0.45)', 'rgba(168, 85, 247, 0.3)', 'rgba(192, 132, 252, 0.2)'] // creative violet/purple
        : isPlaying
        ? ['rgba(16, 185, 129, 0.45)', 'rgba(52, 211, 153, 0.3)', 'rgba(110, 231, 183, 0.2)', 'rgba(5, 150, 105, 0.15)'] // emerald spoken wave
        : ['rgba(100, 116, 139, 0.25)', 'rgba(148, 163, 184, 0.15)']; // elegant slate grey idle

      for (let w = 0; w < wavesCount; w++) {
        ctx.beginPath();
        const wavePhase = phaseRef.current + w * (Math.PI / wavesCount);
        const cycleCount = 2 + w * 0.5;

        for (let x = 0; x <= width; x++) {
          // Normalize edge damping (smooth fade to 0 at edges)
          const ratio = x / width;
          const damper = Math.sin(ratio * Math.PI); // beautiful bell curve multiplier

          // Compose sine wave
          const y =
            height / 2 +
            Math.sin(ratio * Math.PI * cycleCount + wavePhase) * amplitude * damper * (1 - w * 0.15);

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle = colors[w % colors.length];
        ctx.lineWidth = 1.5 + (wavesCount - w) * 0.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [analyser, isPlaying, isListening, isThinking]);

  return (
    <div className="relative w-full h-24 overflow-hidden rounded-xl bg-slate-50/50 backdrop-blur-xs border border-slate-100 flex items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full block" />
      
      {/* Dynamic status helper tags */}
      <div className="absolute top-2 left-3 flex items-center gap-1.5 pointer-events-none">
        <span className={`w-2 h-2 rounded-full ${
          isListening ? 'bg-rose-500 animate-ping' :
          isThinking ? 'bg-purple-500 animate-pulse' :
          isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
        }`} />
        <span className="text-[10px] font-mono tracking-wider font-semibold text-slate-500 uppercase">
          {isListening ? 'Listening' :
           isThinking ? 'Thinking' :
           isPlaying ? 'Speaking' : 'Idle'}
        </span>
      </div>
    </div>
  );
}
