import { useEffect, useState } from 'react'
import {
  ShieldAlert, ShieldCheck, AlertTriangle, PhoneCall, RotateCcw,
  Download, Clock, CheckCircle2, XCircle, PhoneMissed, Activity, Info
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'

export default function ReportsNumberHealth() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadHealth = () => {
    setLoading(true)
    api.reportTelephonyHealth()
      .then(r => setData(r))
      .catch(() => { })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadHealth()
  }, [])

  const summary = data?.summary || {}
  const heatmap = data?.dropoff_heatmap || []
  const statusBreakdown = data?.status_breakdown || {}

  const isCritical = summary.risk_level === 'CRITICAL_SPAM_RISK'
  const isCaution = summary.risk_level === 'CAUTION_WARNING'

  // Export Telephony Data to Excel
  const exportHealthReport = () => {
    if (!data) return
    const wb = XLSX.utils.book_new()

    // Sheet 1: Health Summary
    const summaryRows = [
      { Metric: 'Total Calls Logged', Value: summary.total_calls },
      { Metric: 'Recent 100 Answer Rate (%)', Value: `${summary.recent_100_connect}%` },
      { Metric: 'Recent 100 Busy/Failed Rate (%)', Value: `${summary.recent_100_busy}%` },
      { Metric: 'Recent 100 Instant Hangup Rate (%)', Value: `${summary.recent_100_hangup}%` },
      { Metric: 'Overall Health Score (0-100)', Value: summary.risk_score },
      { Metric: 'Risk Status', Value: summary.risk_level },
      { Metric: 'Alert Message', Value: summary.alert_message },
      { Metric: 'Recommendation', Value: summary.recommendation },
    ]
    const ws1 = XLSX.utils.json_to_sheet(summaryRows)
    XLSX.utils.book_append_sheet(wb, ws1, 'Health_Summary')

    // Sheet 2: Drop-off Heatmap
    const heatmapRows = heatmap.map(h => ({
      'Duration Range': h.range,
      'Stage / Conversational Meaning': h.stage_label,
      'Hindi Description': h.hindi_meaning,
      'Total Calls Dropped': h.count,
    }))
    const ws2 = XLSX.utils.json_to_sheet(heatmapRows)
    XLSX.utils.book_append_sheet(wb, ws2, 'Dropoff_Heatmap')

    XLSX.writeFile(wb, `Telephony_Health_Spam_Report_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        background: '#ffffff',
        padding: '16px 20px',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
      }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#103778', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={22} color="#103778" /> Number Health &amp; Spam / Fraud Risk Monitor
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            Real-time detection for carrier spam flagging, Truecaller fraud alerts, and call drop-off analysis
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={loadHealth}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} /> Refresh
          </button>

          <button
            type="button"
            onClick={exportHealthReport}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: '#103778',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(16,55,120,0.15)',
            }}
          >
            <Download size={14} /> Download Excel
          </button>
        </div>
      </div>

      {/* Main Alert Banner */}
      <div style={{
        background: summary.risk_bg || '#f0fdf4',
        border: `2px solid ${summary.risk_color || '#16a34a'}`,
        borderRadius: 14,
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 18,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      }}>
        <div style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        }}>
          {isCritical ? (
            <ShieldAlert size={28} color="#dc2626" />
          ) : isCaution ? (
            <AlertTriangle size={28} color="#d97706" />
          ) : (
            <ShieldCheck size={28} color="#16a34a" />
          )}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{
              fontSize: 13,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              padding: '4px 10px',
              borderRadius: 6,
              background: '#ffffff',
              color: summary.risk_color || '#16a34a',
            }}>
              STATUS: {summary.risk_level?.replace(/_/g, ' ') || 'HEALTHY'}
            </span>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
              Telephony Health Score: <strong style={{ color: summary.risk_color || '#16a34a', fontSize: 16 }}>{summary.risk_score || 95} / 100</strong>
            </span>
          </div>

          <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '10px 0 6px 0', lineHeight: 1.4 }}>
            {summary.alert_message || 'Calling number health is optimal. No carrier spam filtering detected.'}
          </div>

          <div style={{ fontSize: 13, color: '#334155', fontWeight: 600, background: '#ffffffcc', padding: '8px 12px', borderRadius: 8, display: 'inline-block' }}>
            <strong>Actionable Recommendation:</strong> {summary.recommendation || 'Safe to continue calling.'}
          </div>
        </div>
      </div>

      {/* 4 Quick Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Recent 100 Answer Rate</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: summary.recent_100_connect >= 25 ? '#16a34a' : '#ef4444', marginTop: 4 }}>
            {summary.recent_100_connect ?? 0}%
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Rolling pickup velocity</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Recent 100 Busy / Failed Rate</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: summary.recent_100_busy >= 40 ? '#ef4444' : '#334155', marginTop: 4 }}>
            {summary.recent_100_busy ?? 0}%
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>High values indicate carrier blocks</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Instant Hangup Rate (&lt;5s)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: summary.recent_100_hangup >= 25 ? '#ef4444' : '#334155', marginTop: 4 }}>
            {summary.recent_100_hangup ?? 0}%
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Truecaller auto-reject or silence</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Total Monitored Calls</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#103778', marginTop: 4 }}>
            {summary.total_calls ?? 0}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Across all active campaigns</div>
        </div>
      </div>

      {/* Drop-off Heatmap Section */}
      <div style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: '#103778', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color="#103778" /> Call Drop-off Seconds Heatmap (कॉल कटने का समय विश्लेषण)
          </h2>
          <p style={{ fontSize: 12.5, color: '#64748b', margin: '4px 0 0 0' }}>
            Pinpoint exactly which second prospects hang up to distinguish between Truecaller blocks, script issues, or normal exits
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {heatmap.map((h, idx) => {
            const totalHeat = heatmap.reduce((acc, curr) => acc + curr.count, 0)
            const pct = totalHeat > 0 ? Math.round((h.count * 100) / totalHeat) : 0

            return (
              <div key={idx} style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 16px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <span style={{
                      display: 'inline-block',
                      width: 90,
                      fontWeight: 800,
                      color: h.color,
                      fontSize: 13,
                    }}>
                      ⏱ {h.range}
                    </span>
                    <strong style={{ color: '#0f172a', fontSize: 13 }}>{h.stage_label}</strong>
                    <span style={{ color: '#64748b', fontSize: 12, marginLeft: 8 }}>— {h.hindi_meaning}</span>
                  </div>

                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 14 }}>
                    {h.count} calls <span style={{ color: '#64748b', fontSize: 12, fontWeight: 500 }}>({pct}%)</span>
                  </div>
                </div>

                <div style={{
                  width: '100%',
                  height: 8,
                  borderRadius: 4,
                  background: '#e2e8f0',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    width: `${Math.min(100, Math.max(pct, 2))}%`,
                    height: '100%',
                    background: h.color,
                    borderRadius: 4,
                  }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Telecom Disconnect Status Distribution */}
      <div style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#103778', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <PhoneCall size={18} color="#103778" /> Telecom Operator Disconnect Status Breakdown
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div style={{ padding: '12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Completed (&gt;10s)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#15803d', marginTop: 4 }}>{statusBreakdown['completed'] || 0}</div>
          </div>

          <div style={{ padding: '12px', borderRadius: 8, background: '#fff7ed', border: '1px solid #fed7aa' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>Busy / Rejected</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#c2410c', marginTop: 4 }}>{statusBreakdown['busy'] || 0}</div>
          </div>

          <div style={{ padding: '12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>No Answer / Ringing</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#475569', marginTop: 4 }}>{statusBreakdown['no_answer'] || 0}</div>
          </div>

          <div style={{ padding: '12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Failed / Network Error</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#b91c1c', marginTop: 4 }}>{statusBreakdown['failed'] || 0}</div>
          </div>
        </div>

      </div>
    </div>
  )
}
