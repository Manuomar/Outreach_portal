import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldAlert, AlertTriangle, Search, RotateCcw, Download,
  Volume2, Eye, Building2, Layers, Filter, CheckCircle2, XCircle
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'
import { Pagination } from '../../components/ui.jsx'

export default function ReportsObjections() {
  const [data, setData] = useState([])
  const [buckets, setBuckets] = useState([])
  const [totalObjections, setTotalObjections] = useState(0)
  const [pagination, setPagination] = useState({ current_page: 1, per_page: 15, total_items: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)

  // Filters
  const [selectedBucket, setSelectedBucket] = useState('all')
  const [search, setSearch] = useState('')
  const [sector, setSector] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)

  const loadObjections = () => {
    setLoading(true)
    api.reportObjections({
      bucket: selectedBucket,
      search,
      sector,
      page,
      limit,
    })
      .then(r => {
        setData(r.data || [])
        setBuckets(r.buckets || [])
        setTotalObjections(r.total_objections || 0)
        setPagination(r.pagination || { current_page: 1, per_page: 15, total_items: 0, total_pages: 1 })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadObjections()
  }, [selectedBucket, page, limit, sector])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    loadObjections()
  }

  const handleReset = () => {
    setSelectedBucket('all')
    setSearch('')
    setSector('')
    setPage(1)
  }

  // Export Objections to Excel
  const exportObjections = () => {
    if (!data.length) return
    const exportRows = data.map((r, idx) => ({
      'S.No': idx + 1,
      'Contact Name': r.contact_name,
      'Phone': r.phone,
      'Organization': r.organization,
      'Sector': r.sector,
      'Objection Category': r.bucket_title,
      'Existing Software': r.existing_software_name || '—',
      'Workflow Mode': r.existing_workflow_mode || '—',
      'Referred Authority': r.referred_decision_maker || '—',
      'Verbatim Reason Captured': r.interest_reason,
      'Summary': r.summary,
      'Duration (sec)': r.duration_sec,
      'Call Date': r.created_at,
    }))

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportRows)
    XLSX.utils.book_append_sheet(wb, ws, 'Objections_Intelligence')
    XLSX.writeFile(wb, `Objection_Intelligence_Report_${new Date().toISOString().split('T')[0]}.xlsx`)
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
            <ShieldAlert size={22} color="#dc2626" /> Objection &amp; Rejection Intelligence
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0 0' }}>
            Automatic grouping of 1,000+ not-interested calls into 6 root-cause buckets to understand why prospects decline
          </p>
        </div>

        <button
          type="button"
          onClick={exportObjections}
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

      {/* 6 Objection Bucket Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        {buckets.map((b) => {
          const isSelected = selectedBucket === b.key
          return (
            <div
              key={b.key}
              onClick={() => {
                setSelectedBucket(isSelected ? 'all' : b.key)
                setPage(1)
              }}
              style={{
                background: isSelected ? b.bg : '#ffffff',
                border: isSelected ? `2px solid ${b.color}` : '1px solid #e2e8f0',
                borderRadius: 12,
                padding: '14px 16px',
                cursor: 'pointer',
                transition: 'all .18s',
                boxShadow: isSelected ? `0 0 0 3px ${b.color}22` : '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: b.color, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  {b.title}
                </span>
                <span style={{
                  fontSize: 11,
                  fontWeight: 800,
                  background: isSelected ? '#ffffff' : b.bg,
                  color: b.color,
                  padding: '2px 6px',
                  borderRadius: 4,
                }}>
                  {b.percentage}%
                </span>
              </div>

              <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '8px 0 2px 0' }}>
                {b.count}
              </div>

              <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500, lineHeight: 1.3 }}>
                {b.hindi_label}
              </div>
            </div>
          )
        })}
      </div>

      {/* Visual Stacked Distribution Bar */}
      <div style={{
        background: '#ffffff',
        padding: '14px 18px',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
          <span>Root-Cause Distribution Breakdown ({totalObjections} total analyzed rejections)</span>
          {selectedBucket !== 'all' && (
            <button
              type="button"
              onClick={() => { setSelectedBucket('all'); setPage(1); }}
              style={{ border: 'none', background: 'transparent', color: '#103778', fontWeight: 700, cursor: 'pointer', fontSize: 12 }}
            >
              Clear Filter (Show All)
            </button>
          )}
        </div>

        <div style={{
          display: 'flex',
          width: '100%',
          height: 12,
          borderRadius: 6,
          overflow: 'hidden',
          background: '#f1f5f9',
        }}>
          {buckets.map((b) => (
            <div
              key={b.key}
              title={`${b.title}: ${b.count} (${b.percentage}%)`}
              style={{
                width: `${b.percentage}%`,
                background: b.color,
                transition: 'width 0.3s',
              }}
            />
          ))}
        </div>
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
            placeholder="Search prospect name, phone, or specific rejection reason..."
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
          Search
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

      {/* Objections Table */}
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
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Prospect &amp; Organization</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Sector</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Root-Cause Category</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Verbatim Reason Captured by AI</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Summary</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'center' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    Classifying and loading objections...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                    No rejected calls found for the selected bucket and search filters.
                  </td>
                </tr>
              ) : (
                data.map((r) => (
                  <tr key={r.call_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    {/* Contact & Org */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{r.contact_name}</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{r.organization}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#0284c7', marginTop: 2 }}>
                        📞 {r.phone}
                      </div>
                    </td>

                    {/* Sector */}
                    <td style={{ padding: '12px 16px' }}>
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
                    </td>

                    {/* Bucket & Extracted Info */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          border: `1px solid ${r.badge_color}44`,
                          background: `${r.badge_color}11`,
                          color: r.badge_color,
                        }}>
                          {r.bucket_title}
                        </span>

                        {r.existing_software_name && r.existing_software_name !== 'None' && (
                          <div style={{ fontSize: 11, color: '#2563eb', fontWeight: 600 }}>
                            Using: {r.existing_software_name}
                          </div>
                        )}

                        {r.referred_decision_maker && (
                          <div style={{ fontSize: 11, color: '#d97706', fontWeight: 600 }}>
                            Ref: {r.referred_decision_maker}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Verbatim Reason */}
                    <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                      <div style={{
                        fontWeight: 600,
                        color: '#dc2626',
                        fontSize: 12.5,
                        lineHeight: 1.4,
                      }}>
                        "{r.interest_reason}"
                      </div>
                      {r.existing_workflow_mode && (
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>
                          Mode: {r.existing_workflow_mode.replace('_', ' ')}
                        </div>
                      )}
                    </td>

                    {/* Summary */}
                    <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                      <div style={{
                        fontSize: 12,
                        color: '#475569',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: 1.4,
                      }}>
                        {r.summary}
                      </div>
                    </td>

                    {/* Action */}
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <Link
                        to={`/calls/${r.call_id}`}
                        title="View Full Call & Transcript"
                        style={{
                          padding: '6px 12px',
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
                        <Eye size={13} /> View Call
                      </Link>
                    </td>
                  </tr>
                ))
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
          itemLabel="objections"
        />
      </div>
    </div>
  )
}
