import React, { useEffect, useRef } from 'react';

interface Point {
  x: number;
  y: number;
  alpha: number;
  targetAlpha: number;
  delay: number;
  rgb: string;
}

const PINK = '255, 77, 109';
const GOLD = '255, 209, 102';
const GREEN = '74, 222, 128';

export default function TextFlower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let points: Point[] = [];
    const text = "Cadence";
    const fontSize = 14;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initPoints();
    };

    const initPoints = () => {
      points = [];
      const cx = canvas.width / 2;
      const cy = canvas.height * 0.38;              // flower head sits a bit above center
      const R = Math.min(canvas.width, canvas.height) * 0.22; // petal radius in pixels

      const add = (
        x: number,
        y: number,
        rgb: string,
        minAlpha: number,
        alphaRange: number,
        maxDelay: number
      ) => {
        points.push({
          x,
          y,
          alpha: 0,
          targetAlpha: minAlpha + Math.random() * alphaRange,
          delay: Math.random() * maxDelay,
          rgb,
        });
      };

      // ---- Stem (drawn first so the petals sit on top of it) ----
      const stemTop = cy;
      const stemBottom = cy + R * 2.3;
      const stemX = (y: number) => {
        const u = (y - stemTop) / (stemBottom - stemTop);
        return cx + Math.sin(u * Math.PI) * R * 0.12; // slight sway
      };
      for (let y = stemTop; y <= stemBottom; y += fontSize * 1.3) {
        add(stemX(y), y, GREEN, 0.6, 0.3, 2500);
      }

      // ---- Leaves ----
      const addLeaf = (ox: number, oy: number, length: number, angle: number) => {
        const width = length * 0.28;
        for (let s = 0; s < Math.PI * 2; s += 0.3) {
          const along = ((1 - Math.cos(s)) / 2) * length; // 0 -> length -> 0
          const across = Math.sin(s) * width;             // gives the leaf its outline
          const x = along * Math.cos(angle) - across * Math.sin(angle);
          const y = along * Math.sin(angle) + across * Math.cos(angle);
          add(ox + x, oy + y, GREEN, 0.5, 0.3, 3000);
        }
      };
      const leftY = stemTop + (stemBottom - stemTop) * 0.6;
      const rightY = stemTop + (stemBottom - stemTop) * 0.78;
      addLeaf(stemX(leftY), leftY, R * 0.75, -Math.PI * 0.75);  // up and to the left
      addLeaf(stemX(rightY), rightY, R * 0.75, -Math.PI * 0.25); // up and to the right

      // ---- Petals ----
      // Rose curve: r = cos(petals * t). Use an ODD number (3, 5, 7...) for that many petals.
      // An even number gives double the petals.
      const petals = 5;
      const rotation = -Math.PI / 2; // turns the flower so one petal points straight up

      const petalPoint = (t: number, size: number) => {
        const r = Math.cos(petals * t) * R * size;
        return {
          x: cx + r * Math.cos(t + rotation),
          y: cy + r * Math.sin(t + rotation),
        };
      };

      // Outer outline
      for (let t = 0; t < Math.PI * 2; t += 0.03) {
        const p = petalPoint(t, 1);
        add(p.x, p.y, PINK, 0.8, 0.2, 2000);
      }

      // Inner petal layers
      for (let s = 0.25; s < 1; s += 0.25) {
        for (let t = 0; t < Math.PI * 2; t += 0.07) {
          const p = petalPoint(t, s);
          add(p.x, p.y, PINK, 0.4, 0.4, 3000);
        }
      }

      // ---- Center ----
      for (let ring = 0.04; ring <= 0.12; ring += 0.04) {
        for (let t = 0; t < Math.PI * 2; t += 0.5) {
          add(cx + Math.cos(t) * R * ring, cy + Math.sin(t) * R * ring, GOLD, 0.7, 0.3, 3000);
        }
      }
    };

    let start: number | null = null;
    const draw = (time: number) => {
      if (!start) start = time;
      const elapsed = time - start;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px "Fira Code", monospace`;
      const halfWidth = ctx.measureText(text).width / 2;

      points.forEach(p => {
        if (elapsed > p.delay) {
          p.alpha += (p.targetAlpha - p.alpha) * 0.02;
        }

        ctx.fillStyle = `rgba(${p.rgb}, ${p.alpha})`;
        ctx.fillText(text, p.x - halfWidth, p.y);
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    resize();
    animationFrameId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
    />
  );
}