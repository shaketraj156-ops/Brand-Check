import { useEffect, useState, useRef } from 'react';
import {
  BookOpen,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Ban,
  Plus,
  Trash2,
  Edit2,
  Filter,
  Search,
  AlertCircle,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import Modal, { ConfirmDialog } from '../components/Modal';
import { SkeletonCards, StatValue } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/StatePanel';

const KNOWLEDGE_TYPES = [
  { value: 'ALL', label: 'All Categories' },
  { value: 'RULE', label: 'Editorial Rules' },
  { value: 'TONE', label: 'Tone of Voice' },
  { value: 'TERM_APPROVED', label: 'Approved Terms' },
  { value: 'TERM_BANNED', label: 'Banned Words' },
  { value: 'FACT', label: 'Company Facts' },
  { value: 'CLAIM', label: 'Certified Claims' },
  { value: 'VISUAL', label: 'Visual & Assets' },
  { value: 'ACCESSIBILITY', label: 'Accessibility' },
  { value: 'DISCLOSURE', label: 'Legal Disclosures' },
];

const TYPE_STYLES = {
  RULE: 'border-brand-sage bg-brand-sageLight text-brand-forest',
  TONE: 'border-brand-lime/60 bg-brand-obsidian text-brand-lime',
  TERM_APPROVED: 'border-brand-sage bg-brand-sageLight text-brand-forest',
  TERM_BANNED: 'border-brand-coral/40 bg-brand-coralWash text-brand-coralInk',
  FACT: 'border-slate-200 bg-slate-100 text-slate-800',
  CLAIM: 'border-amber-300 bg-amber-50 text-amber-900',
  VISUAL: 'border-brand-charcoal bg-brand-obsidian text-white',
  ACCESSIBILITY: 'border-brand-sage bg-brand-sageLight text-brand-forest',
  DISCLOSURE: 'border-slate-200 bg-slate-100 text-slate-700',
};

export default function KnowledgeBasePage() {
  const { user, currentWorkspace } = useAuth();
  const isAdmin = (currentWorkspace?.role || user?.role) === 'ADMIN';

  const [activeTab, setActiveTab] = useState('rules'); // 'rules' | 'documents'
  const [items, setItems] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null); // ConfirmDialog props

  // Filters
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState(isAdmin ? 'ALL' : 'APPROVED');
  const [searchQuery, setSearchQuery] = useState('');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkApproving, setBulkApproving] = useState(false);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalForm, setModalForm] = useState({
    type: 'RULE',
    title: '',
    body: '',
    status: 'APPROVED',
    evidenceUrl: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (selectedType !== 'ALL') params.type = selectedType;
      if (isAdmin && selectedStatus !== 'ALL') params.status = selectedStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const itemsRes = await api.get('/knowledge', { params });
      setItems(itemsRes.data?.data?.items || []);

      if (isAdmin) {
        const docsRes = await api.get('/brand-documents');
        setDocuments(docsRes.data?.data?.documents || []);
      }
      setLoaded(true);
    } catch (err) {
      console.error('Failed to load knowledge base:', err);
      setLoaded(false);
      setError(err.response?.data?.error?.message || 'Failed to load knowledge base items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentWorkspace, selectedType, selectedStatus, searchQuery]);

  // File Upload Handler
  const handleFileUpload = async (file) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size exceeds the 10 MB limit');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      const res = await api.post('/brand-documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const extractedCount = res.data?.data?.itemsCount || 0;
      toast.success(
        `Document uploaded! Extracted ${extractedCount} draft rules for admin review.`
      );
      await fetchData();
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to upload document';
      toast.error(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.post(`/knowledge/${id}/approve`);
      toast.success('Knowledge item approved!');
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: 'APPROVED' } : it))
      );
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to approve item');
    }
  };

  const handleDisable = async (id) => {
    try {
      await api.post(`/knowledge/${id}/disable`);
      toast.success('Rule disabled');
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: 'DISABLED' } : it))
      );
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to disable item');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/knowledge/${id}`);
      toast.success('Rule deleted');
      setItems((prev) => prev.filter((it) => it.id !== id));
      selectedIds.delete(id);
      setSelectedIds(new Set(selectedIds));
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete item');
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.size === 0) return;
    try {
      setBulkApproving(true);
      const res = await api.post('/knowledge/bulk-approve', {
        itemIds: Array.from(selectedIds),
      });
      toast.success(`Approved ${res.data?.data?.approvedCount || selectedIds.size} items!`);
      setSelectedIds(new Set());
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to bulk approve');
    } finally {
      setBulkApproving(false);
    }
  };

  const toggleSelect = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleSelectAllDrafts = () => {
    const draftIds = items.filter((i) => i.status === 'DRAFT').map((i) => i.id);
    if (selectedIds.size === draftIds.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(draftIds));
    }
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await api.patch(`/knowledge/${editingItem.id}`, modalForm);
        toast.success('Knowledge item updated');
      } else {
        await api.post('/knowledge', modalForm);
        toast.success('New knowledge item created');
      }
      setShowCreateModal(false);
      setEditingItem(null);
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save item');
    }
  };

  const handleDeleteDoc = async (docId) => {
    try {
      await api.delete(`/brand-documents/${docId}`);
      toast.success('Document deleted');
      await fetchData();
    } catch (_err) {
      toast.error('Failed to delete document');
    }
  };

  const defaultStatus = isAdmin ? 'ALL' : 'APPROVED';
  const hasFilters =
    selectedType !== 'ALL' || selectedStatus !== defaultStatus || searchQuery.trim() !== '';

  const clearFilters = () => {
    setSelectedType('ALL');
    setSelectedStatus(defaultStatus);
    setSearchQuery('');
  };

  const draftCount = items.filter((i) => i.status === 'DRAFT').length;
  const approvedCount = items.filter((i) => i.status === 'APPROVED').length;

  return (
    <div className="space-y-8 pb-16">
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-xs font-bold text-brand-forest">
              Brand Governance
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
            Brand Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Upload brand style guides, approved claims, and editorial rules. AI extracts drafts for human approval.'
              : 'Official verified brand guidelines, terminology standards, and approved claims for creators and reviewers.'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setEditingItem(null);
                setModalForm({
                  type: 'RULE',
                  title: '',
                  body: '',
                  status: 'APPROVED',
                  evidenceUrl: '',
                });
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-brand-line bg-white px-4 py-2.5 text-xs font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-paper focus:outline-none"
            >
              <Plus size={16} />
              <span>Add Rule Manually</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('documents');
                if (fileInputRef.current) fileInputRef.current.click();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-2.5 text-xs font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover focus:outline-none active:scale-[0.98]"
            >
              <Upload size={16} />
              <span>Upload Document</span>
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards (Admin only) */}
      {isAdmin && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Total Rules &amp; Facts</span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-obsidian text-brand-lime">
                <BookOpen size={16} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-brand-obsidian">
              <StatValue loading={loading && !loaded} value={loaded ? items.length : null} />
            </div>
            <p className="mt-1 text-xs text-brand-muted">In this workspace</p>
          </div>

          <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Pending Review</span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-coralWash text-brand-coralInk">
                <Clock size={16} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-brand-coralInk">
              <StatValue loading={loading && !loaded} value={loaded ? draftCount : null} />
            </div>
            <p className="mt-1 text-xs text-brand-muted">Needs human approval</p>
          </div>

          <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Live &amp; Approved</span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-sageLight text-brand-forest">
                <CheckCircle2 size={16} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-brand-forest">
              <StatValue loading={loading && !loaded} value={loaded ? approvedCount : null} />
            </div>
            <p className="mt-1 text-xs text-brand-muted">Active for creators</p>
          </div>

          <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Source Documents</span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-obsidian text-brand-lime">
                <FileText size={16} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-brand-obsidian">
              <StatValue loading={loading && !loaded} value={loaded ? documents.length : null} />
            </div>
            <p className="mt-1 text-xs text-brand-muted">PDF, DOCX, PPTX</p>
          </div>
        </div>
      )}

      {/* Tabs (Admin only) */}
      {isAdmin && (
        <div className="flex border-b border-brand-line">
          <button
            type="button"
            aria-pressed={activeTab === 'rules'}
            onClick={() => setActiveTab('rules')}
            className={`border-b-2 px-5 py-3 text-sm font-bold transition ${
              activeTab === 'rules'
                ? 'border-brand-obsidian text-brand-obsidian'
                : 'border-transparent text-brand-muted hover:text-brand-obsidian'
            }`}
          >
            Guidelines &amp; Rules{loaded && ` (${items.length})`}
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'documents'}
            onClick={() => setActiveTab('documents')}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition ${
              activeTab === 'documents'
                ? 'border-brand-obsidian text-brand-obsidian'
                : 'border-transparent text-brand-muted hover:text-brand-obsidian'
            }`}
          >
            <span>Uploaded Documents{loaded && ` (${documents.length})`}</span>
            {uploading && (
              <span className="inline-block h-2 w-2 animate-ping rounded-full bg-brand-lime" />
            )}
          </button>
        </div>
      )}

      {/* Always mounted, so Upload Document works from either tab. */}
      {isAdmin && (
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.pptx,.txt,.md"
          aria-label="Brand document"
          onChange={(e) => handleFileUpload(e.target.files[0])}
          className="hidden"
        />
      )}

      {/* TAB 1: GUIDELINES & RULES */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-col gap-4 rounded-3xl border border-brand-line bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative min-w-[240px] flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
              />
              <input
                type="text"
                aria-label="Search brand knowledge"
                placeholder="Search rules, banned words, or claims..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-brand-line bg-brand-paper py-2 pl-9 pr-4 text-xs text-brand-obsidian placeholder-slate-500 outline-none transition focus:border-brand-obsidian focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Category Filter */}
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-brand-muted" />
                <select
                  value={selectedType}
                  aria-label="Filter by category"
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-semibold text-brand-obsidian outline-none focus:border-brand-obsidian"
                >
                  {KNOWLEDGE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter (Admin only) */}
              {isAdmin && (
                <select
                  value={selectedStatus}
                  aria-label="Filter by status"
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-semibold text-brand-obsidian outline-none focus:border-brand-obsidian"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="DRAFT">Pending Approval (DRAFT)</option>
                  <option value="APPROVED">Live (APPROVED)</option>
                  <option value="DISABLED">Disabled</option>
                </select>
              )}
            </div>
          </div>

          {/* Bulk Selection Bar (Admin only) */}
          {isAdmin && draftCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-600" />
                <span>
                  <strong>{draftCount} AI-extracted items</strong> are waiting for human review.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSelectAllDrafts}
                  className="rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100/50"
                >
                  {selectedIds.size === draftCount ? 'Deselect All' : 'Select All Drafts'}
                </button>
                {selectedIds.size > 0 && (
                  <button
                    onClick={handleBulkApprove}
                    disabled={bulkApproving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-obsidian px-3.5 py-1 font-bold text-brand-lime shadow-xs hover:bg-brand-obsidianHover disabled:opacity-50"
                  >
                    <Check size={14} />
                    <span>Approve Selected ({selectedIds.size})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Items Grid */}
          {loading && !loaded ? (
            <SkeletonCards
              label="Loading brand knowledge"
              count={6}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            />
          ) : error ? (
            <ErrorState
              title="Brand knowledge could not be loaded"
              message={error}
              onRetry={fetchData}
            />
          ) : items.length === 0 && hasFilters ? (
            <EmptyState
              icon={Search}
              title="No items match"
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-brand-line bg-white px-4 py-2 text-sm font-bold text-brand-obsidian hover:bg-brand-sageLight"
                >
                  Clear search and filters
                </button>
              }
            >
              Try another search, category or status.
            </EmptyState>
          ) : items.length === 0 ? (
            <EmptyState icon={BookOpen} title="No brand knowledge yet">
              {isAdmin
                ? 'Upload a brand guide or add a rule by hand. Uploaded rules stay drafts until you approve them.'
                : 'Your workspace administrator has not approved any brand guidelines yet.'}
            </EmptyState>
          ) : (
            <div
              aria-busy={loading}
              className={`grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                loading ? 'opacity-60' : ''
              }`}
            >
              {items.map((item) => {
                const isSelected = selectedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`relative flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-xs transition hover:border-brand-obsidian hover:shadow-md ${
                      isSelected
                        ? 'border-brand-obsidian ring-2 ring-brand-obsidian/20'
                        : item.status === 'DRAFT'
                        ? 'border-amber-200 bg-amber-50/20'
                        : 'border-brand-line'
                    }`}
                  >
                    <div>
                      {/* Top Bar: Checkbox + Tags */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {isAdmin && item.status === 'DRAFT' && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              aria-label={`Select ${item.title}`}
                              onChange={() => toggleSelect(item.id)}
                              className="h-4 w-4 rounded border-slate-300 text-brand-obsidian focus:ring-brand-obsidian"
                            />
                          )}
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                              TYPE_STYLES[item.type] || 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.type.replace('_', ' ')}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.status === 'APPROVED'
                              ? 'border border-brand-sage bg-brand-sageLight text-brand-forest'
                              : item.status === 'DRAFT'
                              ? 'border border-amber-300 bg-amber-100 text-amber-900'
                              : 'border border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.status === 'APPROVED' ? (
                            <CheckCircle2 size={11} />
                          ) : item.status === 'DRAFT' ? (
                            <Clock size={11} />
                          ) : (
                            <Ban size={11} />
                          )}
                          {item.status}
                        </span>
                      </div>

                      {/* Title & Body */}
                      <h2 className="mt-3 text-sm font-extrabold text-brand-obsidian leading-snug">
                        {item.title}
                      </h2>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {item.body}
                      </p>

                      {/* Source Quote / Citation (If extracted) */}
                      {item.sourceQuote && (
                        <div className="mt-3 rounded-xl border border-brand-line bg-brand-paper p-2.5 text-[11px] text-slate-600 italic">
                          <p className="line-clamp-3">"{item.sourceQuote}"</p>
                          <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-brand-muted not-italic">
                            <span>
                              {item.document?.fileName || 'Source doc'}
                              {item.sourcePage ? ` (Page ${item.sourcePage})` : ''}
                            </span>
                            {item.confidence && (
                              <span className="text-brand-forest">
                                {Math.round(item.confidence * 100)}% confidence
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Admin Actions Footer */}
                    {isAdmin && (
                      <div className="mt-4 flex items-center justify-between border-t border-brand-line pt-3">
                        <div className="flex items-center gap-1">
                          {item.status === 'DRAFT' && (
                            <button
                              onClick={() => handleApprove(item.id)}
                              className="inline-flex items-center gap-1 rounded-xl bg-brand-obsidian px-3 py-1 text-xs font-bold text-brand-lime shadow-xs hover:bg-brand-obsidianHover"
                              title="Approve and publish to creators"
                            >
                              <Check size={13} />
                              <span>Approve</span>
                            </button>
                          )}
                          {item.status === 'APPROVED' && (
                            <button
                              onClick={() => handleDisable(item.id)}
                              className="rounded-xl border border-brand-line px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-brand-paper"
                              title="Disable this rule"
                            >
                              Disable
                            </button>
                          )}
                          {item.status === 'DISABLED' && (
                            <button
                              onClick={() => handleApprove(item.id)}
                              className="rounded-xl border border-brand-sage bg-brand-sageLight px-2.5 py-1 text-xs font-bold text-brand-forest hover:bg-brand-sage"
                              title="Re-enable rule"
                            >
                              Re-enable
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setModalForm({
                                type: item.type,
                                title: item.title,
                                body: item.body,
                                status: item.status,
                                evidenceUrl: item.evidenceUrl || '',
                              });
                              setShowCreateModal(true);
                            }}
                            className="rounded-lg p-1.5 text-brand-muted hover:bg-slate-100 hover:text-slate-800"
                            title="Edit rule"
                            aria-label={`Edit ${item.title}`}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete this rule?',
                                description: `“${item.title}” will no longer be used in brand checks.`,
                                confirmLabel: 'Delete rule',
                                onConfirm: () => handleDelete(item.id),
                              })
                            }
                            aria-label={`Delete ${item.title}`}
                            className="rounded-lg p-1.5 text-brand-muted hover:bg-rose-50 hover:text-rose-600"
                            title="Delete rule"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UPLOADED DOCUMENTS (ADMIN ONLY) */}
      {isAdmin && activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Drag & Drop Upload Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-3xl border-2 border-dashed p-8 text-center transition ${
              dragActive
                ? 'border-brand-obsidian bg-brand-sageLight'
                : 'border-brand-line bg-white hover:border-brand-obsidian hover:bg-brand-paper'
            }`}
          >
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-obsidian text-brand-lime shadow-xs">
              <Upload size={24} />
            </div>
            <p className="mt-3 text-sm font-bold text-brand-obsidian">
              Click to upload or drag &amp; drop brand files
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              Supports PDF, DOCX, PPTX, TXT, or MD up to 10 MB
            </p>
            {uploading && (
              <div className="mt-4 flex items-center justify-center gap-2 text-xs font-bold text-brand-obsidian">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-obsidian border-t-brand-lime" />
                <span>Extracting guidelines with AI... This takes a few seconds.</span>
              </div>
            )}
          </div>

          {/* Documents Table */}
          <div className="overflow-hidden rounded-3xl border border-brand-line bg-white shadow-xs">
            <div className="border-b border-brand-line bg-brand-paper px-6 py-4">
              <h2 className="text-sm font-bold text-brand-obsidian">
                Workspace Documents{loaded && ` (${documents.length})`}
              </h2>
            </div>

            {!loaded ? (
              <p className="p-8 text-center text-sm text-slate-600">
                {error ? 'Documents could not be loaded.' : 'Loading documents...'}
              </p>
            ) : documents.length === 0 ? (
              <div className="p-8 text-center text-xs text-brand-muted">
                No documents uploaded yet. Upload your first brand guide above.
              </div>
            ) : (
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="Workspace documents"
                tabIndex={0}
              >
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-brand-paper uppercase tracking-wider text-brand-muted">
                    <tr>
                      <th className="px-6 py-3 font-bold">File Name</th>
                      <th className="px-6 py-3 font-bold">Size</th>
                      <th className="px-6 py-3 font-bold">Status</th>
                      <th className="px-6 py-3 font-bold">Extracted Rules</th>
                      <th className="px-6 py-3 font-bold">Uploaded</th>
                      <th className="px-6 py-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-brand-paper">
                        <td className="px-6 py-3.5 font-bold text-brand-obsidian">
                          <div className="flex items-center gap-2">
                            <FileText size={16} className="text-brand-obsidian" />
                            <span>{doc.fileName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-brand-muted">
                          {Math.round(doc.sizeBytes / 1024)} KB
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              doc.status === 'EXTRACTED'
                                ? 'border border-brand-sage bg-brand-sageLight text-brand-forest'
                                : doc.status === 'EXTRACTING'
                                ? 'border border-amber-300 bg-amber-100 text-amber-900'
                                : 'border border-rose-200 bg-rose-50 text-rose-800'
                            }`}
                          >
                            {doc.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-brand-obsidian">
                          {doc._count?.knowledgeItems || 0}
                        </td>
                        <td className="px-6 py-3.5 text-brand-muted">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete this document?',
                                description: `“${doc.fileName}” and all rules linked to it will be deleted.`,
                                confirmLabel: 'Delete document',
                                onConfirm: () => handleDeleteDoc(doc.id),
                              })
                            }
                            aria-label={`Delete ${doc.fileName}`}
                            className="rounded-lg p-1.5 text-brand-muted hover:bg-rose-50 hover:text-rose-600"
                            title="Delete document"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showCreateModal && (
        <Modal
          title={editingItem ? 'Edit Knowledge Item' : 'Add Brand Rule Manually'}
          onClose={() => setShowCreateModal(false)}
        >
          <form onSubmit={handleSaveModal} className="mt-4 space-y-4">
            <div>
              <label htmlFor="item-type" className="text-xs font-bold text-brand-obsidian">
                Category
              </label>
              <select
                id="item-type"
                value={modalForm.type}
                onChange={(e) => setModalForm({ ...modalForm, type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-semibold text-brand-obsidian outline-none focus:border-brand-obsidian"
              >
                {KNOWLEDGE_TYPES.filter((t) => t.value !== 'ALL').map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-title" className="text-xs font-bold text-brand-obsidian">
                Headline / Title
              </label>
              <input
                id="item-title"
                type="text"
                required
                placeholder="e.g. Tone: Empathetic & Direct"
                value={modalForm.title}
                onChange={(e) => setModalForm({ ...modalForm, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs text-brand-obsidian outline-none focus:border-brand-obsidian"
              />
            </div>

            <div>
              <label htmlFor="item-body" className="text-xs font-bold text-brand-obsidian">
                Requirement / Description
              </label>
              <textarea
                id="item-body"
                rows={4}
                required
                placeholder="Explain the brand standard, prohibited terms, or certified facts clearly."
                value={modalForm.body}
                onChange={(e) => setModalForm({ ...modalForm, body: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs text-brand-obsidian outline-none focus:border-brand-obsidian"
              />
            </div>

            <div>
              <label htmlFor="item-evidence" className="text-xs font-bold text-brand-obsidian">
                Evidence URL (Optional)
              </label>
              <input
                id="item-evidence"
                type="url"
                placeholder="https://..."
                value={modalForm.evidenceUrl}
                onChange={(e) =>
                  setModalForm({ ...modalForm, evidenceUrl: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs text-brand-obsidian outline-none focus:border-brand-obsidian"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-brand-line pt-4">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-brand-line px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-brand-paper"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-lime px-4 py-2 text-xs font-bold text-brand-obsidian shadow-xs hover:bg-brand-limeHover"
              >
                {editingItem ? 'Save Changes' : 'Create Item'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {pendingDelete && (
        <ConfirmDialog {...pendingDelete} onClose={() => setPendingDelete(null)} />
      )}
    </div>
  );
}
