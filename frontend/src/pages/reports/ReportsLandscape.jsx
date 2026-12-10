import { useEffect, useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Building2, Phone, Mail, Eye, Download, RotateCcw,
  Search, CheckCircle2, CalendarClock, Clock, Layers,
  Cpu, FileSpreadsheet, BookOpen, AlertCircle, PhoneCall
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'
import { Pagination } from '../../components/ui.jsx'

export default function ReportsLandscape() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialType = searchParams.get('type') || 'all'

  const [activeTab, setActiveTab] = useState(initialType)
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sectorFilter, setSectorFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)

  // Sync state if URL search param changes
  useEffect(() => {
    const t = searchParams.get('type') || 'all'
    setActiveTab(t)
  }, [searchParams])

  // Load drilldown data for active tab
  const loadData = (type) => {
    setLoading(true)
    api.reportFunnelDrilldown(type)
      .then(r => setData(r.data || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData(activeTab)
    setPage(1)
  }, [activeTab])

  // Change tab handler
  const handleTabChange = (t) => {
    setActiveTab(t)
    setSearchParams(t === 'all' ? {} : { type: t })
  }

  // Sectors list for dropdown
  const sectorOptions = useMemo(() => {
    const set = new Set()
    data.forEach(r => {
      if (r.sector && r.sector !== 'General') set.add(r.sector)
    })
    return Array.from(set).sort()
  }, [data])

  // Filtered rows based on search and sector
  const filteredRows = useMemo(() => {
    return data.filter(r => {
      // Sector filter
      if (sectorFilter !== 'all' && r.sector !== sectorFilter) return false

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase()
        const match = [
          r.contact_name,
          r.phone,
          r.organization,
          r.sector,
          r.designation,
          r.existing_software,
          r.workflow_mode,
          r.current_process,
          r.challenges,
          r.official_email,
          r.summary,
        ].some(v => (v || '').toLowerCase().includes(q))
        if (!match) return false
      }

      return true
    })
  }, [data, search, sectorFilter])

  // Paginated rows
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * limit
    return filteredRows.slice(start, start + limit)
  }, [filteredRows, page, limit])

  // Export to Excel
  const exportToExcel = () => {
    if (!filteredRows.length) return
    const exportData = filteredRows.map((r, idx) => ({
      'S.No': idx + 1,
      'Prospect Name': r.contact_name,
      'Phone': r.phone,
      'Organization': r.organization,
      'Sector': r.sector,
      'Designation': r.designation,
      'Interest Status': r.interest_status,
      'Existing Software / ERP': r.existing_software || 'None / Not Mentioned',
      'Workflow Mode': r.workflow_mode || '—',
      'Current Process / Challenges': r.current_process || r.challenges || '—',
      'Official Email': r.official_email || '—',
      'Callback Time': r.callback_time || '—',
      'Meeting Scheduled Date': r.meeting_date || '—',
      'Meeting Scheduled Time': r.meeting_time || '—',
      'Duration (Sec)': r.duration_sec,
      'Call Summary': r.summary || '—',
    }))

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, 'Prospect_Landscape')
    XLSX.writeFile(wb, `Prospect_Landscape_${activeTab}_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  // Clear filters
  const resetFilters = () => {
    setSearch('')
    setSectorFilter('all')
    setPage(1)
  }

  // Tab definitions
  const tabs = [
    { key: 'all', label: 'All Landscape Leads', icon: Layers, color: '#103778' },
    { key: 'manual', label: '100% Manual (Paper/Registers)', icon: BookOpen, color: '#b45309', bg: '#fef3c7' },
    { key: 'hybrid', label: 'Hybrid (Excel + Registers)', icon: FileSpreadsheet, color: '#0369a1', bg: '#e0f2fe' },
    { key: 'automated', label: 'Automated (Existing Software)', icon: Cpu, color: '#6d28d9', bg: '#ede9fe' },
    { key: 'meetings', label: 'Confirmed Meetings', icon: CalendarClock, color: '#15803d', bg: '#dcfce7' },
    { key: 'callback_or_mail', label: 'Call Back / Send Mail (No Time)', icon: PhoneCall, color: '#ea580c', bg: '#fff7ed' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page Header */}
      <div style={{
        background: '#ffffff',
        padding: '18px 22px',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 14,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#103778', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Building2 size={24} color="#103778" /> Prospect Operational Landscape &amp; Software Intelligence
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            Extracted operational workflows, existing software names, and lead engagement preferences across all calls
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={exportToExcel}
            disabled={filteredRows.length === 0}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #103778',
              background: '#ffffff',
              color: '#103778',
              fontSize: 13,
              fontWeight: 700,
              cursor: filteredRows.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              opacity: filteredRows.length === 0 ? 0.6 : 1,
            }}
          >
            <Download size={15} /> Download Excel
          </button>
          <Link
            to="/reports/analysis"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              background: '#103778',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            ← Back to Funnel
          </Link>
        </div>
      </div>

      {/* Category Navigation Filter Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {tabs.map(t => {
          const Icon = t.icon
          const isActive = activeTab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: isActive ? `2px solid ${t.color}` : '1px solid #e2e8f0',
                background: isActive ? (t.bg || '#f0f5ff') : '#ffffff',
                color: isActive ? t.color : '#475569',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: isActive ? `0 2px 6px ${t.color}25` : '0 1px 2px rgba(0,0,0,0.03)',
                transition: 'all 0.18s ease',
              }}
            >
              <Icon size={16} color={isActive ? t.color : '#64748b'} />
              <span>{t.label}</span>
              {isActive && (
                <span style={{
                  background: t.color,
                  color: '#ffffff',
                  fontSize: 11,
                  padding: '1px 7px',
                  borderRadius: 10,
                  marginLeft: 4,
                }}>
                  {data.length}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Filter Toolbar */}
      <div style={{
        background: '#ffffff',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search name, phone, software, organization..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </div>

          {/* Sector Select */}
          {sectorOptions.length > 0 && (
            <select
              value={sectorFilter}
              onChange={e => { setSectorFilter(e.target.value); setPage(1); }}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                background: '#ffffff',
                color: '#334155',
                outline: 'none',
              }}
            >
              <option value="all">All Sectors ({sectorOptions.length})</option>
              {sectorOptions.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}

          {(search || sectorFilter !== 'all') && (
            <button
              onClick={resetFilters}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#64748b',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>
          Showing <strong>{filteredRows.length}</strong> of {data.length} records
        </div>
      </div>

      {/* Main Data Table */}
      <div style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#103778', color: '#ffffff', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: 40 }}>#</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Prospect &amp; Contact</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Organization &amp; Sector</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Category Tag</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Existing Software / System</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Relevant Extracted Intelligence</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Interest Status</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, whiteSpace: 'nowrap' }}>Duration</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Summary Notes</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>Loading prospect landscape data...</div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>No matching records found for this criteria.</div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>Try clearing search or choosing another category tab.</div>
                  </td>
                </tr>
              ) : (
                paginatedRows.map((r, idx) => {
                  const globalIdx = (page - 1) * limit + idx + 1
                  return (
                    <tr
                      key={r.call_id || idx}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: idx % 2 === 0 ? '#ffffff' : '#fafcff',
                        transition: 'background 0.1s',
                      }}
                    >
                      {/* S.No */}
                      <td style={{ padding: '12px 14px', color: '#94a3b8', fontWeight: 600 }}>{globalIdx}</td>

                      {/* Prospect & Contact */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.contact_name}</div>
                        {r.phone && (
                          <a
                            href={`tel:${r.phone}`}
                            style={{ color: '#0369a1', fontSize: 11.5, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}
                          >
                            <Phone size={11} /> {r.phone}
                          </a>
                        )}
                        {r.designation && r.designation !== '—' && (
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>{r.designation}</div>
                        )}
                      </td>

                      {/* Organization & Sector */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{r.organization}</div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{r.sector}</div>
                      </td>

                      {/* Category Tag */}
                      <td style={{ padding: '12px 14px' }}>
                        {r.category_tag === 'automated' ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#ede9fe', color: '#6d28d9' }}>
                            <Cpu size={12} /> Automated
                          </span>
                        ) : r.category_tag === 'manual' ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#fef3c7', color: '#b45309' }}>
                            <BookOpen size={12} /> 100% Manual
                          </span>
                        ) : r.category_tag === 'hybrid' ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#e0f2fe', color: '#0369a1' }}>
                            <FileSpreadsheet size={12} /> Hybrid
                          </span>
                        ) : r.category_tag === 'meeting' ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#dcfce7', color: '#15803d' }}>
                            <CalendarClock size={12} /> Confirmed Meeting
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#fff7ed', color: '#ea580c' }}>
                            <PhoneCall size={12} /> Call Back / Mail
                          </span>
                        )}
                      </td>

                      {/* Existing Software / Tool (HIGH-VISIBILITY BADGE) */}
                      <td style={{ padding: '12px 14px' }}>
                        {r.existing_software ? (
                          <div style={{
                            display: 'inline-block',
                            background: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            borderRadius: 6,
                            padding: '4px 9px',
                            color: '#1d4ed8',
                            fontWeight: 700,
                            fontSize: 11.5,
                          }}>
                            💻 {r.existing_software}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 11.5 }}>
                            {r.category_tag === 'manual' ? '📝 Registers only' : '— Not specified'}
                          </span>
                        )}
                      </td>

                      {/* Relevant Extracted Intelligence */}
                      <td style={{ padding: '12px 14px', maxWidth: 240 }}>
                        {r.category_tag === 'meeting' && (
                          <div style={{ fontSize: 11.5, color: '#166534' }}>
                            <strong>📅 Scheduled:</strong> {r.meeting_date || 'Agreed'} {r.meeting_time ? `at ${r.meeting_time}` : ''}
                            {r.it_head_name && <div style={{ color: '#334155' }}>👤 Attendee: {r.it_head_name}</div>}
                          </div>
                        )}
                        {r.category_tag === 'callback_or_mail' && (
                          <div style={{ fontSize: 11.5, color: '#334155' }}>
                            {r.callback_time && <div>📞 <strong>Call back:</strong> {r.callback_time}</div>}
                            {r.official_email && (
                              <div style={{ color: '#0369a1', marginTop: 2 }}>
                                ✉️ <strong>Email:</strong> {r.official_email}
                              </div>
                            )}
                            {r.whatsapp_consent && <div>💬 WhatsApp: {r.whatsapp_consent}</div>}
                          </div>
                        )}
                        {(r.category_tag === 'manual' || r.category_tag === 'hybrid' || r.category_tag === 'automated') && (
                          <div style={{ fontSize: 11.5, color: '#334155' }}>
                            {r.workflow_mode && <div>Mode: <strong>{r.workflow_mode}</strong></div>}
                            {r.current_process && <div style={{ color: '#64748b', marginTop: 2 }}>{r.current_process}</div>}
                            {r.challenges && <div style={{ color: '#b45309', marginTop: 2 }}>⚠️ {r.challenges}</div>}
                          </div>
                        )}
                      </td>

                      {/* Interest Status */}
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: r.interest_status === 'interested' ? '#dcfce7' : r.interest_status === 'maybe' ? '#fef3c7' : '#f1f5f9',
                          color: r.interest_status === 'interested' ? '#15803d' : r.interest_status === 'maybe' ? '#b45309' : '#64748b',
                        }}>
                          {r.interest_status}
                        </span>
                      </td>

                      {/* Duration */}
                      <td style={{ padding: '12px 14px', color: '#475569', whiteSpace: 'nowrap' }}>
                        {r.duration_sec > 0 ? `${r.duration_sec}s` : '—'}
                      </td>

                      {/* Call Summary */}
                      <td style={{ padding: '12px 14px', maxWidth: 220 }}>
                        <div
                          title={r.summary || ''}
                          style={{
                            fontSize: 11.5,
                            color: '#64748b',
                            lineHeight: 1.4,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {r.summary || r.interest_reason || '—'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <Link
                            to={`/calls/${r.call_id}`}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              background: '#f1f5f9',
                              color: '#103778',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                            title="View Full Call Recording & Details"
                          >
                            <Eye size={14} />
                          </Link>
                          {r.official_email && (
                            <a
                              href={`mailto:${r.official_email}`}
                              style={{
                                padding: '5px 8px',
                                borderRadius: 6,
                                background: '#e0f2fe',
                                color: '#0369a1',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                              title={`Email: ${r.official_email}`}
                            >
                              <Mail size={14} />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={page}
          perPage={limit}
          totalItems={filteredRows.length}
          onPageChange={setPage}
          onPerPageChange={l => { setLimit(l); setPage(1); }}
          itemLabel="prospects"
        />
      </div>
    </div>
  )
}
