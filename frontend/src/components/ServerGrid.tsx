import React from 'react';
import type { SystemMetricsData } from '../hooks/useWebSocket';

interface ServerGridProps {
  currentNode: string;
  onSelectNode: (node: string) => void;
  metrics: SystemMetricsData | null;
}

export const ServerGrid: React.FC<ServerGridProps> = ({ currentNode, onSelectNode, metrics }) => {
  const nodes = ['Web-01', 'DB-01', 'Cache-01'];

  const getStatusText = (status: 'healthy' | 'warning' | 'critical' | undefined) => {
    if (!status) return 'Offline';
    if (status === 'healthy') return 'Operational';
    if (status === 'warning') return 'High Load';
    return 'Degraded';
  };

  const getProgressColor = (val: number, status: string | undefined) => {
    if (status === 'critical' || val > 90) return 'var(--accent-rose)';
    if (status === 'warning' || val > 75) return 'var(--accent-amber)';
    return 'var(--accent-emerald)';
  };

  return (
    <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>Virtual Infrastructure</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {nodes.map((node) => {
          const currentMetrics = metrics?.[node];
          const isSelected = currentNode === node;
          const status = currentMetrics?.status || 'healthy';

          return (
            <div
              key={node}
              onClick={() => onSelectNode(node)}
              className="glass-panel glass-panel-interactive"
              style={{
                padding: '16px',
                cursor: 'pointer',
                border: isSelected 
                  ? '1px solid rgba(99, 102, 241, 0.4)' 
                  : '1px solid var(--border-glass)',
                background: isSelected 
                  ? 'rgba(99, 102, 241, 0.05)' 
                  : 'var(--bg-secondary)',
                boxShadow: isSelected 
                  ? '0 0 16px rgba(99, 102, 241, 0.15)' 
                  : 'var(--shadow-glow-glass)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className={`status-dot ${status}`}></span>
                  <span style={{ fontWeight: '600', fontSize: '15px', color: 'var(--text-primary)' }}>{node}</span>
                </div>
                <span style={{ 
                  fontSize: '11px', 
                  fontWeight: '600',
                  color: status === 'healthy' 
                    ? 'var(--accent-emerald)' 
                    : (status === 'warning' ? 'var(--accent-amber)' : 'var(--accent-rose)'),
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  {getStatusText(currentMetrics?.status)}
                </span>
              </div>

              {/* Progress telemetries */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* CPU Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    <span>CPU Usage</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{currentMetrics?.cpu ? `${currentMetrics.cpu.toFixed(1)}%` : '--'}</span>
                  </div>
                  <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{
                      width: currentMetrics?.cpu ? `${currentMetrics.cpu}%` : '0%',
                      height: '100%',
                      backgroundColor: getProgressColor(currentMetrics?.cpu || 0, status),
                      boxShadow: currentMetrics?.cpu && currentMetrics.cpu > 70 
                        ? `0 0 8px ${getProgressColor(currentMetrics.cpu, status)}` 
                        : 'none',
                      transition: 'width 0.8s ease-in-out, background-color 0.3s'
                    }}></div>
                  </div>
                </div>

                {/* RAM Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    <span>RAM Saturation</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{currentMetrics?.ram ? `${currentMetrics.ram.toFixed(1)}%` : '--'}</span>
                  </div>
                  <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{
                      width: currentMetrics?.ram ? `${currentMetrics.ram}%` : '0%',
                      height: '100%',
                      backgroundColor: getProgressColor(currentMetrics?.ram || 0, status),
                      boxShadow: currentMetrics?.ram && currentMetrics.ram > 75 
                        ? `0 0 8px ${getProgressColor(currentMetrics.ram, status)}` 
                        : 'none',
                      transition: 'width 0.8s ease-in-out, background-color 0.3s'
                    }}></div>
                  </div>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
};
