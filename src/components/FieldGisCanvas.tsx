import React, { useEffect, useRef } from 'react';
import { FarmParcel, ParcelZone } from '../data/farmData';

export interface GisLayerFlags {
  ndvi: boolean;
  abLines: boolean;
  irrigation: boolean;
  iotProbes: boolean;
}

interface FieldGisCanvasProps {
  parcel: FarmParcel;
  layers: GisLayerFlags;
  zoom: number;
  selectedZoneId: string;
  onSelectZone: (zone: ParcelZone) => void;
  isPassRunning: boolean;
}

function getNdviColor(ndvi: number, alpha = 0.45): string {
  if (ndvi >= 0.78) return `rgba(31, 110, 67, ${alpha})`; // Strong Leaf Emerald
  if (ndvi >= 0.68) return `rgba(74, 158, 102, ${alpha})`; // Healthy green
  if (ndvi >= 0.6) return `rgba(217, 155, 38, ${alpha})`; // Moderate amber
  return `rgba(217, 95, 38, ${alpha})`; // Stress ochre
}

export const FieldGisCanvas: React.FC<FieldGisCanvasProps> = ({
  parcel,
  layers,
  zoom,
  selectedZoneId,
  onSelectZone,
  isPassRunning,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const passProgressRef = useRef<number>(0.18);
  const animFrameRef = useRef<number | null>(null);

  const propsRef = useRef({ parcel, layers, zoom, selectedZoneId, isPassRunning });
  propsRef.current = { parcel, layers, zoom, selectedZoneId, isPassRunning };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawScene = () => {
      const { parcel: p, layers: l, zoom: z, selectedZoneId: selId } = propsRef.current;
      const dpr = window.devicePixelRatio || 1;
      const cssWidth = canvas.clientWidth || 720;
      const cssHeight = canvas.clientHeight || 420;

      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background deep loam obsidian
      ctx.fillStyle = '#121D17';
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      // Apply center zoom transform
      ctx.translate(cssWidth / 2, cssHeight / 2);
      ctx.scale(z, z);
      ctx.translate(-cssWidth / 2, -cssHeight / 2);

      // Subtle PostGIS coordinate grid
      ctx.strokeStyle = 'rgba(215, 223, 209, 0.11)';
      ctx.lineWidth = 1;
      const gridStep = 40;
      for (let x = 0; x <= cssWidth; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssHeight);
        ctx.stroke();
      }
      for (let y = 0; y <= cssHeight; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cssWidth, y);
        ctx.stroke();
      }

      // Draw zones (NDVI or VRI fill)
      for (const zone of p.zones) {
        ctx.beginPath();
        zone.polygon.forEach(([nx, ny], idx) => {
          const px = nx * cssWidth;
          const py = ny * cssHeight;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();

        if (l.ndvi) {
          ctx.fillStyle = getNdviColor(zone.ndvi, zone.id === selId ? 0.64 : 0.44);
          ctx.fill();
        } else if (l.irrigation) {
          const rateAlpha = zone.targetRatePct >= 110 ? 0.46 : 0.25;
          ctx.fillStyle = `rgba(14, 165, 233, ${rateAlpha})`;
          ctx.fill();
        } else {
          ctx.fillStyle = zone.id === selId ? 'rgba(30, 91, 60, 0.34)' : 'rgba(22, 60, 41, 0.24)';
          ctx.fill();
        }

        ctx.strokeStyle = zone.id === selId ? '#F6F7F4' : 'rgba(215, 223, 209, 0.38)';
        ctx.lineWidth = zone.id === selId ? 2 : 1;
        ctx.stroke();

        // Zone label at centroid
        const cx =
          (zone.polygon.reduce((acc, pt) => acc + pt[0], 0) / zone.polygon.length) * cssWidth;
        const cy =
          (zone.polygon.reduce((acc, pt) => acc + pt[1], 0) / zone.polygon.length) * cssHeight;

        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(18, 29, 23, 0.94)';
        ctx.lineWidth = 3;
        ctx.strokeText(`${zone.id} · NDVI ${zone.ndvi.toFixed(2)}`, cx, cy - 6);
        ctx.fillStyle = '#F6F7F4';
        ctx.fillText(`${zone.id} · NDVI ${zone.ndvi.toFixed(2)}`, cx, cy - 6);
        if (l.irrigation) {
          ctx.font = '500 10px "JetBrains Mono", monospace';
          ctx.strokeText(`VRI ${zone.targetRatePct}%`, cx, cy + 10);
          ctx.fillStyle = '#bae6fd';
          ctx.fillText(`VRI ${zone.targetRatePct}%`, cx, cy + 10);
        }
      }

      // Draw outer PostGIS parcel boundary
      ctx.beginPath();
      p.boundary.forEach(([nx, ny], idx) => {
        const px = nx * cssWidth;
        const py = ny * cssHeight;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Clip interior for AB guidance lines
      if (l.abLines) {
        ctx.save();
        ctx.clip();
        const rad = (p.abHeadingDeg * Math.PI) / 180;
        const dx = Math.sin(rad) * cssHeight;
        const spacing = 22;

        ctx.strokeStyle = 'rgba(243, 198, 105, 0.58)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.2;

        for (let x = -cssWidth; x < cssWidth * 2; x += spacing) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + dx, cssHeight);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Active RTK Tractor Rover Position along central AB guidance line
        const baseLineX = cssWidth * 0.46;
        const t = passProgressRef.current;
        const roverX = baseLineX + dx * t;
        const roverY = t * cssHeight;

        // Glow ring around RTK antenna
        ctx.beginPath();
        ctx.arc(roverX, roverY, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(243, 198, 105, 0.25)';
        ctx.fill();

        // Tractor chassis marker
        ctx.beginPath();
        ctx.arc(roverX, roverY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#F3C669';
        ctx.fill();
        ctx.strokeStyle = '#121D17';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.strokeStyle = 'rgba(18, 29, 23, 0.94)';
        ctx.lineWidth = 3;
        ctx.strokeText('RTK-01 · 1.8cm', roverX + 12, roverY + 3);
        ctx.fillStyle = '#F3C669';
        ctx.fillText('RTK-01 · 1.8cm', roverX + 12, roverY + 3);

        ctx.restore();
      }

      // Draw IoT Soil Probes
      if (l.iotProbes) {
        for (const probe of p.probes) {
          const px = probe.x * cssWidth;
          const py = probe.y * cssHeight;

          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#163C29';
          ctx.fill();
          ctx.strokeStyle = '#F6F7F4';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.font = '500 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.strokeStyle = 'rgba(18, 29, 23, 0.94)';
          ctx.lineWidth = 3;
          ctx.strokeText(`${probe.id} (${probe.moisturePct}%)`, px + 9, py + 3);
          ctx.fillStyle = '#E4E9DF';
          ctx.fillText(`${probe.id} (${probe.moisturePct}%)`, px + 9, py + 3);
        }
      }

      ctx.restore();
    };

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (propsRef.current.isPassRunning) {
        passProgressRef.current += dt * 0.09;
        if (passProgressRef.current > 0.84) {
          passProgressRef.current = 0.16;
        }
      }
      drawScene();
      if (propsRef.current.isPassRunning) {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    drawScene();
    if (isPassRunning) {
      animFrameRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [parcel, layers, zoom, selectedZoneId, isPassRunning]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;

    // Find closest zone centroid
    let bestZone = parcel.zones[0];
    let bestDist = Infinity;
    for (const z of parcel.zones) {
      const cx = z.polygon.reduce((acc, pt) => acc + pt[0], 0) / z.polygon.length;
      const cy = z.polygon.reduce((acc, pt) => acc + pt[1], 0) / z.polygon.length;
      const dist = Math.hypot(nx - cx, ny - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestZone = z;
      }
    }
    if (bestZone) {
      onSelectZone(bestZone);
    }
  };

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] rounded-xl overflow-hidden border border-[#D7DFD1] bg-[#121D17]">
      <canvas
        ref={canvasRef}
        data-testid="gis-canvas"
        onClick={handleCanvasClick}
        aria-label={`Interactive GIS map for ${parcel.name}`}
        className="w-full h-full block cursor-crosshair"
      />
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#121D17]/90 border border-[#2D3E34] text-xs text-[#E4E9DF] font-mono tabular-nums">
        <span>
          {parcel.centroid} · {parcel.hectares} ha
        </span>
        <span>
          NDVI {parcel.meanNdvi.toFixed(2)} · AB {parcel.abHeadingDeg}°
        </span>
      </div>
    </div>
  );
};
