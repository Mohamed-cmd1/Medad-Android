import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  FolderInput,
  FolderPlus,
  PenTool,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { DocumentRecord, Folder, Language } from '../types';
import {
  formatBytes,
  formatDateShort,
  TranslationStrings,
} from '../i18n/translations';

interface LibraryScreenProps {
  t: TranslationStrings;
  lang: Language;
  documents: DocumentRecord[];
  folders: Folder[];
  onCreateFolder: (name: string) => void;
  onRenameDocument: (docId: string, newTitle: string) => void;
  onMoveDocument: (docId: string, folderId: string) => void;
  onDeleteDocument: (docId: string) => void;
  onOpenViewer: (doc: DocumentRecord) => void;
  onOpenEditor: (doc: DocumentRecord) => void;
  onDownloadPdf: (doc: DocumentRecord) => void;
  onSharePdf: (doc: DocumentRecord) => void;
}

type SortKey = 'newest' | 'name' | 'size';

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  t,
  lang,
  documents,
  folders,
  onCreateFolder,
  onRenameDocument,
  onMoveDocument,
  onDeleteDocument,
  onOpenViewer,
  onOpenEditor,
  onDownloadPdf,
  onSharePdf,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Modal state for rename / move / confirm delete
  const [renamingDoc, setRenamingDoc] = useState<DocumentRecord | null>(null);
  const [renameText, setRenameText] = useState('');
  const [movingDoc, setMovingDoc] = useState<DocumentRecord | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentRecord | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = documents.filter((d) => {
      const folderOk = selectedFolder === 'all' || d.folderId === selectedFolder;
      const queryOk = !q || d.title.toLowerCase().includes(q);
      return folderOk && queryOk;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'size') return b.sizeBytes - a.sizeBytes;
      return b.updatedAt - a.updatedAt;
    });
  }, [documents, selectedFolder, searchQuery, sortBy]);

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed);
    setNewFolderName('');
    setShowNewFolder(false);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header + Search + Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {t.libraryTitle}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[44px] ps-9 pe-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="newest">{t.sortNewest}</option>
            <option value="name">{t.sortName}</option>
            <option value="size">{t.sortSize}</option>
          </select>
        </div>
      </div>

      {/* Folder Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedFolder('all')}
          className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-medium shrink-0 cursor-pointer transition-colors ${
            selectedFolder === 'all'
              ? 'bg-purple-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
          }`}
        >
          {t.allFolders}
        </button>

        {folders.map((f) => {
          const active = selectedFolder === f.id;
          const label = lang === 'ar' ? f.nameAr || f.name : f.nameEn || f.name;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFolder(f.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-medium shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-purple-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowNewFolder((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30 flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{t.newFolder}</span>
        </button>
      </div>

      {/* Inline New Folder Creator */}
      {showNewFolder && (
        <form
          onSubmit={handleCreateFolderSubmit}
          className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 max-w-md"
        >
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t.folderNamePlaceholder}
            autoFocus
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-purple-600 text-white text-xs font-semibold cursor-pointer"
          >
            {t.create}
          </button>
          <button
            type="button"
            onClick={() => setShowNewFolder(false)}
            className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium cursor-pointer"
          >
            {t.cancel}
          </button>
        </form>
      )}

      {/* Documents List/Grid */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <FileText className="w-10 h-10 mx-auto text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            {t.noDocsInFolder}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const thumb = doc.pages[0]?.processedDataUrl;
            const folder = folders.find((f) => f.id === doc.folderId);
            const folderName = folder
              ? lang === 'ar'
                ? folder.nameAr || folder.name
                : folder.nameEn || folder.name
              : '';

            return (
              <div
                key={doc.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex gap-3.5 items-start">
                  <button
                    type="button"
                    onClick={() => onOpenViewer(doc)}
                    className="w-16 h-22 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    {thumb ? (
                      <img src={thumb} alt={doc.title} className="w-full h-full object-cover" />
                    ) : (
                      <FileText className="w-7 h-7 text-slate-400" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenViewer(doc)}
                      className="text-start w-full cursor-pointer"
                    >
                      <h2 className="font-semibold text-sm text-slate-900 dark:text-white truncate hover:text-purple-600 dark:hover:text-purple-400">
                        {doc.title}
                      </h2>
                    </button>

                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {doc.pageCount} {doc.pageCount === 1 ? t.pageUnit : t.pagesUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(doc.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateShort(doc.updatedAt, lang)}</span>
                      {folderName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[110px]">{folderName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Strip */}
                <div className="flex items-center justify-between gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenViewer(doc)}
                      className="min-h-[38px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      title={t.openInViewer}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.openInViewer}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenEditor(doc)}
                      className="min-h-[38px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      title={t.editAndSign}
                    >
                      <PenTool className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      <span className="hidden sm:inline">{t.editAndSign}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDownloadPdf(doc)}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title={t.exportAsPdf}
                      aria-label={t.exportAsPdf}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSharePdf(doc)}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title={t.shareDoc}
                      aria-label={t.shareDoc}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingDoc(doc);
                        setRenameText(doc.title);
                      }}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title={t.rename}
                      aria-label={t.rename}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovingDoc(doc)}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title={t.moveToFolder}
                      aria-label={t.moveToFolder}
                    >
                      <FolderInput className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingDoc(doc)}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      title={t.deleteDoc}
                      aria-label={t.deleteDoc}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rename Modal */}
      {renamingDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">{t.rename}</h3>
            <input
              type="text"
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              autoFocus
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenamingDoc(null)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (renameText.trim()) {
                    onRenameDocument(renamingDoc.id, renameText.trim());
                  }
                  setRenamingDoc(null);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-purple-600 text-white text-xs font-semibold cursor-pointer"
              >
                {t.rename}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move to Folder Modal */}
      {movingDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t.moveToFolder}
            </h3>
            <div className="space-y-2">
              {folders.map((f) => {
                const label = lang === 'ar' ? f.nameAr || f.name : f.nameEn || f.name;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onMoveDocument(movingDoc.id, f.id);
                      setMovingDoc(null);
                    }}
                    className={`w-full min-h-[44px] px-4 rounded-xl text-start text-sm font-medium border cursor-pointer ${
                      movingDoc.folderId === f.id
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMovingDoc(null)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t.deleteDoc}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.confirmDeleteDoc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingDoc(null)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDocument(deletingDoc.id);
                  setDeletingDoc(null);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                {t.deleteDoc}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
