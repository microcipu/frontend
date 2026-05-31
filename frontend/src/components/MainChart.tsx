import React, { useState } from 'react';
import type { SystemMetricsData } from '../hooks/useWebSocket';

interface MainChartProps {
  currentNode: string;
  history: { timestamp: string; data: SystemMetricsData }[];
}

export const MainChart: React.FC<MainChartProps> = ({ currentNode, history }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 800;
  const height = 280;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Filter history to current server's values
  const activeHistory = history.map((item) => ({
    time: item.timestamp,
    cpu: item.data[currentNode]?.cpu ?? 0,
    ram: item.data[currentNode]?.ram ?? 0,
  }));

  // If no history yet, draw placeholders
  const displayHistory = activeHistory.length > 0 
    ? activeHistory 
    : Array.from({ length: 15 }, (_, i) => ({ time: '--', cpu: 0, ram: 0 }));

  const maxPoints = displayHistory.length;

  // Coordinates calculation helper
  const getCoordinates = (index: number, val: number) => {
    const x = paddingLeft + (index / (maxPoints - 1 || 1)) * chartWidth;
    const y = paddingTop + chartHeight - (val / 100) * chartHeight;
    return { x, y };
  };

  // Generate path data strings
  const cpuPoints = displayHistory.map((d, i) => getCoordinates(i, d.cpu));
  const ramPoints = displayHistory.map((d, i) => getCoordinates(i, d.ram));

  const cpuPath = cpuPoints.length > 1 ? `M ${cpuPoints.map(p => `${p.x},${p.y}`).join(' L ')}` : '';
  const cpuArea = cpuPoints.length > 1 ? `${cpuPath} L ${cpuPoints[cpuPoints.length - 1].x},${paddingTop + chartHeight} L ${cpuPoints[0].x},${paddingTop + chartHeight} Z` : '';

  const ramPath = ramPoints.length > 1 ? `M ${ramPoints.map(p => `${p.x},${p.y}`).join(' L ')}` : '';
  const ramArea = ramPoints.length > 1 ? `${ramPath} L ${ramPoints[ramPoints.length - 1].x},${paddingTop + chartHeight} L ${ramPoints[0].x},${paddingTop + chartHeight} Z` : '';

  // Grid lines
  const gridLevels = [0, 25, 50, 75, 100];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    const svgRect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - svgRect.left;
    const relativeX = (clientX / svgRect.width) * width;
    
    // Find closest data index based on X coordinate
    if (relativeX >= paddingLeft && relativeX <= width - paddingRight) {
      const percentage = (relativeX - paddingLeft) / chartWidth;
      const index = Math.round(percentage * (maxPoints - 1));
      if (index >= 0 && index < maxPoints) {
        setHoverIndex(index);
      }
    } else {
      setHoverIndex(null);
    }
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  const hoverData = hoverIndex !== null ? displayHistory[hoverIndex] : null;
  const hoverCpuPos = hoverIndex !== null ? cpuPoints[hoverIndex] : null;
  const hoverRamPos = hoverIndex !== null ? ramPoints[hoverIndex] : null;

  return (
    <div className="glass-panel" style={{ padding: '24px', gridColumn: 'span 8', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)' }}>System Load Telemetry</h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Real-time CPU and Memory performance on {currentNode}</span>
        </div>
        <div style={{ display: 'flex', gap: '16px', fontSize: '12px', fontWeight: '500' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--accent-emerald)', display: 'inline-block' }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>CPU Core</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--accent-cyan)', display: 'inline-block' }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>RAM Saturation</span>
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%' }}>
        <svg 
          viewBox={`0 0 ${width} ${height}`} 
          width="100%" 
          height="100%" 
          style={{ overflow: 'visible', cursor: 'crosshair' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <defs>
            <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-emerald)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--accent-emerald)" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.15" />
              <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {gridLevels.map((lvl) => {
            const y = paddingTop + chartHeight - (lvl / 100) * chartHeight;
            return (
              <g key={lvl}>
                <line 
                  x1={paddingLeft} 
                  y1={y} 
                  x2={width - paddingRight} 
                  y2={y} 
                  stroke="rgba(255,255,255,0.04)" 
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text 
                  x={paddingLeft - 8} 
                  y={y + 4} 
                  fill="var(--text-muted)" 
                  fontSize="10" 
                  fontFamily="var(--font-mono)" 
                  textAnchor="end"
                >
                  {lvl}%
                </text>
              </g>
            );
          })}

          {/* CPU Area Fill & Line */}
          {cpuArea && <path d={cpuArea} fill="url(#cpuGrad)" />}
          {cpuPath && (
            <path 
              d={cpuPath} 
              fill="none" 
              stroke="var(--accent-emerald)" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />
          )}

          {/* RAM Area Fill & Line */}
          {ramArea && <path d={ramArea} fill="url(#ramGrad)" />}
          {ramPath && (
            <path 
              d={ramPath} 
              fill="none" 
              stroke="var(--accent-cyan)" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />
          )}

          {/* Hover Line and Intersects */}
          {hoverIndex !== null && hoverData && hoverCpuPos && hoverRamPos && (
            <g>
              {/* Vertical dotted cursor indicator */}
              <line 
                x1={hoverCpuPos.x} 
                y1={paddingTop} 
                x2={hoverCpuPos.x} 
                y2={paddingTop + chartHeight} 
                stroke="rgba(255,255,255,0.15)" 
                strokeWidth="1" 
                strokeDasharray="2 2"
              />

              {/* CPU Intersect point */}
              <circle cx={hoverCpuPos.x} cy={hoverCpuPos.y} r="5" fill="var(--accent-emerald)" stroke="#0a0c10" strokeWidth="1.5" />
              {/* RAM Intersect point */}
              <circle cx={hoverRamPos.x} cy={hoverRamPos.y} r="5" fill="var(--accent-cyan)" stroke="#0a0c10" strokeWidth="1.5" />

              {/* Interactive Tooltip Card in SVG */}
              <foreignObject 
                x={hoverCpuPos.x + 15 > width - 130 ? hoverCpuPos.x - 135 : hoverCpuPos.x + 12} 
                y={paddingTop + 10} 
                width="120" 
                height="80"
              >
                <div style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  padding: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                  fontSize: '11px',
                  fontFamily: 'var(--font-sans)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}>
                  <div style={{ fontWeight: '600', color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '3px', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                    {hoverData.time}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>CPU:</span>
                    <span style={{ color: 'var(--accent-emerald)', fontWeight: 'bold' }}>{hoverData.cpu.toFixed(1)}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>RAM:</span>
                    <span style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{hoverData.ram.toFixed(1)}%</span>
                  </div>
                </div>
              </foreignObject>
            </g>
          )}

          {/* X Axis Timeline Labels (displays every 5th element) */}
          {displayHistory.map((d, i) => {
            if (i % 6 !== 0 && i !== maxPoints - 1) return null;
            const { x } = getCoordinates(i, 0);
            return (
              <text 
                key={i} 
                x={x} 
                y={height - 10} 
                fill="var(--text-muted)" 
                fontSize="9" 
                fontFamily="var(--font-mono)" 
                textAnchor="middle"
              >
                {d.time}
              </text>
            );
          })}
        </svg>
      </div>

    </div>
  );
};
