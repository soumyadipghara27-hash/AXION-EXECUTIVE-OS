"use client";

import React, { useEffect, useRef } from "react";

interface Dot {
  baseX: number;
  baseY: number;
  z: number;
  vz: number;
  glow: number;
}

interface InteractiveDotFieldProps {
  className?: string;
  spacing?: number;
  radius?: number;
}

export function InteractiveDotField({
  className = "",
  spacing = 30,
  radius = 190,
}: InteractiveDotFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dots: Dot[] = [];
    let animId = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    const focalLength = 420;

    const buildGrid = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dots.push({
            baseX: offsetX + c * spacing,
            baseY: offsetY + r * spacing,
            z: 0,
            vz: 0,
            glow: 0,
          });
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        mouse.x = x;
        mouse.y = y;
        mouse.active = true;
      } else {
        mouse.active = false;
      }
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    buildGrid();
    const ro = new ResizeObserver(buildGrid);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseleave", handleMouseLeave);

    const render = () => {
      animId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, width, height);

      const centerX = mouse.active ? mouse.x : width * 0.5;
      const centerY = mouse.active ? mouse.y : height * 0.5;
      const elevatedDots: { px: number; py: number; glow: number }[] = [];

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let targetZ = 0;
        let targetGlow = 0;

        if (mouse.active) {
          const dx = d.baseX - mouse.x;
          const dy = d.baseY - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const norm = 1 - dist / radius;
            // Smooth bell-curve elevation pulling dots physically toward the viewer
            const ease = norm * norm * (3 - 2 * norm);
            targetZ = ease * 175;
            targetGlow = ease;
          }
        }

        // Spring physics for tactile, luxury responsiveness
        const stiffness = 0.14;
        const damping = 0.76;
        d.vz = (d.vz + (targetZ - d.z) * stiffness) * damping;
        d.z += d.vz;
        d.glow += (targetGlow - d.glow) * 0.16;

        // 3D perspective projection pushing elevated dots forward
        const scale = focalLength / Math.max(focalLength - d.z, 80);
        const px = centerX + (d.baseX - centerX) * scale;
        const py = centerY + (d.baseY - centerY) * scale;

        const dotRadius = 1.05 + d.glow * 2.15;

        if (d.glow > 0.22) {
          elevatedDots.push({ px, py, glow: d.glow });
        }

        // Soft orange-gold outer aura only on elevated dots
        if (d.glow > 0.08) {
          ctx.beginPath();
          ctx.arc(px, py, dotRadius * 2.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(249, 115, 22, ${d.glow * 0.16})`;
          ctx.fill();
        }

        const r = Math.round(115 + d.glow * 140);
        const g = Math.round(125 + d.glow * 55);
        const b = Math.round(145 - d.glow * 90);
        const alpha = 0.2 + d.glow * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fill();
      }

      // Subtle electric micro-filaments linking closely elevated front dots
      if (elevatedDots.length > 1) {
        const linkDist = spacing * 1.65;
        const linkDistSq = linkDist * linkDist;
        ctx.lineWidth = 0.7;
        for (let i = 0; i < elevatedDots.length; i++) {
          const a = elevatedDots[i];
          for (let j = i + 1; j < elevatedDots.length; j++) {
            const b = elevatedDots[j];
            const dx = a.px - b.px;
            const dy = a.py - b.py;
            const d2 = dx * dx + dy * dy;
            if (d2 < linkDistSq) {
              const strength = Math.min(a.glow, b.glow) * (1 - Math.sqrt(d2) / linkDist);
              ctx.beginPath();
              ctx.moveTo(a.px, a.py);
              ctx.lineTo(b.px, b.py);
              ctx.strokeStyle = `rgba(253, 186, 116, ${strength * 0.34})`;
              ctx.stroke();
            }
          }
        }
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [spacing, radius]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
