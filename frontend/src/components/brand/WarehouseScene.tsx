import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

const COLUMNS = 5;
const ROWS = 5;
const FULL = 3;

interface Crate {
  height: number; // where the crate is now, in crate units above the floor
  speed: number;
}

interface Stack {
  i: number;
  j: number;
  crates: Crate[];
  lowSince: number | null;
}

interface Parcel {
  x: number;
  y: number;
  born: number;
}

// top, left and right faces
const kraft = ['#e8c48f', '#c89a5e', '#a97b42'] as const;
const amber = ['#ffcf7a', '#f2a93b', '#cf861c'] as const;

/**
 * An isometric warehouse floor on a canvas. Crates are picked and dispatched; a bay that runs
 * low turns amber and is restocked, which is the story the application tells.
 */
export function WarehouseScene({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stacks: Stack[] = [];
    for (let i = 0; i < COLUMNS; i++) {
      for (let j = 0; j < ROWS; j++) {
        // Leave aisles so the floor reads as a warehouse.
        if (j === 2) continue;
        const count = 1 + ((i * 7 + j * 5) % FULL);
        // They rain in when the scene first appears.
        const crates = Array.from({ length: count }, (_, level) => ({
          height: still ? level : level + 5 + i * 0.6 + j * 0.4, speed: 0,
        }));
        stacks.push({ i, j, crates, lowSince: null });
      }
    }
    stacks.sort((a, b) => a.i + a.j - (b.i + b.j));

    let parcels: Parcel[] = [];
    let width = 0;
    let height = 0;
    let tile = 0;
    let frame = 0;
    let previous = performance.now();
    let nextPick = previous + 1600;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      width = box.width;
      height = box.height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      tile = Math.min(width / (COLUMNS + ROWS - 0.4), height / 5.6);
      if (still) draw(performance.now());
    };

    /** Screen position of a floor coordinate, z in crate heights. */
    const project = (i: number, j: number, z = 0) => ({
      x: width / 2 + (i - j) * tile,
      y: height * 0.34 + (i + j) * tile * 0.5 - z * tile * 0.72,
    });

    const polygon = (points: { x: number; y: number }[], fill: string, stroke?: string) => {
      context.beginPath();
      points.forEach((p, index) => (index ? context.lineTo(p.x, p.y) : context.moveTo(p.x, p.y)));
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = 1;
        context.stroke();
      }
    };

    const box = (i: number, j: number, z: number, faces: readonly [string, string, string]) => {
      const [a, b] = [0.12, 0.88];
      const top = z + 0.92;
      polygon([project(i + a, j + b, top), project(i + b, j + b, top), project(i + b, j + b, z), project(i + a, j + b, z)], faces[1]);
      polygon([project(i + b, j + a, top), project(i + b, j + b, top), project(i + b, j + b, z), project(i + b, j + a, z)], faces[2]);
      polygon([project(i + a, j + a, top), project(i + b, j + a, top), project(i + b, j + b, top), project(i + a, j + b, top)], faces[0]);
      // Packing tape across the lid.
      polygon([project(i + 0.44, j + a, top), project(i + 0.56, j + a, top), project(i + 0.56, j + b, top), project(i + 0.44, j + b, top)],
        'rgb(255 255 255 / 0.35)');
    };

    const label = (text: string, x: number, y: number) => {
      context.font = '700 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
      const w = context.measureText(text).width + 26;
      const left = Math.max(4, Math.min(x - w / 2, width - w - 4));
      context.fillStyle = '#fffdf9';
      context.beginPath();
      context.roundRect(left, y - 12, w, 24, 12);
      context.fill();
      context.fillStyle = '#d9772b';
      context.beginPath();
      context.arc(left + 12, y, 3.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1b231e';
      context.textBaseline = 'middle';
      context.fillText(text, left + 20, y + 0.5);
    };

    function draw(now: number) {
      context!.clearRect(0, 0, width, height);

      for (let i = 0; i < COLUMNS; i++) {
        for (let j = 0; j < ROWS; j++) {
          polygon([project(i, j), project(i + 1, j), project(i + 1, j + 1), project(i, j + 1)],
            j === 2 ? 'rgb(242 169 59 / 0.10)' : 'rgb(255 255 255 / 0.04)', 'rgb(255 255 255 / 0.10)');
        }
      }

      const flags: { x: number; y: number; text: string }[] = [];
      for (const stack of stacks) {
        const low = stack.lowSince !== null;
        if (low) {
          const pulse = 0.25 + 0.2 * Math.sin(now / 160);
          polygon([project(stack.i, stack.j), project(stack.i + 1, stack.j), project(stack.i + 1, stack.j + 1),
            project(stack.i, stack.j + 1)], `rgb(242 169 59 / ${pulse})`);
          const at = project(stack.i + 0.5, stack.j + 0.5, 2.3);
          const restocking = now - stack.lowSince! > 1800;
          flags.push({ ...at, text: restocking ? 'Purchase order raised' : 'Low stock' });
        }
        stack.crates.forEach((crate, level) =>
          box(stack.i, stack.j, crate.height, low && level === 0 ? amber : kraft));
      }

      parcels = parcels.filter((parcel) => now - parcel.born < 1100);
      for (const parcel of parcels) {
        const t = (now - parcel.born) / 1100;
        context!.globalAlpha = 1 - t * t;
        const size = tile * 0.28 * (1 - t * 0.4);
        context!.fillStyle = kraft[0];
        context!.fillRect(parcel.x + t * tile * 2.2 - size / 2, parcel.y - Math.sin(t * Math.PI * 0.6) * tile * 2.2 - size / 2, size, size);
        context!.globalAlpha = 1;
      }
      flags.forEach((flag) => label(flag.text, flag.x, flag.y));
    }

    const step = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;

      for (const stack of stacks) {
        stack.crates.forEach((crate, level) => {
          if (crate.height <= level) return;
          crate.speed += 22 * delta;
          crate.height -= crate.speed * delta;
          if (crate.height <= level) {
            // A small bounce on landing, then rest.
            crate.height = level;
            crate.speed = crate.speed > 3 ? -crate.speed * 0.22 : 0;
            if (crate.speed) crate.height += 0.001;
          }
        });
        if (stack.lowSince !== null && now - stack.lowSince > 2900 && stack.crates.length < FULL) {
          while (stack.crates.length < FULL) {
            stack.crates.push({ height: stack.crates.length + 4, speed: 0 });
          }
          stack.lowSince = null;
        }
      }

      if (now > nextPick) {
        nextPick = now + 900;
        const full = stacks.filter((s) => s.crates.length > 1 && s.lowSince === null);
        const stack = full[Math.floor(Math.random() * full.length)];
        if (stack) {
          const level = stack.crates.length - 1;
          stack.crates.pop();
          const at = project(stack.i + 0.5, stack.j + 0.5, level + 0.5);
          parcels.push({ ...at, born: now });
          if (stack.crates.length === 1 && !stacks.some((s) => s.lowSince !== null)) stack.lowSince = now;
        }
      }

      draw(now);
      frame = requestAnimationFrame(step);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (!still) frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas ref={ref} className={cn('block w-full', className)} role="img"
      aria-label="Animated warehouse: crates are dispatched, a bay runs low and is restocked" />
  );
}
