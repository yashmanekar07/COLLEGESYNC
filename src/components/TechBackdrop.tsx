import { useEffect, useRef } from 'react';

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  warm: boolean;
}

export function TechBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animId = 0;
    const mouse = { x: -9999, y: -9999, active: false };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const nodeCount = 34;
    const nodes: NodePoint[] = Array.from({ length: nodeCount }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1.3 + Math.random() * 1.5,
      warm: idx % 3 === 0,
    }));

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);

    const renderFrame = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Ambient Vice Sunset Dusk Glows (top-right coral rose, bottom-left sunset gold)
      const topGlow = ctx.createRadialGradient(w * 0.85, h * 0.1, 0, w * 0.85, h * 0.1, w * 0.55);
      topGlow.addColorStop(0, 'rgba(244, 63, 94, 0.11)');
      topGlow.addColorStop(0.5, 'rgba(192, 38, 211, 0.05)');
      topGlow.addColorStop(1, 'rgba(10, 6, 18, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, h);

      const bottomGlow = ctx.createRadialGradient(w * 0.15, h * 0.92, 0, w * 0.15, h * 0.92, w * 0.45);
      bottomGlow.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
      bottomGlow.addColorStop(1, 'rgba(10, 6, 18, 0)');
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural coordinate dots
      const spacing = 52;
      ctx.fillStyle = 'rgba(251, 113, 133, 0.08)';
      for (let gx = spacing / 2; gx < w; gx += spacing) {
        for (let gy = spacing / 2; gy < h; gy += spacing) {
          ctx.fillRect(gx, gy, 1.2, 1.2);
        }
      }

      // Subtle perspective horizon lines at bottom edge
      const horizonY = h * 0.78;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const yPos = horizonY + Math.pow(i / 5, 1.7) * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, yPos);
        ctx.lineTo(w, yPos);
        ctx.stroke();
      }

      // Cursor sunset aura
      if (mouse.active) {
        const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 260);
        grad.addColorStop(0, 'rgba(244, 63, 94, 0.12)');
        grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.04)');
        grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(mouse.x - 260, mouse.y - 260, 520, 520);
      }

      // Update & draw drifting sunset particles + geometric links
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            const alpha = (1 - dist / 150) * 0.15;
            ctx.strokeStyle = n.warm
              ? `rgba(251, 191, 36, ${alpha})`
              : `rgba(251, 113, 133, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        if (mouse.active) {
          const dx = n.x - mouse.x;
          const dy = n.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 190) {
            const alpha = (1 - dist / 190) * 0.32;
            ctx.strokeStyle = `rgba(251, 113, 133, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = n.warm
          ? 'rgba(251, 191, 36, 0.42)'
          : 'rgba(251, 113, 133, 0.42)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 w-full h-full z-0"
    />
  );
}
