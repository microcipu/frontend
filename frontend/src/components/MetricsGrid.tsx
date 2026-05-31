import React from 'react';
import type { SystemMetricsData } from '../hooks/useWebSocket';

interface MetricsGridProps {
  currentNode: string;
  metrics: SystemMetricsData | null;
  history: { timestamp: string; data: SystemMetricsData }[];
}

export const MetricsGrid: React.FC<MetricsGridProps> = ({ currentNode, metrics, history }) => {
  const currentMetrics = metrics?.[currentNode];

  const getHistoryForMetric = (metricName: 'cpu' | 'ram' | 'disk' | 'network'): number[] => {
    return history
      .map((h) => h.data[currentNode]?.[metricName])
      .filter((v) => v !== undefined) as number[];
  };

  // Renders a lightweight, high-performance custom SVG sparkline
  const renderSparkline = (values: number[], color: string, isNetwork = false) => {
    if (values.length < 2) return null;
    
    const width = 120;
    const height = 36;
    const padding = 2;
    
    // Scale values
    const maxVal = isNetwork ? Math.max(...values, 100) : 100;
    const minVal = 0;
    const valRange = maxVal - minVal || 1;

    const points = values.map((val, i) => {
      const x = (i / (values.length - 1)) * (width - padding * 2) + padding;
      const y = height - ((val - minVal) / valRange) * (height - padding * 2) - padding;
      return `${x},${y}`;
    });

    const pathData = `M ${points.join(' L ')}`;
    const areaData = `${pathData} L ${width - padding},${height} L ${padding},${height} Z`;

    return (
      <svg width={width} height={height} className="sparkline" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d={areaData}
          fill={`url(#grad-${color})`}
          stroke="none"
        />
        <path
          d={pathData}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0px 2px 4px ${color}40)` }}
        />
      </svg>
    );
  };

  const formatMetricValue = (value: number | undefined, type: 'percent' | 'gb' | 'mbps') => {
    if (value === undefined) return '--';
    if (type === 'percent') return `${value.toFixed(1)}%`;
    if (type === 'gb') return `${value.toFixed(1)} GB`;
    return `${value.toFixed(0)} Mbps`;
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', gridColumn: 'span 12' }}>
      
      {/* CPU Card */}
      <div className="glass-panel glass-panel-interactive" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>CPU Load</span>
          <span className={`status-dot ${currentMetrics?.status || 'healthy'}`}></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '4px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: '700', letterSpacing: '-0.02em', color: currentMetrics && currentMetrics.cpu > 80 ? 'var(--accent-rose)' : 'var(--text-primary)' }}>
            {formatMetricValue(currentMetrics?.cpu, 'percent')}
          </h2>
          <div>
            {renderSparkline(getHistoryForMetric('cpu'), currentMetrics && currentMetrics.cpu > 80 ? 'var(--accent-rose)' : 'var(--accent-emerald)')}
          </div>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Core usage history (30s)</span>
      </div>

      {/* RAM Card */}
      <div className="glass-panel glass-panel-interactive" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>RAM Usage</span>
          <span className={`status-dot ${currentMetrics && currentMetrics.ram > 85 ? 'warning' : 'healthy'}`}></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '4px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: '700', letterSpacing: '-0.02em', color: currentMetrics && currentMetrics.ram > 85 ? 'var(--accent-amber)' : 'var(--text-primary)' }}>
            {formatMetricValue(currentMetrics?.ram, 'percent')}
          </h2>
          <div>
            {renderSparkline(getHistoryForMetric('ram'), currentMetrics && currentMetrics.ram > 85 ? 'var(--accent-amber)' : 'var(--accent-cyan)')}
          </div>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Memory saturation level</span>
      </div>

      {/* Network Card */}
      <div className="glass-panel glass-panel-interactive" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>Network I/O</span>
          <span style={{ width: '6px', height: '6px', backgroundColor: 'var(--accent-violet)', borderRadius: '50%' }}></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '4px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            {formatMetricValue(currentMetrics?.network, 'mbps')}
          </h2>
          <div>
            {renderSparkline(getHistoryForMetric('network'), 'var(--accent-violet)', true)}
          </div>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Throughput load stream</span>
      </div>

      {/* Disk Storage Card */}
      <div className="glass-panel glass-panel-interactive" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>Disk Space</span>
          <span style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-muted)', borderRadius: '50%' }}></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '4px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            {formatMetricValue(currentMetrics?.disk, 'percent')}
          </h2>
          <div>
            {renderSparkline(getHistoryForMetric('disk'), 'var(--text-muted)')}
          </div>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total storage write footprint</span>
      </div>

    </div>
  );
};
