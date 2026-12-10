import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  CalendarClock,
  Search,
  RotateCcw,
  CalendarCheck,
  Clock,
  CalendarX,
  AlertCircle,
  PhoneCall,
  Mail,
  FileText,
  Download,
  Phone,
  Layers,
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { api } from '../../api'
import { fmtDate, fmtTime, Pagination } from '../../components/ui.jsx'
import SearchableSelect from '../../components/ui/SearchableSelect'

/* ─── Metric Stat Card ─── */
const MCard = ({ icon: Icon, iconColor, iconBg, value, label, sub, active, onClick }) => (
  <div
    onClick={onClick}
    style={{
      flex: '1 1 140px',
      minWidth: 130,
      background: active ? '#f8faff' : '#ffffff',
      border: active ? `2px solid ${iconColor}` : '1px solid #e2e8f0',
      borderRadius: 14,
      padding: '14px 16px',
      cursor: onClick ? 'pointer' : 'default',
      boxShadow: active ? `0 0 0 3px ${iconColor}22` : '0 1px 3px rgba(0,0,0,0.06)',
      transition: 'all .18s',
    }}
    title={onClick ? `Filter by ${label}` : label}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: iconBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={18} color={iconColor} />
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>{sub}</div>}
      </div>
    </div>
  </div>
)

export default function Meetings() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  // Filters
  const [search, setSearch] = useState('')
  const [sectionTab, setSectionTab] = useState('all') // 'all' | 'meetings' | 'callbacks' | 'brochures'
  const [callbackSubFilter, setCallbackSubFilter] = useState('all') // 'all' | 'callback' | 'followup'
  const [dateFilter, setDateFilter] = useState('all')

  useEffect(() => {
    api.meetings()
      .then(r => setRows(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const todayStr = new Date().toISOString().split('T')[0]

  // Derived statistics for Top Metric Cards
  const stats = useMemo(() => {
    const total = rows.length
    const meetings = rows.filter(r => r.item_type === 'meeting').length
    const callbacks = rows.filter(r => r.item_type === 'callback').length
    const followups = rows.filter(r => r.item_type === 'followup').length
    const callbacksAndFollowups = callbacks + followups
    const brochures = rows.filter(r => r.item_type === 'brochure').length
    const today = rows.filter(r => r.it_head_call_date === todayStr).length
    return { total, meetings, callbacks, followups, callbacksAndFollowups, brochures, today }
  }, [rows, todayStr])

  const filteredRows = useMemo(() => {
    return rows.filter(r => {
      // Section Tab filter
      if (sectionTab === 'meetings' && r.item_type !== 'meeting') return false
      if (sectionTab === 'callbacks') {
        if (r.item_type !== 'callback' && r.item_type !== 'followup') return false
        if (callbackSubFilter === 'callback' && r.item_type !== 'callback') return false
        if (callbackSubFilter === 'followup' && r.item_type !== 'followup') return false
      }
      if (sectionTab === 'brochures' && r.item_type !== 'brochure') return false

      // Search
      if (search.trim()) {
        const q = search.toLowerCase()
        const ok = [
          r.contact_name,
          r.phone,
          r.organization,
          r.designation,
          r.it_head_name,
          r.it_head_phone,
          r.it_head_call_raw,
          r.official_email,
          r.proposal_channel,
          r.interest_reason,
          r.summary,
        ].some(v => (v || '').toLowerCase().includes(q))
        if (!ok) return false
      }

      // Date Filter
      if (dateFilter !== 'all') {
        if (dateFilter === 'no_date') {
          if (r.it_head_call_date) return false
        } else if (!r.it_head_call_date) {
          return false
        } else {
          if (dateFilter === 'today' && r.it_head_call_date !== todayStr) return false
          if (dateFilter === 'upcoming' && r.it_head_call_date <= todayStr) return false
          if (dateFilter === 'past' && r.it_head_call_date >= todayStr) return false
        }
      }

      return true
    })
  }, [rows, sectionTab, callbackSubFilter, search, dateFilter, todayStr])

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * limit
    return filteredRows.slice(start, start + limit)
  }, [filteredRows, page, limit])

  const hasActiveFilters = search.trim() !== '' || dateFilter !== 'all' || sectionTab !== 'all' || callbackSubFilter !== 'all'

  const clearFilters = () => {
    setSearch('')
    setSectionTab('all')
    setCallbackSubFilter('all')
    setDateFilter('all')
    setPage(1)
  }

  // Export to Excel
  const exportPipeline = () => {
    if (!filteredRows.length) return
    const exportData = filteredRows.map((r, idx) => ({
      'S.No': idx + 1,
      'Action Type': r.item_type === 'meeting' 
        ? 'Scheduled Meeting' 
        : r.item_type === 'callback' 
        ? 'Call Back Requested' 
        : r.item_type === 'followup'
        ? 'Warm Follow-up'
        : 'Send Brochure / Email',
      'Contact Name': r.contact_name,
      'Phone': r.phone,
      'Official Email': r.official_email || '—',
      'Organization': r.organization || '—',
      'Designation': r.designation || '—',
      'Scheduled Date': r.it_head_call_date || '—',
      'Scheduled Time': r.it_head_call_time || '—',
      'Attendee Name': r.it_head_name || '—',
      'Attendee Phone': r.it_head_phone || '—',
      'Preferred Channel': r.proposal_channel || '—',
      'Callback Details': r.callback_time || '—',
      'Verbatim Statement': r.it_head_call_raw || '—',
      'Interest Status': r.interest_status || '—',
      'Summary': r.summary || '—',
    }))
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, 'Meetings_Followups')
    XLSX.writeFile(wb, `Meetings_and_Followups_${todayStr}.xlsx`)
  }

  return (
    <>
      {/* ── Top Metric Summary Cards ── */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        <MCard
          icon={CalendarCheck}
          iconColor="#103778"
          iconBg="#eff6ff"
          value={stats.meetings}
          label="Scheduled Meetings"
          sub="Confirmed demo/discussion"
          active={sectionTab === 'meetings'}
          onClick={() => { setSectionTab(prev => (prev === 'meetings' ? 'all' : 'meetings')); setPage(1); }}
        />
        <MCard
          icon={PhoneCall}
          iconColor="#7c3aed"
          iconBg="#f5f3ff"
          value={stats.callbacksAndFollowups}
          label="Follow-up & Call Backs"
          sub={`${stats.callbacks} Call Backs • ${stats.followups} Warm Follow-ups`}
          active={sectionTab === 'callbacks'}
          onClick={() => { setSectionTab(prev => (prev === 'callbacks' ? 'all' : 'callbacks')); setCallbackSubFilter('all'); setPage(1); }}
        />
        <MCard
          icon={Mail}
          iconColor="#d97706"
          iconBg="#fffbeb"
          value={stats.brochures}
          label="Send Brochure / Email"
          sub="Brochure or email requested"
          active={sectionTab === 'brochures'}
          onClick={() => { setSectionTab(prev => (prev === 'brochures' ? 'all' : 'brochures')); setPage(1); }}
        />
        <MCard
          icon={Clock}
          iconColor="#ea580c"
          iconBg="#fff7ed"
          value={stats.today}
          label="Today's Actions"
          sub="Meetings & callbacks today"
          active={dateFilter === 'today'}
          onClick={() => { setDateFilter(prev => (prev === 'today' ? 'all' : 'today')); setPage(1); }}
        />
        <MCard
          icon={CalendarClock}
          iconColor="#0369a1"
          iconBg="#f0f9ff"
          value={stats.total}
          label="Total Action Items"
          sub="All meetings & follow-ups"
          active={sectionTab === 'all' && dateFilter === 'all'}
          onClick={() => { setSectionTab('all'); setCallbackSubFilter('all'); setDateFilter('all'); setPage(1); }}
        />
      </div>

      {/* ── Section Navigation Filter Tabs ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <button
          type="button"
          onClick={() => { setSectionTab('all'); setCallbackSubFilter('all'); setPage(1); }}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: sectionTab === 'all' ? '2px solid #103778' : '1px solid #e2e8f0',
            background: sectionTab === 'all' ? '#f0f5ff' : '#ffffff',
            color: sectionTab === 'all' ? '#103778' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: sectionTab === 'all' ? '0 1px 3px rgba(16,55,120,0.1)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <Layers size={15} color={sectionTab === 'all' ? '#103778' : '#64748b'} />
          All Action Items ({stats.total})
        </button>

        <button
          type="button"
          onClick={() => { setSectionTab('meetings'); setPage(1); }}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: sectionTab === 'meetings' ? '2px solid #16a34a' : '1px solid #e2e8f0',
            background: sectionTab === 'meetings' ? '#f0fdf4' : '#ffffff',
            color: sectionTab === 'meetings' ? '#15803d' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: sectionTab === 'meetings' ? '0 1px 3px rgba(22,163,74,0.1)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <CalendarCheck size={15} color={sectionTab === 'meetings' ? '#16a34a' : '#64748b'} />
          Scheduled Meetings ({stats.meetings})
        </button>

        <button
          type="button"
          onClick={() => { setSectionTab('callbacks'); setCallbackSubFilter('all'); setPage(1); }}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: sectionTab === 'callbacks' ? '2px solid #7c3aed' : '1px solid #e2e8f0',
            background: sectionTab === 'callbacks' ? '#faf5ff' : '#ffffff',
            color: sectionTab === 'callbacks' ? '#6b21a8' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: sectionTab === 'callbacks' ? '0 1px 3px rgba(124,58,237,0.1)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <PhoneCall size={15} color={sectionTab === 'callbacks' ? '#7c3aed' : '#64748b'} />
          Follow-up &amp; Call Backs ({stats.callbacksAndFollowups})
        </button>

        <button
          type="button"
          onClick={() => { setSectionTab('brochures'); setPage(1); }}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: sectionTab === 'brochures' ? '2px solid #d97706' : '1px solid #e2e8f0',
            background: sectionTab === 'brochures' ? '#fffbeb' : '#ffffff',
            color: sectionTab === 'brochures' ? '#b45309' : '#475569',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: sectionTab === 'brochures' ? '0 1px 3px rgba(217,119,6,0.1)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <Mail size={15} color={sectionTab === 'brochures' ? '#d97706' : '#64748b'} />
          Send Brochure / Email ({stats.brochures})
        </button>
      </div>

      {/* ── Sub-Filter Pills for Follow-up & Callbacks ── */}
      {sectionTab === 'callbacks' && (
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16, paddingLeft: 4 }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>Filter Sub-Type:</span>
          <button
            type="button"
            onClick={() => { setCallbackSubFilter('all'); setPage(1); }}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 700,
              border: callbackSubFilter === 'all' ? '1px solid #7c3aed' : '1px solid #e2e8f0',
              background: callbackSubFilter === 'all' ? '#7c3aed' : '#ffffff',
              color: callbackSubFilter === 'all' ? '#ffffff' : '#64748b',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            All Follow-up &amp; Callbacks ({stats.callbacksAndFollowups})
          </button>
          <button
            type="button"
            onClick={() => { setCallbackSubFilter('callback'); setPage(1); }}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 700,
              border: callbackSubFilter === 'callback' ? '1px solid #7c3aed' : '1px solid #e2e8f0',
              background: callbackSubFilter === 'callback' ? '#f3e8ff' : '#ffffff',
              color: callbackSubFilter === 'callback' ? '#6b21a8' : '#64748b',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            📞 Call Backs Only ({stats.callbacks})
          </button>
          <button
            type="button"
            onClick={() => { setCallbackSubFilter('followup'); setPage(1); }}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 700,
              border: callbackSubFilter === 'followup' ? '1px solid #0284c7' : '1px solid #e2e8f0',
              background: callbackSubFilter === 'followup' ? '#e0f2fe' : '#ffffff',
              color: callbackSubFilter === 'followup' ? '#0369a1' : '#64748b',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            🔄 Warm Follow-ups ({stats.followups})
          </button>
        </div>
      )}

      {/* ── Searchable Filter Toolbar ── */}
      <div
        className="filter-toolbar"
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '14px 16px',
          marginBottom: '18px',
        }}
      >
        <div
          className="filter-row"
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            width: '100%',
          }}
        >
          {/* Search Box */}
          <div
            className="filter-search-box"
            style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '340px' }}
          >
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              placeholder="Search name, phone, email, org..."
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setPage(1)
              }}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                fontSize: '13px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                height: '38px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Date / Schedule Filter */}
          <div style={{ minWidth: '190px' }}>
            <SearchableSelect
              options={[
                { value: 'all', label: 'All Dates' },
                { value: 'today', label: "Today's Schedule" },
                { value: 'upcoming', label: 'Upcoming Schedule' },
                { value: 'past', label: 'Past Dates' },
                { value: 'no_date', label: 'Date / Schedule Pending' },
              ]}
              value={dateFilter}
              onChange={val => {
                setDateFilter(val)
                setPage(1)
              }}
              placeholder="All Dates"
            />
          </div>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '38px',
                padding: '0 12px',
                fontSize: '12px',
                fontWeight: 700,
                borderRadius: '8px',
                background: '#fef2f2',
                color: '#b91c1c',
                border: '1px solid #fecaca',
                cursor: 'pointer',
              }}
              title="Reset all active filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}

          {/* Export to Excel */}
          <button
            type="button"
            onClick={exportPipeline}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: '38px',
              padding: '0 14px',
              fontSize: '12px',
              fontWeight: 700,
              borderRadius: '8px',
              background: '#f0fdf4',
              color: '#166534',
              border: '1px solid #bbf7d0',
              cursor: 'pointer',
              marginLeft: 'auto',
            }}
            title="Export filtered records to Excel"
          >
            <Download size={14} /> Download Excel
          </button>

          <div
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#64748b',
            }}
          >
            Showing <span style={{ color: '#103778', fontWeight: 800 }}>{filteredRows.length}</span> of {rows.length}
          </div>
        </div>
      </div>

      {/* ── Table View ── */}
      <div className="table-card">
        {/* Table Navy Header Bar */}
        <div className="table-navy-header">
          <div className="title-group">
            <CalendarClock size={17} className="text-gov-saffron" />
            <span className="title-text">
              {sectionTab === 'meetings' && 'Confirmed Scheduled Meetings & Demos'}
              {sectionTab === 'callbacks' && (
                callbackSubFilter === 'callback'
                  ? 'Call Back Requests Queue'
                  : callbackSubFilter === 'followup'
                  ? 'Warm Follow-up Opportunities Queue'
                  : 'Follow-up & Call Back Re-contact Queue'
              )}
              {sectionTab === 'brochures' && 'Send Brochure & Email Proposal Queue'}
              {sectionTab === 'all' && 'Scheduled Meetings, Callbacks & Brochure Queue'}
            </span>
            <span className="counter-pill">
              {filteredRows.length} {filteredRows.length === rows.length ? 'Items' : `of ${rows.length} Items`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Type</th>
                <th>Schedule / Timing</th>
                <th>Prospect</th>
                <th>Organization</th>
                <th>Contact &amp; Follow-up Info</th>
                <th>Prospect Statement / Notes</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="8" className="empty">
                    Loading scheduled meetings &amp; follow-ups...
                  </td>
                </tr>
              )}
              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty">
                    {hasActiveFilters
                      ? 'No records matched your search criteria.'
                      : 'No follow-up action items recorded yet.'}
                  </td>
                </tr>
              )}
              {!loading &&
                paginatedRows.map(r => {
                  const isPast = r.it_head_call_date && r.it_head_call_date < todayStr
                  const isToday = r.it_head_call_date === todayStr

                  return (
                    <tr key={r.call_id}>
                      {/* Action Type Badge */}
                      <td>
                        {r.item_type === 'meeting' && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#15803d',
                              background: '#dcfce7',
                              border: '1px solid #bbf7d0',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <CalendarCheck size={12} /> Meeting
                          </span>
                        )}
                        {r.item_type === 'callback' && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#6b21a8',
                              background: '#f3e8ff',
                              border: '1px solid #e9d5ff',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <PhoneCall size={12} /> Call Back
                          </span>
                        )}
                        {r.item_type === 'followup' && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#0369a1',
                              background: '#e0f2fe',
                              border: '1px solid #bae6fd',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <RotateCcw size={12} /> Follow-up
                          </span>
                        )}
                        {r.item_type === 'brochure' && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#b45309',
                              background: '#fef3c7',
                              border: '1px solid #fde68a',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <Mail size={12} /> Send Brochure
                          </span>
                        )}
                      </td>

                      {/* Schedule / Timing */}
                      <td>
                        {r.it_head_call_date ? (
                          <>
                            <div
                              style={{
                                fontWeight: 700,
                                color: isToday ? '#d97706' : isPast ? '#94a3b8' : '#1e293b',
                              }}
                            >
                              {fmtDate(r.it_head_call_date)}
                            </div>
                            {r.it_head_call_time && (
                              <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                                {fmtTime(r.it_head_call_time)}
                              </div>
                            )}
                            {isToday && <div style={{ fontSize: '10px', color: '#d97706', fontWeight: 800 }}>TODAY</div>}
                            {isPast && <div style={{ fontSize: '10px', color: '#9f1239', fontWeight: 700 }}>PAST</div>}
                          </>
                        ) : r.callback_time ? (
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#7c3aed' }}>
                            {r.callback_time}
                          </div>
                        ) : r.item_type === 'followup' ? (
                          <div style={{ fontSize: '11px', fontWeight: 600, color: '#0369a1' }}>
                            Warm Lead
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>Pending Date</span>
                        )}
                      </td>

                      {/* Prospect */}
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.contact_name}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          <a
                            href={`tel:${r.phone}`}
                            style={{ color: '#0284c7', textDecoration: 'none' }}
                            title="Click to dial"
                          >
                            {r.phone}
                          </a>
                        </div>
                      </td>

                      {/* Organization & Designation */}
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{r.organization || '—'}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{r.designation || '—'}</div>
                      </td>

                      {/* Contact & Follow-up Details */}
                      <td>
                        {r.official_email && (
                          <div style={{ marginBottom: 4 }}>
                            <a
                              href={`mailto:${r.official_email}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: '11px',
                                color: '#0369a1',
                                textDecoration: 'none',
                                background: '#f0f9ff',
                                border: '1px solid #bae6fd',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontWeight: 600,
                              }}
                              title={`Send email to ${r.official_email}`}
                            >
                              <Mail size={11} /> {r.official_email}
                            </a>
                          </div>
                        )}
                        {r.proposal_channel && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: '#475569',
                              background: '#f1f5f9',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              marginRight: 4,
                            }}
                          >
                            Channel: {r.proposal_channel}
                          </span>
                        )}
                        {r.it_head_name && (
                          <div style={{ fontSize: '11px', color: '#334155', fontWeight: 600 }}>
                            Attendee: {r.it_head_name} {r.it_head_phone ? `(${r.it_head_phone})` : ''}
                          </div>
                        )}
                        {!r.official_email && !r.proposal_channel && !r.it_head_name && (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                        )}
                      </td>

                      {/* Statement / Notes */}
                      <td style={{ fontSize: '11px', color: '#64748b', maxWidth: '240px' }}>
                        {r.it_head_call_raw ? (
                          <div style={{ fontWeight: 600, color: '#334155' }}>
                            &ldquo;{r.it_head_call_raw}&rdquo;
                          </div>
                        ) : r.interest_reason ? (
                          <div>{r.interest_reason}</div>
                        ) : r.summary ? (
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {r.summary}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>

                      {/* Status */}
                      <td>
                        {isToday ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#92400e',
                              background: '#fef3c7',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Today
                          </span>
                        ) : isPast ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#9f1239',
                              background: '#ffe4e6',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Past
                          </span>
                        ) : r.item_type === 'brochure' ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#0369a1',
                              background: '#e0f2fe',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Send Info
                          </span>
                        ) : r.item_type === 'callback' ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#6b21a8',
                              background: '#f3e8ff',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Callback
                          </span>
                        ) : r.item_type === 'followup' ? (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#0369a1',
                              background: '#e0f2fe',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Follow-up
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#0369a1',
                              background: '#dbeafe',
                              padding: '2px 8px',
                              borderRadius: '20px',
                            }}
                          >
                            Upcoming
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="actions">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Link
                            to={`/calls/${r.call_id}`}
                            className="icon-btn"
                            title="View Call Details"
                          >
                            <Eye size={15} />
                          </Link>
                          {r.official_email && (
                            <a
                              href={`mailto:${r.official_email}`}
                              className="icon-btn"
                              title={`Email ${r.official_email}`}
                              style={{ color: '#0284c7' }}
                            >
                              <Mail size={15} />
                            </a>
                          )}
                          {r.phone && (
                            <a
                              href={`tel:${r.phone}`}
                              className="icon-btn"
                              title={`Call ${r.phone}`}
                              style={{ color: '#16a34a' }}
                            >
                              <Phone size={15} />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalPages={Math.ceil(filteredRows.length / limit) || 1}
          totalItems={filteredRows.length}
          perPage={limit}
          onPageChange={setPage}
          onPerPageChange={setLimit}
          itemLabel="records"
        />
      </div>
    </>
  )
}
