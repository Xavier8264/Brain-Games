// Category score history as a hand-rolled SVG multi-series line chart.
// Marks: 2px lines with round joins, 8px end markers with a 2px surface
// ring, hairline gridlines, legend below, crosshair + tooltip on hover
// (mouse) or tap/drag scrub (touch).

import { useRef, useState } from "react";
import type { HistoryPoint } from "../engine/scoring";
import { CATEGORIES, CATEGORY_IDS, type CategoryId } from "../engine/types";

const W = 720;
const H = 260;
const M = { top: 12, right: 16, bottom: 26, left: 44 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;
const Y_MAX = 1000;
const Y_TICKS = [0, 250, 500, 750, 1000];

function dayLabel(day: string): string {
  const [, m, d] = day.split("-");
  return Number(m) + "/" + Number(d);
}

interface Props {
  points: HistoryPoint[];
}

export function CategoryChart({ points }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const n = points.length;
  const x = (i: number) => M.left + (n === 1 ? PW / 2 : (i / (n - 1)) * PW);
  const y = (v: number) => M.top + PH - (v / Y_MAX) * PH;

  const series = CATEGORY_IDS.map((cat: CategoryId) => {
    const pts: { i: number; v: number }[] = [];
    points.forEach((p, i) => {
      const v = p.byCategory[cat];
      if (v !== undefined) pts.push({ i, v });
    });
    return { cat, pts };
  }).filter((s) => s.pts.length > 0);

  // Thin the x tick labels so they never collide.
  const step = Math.max(1, Math.ceil(n / 7));
  const xTicks = points
    .map((p, i) => ({ day: p.day, i }))
    .filter(({ i }) => i % step === 0 || i === n - 1);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const raw = n === 1 ? 0 : Math.round(((px - M.left) / PW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, raw)));
  }

  const hoverPoint = hover === null ? null : points[hover];

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={(e) => {
          // On touch the pointer "leaves" the moment the finger lifts;
          // keep the tooltip up so a tap actually shows something.
          if (e.pointerType === "mouse") setHover(null);
        }}
        role="img"
        aria-label="Category scores over time"
      >
        {Y_TICKS.map((t) => (
          <g key={t}>
            <line
              x1={M.left}
              x2={W - M.right}
              y1={y(t)}
              y2={y(t)}
              className="chart-grid"
            />
            <text x={M.left - 8} y={y(t) + 4} className="chart-tick" textAnchor="end">
              {t.toLocaleString()}
            </text>
          </g>
        ))}
        {xTicks.map(({ day, i }) => (
          <text
            key={day}
            x={x(i)}
            y={H - 6}
            className="chart-tick"
            textAnchor="middle"
          >
            {dayLabel(day)}
          </text>
        ))}

        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={M.top}
            y2={M.top + PH}
            className="chart-crosshair"
          />
        )}

        {series.map(({ cat, pts }) => {
          const color = CATEGORIES[cat].color;
          const path = pts
            .map((p, k) => (k === 0 ? "M" : "L") + x(p.i) + " " + y(p.v))
            .join(" ");
          const last = pts[pts.length - 1];
          return (
            <g key={cat}>
              {pts.length > 1 && (
                <path
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {/* End marker: 8px dot with a 2px surface ring. */}
              <circle
                cx={x(last.i)}
                cy={y(last.v)}
                r={4}
                fill={color}
                stroke="#ffffff"
                strokeWidth={2}
              />
              {hover !== null &&
                pts.some((p) => p.i === hover) &&
                (() => {
                  const hp = pts.find((p) => p.i === hover)!;
                  return (
                    <circle
                      cx={x(hp.i)}
                      cy={y(hp.v)}
                      r={4}
                      fill={color}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  );
                })()}
            </g>
          );
        })}
      </svg>

      {hoverPoint && (
        <div
          className="chart-tip"
          style={{
            left: (x(hover!) / W) * 100 + "%",
            transform: x(hover!) > W * 0.6 ? "translateX(-105%)" : "translateX(8px)",
          }}
        >
          <div className="chart-tip-day">{dayLabel(hoverPoint.day)}</div>
          {CATEGORY_IDS.filter((c) => hoverPoint.byCategory[c] !== undefined).map(
            (c) => (
              <div key={c} className="chart-tip-row">
                <span className="cat-dot" style={{ background: CATEGORIES[c].color }} />
                <span>{CATEGORIES[c].label}</span>
                <strong>{hoverPoint.byCategory[c]}</strong>
              </div>
            )
          )}
        </div>
      )}

      <div className="chart-legend">
        {series.map(({ cat }) => (
          <span key={cat} className="chart-legend-item">
            <span className="cat-dot" style={{ background: CATEGORIES[cat].color }} />
            {CATEGORIES[cat].label}
          </span>
        ))}
      </div>
    </div>
  );
}
