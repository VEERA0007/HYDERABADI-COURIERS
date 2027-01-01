import { useState } from 'react';
import { ZONES } from '../data/zones.js';

const ZONE_COORDS = {
  HUB: { x: 355, y: 170, label: 'Bowenpally Hub' },
  Z1: { x: 148, y: 182 },
  Z2: { x: 268, y: 88 },
  Z3: { x: 506, y: 128 },
  Z4: { x: 228, y: 276 },
  Z5: { x: 362, y: 238 },
  Z6: { x: 562, y: 236 },
  Z7: { x: 358, y: 374 },
  Z8: { x: 508, y: 334 },
};

const LOOP_A_POINTS = ['HUB', 'Z5', 'Z4', 'Z1', 'Z2', 'HUB'];
const LOOP_B_POINTS = ['HUB', 'Z3', 'Z6', 'Z8', 'Z7', 'HUB'];

function pathFromIds(ids) {
  return ids
    .map((id, i) => {
      const p = ZONE_COORDS[id];
      return `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`;
    })
    .join(' ');
}

export function HyderabadiFleetMap({ parcels = [], selectedZone = null, onSelectZone, compact = false }) {
  const [hovered, setHovered] = useState(null);
  const activeId = hovered || selectedZone;
  const activeZone = ZONES.find((z) => z.id === activeId) || null;

  const countsByZone = {};
  for (const p of parcels) {
    if (p.deliveryZone) {
      countsByZone[p.deliveryZone] = (countsByZone[p.deliveryZone] || 0) + 1;
    }
  }

  return (
    <div className="glass-dark rounded-2xl p-5 text-white relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-white">
            Hyderabad Loop Network
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Bowenpally Hub · Loop A West (52 km) · Loop B East (51 km)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300 tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 rounded-full bg-blue-400 inline-block" />
            Loop A
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 rounded-full bg-emerald-400 inline-block" />
            Loop B
          </span>
        </div>
      </div>

      <div className={compact ? 'h-64' : 'h-80'}>
        <svg
          viewBox="0 0 700 440"
          className="w-full h-full select-none"
          role="img"
          aria-label="Hyderabad Loop A and Loop B dispatch map across 8 zones"
        >
          <defs>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EA580C" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
            </radialGradient>
            <pattern id="mapGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M 44 0 L 0 0 0 44"
                fill="none"
                stroke="rgba(148,163,184,0.09)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="700" height="440" rx="14" fill="url(#mapGrid)" />

          {/* Loop A corridor */}
          <path
            d={pathFromIds(LOOP_A_POINTS)}
            fill="rgba(59,130,246,0.06)"
            stroke="#60A5FA"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinejoin="round"
          />

          {/* Loop B corridor */}
          <path
            d={pathFromIds(LOOP_B_POINTS)}
            fill="rgba(16,185,129,0.06)"
            stroke="#34D399"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinejoin="round"
          />

          {/* Subtle EV vehicle markers along loops */}
          <g>
            <circle r="4.5" fill="#93C5FD">
              <animateMotion dur="14s" repeatCount="indefinite" path={pathFromIds(LOOP_A_POINTS)} />
            </circle>
            <circle r="4.5" fill="#6EE7B7">
              <animateMotion dur="16s" repeatCount="indefinite" path={pathFromIds(LOOP_B_POINTS)} />
            </circle>
          </g>

          {/* Zone nodes */}
          {ZONES.map((z) => {
            const pt = ZONE_COORDS[z.id];
            const count = countsByZone[z.id] || 0;
            const isSelected = activeId === z.id;
            return (
              <g
                key={z.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(z.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectZone?.(selectedZone === z.id ? null : z.id)}
              >
                {isSelected && (
                  <circle r="24" fill={z.color} fillOpacity="0.28" />
                )}
                <circle
                  r={count > 0 ? 16 : 13}
                  fill={z.color}
                  stroke="#FFFFFF"
                  strokeWidth={isSelected ? '3' : '1.75'}
                />
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="700"
                  className="font-mono"
                >
                  {z.id}
                </text>
                <text
                  y={z.id === 'Z2' || z.id === 'Z3' ? -22 : count > 0 ? 31 : 28}
                  textAnchor="middle"
                  fill="#E2E8F0"
                  fontSize="11"
                  fontWeight="600"
                >
                  {z.shortName}
                  {count > 0 ? ` (${count})` : ''}
                </text>
              </g>
            );
          })}

          {/* Bowenpally Central Hub */}
          <g transform={`translate(${ZONE_COORDS.HUB.x}, ${ZONE_COORDS.HUB.y})`}>
            <circle r="40" fill="url(#hubGlow)" />
            <rect
              x="-20"
              y="-20"
              width="40"
              height="40"
              rx="12"
              fill="#EA580C"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <text
              y="4"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="800"
              className="font-mono"
            >
              HUB
            </text>
            <text
              y="-30"
              textAnchor="middle"
              fill="#FDBA74"
              fontSize="11"
              fontWeight="600"
            >
              Bowenpally
            </text>
          </g>
        </svg>
      </div>

      <div className="mt-2 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        {activeZone ? (
          <>
            <span className="font-medium text-white">
              {activeZone.id} · {activeZone.name}
            </span>
            <span className="tabular-nums">
              Loop {activeZone.loop} · Store ETA {activeZone.arrivalTime} · Collect {activeZone.collectTime} · {activeZone.pins.length} PINs
            </span>
          </>
        ) : (
          <>
            <span>Hover or tap a zone store to inspect dispatch timings and PIN count.</span>
            <span className="tabular-nums text-slate-400">103 km combined · 2 EV-ready loops</span>
          </>
        )}
      </div>
    </div>
  );
}
