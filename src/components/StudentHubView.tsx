import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Lock,
  Plus,
  Search,
  ThumbsUp,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { HubAccessMode, StudentHubMaterial } from '../types/campus';
import {
  formatBytes,
  formatDateTime,
  formatShortDate,
  readFileAsDataUrl,
  triggerDocumentDownload,
} from '../utils/fileHelpers';
import { StatusLabel } from './StatusLabel';

const MAX_PDF_SIZE = 10 * 1024 * 1024;

export function StudentHubView() {
  const {
    currentUser,
    store,
    addHubMaterial,
    toggleHubUpvote,
    requestHubAccess,
    resolveHubAccessRequest,
  } = useCampus();

  const [viewMode, setViewMode] = useState<'browse' | 'manage'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [accessFilter, setAccessFilter] = useState<'all' | HubAccessMode>('all');

  // Upload modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState(store.subjects[0]?.code || 'CS301');
  const [description, setDescription] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [accessMode, setAccessMode] = useState<HubAccessMode>('open');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Request access modal
  const [requestTarget, setRequestTarget] = useState<StudentHubMaterial | null>(null);
  const [requestMessage, setRequestMessage] = useState('');

  if (!currentUser) return null;

  const myUploadedMaterialIds = useMemo(
    () =>
      new Set(
        store.studentHub
          .filter((m) => m.uploadedById === currentUser.id)
          .map((m) => m.id)
      ),
    [store.studentHub, currentUser.id]
  );

  const incomingRequests = useMemo(
    () =>
      store.hubAccessRequests.filter((r) => myUploadedMaterialIds.has(r.materialId)),
    [store.hubAccessRequests, myUploadedMaterialIds]
  );

  const pendingIncomingCount = incomingRequests.filter((r) => r.status === 'pending').length;

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.studentHub.filter((item) => {
      if (subjectFilter !== 'All' && item.subjectCode !== subjectFilter) return false;
      if (accessFilter !== 'all' && item.accessMode !== accessFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subjectCode.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.uploadedByName.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [store.studentHub, searchQuery, subjectFilter, accessFilter]);

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please upload a PDF file (.pdf).');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      setUploadError('PDF exceeds the 10 MB limit.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!title.trim() || !selectedFile) {
      setUploadError('Please enter a title and select a PDF file.');
      return;
    }
    const sub = store.subjects.find((s) => s.code === subjectCode) || store.subjects[0];
    const dataUrl = await readFileAsDataUrl(selectedFile);
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    addHubMaterial({
      title: title.trim(),
      subjectCode: sub.code,
      subjectName: sub.name,
      description: description.trim() || 'Shared peer study resource.',
      keywords,
      fileName: selectedFile.name,
      fileSizeBytes: selectedFile.size,
      accessMode,
      dataUrl,
    });

    setTitle('');
    setDescription('');
    setKeywordsText('');
    setAccessMode('open');
    setSelectedFile(null);
    setShowUploadModal(false);
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    requestHubAccess(requestTarget.id, requestMessage);
    setRequestTarget(null);
    setRequestMessage('');
  };

  const getMaterialAccessState = (item: StudentHubMaterial) => {
    if (item.accessMode === 'open' || item.uploadedById === currentUser.id) {
      return { canDownload: true, reqStatus: null as 'pending' | 'approved' | 'denied' | null };
    }
    const req = store.hubAccessRequests.find(
      (r) => r.materialId === item.id && r.requesterId === currentUser.id
    );
    if (req?.status === 'approved') {
      return { canDownload: true, reqStatus: 'approved' as const };
    }
    return { canDownload: false, reqStatus: req?.status ?? null };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            Public Student Hub
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Collaborative PDF notes library with uploader-controlled Open Access or Request-to-Unlock permissions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setShowUploadModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Study PDF</span>
        </button>
      </div>

      {/* View Switcher: Browse vs Manage Access Requests */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2B2042] pb-3">
        <div className="inline-flex p-1 bg-[#161024] border border-[#2B2042] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode('browse')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'browse'
                ? 'bg-[#221738] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Study Materials ({store.studentHub.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('manage')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'manage'
                ? 'bg-[#221738] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Manage Access Requests ({pendingIncomingCount} pending)
          </button>
        </div>

        {viewMode === 'browse' && (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-200 focus:outline-none focus:border-rose-500"
            >
              <option value="All">All Subjects</option>
              {store.subjects.map((sub) => (
                <option key={sub.id} value={sub.code}>
                  {sub.code} · {sub.shortName}
                </option>
              ))}
            </select>

            <select
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value as 'all' | HubAccessMode)}
              className="px-3 py-1.5 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-200 focus:outline-none focus:border-rose-500"
            >
              <option value="all">All Access Types</option>
              <option value="open">Open to All</option>
              <option value="request_access">Request Access Only</option>
            </select>
          </div>
        )}
      </div>

      {viewMode === 'browse' ? (
        <>
          {/* Search Input */}
          <div className="relative max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by subject, title, keyword (e.g., graphs, normalization)..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {/* Materials Grid */}
          {filteredMaterials.length === 0 ? (
            <div className="p-12 text-center bg-[#161024] border border-[#2B2042] rounded-xl">
              <p className="text-sm text-slate-300 font-medium">No study materials found.</p>
              <p className="text-xs text-slate-500 mt-1">
                Try clearing filters or upload a new study PDF to help classmates.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredMaterials.map((item) => {
                const { canDownload, reqStatus } = getMaterialAccessState(item);
                const isUpvoted = item.upvotedBy.includes(currentUser.id);
                const isOwner = item.uploadedById === currentUser.id;

                return (
                  <div
                    key={item.id}
                    className="tech-surface-interactive border border-[#2B2042]/90 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">
                            {item.subjectCode} · {item.subjectName} · {formatBytes(item.fileSizeBytes)}
                          </p>
                          <h3 className="text-base font-semibold text-white mt-1 leading-snug">
                            {item.title}
                          </h3>
                        </div>

                        <div className="shrink-0">
                          {item.accessMode === 'open' ? (
                            <StatusLabel label="Open to All" tone="green" icon="unlock" />
                          ) : canDownload && !isOwner ? (
                            <StatusLabel label="Access Approved" tone="green" icon="unlock" />
                          ) : isOwner ? (
                            <StatusLabel label="Request Access (Owner)" tone="blue" icon="lock" />
                          ) : (
                            <StatusLabel label="Locked / Request Access" tone="amber" icon="lock" />
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-slate-400 mt-2.5 leading-relaxed">
                        {item.description}
                      </p>

                      {item.keywords.length > 0 && (
                        <p className="text-xs text-slate-500 mt-2.5">
                          Keywords: {item.keywords.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#2B2042] flex items-center justify-between gap-3 flex-wrap">
                      <span className="text-xs text-slate-400">
                        {item.uploadedByName} ({item.uploadedByRoleId}) · {formatShortDate(item.uploadedAt)}
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleHubUpvote(item.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            isUpvoted
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                              : 'bg-[#0E0819] border-[#2B2042] text-slate-300 hover:text-white'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">
                            Helpful ({item.upvotedBy.length})
                          </span>
                        </button>

                        {canDownload ? (
                          <button
                            type="button"
                            onClick={() =>
                              triggerDocumentDownload(
                                item.fileName,
                                item.title,
                                item.description,
                                item.dataUrl
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download PDF</span>
                          </button>
                        ) : reqStatus === 'pending' ? (
                          <StatusLabel label="Approval Pending" tone="amber" icon="clock" />
                        ) : reqStatus === 'denied' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRequestTarget(item);
                              setRequestMessage('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-200 bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 rounded-lg transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Denied · Request Again</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setRequestTarget(item);
                              setRequestMessage('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Request Access</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Manage Access Requests Panel */
        <div className="space-y-4">
          {incomingRequests.length === 0 ? (
            <div className="p-12 text-center bg-[#161024] border border-[#2B2042] rounded-xl">
              <p className="text-sm text-slate-300 font-medium">
                No access requests for your uploaded materials yet.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                When you upload a PDF with &ldquo;Request Access&rdquo;, student requests will appear here for approval.
              </p>
            </div>
          ) : (
            <div className="bg-[#161024] border border-[#2B2042] rounded-xl divide-y divide-[#2B2042]">
              {incomingRequests.map((req) => {
                const mat = store.studentHub.find((m) => m.id === req.materialId);
                return (
                  <div
                    key={req.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">
                          {req.requesterName}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {req.requesterRoleId}
                        </span>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs text-slate-400">
                          {formatDateTime(req.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-amber-300">
                        Requested PDF: {mat?.title || 'Study Material'}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">&ldquo;{req.message}&rdquo;</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => resolveHubAccessRequest(req.id, 'denied')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Deny</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => resolveHubAccessRequest(req.id, 'approved')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve Access</span>
                          </button>
                        </>
                      ) : req.status === 'approved' ? (
                        <StatusLabel label="Approved" tone="green" icon="unlock" />
                      ) : (
                        <StatusLabel label="Denied" tone="red" icon="lock" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Upload Material Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Upload Study Material (PDF)</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS301 Dynamic Programming Revision Sheet"
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Subject</label>
                <select
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                >
                  {store.subjects.map((sub) => (
                    <option key={sub.id} value={sub.code}>
                      {sub.code} — {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summarize topics covered in this PDF..."
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="graphs, dp, cheatsheet"
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Access Control Mode
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAccessMode('open')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      accessMode === 'open'
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                        : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Open to All</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Anyone can download immediately.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccessMode('request_access')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      accessMode === 'request_access'
                        ? 'bg-amber-500/10 border-amber-500/40 text-white'
                        : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Request Access</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Requires your approval per student.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  PDF Attachment
                </label>
                <label className="flex items-center justify-between gap-3 p-3.5 bg-[#0E0819] border border-dashed border-[#3B2C59] hover:border-rose-500/60 rounded-lg cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-300 truncate">
                      {selectedFile
                        ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                        : 'Choose .pdf file (max 10 MB)'}
                    </span>
                  </div>
                  <input type="file" accept=".pdf" onChange={handlePdfSelect} className="hidden" />
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Publish Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Access Modal */}
      {requestTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setRequestTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">Request PDF Access</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {requestTarget.title} · Uploaded by {requestTarget.uploadedByName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Short Message to Uploader (Optional)
                </label>
                <textarea
                  rows={3}
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  placeholder="e.g., Preparing for Friday's Unit Test, would appreciate access!"
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Send Access Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
