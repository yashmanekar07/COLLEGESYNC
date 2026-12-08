import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { FacultyVaultFile } from '../types/campus';
import {
  formatBytes,
  formatShortDate,
  readFileAsDataUrl,
  triggerDocumentDownload,
} from '../utils/fileHelpers';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['pdf', 'docx', 'pptx'] as const;

export function FacultyVaultView() {
  const { currentUser, store, addFacultyFile, deleteFacultyFile } = useCampus();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewFile, setPreviewFile] = useState<FacultyVaultFile | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FacultyVaultFile['category']>('Question Paper');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!currentUser || currentUser.role !== 'teacher') {
    return (
      <div className="p-8 border border-[#2B2042] bg-[#161024] rounded-xl text-sm text-rose-300">
        Access Denied: Faculty Vault is restricted exclusively to verified Faculty accounts.
      </div>
    );
  }

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.facultyVault.filter((file) => {
      if (categoryFilter !== 'All' && file.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        file.title.toLowerCase().includes(q) ||
        file.fileName.toLowerCase().includes(q) ||
        file.description.toLowerCase().includes(q) ||
        file.uploadedByName.toLowerCase().includes(q)
      );
    });
  }, [store.facultyVault, searchQuery, categoryFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !ALLOWED_EXTS.includes(ext as (typeof ALLOWED_EXTS)[number])) {
      setUploadError('Invalid file format. Only .pdf, .docx, and .pptx files are permitted.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError('File exceeds the 5 MB vault limit.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!title.trim() || !selectedFile) {
      setUploadError('Please provide a title and select a valid .pdf, .docx, or .pptx file.');
      return;
    }
    const ext = selectedFile.name.split('.').pop()?.toLowerCase() as 'pdf' | 'docx' | 'pptx';
    const dataUrl = await readFileAsDataUrl(selectedFile);

    addFacultyFile({
      title: title.trim(),
      category,
      description: description.trim() || 'Internal faculty document.',
      fileName: selectedFile.name,
      fileSizeBytes: selectedFile.size,
      fileType: ext,
      department: currentUser.department,
      dataUrl,
    });

    setTitle('');
    setDescription('');
    setSelectedFile(null);
    setShowUploadModal(false);
  };

  const categories = ['All', 'Question Paper', 'Circular', 'Audit Report', 'Lab Rubric', 'Other'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Private Faculty Vault
            </h2>
            <Lock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Teacher-to-teacher repository for question paper drafts, exam circulars, and departmental audits. Hidden from students.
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
          <span>Upload Faculty File</span>
        </button>
      </div>

      {/* Search & Category Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search drafts, circulars, filenames, faculty..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-slate-800 text-white border-slate-700'
                  : 'bg-[#161024] text-slate-400 border-[#2B2042] hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Vault File Grid */}
      {filteredFiles.length === 0 ? (
        <div className="p-12 text-center bg-[#161024] border border-[#2B2042] rounded-xl">
          <p className="text-sm text-slate-300 font-medium">No confidential files match your query.</p>
          <p className="text-xs text-slate-500 mt-1">
            Upload a .pdf, .docx, or .pptx file up to 5 MB to share with fellow faculty.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="tech-surface-interactive border border-[#2B2042]/90 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      {file.category} · {file.fileType.toUpperCase()} · {formatBytes(file.fileSizeBytes)}
                    </p>
                    <h3 className="text-base font-semibold text-white mt-1 leading-snug">
                      {file.title}
                    </h3>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0E0819] border border-[#2B2042] text-slate-300 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-sm text-slate-400 mt-2.5 leading-relaxed line-clamp-2">
                  {file.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#2B2042] flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400 truncate">
                  {file.uploadedByName} · {formatShortDate(file.uploadedAt)}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0E0819] border border-[#2B2042] rounded-lg transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Metadata</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDocumentDownload(
                        file.fileName,
                        file.title,
                        file.description,
                        file.dataUrl
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  {file.uploadedById === currentUser.id && (
                    <button
                      type="button"
                      onClick={() => deleteFacultyFile(file.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      aria-label={`Delete ${file.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Upload to Private Faculty Vault</h3>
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
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS303 Mid-Sem Question Paper Draft"
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FacultyVaultFile['category'])}
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                >
                  <option value="Question Paper">Question Paper</option>
                  <option value="Circular">Circular</option>
                  <option value="Audit Report">Audit Report</option>
                  <option value="Lab Rubric">Lab Rubric</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Description / Notes for Faculty
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add syllabus coverage, moderation instructions, or deadlines..."
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  File (.pdf, .docx, .pptx · Max 5 MB)
                </label>
                <label className="flex items-center justify-between gap-3 p-3.5 bg-[#0E0819] border border-dashed border-[#3B2C59] hover:border-rose-500/60 rounded-lg cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-300 truncate">
                      {selectedFile
                        ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                        : 'Click to select .pdf, .docx, or .pptx file'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.docx,.pptx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Upload to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Metadata Preview Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="w-full max-w-md bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">{previewFile.category}</p>
                <h3 className="text-lg font-semibold text-white mt-0.5">{previewFile.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs bg-[#0E0819] border border-[#2B2042] rounded-lg p-4">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Filename</span>
                <span className="font-mono text-slate-200 truncate">{previewFile.fileName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Format & Size</span>
                <span className="font-mono text-slate-200">
                  {previewFile.fileType.toUpperCase()} · {formatBytes(previewFile.fileSizeBytes)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Uploaded By</span>
                <span className="text-slate-200">{previewFile.uploadedByName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Department</span>
                <span className="text-slate-200">{previewFile.department}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Date</span>
                <span className="text-slate-200">{formatShortDate(previewFile.uploadedAt)}</span>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{previewFile.description}</p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDocumentDownload(
                    previewFile.fileName,
                    previewFile.title,
                    previewFile.description,
                    previewFile.dataUrl
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
