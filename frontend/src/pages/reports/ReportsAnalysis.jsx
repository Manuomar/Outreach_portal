import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp, PhoneCall, CheckCircle2, CalendarClock, Clock, Sparkles,
  Download, RotateCcw, Building2, BarChart3, Filter, ChevronRight
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'
import { Pagination } from '../../components/ui.jsx'

const MCard = ({ icon: Icon, iconColor, iconBg, value, label, sub }) => (
  <div style={{
    flex: '1 1 160px',
    minWidth: 140,
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: '14px 18px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 42,
        height: 42,
        borderRadius: 10,
        background: iconBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={20} color={iconColor} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', marginTop: 3 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500, marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  </div>
)

export default function ReportsAnalysis() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(0) // 0 = all time
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const loadData = () => {
    setLoading(true)
    api.reportFunnel({ days })
      .then(r => setData(r))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [days])

  const kpis = data?.kpis || {}
  const funnelStages = data?.funnel_stages || []
  const sectorBreakdown = data?.sector_breakdown || []
  const hourly = data?.hourly_distribution || []
  const workflowBreakdown = data?.workflow_breakdown || { manual: 0, hybrid: 0, automated: 0 }
  const outcomeBreakdown = data?.outcome_breakdown || {
    callback_or_mail: data?.channel_breakdown?.email || 0,
    meetings: data?.channel_breakdown?.whatsapp || data?.kpis?.meetings_scheduled || 0,
  }

  // Filter sector table
  const filteredSectors = useMemo(() => {
    if (!search.trim()) return sectorBreakdown
    const q = search.toLowerCase()
    return sectorBreakdown.filter(s => s.sector_name.toLowerCase().includes(q))
  }, [sectorBreakdown, search])

  const paginatedSectors = useMemo(() => {
    const start = (page - 1) * limit
    return filteredSectors.slice(start, start + limit)
  }, [filteredSectors, page, limit])

  // Export Sector Breakdown to Excel
  const exportSectors = () => {
    if (!filteredSectors.length) return
    const exportRows = filteredSectors.map((s, idx) => ({
      'S.No': idx + 1,
      'Sector / Department': s.sector_name,
      'Total Dialed': s.total_calls,
      'Connected Calls': s.connected_calls,
      'Connect Rate (%)': `${s.connect_rate}%`,
      'Interested Leads': s.interested_count,
      'Meetings Booked': s.meetings_count,
      'Conversion Rate (%)': `${s.conversion_rate}%`,
      'Avg Duration (Sec)': s.avg_duration,
    }))

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportRows)
    XLSX.utils.book_append_sheet(wb, ws, 'Sector_Performance')
    XLSX.writeFile(wb, `Sector_Conversion_Report_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header & Filter Controls */}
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
            <TrendingUp size={22} color="#103778" /> Conversion &amp; Funnel Analysis
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            Overall connect rate, 5-stage conversion funnel, sector-wise comparison, and peak hours
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            value={days}
            onChange={e => setDays(Number(e.target.value))}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              fontWeight: 600,
              color: '#334155',
              background: '#f8fafc',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value={0}>All Time History</option>
            <option value={7}>Last 7 Days</option>
            <option value={15}>Last 15 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={loadData}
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
            onClick={exportSectors}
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

      {/* KPI Cards */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <MCard
          icon={PhoneCall}
          iconColor="#103778"
          iconBg="#e0f2fe"
          value={kpis.total_dialed ?? '—'}
          label="Total Calls Dialed"
          sub="All outbound dialings"
        />
        <MCard
          icon={CheckCircle2}
          iconColor="#16a34a"
          iconBg="#dcfce7"
          value={`${kpis.connect_rate ?? 0}%`}
          label="Connection Rate"
          sub={`${kpis.connected ?? 0} calls answered`}
        />
        <MCard
          icon={Sparkles}
          iconColor="#d97706"
          iconBg="#fef3c7"
          value={kpis.interested ?? '—'}
          label="Interested Leads"
          sub={`${kpis.interested_rate ?? 0}% of connected`}
        />
        <MCard
          icon={CalendarClock}
          iconColor="#059669"
          iconBg="#ecfdf5"
          value={kpis.meetings_scheduled ?? '—'}
          label="Meetings Scheduled"
          sub="Confirmed date & time"
        />
        <MCard
          icon={Clock}
          iconColor="#6366f1"
          iconBg="#eef2ff"
          value={`${kpis.avg_duration_interested ?? 0}s`}
          label="Avg Interested Duration"
          sub={`Overall avg: ${kpis.avg_duration_all ?? 0}s`}
        />
      </div>

      {/* Two Columns: 5-Stage Funnel & Peak Hours */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        {/* Funnel Card */}
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          padding: '18px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="#103778" /> 5-Stage Conversation Funnel
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {funnelStages.map((stage, idx) => {
              const bgColors = ['#103778', '#2563eb', '#0284c7', '#0d9488', '#16a34a']
              const color = bgColors[idx % bgColors.length]
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
                    <span style={{ color: '#334155' }}>{stage.stage}</span>
                    <span style={{ color: '#0f172a', fontWeight: 800 }}>
                      {stage.count} <span style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>({stage.pct}%)</span>
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: 10,
                    borderRadius: 6,
                    background: '#f1f5f9',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${Math.min(100, Math.max(stage.pct, 4))}%`,
                      height: '100%',
                      background: color,
                      borderRadius: 6,
                      transition: 'width 0.4s ease',
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Hourly Heatmap Card */}
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          padding: '18px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color="#103778" /> Best Time to Call (Hourly Connection Rate)
          </h2>
          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 14, lineHeight: 1.5 }}>
            Each row: <strong>Connected / Total Dialed (Connection Rate%)</strong> at that hour.&nbsp;
            <span style={{ color: '#16a34a', fontWeight: 700 }}>■ Green</span> = &gt;30%&nbsp;
            <span style={{ color: '#f59e0b', fontWeight: 700 }}>■ Amber</span> = 15–30%&nbsp;
            <span style={{ color: '#ef4444', fontWeight: 700 }}>■ Red</span> = &lt;15%
          </div>

          {hourly.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8', fontSize: 13 }}>
              No hourly calling data recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {hourly.map((h, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12.5 }}>
                  <div style={{ width: 65, fontWeight: 700, color: '#334155' }}>{h.display_hour}</div>
                  <div style={{ flex: 1, background: '#f1f5f9', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, Math.max(h.connect_rate, 5))}%`,
                      height: '100%',
                      background: h.connect_rate >= 30 ? '#16a34a' : (h.connect_rate >= 15 ? '#f59e0b' : '#ef4444'),
                      borderRadius: 4,
                    }} />
                  </div>
                  <div style={{ width: 100, textAlign: 'right', fontWeight: 600, color: '#475569' }}>
                    {h.connected_calls}/{h.total_calls} <span style={{ fontWeight: 800, color: '#0f172a' }}>({h.connect_rate}%)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Prospect Workflow Landscape & Outcome Preferences */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        {/* Workflow Mode Distribution */}
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          padding: '18px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="#103778" /> Prospect Operational Landscape (Workflow Mode)
          </h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div
              onClick={() => navigate('/reports/landscape?type=manual')}
              style={{ flex: '1 1 90px', background: '#fef3c7', padding: '12px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', border: '2px solid transparent', transition: 'border-color 0.2s, transform 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#b45309'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.transform = 'translateY(0)' }}
              title="Click to view full page of leads using manual registers/paper"
            >
              <div style={{ fontSize: 20, fontWeight: 800, color: '#b45309' }}>{workflowBreakdown.manual || 0}</div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#78350f', marginTop: 2 }}>100% Manual</div>
              <div style={{ fontSize: 10, color: '#92400e', marginTop: 1 }}>Registers / Paper</div>
              <div style={{ fontSize: 9.5, color: '#b45309', marginTop: 4, fontWeight: 600 }}>👆 Open full page</div>
            </div>
            <div
              onClick={() => navigate('/reports/landscape?type=hybrid')}
              style={{ flex: '1 1 90px', background: '#e0f2fe', padding: '12px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', border: '2px solid transparent', transition: 'border-color 0.2s, transform 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#0369a1'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.transform = 'translateY(0)' }}
              title="Click to view full page of leads using hybrid (Excel + registers)"
            >
              <div style={{ fontSize: 20, fontWeight: 800, color: '#0369a1' }}>{workflowBreakdown.hybrid || 0}</div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#075985', marginTop: 2 }}>Hybrid / Partial</div>
              <div style={{ fontSize: 10, color: '#0284c7', marginTop: 1 }}>Spreadsheets + Registers</div>
              <div style={{ fontSize: 9.5, color: '#0369a1', marginTop: 4, fontWeight: 600 }}>👆 Open full page</div>
            </div>
            <div
              onClick={() => navigate('/reports/landscape?type=automated')}
              style={{ flex: '1 1 90px', background: '#ede9fe', padding: '12px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', border: '2px solid transparent', transition: 'border-color 0.2s, transform 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#6d28d9'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.transform = 'translateY(0)' }}
              title="Click to view full page of leads using existing software / ERP"
            >
              <div style={{ fontSize: 20, fontWeight: 800, color: '#6d28d9' }}>{workflowBreakdown.automated || 0}</div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#5b21b6', marginTop: 2 }}>Automated</div>
              <div style={{ fontSize: 10, color: '#7c3aed', marginTop: 1 }}>Existing Software / ERP</div>
              <div style={{ fontSize: 9.5, color: '#6d28d9', marginTop: 4, fontWeight: 600 }}>👆 Open full page</div>
            </div>
          </div>
        </div>

        {/* Outreach Outcome & Meeting Preferences */}
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          padding: '18px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarClock size={18} color="#103778" /> Outreach Outcome &amp; Meeting Preferences
          </h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div
              onClick={() => navigate('/reports/landscape?type=callback_or_mail')}
              style={{ flex: '1 1 120px', background: '#fff7ed', border: '1px solid #fed7aa', padding: '12px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', outline: '2px solid transparent', transition: 'outline-color 0.2s, transform 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.outlineColor = '#ea580c'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.outlineColor = 'transparent'; e.currentTarget.style.transform = 'translateY(0)' }}
              title="Click to view prospects who asked for callback or email proposal (no fixed meeting time)"
            >
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ea580c' }}>{outcomeBreakdown.callback_or_mail || 0}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#c2410c', marginTop: 2 }}>Call Back / Send Mail</div>
              <div style={{ fontSize: 10, color: '#9a3412', marginTop: 1 }}>Follow-up requested (no fixed time)</div>
              <div style={{ fontSize: 9.5, color: '#ea580c', marginTop: 4, fontWeight: 600 }}>👆 Open full page</div>
            </div>
            <div
              onClick={() => navigate('/reports/landscape?type=meetings')}
              style={{ flex: '1 1 120px', background: '#dcfce7', border: '1px solid #bbf7d0', padding: '12px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', outline: '2px solid transparent', transition: 'outline-color 0.2s, transform 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.outlineColor = '#16a34a'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.outlineColor = 'transparent'; e.currentTarget.style.transform = 'translateY(0)' }}
              title="Click to view prospects with confirmed demo/meeting scheduled"
            >
              <div style={{ fontSize: 20, fontWeight: 800, color: '#15803d' }}>{outcomeBreakdown.meetings || 0}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#166534', marginTop: 2 }}>Confirmed Meetings</div>
              <div style={{ fontSize: 10, color: '#15803d', marginTop: 1 }}>Scheduled with date &amp; time</div>
              <div style={{ fontSize: 9.5, color: '#16a34a', marginTop: 4, fontWeight: 600 }}>👆 Open full page</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sector-wise Conversion Table */}
      <div style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: '#103778', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={18} color="#103778" /> Sector &amp; Department Performance Breakdown
            </h2>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              Detailed conversion and interest rates across all targeted departments
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="text"
              placeholder="Search sector..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                width: 200,
              }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Sector / Department</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Total Dialed</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Connected</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Connect Rate</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Interested</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Meetings Booked</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Conversion Rate</th>
                <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569' }}>Avg Duration</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSectors.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>
                    No sectors matching search filter.
                  </td>
                </tr>
              ) : (
                paginatedSectors.map((s, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{s.sector_name}</td>
                    <td style={{ padding: '12px 16px', color: '#334155' }}>{s.total_calls}</td>
                    <td style={{ padding: '12px 16px', color: '#334155' }}>{s.connected_calls}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0369a1' }}>{s.connect_rate}%</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#b45309' }}>{s.interested_count}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#15803d' }}>{s.meetings_count}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        background: s.conversion_rate >= 20 ? '#dcfce7' : (s.conversion_rate >= 10 ? '#fef3c7' : '#f1f5f9'),
                        color: s.conversion_rate >= 20 ? '#15803d' : (s.conversion_rate >= 10 ? '#b45309' : '#64748b'),
                      }}>
                        {s.conversion_rate}%
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{s.avg_duration}s</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination component matching existing UI */}
        <Pagination
          currentPage={page}
          perPage={limit}
          totalItems={filteredSectors.length}
          onPageChange={setPage}
          onPerPageChange={l => { setLimit(l); setPage(1); }}
          itemLabel="sectors"
        />
      </div>
    </div>
  )
}
