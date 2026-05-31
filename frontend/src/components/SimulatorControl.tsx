import React, { useState } from 'react';
import type { IncidentItem } from '../hooks/useWebSocket';

interface SimulatorControlProps {
  connectionStatus: string;
  addIncidentLocal: (inc: IncidentItem) => void;
}

export const SimulatorControl: React.FC<SimulatorControlProps> = ({ connectionStatus, addIncidentLocal }) => {
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; error: boolean } | null>(null);

  const triggerEvent = async (type: 'db_outage' | 'traffic_surge') => {
    setLoadingType(type);
    setStatusMsg(null);
    try {
      const response = await fetch('http://localhost:8000/api/incidents/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type })
      });

      const data = await response.json();
      if (response.ok) {
        setStatusMsg({ text: `Successfully triggered ${type === 'db_outage' ? 'DB Outage' : 'Traffic Surge'}!`, error: false });
        if (data.incident) {
          addIncidentLocal(data.incident);
        }
      } else {
        setStatusMsg({ text: data.error || 'Failed to trigger simulation.', error: true });
      }
    } catch (err) {
      console.error('[REST API] Trigger simulation failed:', err);
      setStatusMsg({ text: 'Network error connecting to Symfony API.', error: true });
    } finally {
      setLoadingType(null);
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      
      <div>
        <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>Simulated Incident Controls</h3>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Inject active outages to test dashboard telemetry</span>
      </div>

      {statusMsg && (
        <div style={{
          padding: '8px 10px',
          borderRadius: '6px',
          fontSize: '11px',
          backgroundColor: statusMsg.error ? 'rgba(244, 63, 94, 0.08)' : 'rgba(16, 185, 129, 0.08)',
          border: '1px solid ' + (statusMsg.error ? 'rgba(244, 63, 94, 0.2)' : 'rgba(16, 185, 129, 0.2)'),
          color: statusMsg.error ? 'var(--accent-rose)' : 'var(--accent-emerald)',
        }}>
          {statusMsg.text}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Outage trigger */}
        <button
          onClick={() => triggerEvent('db_outage')}
          disabled={loadingType !== null || connectionStatus !== 'connected'}
          style={{
            backgroundColor: 'rgba(244, 63, 94, 0.08)',
            border: '1px solid rgba(244, 63, 94, 0.25)',
            borderRadius: '8px',
            color: 'var(--accent-rose)',
            fontWeight: '600',
            fontSize: '12px',
            padding: '10px 14px',
            cursor: connectionStatus === 'connected' ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.2s',
            opacity: connectionStatus === 'connected' ? 1 : 0.5
          }}
          onMouseEnter={(e) => {
            if (loadingType === null && connectionStatus === 'connected') {
              e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.15)';
              e.currentTarget.style.borderColor = 'rgba(244, 63, 94, 0.4)';
              e.currentTarget.style.boxShadow = '0 0 12px rgba(244, 63, 94, 0.1)';
            }
          }}
          onMouseLeave={(e) => {
            if (loadingType === null && connectionStatus === 'connected') {
              e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(244, 63, 94, 0.25)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
        >
          {loadingType === 'db_outage' ? 'Injecting...' : '💥 Trigger DB Outage (Critical)'}
        </button>

        {/* Traffic surge trigger */}
        <button
          onClick={() => triggerEvent('traffic_surge')}
          disabled={loadingType !== null || connectionStatus !== 'connected'}
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            borderRadius: '8px',
            color: 'var(--accent-amber)',
            fontWeight: '600',
            fontSize: '12px',
            padding: '10px 14px',
            cursor: connectionStatus === 'connected' ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.2s',
            opacity: connectionStatus === 'connected' ? 1 : 0.5
          }}
          onMouseEnter={(e) => {
            if (loadingType === null && connectionStatus === 'connected') {
              e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.15)';
              e.currentTarget.style.borderColor = 'rgba(245, 158, 11, 0.4)';
              e.currentTarget.style.boxShadow = '0 0 12px rgba(245, 158, 11, 0.1)';
            }
          }}
          onMouseLeave={(e) => {
            if (loadingType === null && connectionStatus === 'connected') {
              e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(245, 158, 11, 0.25)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
        >
          {loadingType === 'traffic_surge' ? 'Injecting...' : '⚡ Simulate Traffic Surge (Warning)'}
        </button>
      </div>

      <span style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center' }}>
        Note: Injecting incidents directly modifies the active backend model telemetry in real-time.
      </span>

    </div>
  );
};
