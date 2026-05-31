import React, { useState } from 'react';
import type { IncidentItem } from '../hooks/useWebSocket';

interface IncidentPanelProps {
  incidents: IncidentItem[];
  removeIncident: (id: string) => void;
}

export const IncidentPanel: React.FC<IncidentPanelProps> = ({ incidents, removeIncident }) => {
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleResolve = async (id: string) => {
    setResolvingId(id);
    setErrorMsg(null);
    try {
      const response = await fetch(`http://localhost:8000/api/incidents/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (response.ok) {
        // Immediately remove it from UI state
        removeIncident(id);
      } else {
        const data = await response.json();
        setErrorMsg(data.error || 'Failed to resolve incident.');
      }
    } catch (err) {
      console.error('[REST API] Resolve incident error:', err);
      setErrorMsg('Network error while resolving incident.');
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '300px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>Active Incidents</h3>
        <span style={{ 
          fontSize: '11px', 
          backgroundColor: incidents.length > 0 ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          color: incidents.length > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)',
          padding: '2px 8px',
          borderRadius: '12px',
          fontWeight: '700'
        }}>
          {incidents.length} Alert{incidents.length !== 1 ? 's' : ''}
        </span>
      </div>

      {errorMsg && (
        <div style={{ padding: '8px 12px', backgroundColor: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)', borderRadius: '8px', color: 'var(--accent-rose)', fontSize: '12px' }}>
          {errorMsg}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto' }}>
        {incidents.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '12px', textAlign: 'center', padding: '20px' }}>
            <div style={{ 
              width: '48px', 
              height: '48px', 
              borderRadius: '50%', 
              backgroundColor: 'rgba(16, 185, 129, 0.08)', 
              border: '1px solid rgba(16, 185, 129, 0.2)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 0 12px rgba(16, 185, 129, 0.15)'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-emerald)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <p style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text-primary)' }}>All Systems Nominal</p>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>No active incident tickets or hardware degradation reported.</p>
            </div>
          </div>
        ) : (
          incidents.map((inc) => {
            const isCritical = inc.severity === 'critical';
            return (
              <div 
                key={inc.id} 
                className="alarm-active"
                style={{ 
                  padding: '14px', 
                  borderRadius: '12px', 
                  border: isCritical ? '1px solid rgba(244, 63, 94, 0.2)' : '1px solid rgba(245, 158, 11, 0.2)',
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ 
                      fontSize: '9px', 
                      fontWeight: '700', 
                      textTransform: 'uppercase', 
                      backgroundColor: isCritical ? 'var(--accent-rose)' : 'var(--accent-amber)',
                      color: '#0a0c10',
                      padding: '1px 5px',
                      borderRadius: '4px'
                    }}>
                      {inc.severity}
                    </span>
                    <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{inc.server}</span>
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{inc.created_at}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>{inc.title}</h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{inc.description}</p>
                </div>

                <button
                  onClick={() => handleResolve(inc.id)}
                  disabled={resolvingId === inc.id}
                  style={{
                    alignSelf: 'flex-end',
                    marginTop: '4px',
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    color: 'var(--text-primary)',
                    fontSize: '11px',
                    fontWeight: '600',
                    padding: '4px 10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (resolvingId !== inc.id) {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (resolvingId !== inc.id) {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    }
                  }}
                >
                  {resolvingId === inc.id ? (
                    <>
                      <span style={{
                        width: '8px',
                        height: '8px',
                        border: '1.5px solid var(--text-primary)',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.6s linear infinite',
                        display: 'inline-block'
                      }}></span>
                      Resolving...
                    </>
                  ) : (
                    'Resolve'
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
