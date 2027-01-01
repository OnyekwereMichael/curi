import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { say } from '../../lib/kids/say';
import { scoreTrace } from '../../lib/kids/trace';
import { cn } from '../../lib/utils';

const SIZE = 300;
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];

function drawLetter(ctx: CanvasRenderingContext2D, letter: string, colour: string) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = colour;
  ctx.font = 'bold 250px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(letter, SIZE / 2, 215);
}

const alpha = (ctx: CanvasRenderingContext2D) => {
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  return Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (data[i * 4 + 3] > 60 ? 1 : 0));
};

export function TraceLetter({ traced, onTraced }: { traced: string[]; onTraced: (letter: string) => void }) {
  const [letter, setLetter] = useState('a');
  const [message, setMessage] = useState('');
  const guide = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const g = guide.current?.getContext('2d');
    if (g) drawLetter(g, letter, '#d6d3d1');
    ink.current?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE);
    setMessage('');
  }, [letter]);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - box.left) * SIZE) / box.width, y: ((e.clientY - box.top) * SIZE) / box.height };
  }

  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const ctx = ink.current?.getContext('2d');
    if (!ctx || !last.current) return;
    const next = point(e);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 30;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(next.x + 0.1, next.y);
    ctx.stroke();
    last.current = next;
  }

  function check() {
    const g = guide.current?.getContext('2d');
    const i = ink.current?.getContext('2d');
    if (!g || !i) return;
    const result = scoreTrace(alpha(g), alpha(i));
    if (result.passed) {
      onTraced(letter);
      setMessage('Well done! ⭐');
      say(`Well done! That is ${letter}.`);
    } else {
      setMessage(result.outside > 0.45 ? 'Stay on the grey letter. Try again.' : 'Colour in more of the letter.');
    }
  }

  function clear() {
    ink.current?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE);
    setMessage('');
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap justify-center gap-1.5">
        {LETTERS.map((l) => (
          <button
            key={l}
            onClick={() => { setLetter(l); say(l); }}
            aria-pressed={l === letter}
            className={cn('w-9 h-9 rounded-control border text-lg font-bold text-ink-900', l === letter ? 'border-ember-500 bg-ember-50' : traced.includes(l) ? 'border-moss-600/40 bg-moss-50' : 'border-line bg-surface')}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="relative w-full max-w-[300px] aspect-square rounded-card bg-white border border-line">
        <canvas ref={guide} width={SIZE} height={SIZE} className="absolute inset-0 w-full h-full" />
        <canvas
          ref={ink}
          width={SIZE}
          height={SIZE}
          aria-label={`Trace the letter ${letter}`}
          className="absolute inset-0 w-full h-full touch-none"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = point(e); draw(e); }}
          onPointerMove={draw}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
      <p role="status" className="min-h-[1.5rem] text-base font-bold text-ink-900">{message}</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={clear}>Rub out</Button>
        <Button onClick={check}>Check</Button>
      </div>
    </div>
  );
}
