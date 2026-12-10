import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock, Phone, MessageSquare, Mail, Search, RotateCcw,
  Download, Eye, CheckCircle2, AlertCircle, Clock, Volume2, User, Building2
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'
import { Pagination } from '../../components/ui.jsx'

export default function ReportsActionQueue() {
  const [data, setData] = useState([])
  const [counts, setCounts] = useState({ total: 0, hot: 0, proposals: 0, callbacks: 0 })
  const [pagination, setPagination] = useState({ current_page: 1, per_page: 15, total_items: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)

  // Filters
  const [tab, setTab] = useState('all') // 'all' | 'meetings' | 'proposals' | 'callbacks'
  const [search, setSearch] = useState('')
  const [sector, setSector] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)

  const loadQueue = () => {
    setLoading(true)
    api.reportActionQueue({
      tab,
      search,
      sector,
      page,
      limit,
    })
      .then(r => {
        setData(r.data || [])
        setCounts(r.counts || { total: 0, hot: 0, proposals: 0, callbacks: 0 })
        setPagination(r.pagination || { current_page: 1, per_page: 15, total_items: 0, total_pages: 1 })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadQueue()
  }, [tab, page, limit, sector])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    loadQueue()
  }

  const handleReset = () => {
    setSearch('')
    setSector('')
    setTab('all')
    setPage(1)
  }

  // Export Pipeline to Excel
  const exportPipeline = () => {
    if (!data.length) return
    const exportRows = data.map((r, idx) => ({
      'S.No': idx + 1,
      'Contact Name': r.contact_name,
      'Phone': r.phone,
      'Organization': r.organization,
      'Designation': r.designation,
      'Sector': r.sector,
      'Action Type': r.action_label,
      'Workflow Mode': r.existing_workflow_mode || '—',
      'Existing Software': r.existing_software_name || '—',
      'Proposal Requested': r.proposal_requested || '—',
      'Proposal Channel': r.proposal_channel || '—',
      'WhatsApp Consent': r.whatsapp_consent || '—',
      'Referred Authority': r.referred_decision_maker || '—',
      'Target Date': r.it_head_call_date || '—',
      'Target Time': r.it_head_call_time || '—',
      'Official Email': r.official_email || '—',
      'Summary': r.summary,
      'Duration (sec)': r.duration_sec,
      'Call Date': r.created_at,
    }))

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportRows)
    XLSX.utils.book_append_sheet(wb, ws, 'Action_Pipeline')
    XLSX.writeFile(wb, `Action_Followup_Pipeline_${new Date().toISOString().split('T')[0]}.xlsx`)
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
            <CalendarClock size={22} color="#103778" /> Action Pipeline &amp; Follow-up Queue
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            High-intent leads to connect with: Scheduled meetings, requested proposals/emails, and callbacks
          </p>
        </div>

        <button
          type="button"
          onClick={exportPipeline}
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

      {/* Filter Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          onClick={() => { setTab('all'); setPage(1); }}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: tab === 'all' ? '2px solid #103778' : '1px solid #e2e8f0',
            background: tab === 'all' ? '#f0f5ff' : '#ffffff',
            color: tab === 'all' ? '#103778' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          All Actionable ({counts.total})
        </button>

        <button
          type="button"
          onClick={() => { setTab('meetings'); setPage(1); }}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: tab === 'meetings' ? '2px solid #16a34a' : '1px solid #e2e8f0',
            background: tab === 'meetings' ? '#f0fdf4' : '#ffffff',
            color: tab === 'meetings' ? '#15803d' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a' }} />
          Meetings ({counts.hot})
        </button>

        <button
          type="button"
          onClick={() => { setTab('proposals'); setPage(1); }}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: tab === 'proposals' ? '2px solid #d97706' : '1px solid #e2e8f0',
            background: tab === 'proposals' ? '#fefce8' : '#ffffff',
            color: tab === 'proposals' ? '#b45309' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#d97706' }} />
          Send Proposal / Email ({counts.proposals})
        </button>

        <button
          type="button"
          onClick={() => { setTab('callbacks'); setPage(1); }}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: tab === 'callbacks' ? '2px solid #7c3aed' : '1px solid #e2e8f0',
            background: tab === 'callbacks' ? '#faf5ff' : '#ffffff',
            color: tab === 'callbacks' ? '#6d28d9' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#7c3aed' }} />
          Callbacks ({counts.callbacks})
        </button>
      </div>

      {/* Filter / Search Bar */}
      <form onSubmit={handleSearchSubmit} style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
        background: '#ffffff',
        padding: '12px 18px',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 11 }} />
          <input
            type="text"
            placeholder="Search contact name, phone, or organization..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <button
          type="submit"
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#103778',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Filter
        </button>

        <button
          type="button"
          onClick={handleReset}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            fontSize: 13,
            color: '#64748b',
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </form>

      {/* Action Table */}
      <div style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Contact &amp; Organization</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Sector / Domain</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Priority Action</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Schedule / Details Captured</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Call Summary</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'center' }}>Connect Now</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    Loading action queue...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                    No actionable leads found for the selected criteria.
                  </td>
                </tr>
              ) : (
                data.map((r) => {
                  const cleanPhone = (r.phone || '').replace(/\D/g, '')
                  const waLink = `https://wa.me/91${cleanPhone.slice(-10)}`
                  const callLink = `tel:${r.phone}`

                  return (
                    <tr key={r.call_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      {/* Contact & Org */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{r.contact_name}</div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{r.organization}</div>
                        {r.designation !== '—' && (
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{r.designation}</div>
                        )}
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#0284c7', marginTop: 3 }}>
                          📞 {r.phone}
                        </div>
                      </td>

                      {/* Sector & Workflow Mode */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            background: '#f1f5f9',
                            color: '#334155',
                          }}>
                            {r.sector}
                          </span>
                          {r.existing_workflow_mode && (
                            <span style={{
                              display: 'inline-block',
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 10.5,
                              fontWeight: 700,
                              background: r.existing_workflow_mode.includes('manual') ? '#fef3c7' : (r.existing_workflow_mode.includes('hybrid') ? '#e0f2fe' : '#f1f5f9'),
                              color: r.existing_workflow_mode.includes('manual') ? '#b45309' : (r.existing_workflow_mode.includes('hybrid') ? '#0369a1' : '#475569'),
                            }}>
                              {r.existing_workflow_mode.replace('_', ' ')}
                            </span>
                          )}
                          {r.existing_software_name && r.existing_software_name !== 'None' && (
                            <span style={{ fontSize: 10.5, color: '#2563eb', fontWeight: 600 }}>
                              ERP: {r.existing_software_name}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Priority */}
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          background: r.badge_bg,
                          color: r.badge_color,
                        }}>
                          {r.action_label}
                        </span>
                      </td>

                      {/* Schedule / Contact Details Captured */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {r.it_head_call_date ? (
                            <div>
                              <div style={{ fontWeight: 700, color: '#15803d', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <CalendarClock size={13} /> {r.it_head_call_date} {r.it_head_call_time || ''}
                              </div>
                              {r.it_head_name && (
                                <div style={{ fontSize: 11, color: '#64748b' }}>With: {r.it_head_name}</div>
                              )}
                            </div>
                          ) : r.official_email ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d97706', fontWeight: 600, fontSize: 12 }}>
                              <Mail size={13} /> {r.official_email}
                            </div>
                          ) : (
                            <div style={{ color: '#64748b', fontSize: 12 }}>General follow-up</div>
                          )}

                          {/* WhatsApp Consent Tag */}
                          {r.whatsapp_consent && (
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11,
                              fontWeight: 600,
                              color: r.whatsapp_consent.toLowerCase() === 'yes' ? '#16a34a' : '#64748b',
                            }}>
                              <MessageSquare size={11} /> WA Consent: {r.whatsapp_consent}
                            </div>
                          )}

                          {/* Referred Decision Maker */}
                          {r.referred_decision_maker && (
                            <div style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: '#7c3aed',
                              background: '#f5f3ff',
                              padding: '2px 6px',
                              borderRadius: 4,
                              display: 'inline-block',
                            }}>
                              Ref: {r.referred_decision_maker}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Summary */}
                      <td style={{ padding: '12px 16px', maxWidth: 280 }}>
                        <div style={{
                          fontSize: 12,
                          color: '#334155',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          lineHeight: 1.4,
                        }}>
                          {r.summary}
                        </div>
                        {r.duration_sec > 0 && (
                          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                            ⏱ {r.duration_sec}s
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noreferrer"
                            title="Chat on WhatsApp"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 6,
                              background: '#25d366',
                              color: '#ffffff',
                              fontSize: 12,
                              fontWeight: 700,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <MessageSquare size={13} /> WhatsApp
                          </a>

                          <Link
                            to={`/calls/${r.call_id}`}
                            title="View Full Call & Transcript"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 6,
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#334155',
                              fontSize: 12,
                              fontWeight: 600,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Eye size={13} /> Details
                          </Link>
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
          currentPage={pagination.current_page}
          perPage={pagination.per_page}
          totalItems={pagination.total_items}
          onPageChange={p => setPage(p)}
          onPerPageChange={l => { setLimit(l); setPage(1); }}
          itemLabel="leads"
        />
      </div>
    </div>
  )
}
