import React, { useState } from 'react';
import type { LogItem } from '../hooks/useWebSocket';

interface TerminalLogProps {
  logs: LogItem[];
}

export const TerminalLog: React.FC<TerminalLogProps> = ({ logs }) => {
  const [filterLevel, setFilterLevel] = useState<'all' | 'info' | 'warning' | 'critical'>('all');
  const [filterNode, setFilterNode] = useState<'all' | 'Web-01' | 'DB-01' | 'Cache-01'>('all');
  const [localLogs, setLocalLogs] = useState<LogItem[] | null>(null);

  // Allow clearing terminal locally
  const handleClear = () => {
    setLocalLogs([]);
  };

  const activeLogs = localLogs !== null ? localLogs : logs;

  // Filter logs
  const filtered = activeLogs.filter((log) => {
    const levelMatch = filterLevel === 'all' || log.level === filterLevel;
    const nodeMatch = filterNode === 'all' || log.node === filterNode;
    return levelMatch && nodeMatch;
  });

  // Display the last 15 logs (oldest at the top, newest at the bottom)
  const displayLogs = filtered.slice(0, 15).reverse();

  const getLevelColor = (level: string) => {
    if (level === 'critical') return 'var(--accent-rose)';
    if (level === 'warning') return 'var(--accent-amber)';
    return 'var(--accent-emerald)';
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', gridColumn: 'span 8', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      
      {/* Terminal Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Terminal colored dots */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ff5f56' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ffbd2e' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#27c93f' }}></span>
          </div>
          <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginLeft: '6px' }}>devops_logs.sh</span>
        </div>

        {/* Clear Button */}
        <button 
          onClick={handleClear}
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            cursor: 'pointer',
            textDecoration: 'underline'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          clear_logs
        </button>
      </div>

      {/* Filter Toolbar */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', paddingBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        {/* Level Filters */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>level:</span>
          {['all', 'info', 'warning', 'critical'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => {
                if (localLogs === null) setLocalLogs(logs);
                setFilterLevel(lvl as any);
              }}
              style={{
                background: filterLevel === lvl ? 'rgba(255,255,255,0.08)' : 'transparent',
                border: '1px solid ' + (filterLevel === lvl ? 'rgba(255,255,255,0.15)' : 'transparent'),
                color: filterLevel === lvl ? 'var(--text-primary)' : 'var(--text-muted)',
                borderRadius: '4px',
                fontSize: '10px',
                fontFamily: 'var(--font-mono)',
                padding: '2px 6px',
                cursor: 'pointer'
              }}
            >
              {lvl}
            </button>
          ))}
        </div>

        {/* Node Filters */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginLeft: 'auto' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>node:</span>
          {['all', 'Web-01', 'DB-01', 'Cache-01'].map((nd) => (
            <button
              key={nd}
              onClick={() => {
                if (localLogs === null) setLocalLogs(logs);
                setFilterNode(nd as any);
              }}
              style={{
                background: filterNode === nd ? 'rgba(255,255,255,0.08)' : 'transparent',
                border: '1px solid ' + (filterNode === nd ? 'rgba(255,255,255,0.15)' : 'transparent'),
                color: filterNode === nd ? 'var(--text-primary)' : 'var(--text-muted)',
                borderRadius: '4px',
                fontSize: '10px',
                fontFamily: 'var(--font-mono)',
                padding: '2px 6px',
                cursor: 'pointer'
              }}
            >
              {nd}
            </button>
          ))}
        </div>
      </div>

      {/* Terminal Viewport */}
      <div 
        className="glass-panel" 
        style={{ 
          background: 'rgba(5, 5, 8, 0.8)', 
          fontFamily: 'var(--font-mono)', 
          fontSize: '12px', 
          padding: '16px', 
          borderRadius: '10px',
          height: '240px',
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          gap: '6px',
          boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.8)',
          position: 'relative'
        }}
      >
        {/* Subtle scanline overlay effect */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
          backgroundSize: '100% 4px',
          pointerEvents: 'none',
          opacity: 0.15
        }}></div>

        {displayLogs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', alignSelf: 'center', justifySelf: 'center', margin: 'auto' }}>
            $ tail -f /var/log/syslog --waiting-for-stream
          </div>
        ) : (
          displayLogs.map((log) => (
            <div 
              key={log.id} 
              className="log-row-enter"
              style={{ 
                display: 'flex', 
                gap: '8px', 
                whiteSpace: 'nowrap', 
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: '1.4'
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>[{log.timestamp}]</span>
              <span style={{ color: 'var(--accent-violet)', fontWeight: 'bold' }}>{log.node}</span>
              <span style={{ 
                color: getLevelColor(log.level), 
                fontWeight: 'bold', 
                textTransform: 'uppercase',
                width: '64px',
                display: 'inline-block'
              }}>
                {log.level}:
              </span>
              <span style={{ color: log.level === 'critical' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
