import React, { useState, useEffect } from 'react'
import {
  Briefcase,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  X,
  Save,
  AlertCircle,
  Building2,
  Sparkles,
} from 'lucide-react'
import { api } from '../../api'

export default function Sectors() {
  const [sectors, setSectors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'
  const [msg, setMsg] = useState(null)

  // Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSector, setEditingSector] = useState(null)
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    core_solutions: '',
    sort_order: 0,
    is_active: 1,
  })
  const [saving, setSaving] = useState(false)

  const loadSectors = async () => {
    setLoading(true)
    try {
      const res = await api.sectors(1) // get all including inactive
      if (res.success && Array.isArray(res.data)) {
        setSectors(res.data)
      }
    } catch (err) {
      setMsg({ err: true, text: err.message || 'Failed to load departments' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSectors()
  }, [])

  // Robust check for active status (handles integer 1/0, string '1'/'0', and boolean)
  const isSectorActive = (s) => {
    return !!(s && (s.is_active === 1 || s.is_active === '1' || s.is_active === true))
  }

  // Calculations for Stats
  const totalCount = sectors.length
  const activeCount = sectors.filter(isSectorActive).length
  const inactiveCount = totalCount - activeCount

  const openCreateModal = () => {
    setEditingSector(null)
    setForm({
      name: '',
      code: '',
      description: '',
      core_solutions: '',
      sort_order: sectors.length + 1,
      is_active: 1,
    })
    setModalOpen(true)
  }

  const openEditModal = (sec) => {
    setEditingSector(sec)
    setForm({
      name: sec.name || '',
      code: sec.code || '',
      description: sec.description || '',
      core_solutions: sec.core_solutions || '',
      sort_order: sec.sort_order || 0,
      is_active: isSectorActive(sec) ? 1 : 0,
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setMsg({ err: true, text: 'Department / Sector name is required' })
      return
    }

    setSaving(true)
    setMsg(null)
    try {
      if (editingSector) {
        await api.updateSector(editingSector.id, form)
        setMsg({ ok: true, text: `Department "${form.name}" updated successfully.` })
      } else {
        await api.createSector(form)
        setMsg({ ok: true, text: `Department "${form.name}" created successfully.` })
      }
      setModalOpen(false)
      loadSectors()
    } catch (err) {
      setMsg({ err: true, text: err.message || 'Operation failed' })
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (sec) => {
    const newStatus = isSectorActive(sec) ? 0 : 1
    try {
      await api.updateSector(sec.id, { is_active: newStatus })
      setMsg({
        ok: true,
        text: `Department "${sec.name}" is now ${newStatus ? 'Active' : 'Inactive'}.`,
      })
      loadSectors()
    } catch (err) {
      setMsg({ err: true, text: err.message || 'Failed to update department status' })
    }
  }

  /*
  // Delete button commented out as per user request
  const handleDelete = async (sec) => {
    if (!window.confirm(`Are you sure you want to delete department "${sec.name}"?`)) {
      return
    }
    try {
      await api.deleteSector(sec.id)
      setMsg({ ok: true, text: `Department "${sec.name}" deleted.` })
      loadSectors()
    } catch (err) {
      setMsg({ err: true, text: err.message || 'Delete failed' })
    }
  }
  */

  const filtered = sectors.filter((s) => {
    const q = search.toLowerCase()
    const matchesSearch =
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.code && s.code.toLowerCase().includes(q)) ||
      (s.description && s.description.toLowerCase().includes(q)) ||
      (s.core_solutions && s.core_solutions.toLowerCase().includes(q))

    const active = isSectorActive(s)
    if (statusFilter === 'active') return matchesSearch && active
    if (statusFilter === 'inactive') return matchesSearch && !active
    return matchesSearch
  })

  return (
    <div style={{ maxWidth: '1360px', margin: '0 auto', padding: '24px 16px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #103778 0%, #1e40af 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(16, 55, 120, 0.2)',
            }}
          >
            <Building2 size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>
              Departments &amp; Sectors
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748b' }}>
              Predefined domains for Domain-Specific AI voice calling and contact categorization.
            </p>
          </div>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: 'linear-gradient(135deg, #f26522 0%, #ea580c 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(242, 101, 34, 0.25)',
          }}
        >
          <Plus size={16} /> Add Department
        </button>
      </div>

      {/* Alert Notification */}
      {msg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: msg.err ? '#fef2f2' : '#f0fdf4',
            color: msg.err ? '#991b1b' : '#166534',
            border: `1px solid ${msg.err ? '#fecaca' : '#bbf7d0'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} />
            <span>{msg.text}</span>
          </div>
          <button
            onClick={() => setMsg(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Top Stats Cards (Total, Active, Inactive) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        {/* Total Departments */}
        <div
          onClick={() => setStatusFilter('all')}
          style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '16px 20px',
            border: statusFilter === 'all' ? '2px solid #103778' : '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Departments
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
              {totalCount}
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              All registered domains
            </div>
          </div>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#f0f5ff',
              color: '#103778',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Briefcase size={22} />
          </div>
        </div>

        {/* Active Departments */}
        <div
          onClick={() => setStatusFilter('active')}
          style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '16px 20px',
            border: statusFilter === 'active' ? '2px solid #059669' : '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Active Departments
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#047857', marginTop: '4px' }}>
              {activeCount}
            </div>
            <div style={{ fontSize: '11.5px', color: '#10b981', marginTop: '2px' }}>
              Available in number selection
            </div>
          </div>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#ecfdf5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={22} />
          </div>
        </div>

        {/* Inactive Departments */}
        <div
          onClick={() => setStatusFilter('inactive')}
          style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '16px 20px',
            border: statusFilter === 'inactive' ? '2px solid #d97706' : '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#d97706', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Inactive Departments
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
              {inactiveCount}
            </div>
            <div style={{ fontSize: '11.5px', color: '#f59e0b', marginTop: '2px' }}>
              Hidden from calling dropdown
            </div>
          </div>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#fffbeb',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <XCircle size={22} />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '12px 18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ position: 'relative', minWidth: '300px', flex: 1 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
          />
          <input
            type="text"
            placeholder="Search department by name, code or solutions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '9px 12px 9px 36px',
              fontSize: '13px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#64748b' }}>Filter:</span>
          {['all', 'active', 'inactive'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                background: statusFilter === st ? '#103778' : '#f1f5f9',
                color: statusFilter === st ? '#fff' : '#475569',
                textTransform: 'capitalize',
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Tabular Form Data */}
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          overflow: 'hidden',
        }}
      >
        {/* Table Navy Header */}
        <div
          style={{
            background: '#103778',
            color: '#fff',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700 }}>
            <Building2 size={16} color="#f26522" />
            <span>Departments &amp; Domains Directory</span>
            <span
              style={{
                fontSize: '11px',
                background: 'rgba(255,255,255,0.18)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontWeight: 600,
              }}
            >
              {filtered.length} of {sectors.length} Listed
            </span>
          </div>
        </div>

        {/* Responsive Table */}
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '13px',
            }}
          >
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '12px 16px', fontWeight: 700, width: '50px' }}>#</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, minWidth: '220px' }}>Department Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, minWidth: '240px' }}>Description / Focus</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, minWidth: '320px' }}>Core Pitch Solutions</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, width: '110px' }}>Status</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, width: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '40px 16px', textAlign: 'center', color: '#64748b' }}>
                    Loading departments data…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '40px 16px', textAlign: 'center', color: '#64748b' }}>
                    No departments match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((sec, idx) => (
                  <tr
                    key={sec.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      background: sec.is_active ? '#fff' : '#fcfcfd',
                      opacity: sec.is_active ? 1 : 0.75,
                    }}
                  >
                    {/* # Sort Order */}
                    <td style={{ padding: '14px 16px', color: '#94a3b8', fontWeight: 600 }}>
                      {sec.sort_order || idx + 1}
                    </td>

                    {/* Department Name + Code Badge */}
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '13.5px' }}>
                        {sec.name}
                      </div>
                      {sec.code && (
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: '3px',
                            fontSize: '11px',
                            fontFamily: 'monospace',
                            background: '#f1f5f9',
                            color: '#475569',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          {sec.code}
                        </span>
                      )}
                    </td>

                    {/* Description */}
                    <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '12.5px', lineHeight: '1.4' }}>
                      {sec.description || '—'}
                    </td>

                    {/* Core Pitch Solutions */}
                    <td style={{ padding: '14px 16px' }}>
                      {sec.core_solutions ? (
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#334155',
                            lineHeight: '1.45',
                            whiteSpace: 'pre-line',
                            background: '#f8fafc',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            border: '1px solid #eef2f6',
                          }}
                        >
                          {sec.core_solutions}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '14px 16px' }}>
                      {isSectorActive(sec) ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: '#ecfdf5',
                            color: '#059669',
                            border: '1px solid #a7f3d0',
                          }}
                        >
                          <CheckCircle2 size={12} /> Active
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: '#f1f5f9',
                            color: '#64748b',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <XCircle size={12} /> Inactive
                        </span>
                      )}
                    </td>

                    {/* Actions: Edit + Inactive/Activate Toggle + Commented Delete */}
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {/* Edit Button */}
                        <button
                          onClick={() => openEditModal(sec)}
                          title="Edit Department"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            background: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Edit2 size={13} /> Edit
                        </button>

                        {/* Inactive / Activate Toggle Button */}
                        <button
                          onClick={() => handleToggleActive(sec)}
                          title={isSectorActive(sec) ? 'Click to mark Inactive' : 'Click to Activate'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 11px',
                            background: isSectorActive(sec) ? '#fffbeb' : '#ecfdf5',
                            color: isSectorActive(sec) ? '#b45309' : '#047857',
                            border: isSectorActive(sec) ? '1px solid #fde68a' : '1px solid #a7f3d0',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isSectorActive(sec) ? (
                            <>
                              <XCircle size={13} /> Inactive
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={13} /> Activate
                            </>
                          )}
                        </button>

                        {/*
                        Delete button commented out per user request:
                        <button
                          onClick={() => handleDelete(sec)}
                          title="Delete Department"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            background: '#fee2e2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        */}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal (English Form) */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
                {editingSector ? 'Edit Department / Sector' : 'Add New Department / Sector'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Department / Sector Name (English) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Panchayati Raj & Rural Development"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '9px 12px',
                      fontSize: '13.5px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Code / Slug Identifier
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. panchayati_raj"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '9px 12px',
                        fontSize: '13px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={form.sort_order}
                      onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value, 10) || 0 })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '9px 12px',
                        fontSize: '13px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Description / Scope
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Gram Panchayats, Blocks & Finance Commission monitoring"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '9px 12px',
                      fontSize: '13px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Core Solutions Pitch (AI knowledge points)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="1. Real-time voucher monitoring system&#10;2. AI OCR document digitization&#10;3. Mobile biometric face & GPS attendance"
                    value={form.core_solutions}
                    onChange={(e) => setForm({ ...form, core_solutions: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '9px 12px',
                      fontSize: '13px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      outline: 'none',
                      resize: 'vertical',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    id="is_active_chk"
                    checked={form.is_active === 1}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked ? 1 : 0 })}
                  />
                  <label htmlFor="is_active_chk" style={{ fontSize: '13px', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                    Active (visible in number selection dropdowns)
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  marginTop: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{
                    padding: '9px 16px',
                    background: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 18px',
                    background: '#103778',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Save size={15} /> {saving ? 'Saving…' : editingSector ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
