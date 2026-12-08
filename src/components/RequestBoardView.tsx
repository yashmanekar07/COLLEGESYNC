import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Inbox,
  MessageSquare,
  Plus,
  Search,
  Send,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { NoteRequest } from '../types/campus';
import {
  formatBytes,
  formatDateTime,
  readFileAsDataUrl,
  triggerDocumentDownload,
} from '../utils/fileHelpers';
import { StatusLabel } from './StatusLabel';

export function RequestBoardView() {
  const { currentUser, students, store, createNoteRequest, fulfillNoteRequest } = useCampus();

  const [activeSubTab, setActiveSubTab] = useState<'public' | 'for-me' | 'sent'>('public');
  const [searchQuery, setSearchQuery] = useState('');

  // Create request modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [requestMode, setRequestMode] = useState<'public' | 'direct'>('public');
  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState(store.subjects[0]?.code || 'CS301');
  const [description, setDescription] = useState('');
  const [studentDropdownSearch, setStudentDropdownSearch] = useState('');
  const [selectedTargetStudentId, setSelectedTargetStudentId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Fulfill request modal
  const [fulfillTarget, setFulfillTarget] = useState<NoteRequest | null>(null);
  const [fulfillFile, setFulfillFile] = useState<File | null>(null);
  const [fulfillError, setFulfillError] = useState<string | null>(null);

  if (!currentUser) return null;

  const otherStudents = useMemo(
    () => students.filter((s) => s.id !== currentUser.id),
    [students, currentUser.id]
  );

  const filteredDropdownStudents = useMemo(() => {
    const q = studentDropdownSearch.trim().toLowerCase();
    if (!q) return otherStudents;
    return otherStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.roleId.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [otherStudents, studentDropdownSearch]);

  const publicRequests = useMemo(
    () => store.noteRequests.filter((r) => r.mode === 'public'),
    [store.noteRequests]
  );

  const requestsForMe = useMemo(
    () =>
      store.noteRequests.filter(
        (r) => r.mode === 'direct' && r.targetStudentId === currentUser.id
      ),
    [store.noteRequests, currentUser.id]
  );

  const mySentRequests = useMemo(
    () => store.noteRequests.filter((r) => r.requesterId === currentUser.id),
    [store.noteRequests, currentUser.id]
  );

  const openForMeCount = requestsForMe.filter((r) => r.status === 'open').length;

  const activeList = useMemo(() => {
    const base =
      activeSubTab === 'public'
        ? publicRequests
        : activeSubTab === 'for-me'
        ? requestsForMe
        : mySentRequests;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subjectCode.toLowerCase().includes(q) ||
        r.subjectName.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.requesterName.toLowerCase().includes(q)
    );
  }, [activeSubTab, publicRequests, requestsForMe, mySentRequests, searchQuery]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !description.trim()) {
      setFormError('Please provide a request title and short details.');
      return;
    }
    if (requestMode === 'direct' && !selectedTargetStudentId) {
      setFormError('Please select a target student from the list for a Direct Request.');
      return;
    }
    const sub = store.subjects.find((s) => s.code === subjectCode) || store.subjects[0];

    createNoteRequest({
      mode: requestMode,
      title: title.trim(),
      subjectCode: sub.code,
      subjectName: sub.name,
      description: description.trim(),
      targetStudentId: requestMode === 'direct' ? selectedTargetStudentId : undefined,
    });

    setTitle('');
    setDescription('');
    setSelectedTargetStudentId('');
    setStudentDropdownSearch('');
    setShowNewModal(false);
    setActiveSubTab(requestMode === 'public' ? 'public' : 'sent');
  };

  const handleFulfillFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFulfillError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setFulfillFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setFulfillError('Please attach a .pdf file to fulfill the request.');
      setFulfillFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFulfillError('PDF exceeds the 10 MB limit.');
      setFulfillFile(null);
      return;
    }
    setFulfillFile(file);
  };

  const handleFulfillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fulfillTarget || !fulfillFile) {
      setFulfillError('Please attach a PDF file.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(fulfillFile);
    fulfillNoteRequest(fulfillTarget.id, {
      fileName: fulfillFile.name,
      fileSizeBytes: fulfillFile.size,
      dataUrl,
    });
    setFulfillTarget(null);
    setFulfillFile(null);
    setFulfillError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            Student-to-Student Request Board
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Post open campus note requests or message a specific classmate directly for targeted help.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowNewModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Note Request</span>
        </button>
      </div>

      {/* Sub-navigation & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#2B2042] pb-3">
        <div className="inline-flex p-1 bg-[#161024] border border-[#2B2042] rounded-lg self-start flex-wrap">
          <button
            type="button"
            onClick={() => setActiveSubTab('public')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'public'
                ? 'bg-[#221738] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Public Board ({publicRequests.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('for-me')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'for-me'
                ? 'bg-[#221738] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Requests for Me ({openForMeCount} open)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('sent')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'sent'
                ? 'bg-[#221738] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>My Sent Requests ({mySentRequests.length})</span>
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter requests..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>
      </div>

      {/* Request Cards */}
      {activeList.length === 0 ? (
        <div className="p-12 text-center bg-[#161024] border border-[#2B2042] rounded-xl">
          <p className="text-sm text-slate-300 font-medium">
            {activeSubTab === 'for-me'
              ? 'No direct note requests assigned to you right now.'
              : activeSubTab === 'sent'
              ? 'You have not posted any note requests yet.'
              : 'No public requests match your filter.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Use &ldquo;New Note Request&rdquo; to ask the campus or a specific peer for help.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((req) => {
            const canFulfill =
              req.status === 'open' &&
              req.requesterId !== currentUser.id &&
              (req.mode === 'public' || req.targetStudentId === currentUser.id);

            return (
              <div
                key={req.id}
                className="tech-surface-interactive border border-[#2B2042]/90 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-slate-400">{req.subjectCode}</span>
                    <span className="text-xs text-slate-600">·</span>
                    <span className="text-xs text-slate-400">
                      {req.mode === 'direct'
                        ? `Direct to ${req.targetStudentName} (${req.targetStudentRoleId})`
                        : 'Public Campus Board'}
                    </span>
                    <span className="text-xs text-slate-600">·</span>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(req.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white">{req.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{req.description}</p>
                  <p className="text-xs text-slate-500">
                    Requested by {req.requesterName} ({req.requesterRoleId})
                    {req.status === 'fulfilled' && req.fulfilledByName
                      ? ` · Fulfilled by ${req.fulfilledByName}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {req.status === 'fulfilled' ? (
                    <>
                      <StatusLabel label="Fulfilled" tone="green" icon="check" />
                      {req.fulfilledFileName && (
                        <button
                          type="button"
                          onClick={() =>
                            triggerDocumentDownload(
                              req.fulfilledFileName!,
                              req.title,
                              req.description,
                              req.fulfilledDataUrl
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <StatusLabel label="Open" tone="amber" icon="clock" />
                      {canFulfill && (
                        <button
                          type="button"
                          onClick={() => {
                            setFulfillTarget(req);
                            setFulfillFile(null);
                            setFulfillError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Fulfill Request</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Request Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Create Note / Help Request</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRequestMode('public')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    requestMode === 'public'
                      ? 'bg-rose-500/15 border-rose-500/40 text-white'
                      : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                  }`}
                >
                  <p className="text-xs font-semibold">Public Request</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Visible on open campus board.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setRequestMode('direct')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    requestMode === 'direct'
                      ? 'bg-rose-500/15 border-rose-500/40 text-white'
                      : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                  }`}
                >
                  <p className="text-xs font-semibold">Direct to Student</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Targeted private peer request.
                  </p>
                </button>
              </div>

              {requestMode === 'direct' && (
                <div className="space-y-2 p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042]">
                  <label className="block text-xs font-medium text-slate-300">
                    Select Target Student (Searchable)
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentDropdownSearch}
                      onChange={(e) => setStudentDropdownSearch(e.target.value)}
                      placeholder="Search classmate by name or roll no..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div className="max-h-36 overflow-y-auto divide-y divide-[#2B2042] border border-[#2B2042] rounded-lg bg-[#161024]">
                    {filteredDropdownStudents.length === 0 ? (
                      <p className="p-2.5 text-xs text-slate-500">No matching students.</p>
                    ) : (
                      filteredDropdownStudents.map((stu) => {
                        const isSelected = selectedTargetStudentId === stu.id;
                        return (
                          <button
                            key={stu.id}
                            type="button"
                            onClick={() => setSelectedTargetStudentId(stu.id)}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-rose-500/20 text-rose-200'
                                : 'text-slate-300 hover:bg-[#1E1433]/60'
                            }`}
                          >
                            <span>
                              {stu.fullName}{' '}
                              <span className="font-mono text-slate-400">({stu.roleId})</span>
                            </span>
                            {isSelected && <UserCheck className="w-3.5 h-3.5 text-rose-400" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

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
                  Request Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Need CS302 B+ Tree Deletion Lecture Notes"
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify lecture date, topic, or numericals needed..."
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Post Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fulfill Request Modal */}
      {fulfillTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setFulfillTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">Fulfill Note Request</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  For {fulfillTarget.requesterName} · {fulfillTarget.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFulfillTarget(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {fulfillError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {fulfillError}
              </div>
            )}

            <form onSubmit={handleFulfillSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Attach PDF Notes
                </label>
                <label className="flex items-center justify-between gap-3 p-3.5 bg-[#0E0819] border border-dashed border-slate-700 hover:border-emerald-500/60 rounded-lg cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-300 truncate">
                      {fulfillFile
                        ? `${fulfillFile.name} (${formatBytes(fulfillFile.size)})`
                        : 'Select .pdf file to attach'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFulfillFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                >
                  Attach PDF & Mark Fulfilled
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
