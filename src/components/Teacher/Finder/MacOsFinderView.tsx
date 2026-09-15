import React, { useState } from 'react';
import { 
  FolderPlus, UploadCloud, Search, Grid, List, Pin, Star, Share2, 
  Trash2, Download, Eye, FileText, CheckCircle2, 
  Sparkles, Layers, Award, BookOpen, Clock,
  ExternalLink, Edit3, X, Folder, ChevronRight, HardDrive, Compass,
  Columns, LayoutGrid, ChevronLeft, SlidersHorizontal, ArrowLeft
} from 'lucide-react';
import { ResourceItem, ResourceFolder, ResourceCategory, FileType } from '../../../types/resource';
import { MacOsFolderGraphic, MacOsFileGraphic } from './MacOsIcons';

export interface MacOsFinderViewProps {
  resources: ResourceItem[];
  resourceFolders: ResourceFolder[];
  activeResources: ResourceItem[];
  visibleFolders: ResourceFolder[];
  currentFolder: ResourceFolder | null;
  currentFolderId: string | null;
  setCurrentFolderId: (id: string | null) => void;
  navigateToFolder: (folderId: string | null) => void;
  handleGoBack: () => void;
  handleGoForward: () => void;
  historyIdx: number;
  folderHistory: (string | null)[];
  viewMode: 'grid' | 'list' | 'columns' | 'gallery';
  setViewMode: (mode: 'grid' | 'list' | 'columns' | 'gallery') => void;
  iconSize: number;
  setIconSize: (size: number) => void;
  activeCategoryFilter: ResourceCategory | 'all' | 'pinned' | 'favorite' | 'trash';
  setActiveCategoryFilter: (cat: any) => void;
  activeTagFilter: string | null;
  setActiveTagFilter: (tag: string | null) => void;
  selectedSubject: string;
  setSelectedSubject: (s: string) => void;
  selectedGrade: string;
  setSelectedGrade: (g: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedResourceIds: string[];
  setSelectedResourceIds: React.Dispatch<React.SetStateAction<string[]>>;
  selectedFileForPreview: ResourceItem | null;
  setSelectedFileForPreview: (res: ResourceItem | null) => void;
  isStatsExpanded: boolean;
  setIsStatsExpanded: (exp: boolean) => void;
  isFinderMaximized: boolean;
  setIsFinderMaximized: (max: boolean) => void;
  stats: any;
  formatFileSize: (bytes?: number) => string;
  getCategoryBadge: (cat: string) => React.ReactNode;
  getFileIcon: (type: FileType) => React.ReactNode;
  getFolderColorClass: (color: string) => string;
  onOpenUploadModal: () => void;
  onOpenFolderModal: (folder?: ResourceFolder | null) => void;
  onDeleteFolder: (folder: ResourceFolder) => void;
  onDeleteAllFolders: () => void;
  onDeleteResource: (res: ResourceItem, permanent?: boolean) => void;
  onBatchDelete: () => void;
  onViewResource: (res: ResourceItem) => void;
  onShareResource: (res: ResourceItem) => void;
  onConvertToOnlineExam: (res: ResourceItem) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onEmptyTrash: () => void;
  showToast: (msg: string) => void;
}

export const MacOsFinderView: React.FC<MacOsFinderViewProps> = ({
  resources,
  resourceFolders,
  activeResources,
  visibleFolders,
  currentFolder,
  currentFolderId,
  setCurrentFolderId,
  navigateToFolder,
  handleGoBack,
  handleGoForward,
  historyIdx,
  folderHistory,
  viewMode,
  setViewMode,
  iconSize,
  setIconSize,
  activeCategoryFilter,
  setActiveCategoryFilter,
  activeTagFilter,
  setActiveTagFilter,
  selectedSubject,
  setSelectedSubject,
  selectedGrade,
  setSelectedGrade,
  searchQuery,
  setSearchQuery,
  selectedResourceIds,
  setSelectedResourceIds,
  selectedFileForPreview,
  setSelectedFileForPreview,
  isStatsExpanded,
  setIsStatsExpanded,
  isFinderMaximized,
  setIsFinderMaximized,
  stats,
  formatFileSize,
  getCategoryBadge,
  getFileIcon,
  getFolderColorClass,
  onOpenUploadModal,
  onOpenFolderModal,
  onDeleteFolder,
  onDeleteAllFolders,
  onDeleteResource,
  onBatchDelete,
  onViewResource,
  onShareResource,
  onConvertToOnlineExam,
  onTogglePin,
  onToggleFavorite,
  onEmptyTrash,
  showToast
}) => {
  const activePreviewItem = selectedFileForPreview || (activeResources.length > 0 ? activeResources[0] : null);

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-[22px] border border-slate-300/80 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${isFinderMaximized ? 'fixed inset-2 md:inset-4 z-50' : 'min-h-[740px]'}`}>
      
      {/* ========================================================================= */}
      {/* macOS TITLEBAR & UNIFIED TOOLBAR */}
      {/* ========================================================================= */}
      <div className="bg-slate-100/90 dark:bg-slate-800/90 backdrop-blur-md px-4 py-3 border-b border-slate-200/90 dark:border-slate-700/80 flex items-center justify-between gap-3 flex-wrap select-none">
        
        {/* Left: Window Traffic Lights + Navigation Arrows + View Mode */}
        <div className="flex items-center gap-3 md:gap-4 flex-wrap">
          {/* Traffic light dots */}
          <div className="flex items-center gap-2 group/dots">
            <button
              type="button"
              onClick={() => {
                navigateToFolder(null);
                setActiveCategoryFilter('all');
                setActiveTagFilter(null);
                showToast('Đã quay về thư mục gốc Macintosh HD');
              }}
              className="w-3.5 h-3.5 rounded-full bg-[#ff5f56] border border-[#e0443e] flex items-center justify-center text-[8px] text-[#7d0000] opacity-90 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
              title="Đóng / Trở về gốc"
            >
              <span className="opacity-0 group-hover/dots:opacity-100 font-bold leading-none">✕</span>
            </button>
            <button
              type="button"
              onClick={() => setIsStatsExpanded(!isStatsExpanded)}
              className="w-3.5 h-3.5 rounded-full bg-[#ffbd2e] border border-[#dea123] flex items-center justify-center text-[9px] text-[#995700] opacity-90 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
              title="Thu gọn / Mở rộng bảng thống kê"
            >
              <span className="opacity-0 group-hover/dots:opacity-100 font-bold leading-none">−</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFinderMaximized(!isFinderMaximized)}
              className="w-3.5 h-3.5 rounded-full bg-[#27c93f] border border-[#1aab29] flex items-center justify-center text-[8px] text-[#006500] opacity-90 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
              title="Phóng to / Thu nhỏ cửa sổ Finder"
            >
              <span className="opacity-0 group-hover/dots:opacity-100 font-bold leading-none">＋</span>
            </button>
          </div>

          {/* Back / Forward arrows */}
          <div className="flex items-center gap-0.5 bg-white/90 dark:bg-slate-700/80 rounded-lg p-0.5 border border-slate-200 dark:border-slate-600 shadow-2xs">
            <button
              type="button"
              onClick={handleGoBack}
              disabled={historyIdx <= 0}
              className={`p-1 rounded-md transition-colors ${historyIdx > 0 ? 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 cursor-pointer' : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'}`}
              title="Quay lại (Back)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleGoForward}
              disabled={historyIdx >= folderHistory.length - 1}
              className={`p-1 rounded-md transition-colors ${historyIdx < folderHistory.length - 1 ? 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 cursor-pointer' : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'}`}
              title="Tiến tới (Forward)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 4-mode Segmented View Switcher */}
          <div className="flex items-center bg-slate-200/75 dark:bg-slate-700/75 rounded-lg p-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-inner">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs' : 'hover:text-slate-900'}`}
              title="Chế độ Biểu tượng (Icons)"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Biểu tượng</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs' : 'hover:text-slate-900'}`}
              title="Chế độ Danh sách (List)"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('columns')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'columns' ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs' : 'hover:text-slate-900'}`}
              title="Chế độ Cột (Miller Columns)"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cột</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'gallery' ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs' : 'hover:text-slate-900'}`}
              title="Chế độ Bộ sưu tập (Gallery)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bộ sưu tập</span>
            </button>
          </div>
        </div>

        {/* Center Title */}
        <div className="hidden lg:flex items-center gap-2 font-bold text-sm text-slate-800 dark:text-slate-100">
          <Folder className="w-4 h-4 text-sky-500 fill-sky-400" />
          <span>{currentFolder ? currentFolder.name : 'Macintosh HD — Kho Đề & Học Liệu'}</span>
          <span className="text-xs font-normal text-slate-400">({activeResources.length} tệp)</span>
        </div>

        {/* Right Toolbar Actions + Search */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenFolderModal(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200/80 dark:border-slate-600 shadow-2xs transition-all active:scale-95 cursor-pointer"
            title="Tạo Thư Mục Mới (Cmd+Shift+N)"
          >
            <FolderPlus className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">Thư mục mới</span>
          </button>

          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer"
            title="Tải lên tệp mới (Upload)"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tải lên</span>
          </button>

          {/* Search pill */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-28 sm:w-44 pl-8 pr-6 py-1 bg-white/95 dark:bg-slate-700/90 border border-slate-200 dark:border-slate-600 rounded-full text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:w-52 transition-all"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAIN FINDER BODY (2 PANES: SIDEBAR + CONTENT CANVAS) */}
      {/* ========================================================================= */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-[580px]">
        
        {/* macOS Translucent Left Sidebar */}
        <div className="md:col-span-3 lg:col-span-3 bg-slate-50/80 dark:bg-slate-900/60 border-r border-slate-200/80 dark:border-slate-800 p-3 space-y-4 overflow-y-auto max-h-[calc(100vh-240px)] select-none">
          
          {/* Section: ƯA THÍCH (Favorites) */}
          <div className="space-y-0.5">
            <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Ưa thích
            </div>
            
            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('all'); navigateToFolder(null); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'all' && currentFolderId === null && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Compass className={`w-3.5 h-3.5 ${activeCategoryFilter === 'all' && currentFolderId === null && !activeTagFilter ? 'text-white' : 'text-sky-500'}`} />
                <span className="truncate">Tất cả học liệu</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'all' && currentFolderId === null && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.totalFiles}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('exam_final'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'exam_final' && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Award className={`w-3.5 h-3.5 ${activeCategoryFilter === 'exam_final' && !activeTagFilter ? 'text-white' : 'text-emerald-500'}`} />
                <span className="truncate">Đề Thi Học Kỳ & THPT</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'exam_final' && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.byCat.exam_final}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('test_1period'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'test_1period' && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Clock className={`w-3.5 h-3.5 ${activeCategoryFilter === 'test_1period' && !activeTagFilter ? 'text-white' : 'text-sky-500'}`} />
                <span className="truncate">Đề Kiểm Tra 1 Tiết</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'test_1period' && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.byCat.test_1period}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('test_15m'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'test_15m' && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <CheckCircle2 className={`w-3.5 h-3.5 ${activeCategoryFilter === 'test_15m' && !activeTagFilter ? 'text-white' : 'text-amber-500'}`} />
                <span className="truncate">Đề Kiểm Tra 15 Phút</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'test_15m' && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.byCat.test_15m}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('lesson_plan'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'lesson_plan' && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <BookOpen className={`w-3.5 h-3.5 ${activeCategoryFilter === 'lesson_plan' && !activeTagFilter ? 'text-white' : 'text-indigo-500'}`} />
                <span className="truncate">Giáo Án Chuẩn 5512</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'lesson_plan' && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.byCat.lesson_plan}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('slides'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'slides' && !activeTagFilter
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Layers className={`w-3.5 h-3.5 ${activeCategoryFilter === 'slides' && !activeTagFilter ? 'text-white' : 'text-purple-500'}`} />
                <span className="truncate">Slide Bài Giảng PPT</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'slides' && !activeTagFilter ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.byCat.slides}
              </span>
            </button>
          </div>

          {/* Section: THƯ MỤC CỦA TÔI (Folders) */}
          <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800">
            <div className="flex items-center justify-between px-2.5 py-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Thư mục của tôi
              </span>
              <button
                type="button"
                onClick={() => onOpenFolderModal(null)}
                className="p-1 rounded text-slate-400 hover:text-sky-600 hover:bg-slate-200/60 cursor-pointer"
                title="Tạo thư mục mới"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-0.5 max-h-48 overflow-y-auto">
              {(resourceFolders || []).map((f) => {
                const isCurrent = currentFolderId === f.id;
                const count = (resources || []).filter(r => r.folderId === f.id && !r.isTrashed).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      navigateToFolder(f.id);
                      setActiveCategoryFilter('all');
                      setActiveTagFilter(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-sky-500 text-white font-semibold shadow-xs'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Folder className={`w-3.5 h-3.5 fill-current ${isCurrent ? 'text-white' : 'text-sky-500'}`} />
                      <span className="truncate">{f.name}</span>
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isCurrent ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
              {(!resourceFolders || resourceFolders.length === 0) && (
                <div className="px-2.5 py-1.5 text-[11px] text-slate-400 italic">
                  Chưa có thư mục cá nhân
                </div>
              )}
            </div>
          </div>

          {/* Section: THẺ ĐÁNH DẤU (Tags) */}
          <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800">
            <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Thẻ đánh dấu
            </div>
            
            <div className="grid grid-cols-2 gap-1 px-1">
              <button
                type="button"
                onClick={() => setActiveTagFilter(activeTagFilter === 'quantrong' ? null : 'quantrong')}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'quantrong' ? 'bg-red-100 text-red-700 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-2xs" />
                <span>Quan trọng</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTagFilter(activeTagFilter === 'dangsoan' ? null : 'dangsoan')}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'dangsoan' ? 'bg-amber-100 text-amber-700 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-2xs" />
                <span>Đang soạn</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTagFilter(activeTagFilter === 'online' ? null : 'online')}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'online' ? 'bg-yellow-100 text-yellow-800 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shadow-2xs" />
                <span>Thi Online</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTagFilter(activeTagFilter === 'daduyet' ? null : 'daduyet')}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'daduyet' ? 'bg-emerald-100 text-emerald-700 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-2xs" />
                <span>Đã duyệt</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveCategoryFilter('pinned'); setActiveTagFilter('pinned'); }}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'pinned' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-2xs" />
                <span>Đã ghim</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveCategoryFilter('favorite'); setActiveTagFilter('favorite'); }}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${activeTagFilter === 'favorite' ? 'bg-purple-100 text-purple-700 font-bold' : 'text-slate-600 hover:bg-slate-200/60'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-2xs" />
                <span>Yêu thích</span>
              </button>
            </div>
          </div>

          {/* Section: VỊ TRÍ (Locations) */}
          <div className="space-y-0.5 pt-1 border-t border-slate-200/60 dark:border-slate-800">
            <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Vị trí
            </div>

            <button
              type="button"
              onClick={() => { setActiveCategoryFilter('trash'); setActiveTagFilter(null); }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeCategoryFilter === 'trash'
                  ? 'bg-red-500 text-white font-semibold shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Trash2 className={`w-3.5 h-3.5 ${activeCategoryFilter === 'trash' ? 'text-white' : 'text-red-500'}`} />
                <span className="truncate">Thùng rác</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategoryFilter === 'trash' ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'}`}>
                {stats.trashedCount}
              </span>
            </button>
          </div>

          {/* Capacity Meter */}
          <div className="p-2.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/60 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 font-medium">
              <span>Macintosh HD</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{formatFileSize(stats.totalBytes)}</span>
            </div>
            <div className="w-full bg-slate-300/80 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
              <div className="bg-sky-500 h-full rounded-full" style={{ width: '12%' }} />
            </div>
            <div className="text-[10px] text-slate-400">
              15 GB khả dụng • Đã đồng bộ an toàn
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT CONTENT CANVAS (VIEWS: GRID, LIST, COLUMNS, GALLERY) */}
        {/* ========================================================================= */}
        <div className="md:col-span-9 lg:col-span-9 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
          
          {/* Sub-header Filter & Batch Action Bar */}
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 bg-slate-50/40 dark:bg-slate-800/40">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-400 font-medium">Lọc nhanh:</span>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="py-1 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 font-medium"
              >
                <option value="all">Tất cả môn học</option>
                <option value="Toán">Toán</option>
                <option value="Ngữ Văn">Ngữ Văn</option>
                <option value="Tiếng Anh">Tiếng Anh</option>
                <option value="Vật Lý">Vật Lý</option>
                <option value="Hóa Học">Hóa Học</option>
                <option value="Sinh Học">Sinh Học</option>
                <option value="Lịch Sử">Lịch Sử</option>
                <option value="Địa Lý">Địa Lý</option>
                <option value="KHTN">KHTN</option>
                <option value="Tin Học">Tin Học</option>
              </select>

              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="py-1 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 font-medium"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value="Lớp 6">Lớp 6</option>
                <option value="Lớp 7">Lớp 7</option>
                <option value="Lớp 8">Lớp 8</option>
                <option value="Lớp 9">Lớp 9</option>
                <option value="Lớp 10">Lớp 10</option>
                <option value="Lớp 11">Lớp 11</option>
                <option value="Lớp 12">Lớp 12</option>
              </select>

              {activeTagFilter && (
                <button
                  type="button"
                  onClick={() => setActiveTagFilter(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-100 text-sky-700 font-semibold text-[11px] cursor-pointer"
                >
                  <span>Thẻ: {activeTagFilter}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Batch Selection Action Bar */}
            {selectedResourceIds.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-md border border-sky-200">
                  Đã chọn {selectedResourceIds.length} tệp
                </span>
                <button
                  type="button"
                  onClick={onBatchDelete}
                  className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {activeCategoryFilter === 'trash' ? 'Xóa vĩnh viễn' : 'Bỏ vào thùng rác'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResourceIds([])}
                  className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
            )}
          </div>

          {/* Current Folder Breadcrumb Bar */}
          {currentFolder && (
            <div className="px-4 py-2 bg-sky-50/60 dark:bg-sky-950/30 border-b border-sky-100 dark:border-sky-900/50 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs">
                <Folder className="w-4 h-4 text-sky-600 fill-sky-400" />
                <span className="font-bold text-slate-800 dark:text-slate-100">{currentFolder.name}</span>
                <span className="text-slate-400">({activeResources.length} tài liệu)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenFolderModal(currentFolder)}
                  className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  title="Sửa tên thư mục"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteFolder(currentFolder)}
                  className="p-1 rounded text-slate-500 hover:text-red-600 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  title="Xóa thư mục"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateToFolder(null)}
                  className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Thoát ra gốc
                </button>
              </div>
            </div>
          )}

          {/* View Container */}
          <div className="flex-1 p-4 overflow-y-auto max-h-[calc(100vh-280px)]">
            
            {/* Empty State */}
            {activeResources.length === 0 && visibleFolders.length === 0 && (
              <div className="py-20 text-center space-y-3">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto text-slate-400 shadow-inner">
                  {activeCategoryFilter === 'trash' ? <Trash2 className="w-8 h-8" /> : <BookOpen className="w-8 h-8" />}
                </div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {activeCategoryFilter === 'trash' ? 'Thùng rác trống' : 'Thư mục hiện tại trống'}
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {activeCategoryFilter === 'trash'
                    ? 'Không có tài liệu nào trong thùng rác.'
                    : 'Bấm nút "Tải lên" hoặc "Thư mục mới" trên thanh công cụ để bổ sung học liệu.'}
                </p>
                {activeCategoryFilter !== 'trash' && (
                  <button
                    type="button"
                    onClick={onOpenUploadModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Tải lên tài liệu ngay</span>
                  </button>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* 1. ICONS / GRID VIEW (macOS Desktop / Finder Grid) */}
            {/* ================================================================= */}
            {viewMode === 'grid' && (visibleFolders.length > 0 || activeResources.length > 0) && (
              <div className="space-y-6">
                
                {/* Folders in current directory */}
                {visibleFolders.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
                      <span>Thư mục ({visibleFolders.length})</span>
                      <button
                        type="button"
                        onClick={onDeleteAllFolders}
                        className="text-red-500 hover:text-red-700 text-[10px] font-semibold cursor-pointer"
                      >
                        Xóa tất cả thư mục
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                      {visibleFolders.map((f) => {
                        const itemCount = (resources || []).filter(r => r.folderId === f.id && !r.isTrashed).length;
                        return (
                          <div
                            key={f.id}
                            onClick={() => navigateToFolder(f.id)}
                            className="group flex flex-col items-center justify-center p-3 rounded-2xl hover:bg-sky-50/80 dark:hover:bg-slate-800/80 transition-all cursor-pointer text-center relative border border-transparent hover:border-sky-200 dark:hover:border-slate-700 shadow-2xs"
                          >
                            <MacOsFolderGraphic color={f.color || 'sky'} size={iconSize} />
                            <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 px-2 py-0.5 rounded-md group-hover:bg-sky-100/60 dark:group-hover:bg-slate-700">
                              {f.name}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              {itemCount} mục
                            </span>

                            {/* Quick folder action dots */}
                            <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 dark:bg-slate-800/90 rounded-md p-0.5 shadow-xs" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => onOpenFolderModal(f)}
                                className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                title="Sửa tên thư mục"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteFolder(f)}
                                className="p-1 rounded text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                title="Xóa thư mục"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Files in current directory */}
                {activeResources.length > 0 && (
                  <div className="space-y-2">
                    {visibleFolders.length > 0 && (
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
                        Tệp tài liệu ({activeResources.length})
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                      {activeResources.map((res) => {
                        const isSelected = selectedResourceIds.includes(res.id);
                        const isPreviewActive = selectedFileForPreview?.id === res.id;

                        return (
                          <div
                            key={res.id}
                            onClick={() => setSelectedFileForPreview(res)}
                            onDoubleClick={() => onViewResource(res)}
                            className={`group flex flex-col items-center justify-between p-3 rounded-2xl transition-all cursor-pointer text-center relative border ${
                              isPreviewActive
                                ? 'bg-sky-100/60 dark:bg-sky-950/40 border-sky-400 ring-2 ring-sky-400/40'
                                : isSelected
                                ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-300'
                                : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/70 border-transparent hover:border-slate-200 dark:hover:border-slate-700 shadow-2xs'
                            }`}
                          >
                            {/* Checkbox */}
                            <div className="absolute top-2 left-2 z-10" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedResourceIds(prev => [...prev, res.id]);
                                  } else {
                                    setSelectedResourceIds(prev => prev.filter(id => id !== res.id));
                                  }
                                }}
                                className="w-3.5 h-3.5 rounded text-sky-600 focus:ring-sky-500 border-slate-300 cursor-pointer"
                              />
                            </div>

                            {/* Pin / Star indicator badge */}
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              {res.isPinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-400" />}
                              {res.isFavorite && <Star className="w-3 h-3 text-rose-500 fill-rose-500" />}
                            </div>

                            {/* macOS File Icon */}
                            <div className="my-2">
                              <MacOsFileGraphic fileType={res.fileType} size={iconSize} />
                            </div>

                            {/* Title & Size */}
                            <div className="w-full">
                              <span className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-2 px-1 rounded leading-snug">
                                {res.title}
                              </span>
                              <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 mt-1 font-mono">
                                <span>{formatFileSize(res.fileSize)}</span>
                                <span>•</span>
                                <span>{res.subject}</span>
                              </div>
                            </div>

                            {/* Floating hover actions */}
                            <div className="absolute inset-x-2 bottom-2 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md rounded-xl p-1 shadow-md opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-1 border border-slate-200/80 dark:border-slate-700" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => onViewResource(res)}
                                className="p-1 rounded text-slate-600 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                title="Xem nhanh (Quick Look)"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onShareResource(res)}
                                className="p-1 rounded text-slate-600 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                title="Chia sẻ mã tra cứu / QR"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onConvertToOnlineExam(res)}
                                className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 cursor-pointer"
                                title="Chuyển sang Đề thi Trực Tuyến"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteResource(res, res.isTrashed)}
                                className="p-1 rounded text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 cursor-pointer"
                                title={res.isTrashed ? "Xóa vĩnh viễn" : "Bỏ vào thùng rác"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* 2. COLUMNS VIEW (macOS Miller Columns with Inspector Panel) */}
            {/* ================================================================= */}
            {viewMode === 'columns' && (
              <div className="grid grid-cols-1 md:grid-cols-12 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden min-h-[460px] bg-slate-50/40">
                
                {/* Column 1: Root Categories & Root Folders */}
                <div className="md:col-span-3 border-r border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-2 space-y-1 overflow-y-auto max-h-[500px]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Thư mục & Phân loại
                  </div>
                  <button
                    type="button"
                    onClick={() => { setActiveCategoryFilter('all'); navigateToFolder(null); }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeCategoryFilter === 'all' && currentFolderId === null ? 'bg-sky-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>📁 Tất cả tài liệu</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </button>

                  {(resourceFolders || []).map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => navigateToFolder(f.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                        currentFolderId === f.id ? 'bg-sky-500 text-white font-semibold' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">📂 {f.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                  ))}
                </div>

                {/* Column 2: Items in Selected Directory */}
                <div className="md:col-span-4 border-r border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-2 space-y-1 overflow-y-auto max-h-[500px]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Tệp trong mục ({activeResources.length})
                  </div>
                  {activeResources.map(res => {
                    const isSelected = selectedFileForPreview?.id === res.id;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => setSelectedFileForPreview(res)}
                        onDoubleClick={() => onViewResource(res)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                          isSelected ? 'bg-sky-500 text-white font-semibold shadow-xs' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          {getFileIcon(res.fileType)}
                          <span className="truncate">{res.title}</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                    );
                  })}
                  {activeResources.length === 0 && (
                    <div className="p-4 text-xs text-slate-400 text-center italic">
                      Mục này không có tệp nào
                    </div>
                  )}
                </div>

                {/* Column 3: The macOS File Inspector Pane */}
                <div className="md:col-span-5 bg-white dark:bg-slate-900 p-5 overflow-y-auto max-h-[500px] flex flex-col justify-between">
                  {activePreviewItem ? (
                    <div className="space-y-4">
                      <div className="flex flex-col items-center text-center p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <MacOsFileGraphic fileType={activePreviewItem.fileType} size={84} />
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-3 line-clamp-2">
                          {activePreviewItem.title}
                        </h4>
                        <span className="text-xs text-slate-400 font-mono mt-0.5">
                          {formatFileSize(activePreviewItem.fileSize)} • {activePreviewItem.fileType.toUpperCase()}
                        </span>
                      </div>

                      {/* Metadata Table */}
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Phân loại:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{getCategoryBadge(activePreviewItem.category)}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Môn học & Lớp:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{activePreviewItem.subject} • {activePreviewItem.grade}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Ngày tạo:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{new Date(activePreviewItem.createdAt).toLocaleDateString('vi-VN')}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Lượt xem:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{activePreviewItem.viewCount || 0} lượt</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="space-y-2 pt-2">
                        <button
                          type="button"
                          onClick={() => onViewResource(activePreviewItem)}
                          className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Xem nhanh (Quick Look)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onConvertToOnlineExam(activePreviewItem)}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Chuyển sang Đề thi Online</span>
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onShareResource(activePreviewItem)}
                            className="py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Chia sẻ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteResource(activePreviewItem, activePreviewItem.isTrashed)}
                            className="py-1.5 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                      Chọn một tệp để xem thông tin chi tiết (Inspector)
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* 3. LIST VIEW (macOS Detailed Table) */}
            {/* ================================================================= */}
            {viewMode === 'list' && activeResources.length > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={selectedResourceIds.length === activeResources.length && activeResources.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedResourceIds(activeResources.map(r => r.id));
                            else setSelectedResourceIds([]);
                          }}
                          className="w-3.5 h-3.5 rounded text-sky-600 border-slate-300 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Tên tài liệu</th>
                      <th className="py-2.5 px-3">Phân loại</th>
                      <th className="py-2.5 px-3">Môn / Lớp</th>
                      <th className="py-2.5 px-3">Dung lượng</th>
                      <th className="py-2.5 px-3">Lượt xem</th>
                      <th className="py-2.5 px-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {activeResources.map(res => {
                      const isSelected = selectedResourceIds.includes(res.id);
                      return (
                        <tr key={res.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${isSelected ? 'bg-sky-50/50 dark:bg-sky-950/30' : ''}`}>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedResourceIds(prev => [...prev, res.id]);
                                else setSelectedResourceIds(prev => prev.filter(id => id !== res.id));
                              }}
                              className="w-3.5 h-3.5 rounded text-sky-600 border-slate-300 cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="shrink-0">{getFileIcon(res.fileType)}</div>
                              <div className="min-w-0">
                                <span onClick={() => onViewResource(res)} className="font-semibold text-slate-800 dark:text-slate-200 hover:text-sky-600 cursor-pointer line-clamp-1">
                                  {res.title}
                                </span>
                                <span className="text-[10px] text-slate-400 truncate block">
                                  {res.fileName || 'Chưa đặt tên'} • {new Date(res.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">{getCategoryBadge(res.category)}</td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{res.subject} • {res.grade}</td>
                          <td className="py-2.5 px-3 text-slate-400 font-mono">{formatFileSize(res.fileSize)}</td>
                          <td className="py-2.5 px-3 text-slate-500">{res.viewCount || 0}</td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button type="button" onClick={() => onViewResource(res)} className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-slate-100 cursor-pointer" title="Xem nhanh">
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => onShareResource(res)} className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-slate-100 cursor-pointer" title="Chia sẻ">
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => onConvertToOnlineExam(res)} className="p-1 rounded text-emerald-600 hover:bg-emerald-50 cursor-pointer" title="Chuyển sang Đề thi Online">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => onDeleteResource(res, res.isTrashed)} className="p-1 rounded text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer" title="Xóa">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* ================================================================= */}
            {/* 4. GALLERY VIEW (macOS Spotlight Stage & Carousel) */}
            {/* ================================================================= */}
            {viewMode === 'gallery' && activeResources.length > 0 && (
              <div className="space-y-4">
                {activePreviewItem && (
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center gap-6 shadow-sm">
                    <div className="shrink-0">
                      <MacOsFileGraphic fileType={activePreviewItem.fileType} size={110} />
                    </div>
                    <div className="space-y-3 flex-1 min-w-0 text-center md:text-left">
                      <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
                        {getCategoryBadge(activePreviewItem.category)}
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                          {activePreviewItem.subject} • {activePreviewItem.grade}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {formatFileSize(activePreviewItem.fileSize)}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {activePreviewItem.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3">
                        {activePreviewItem.description || 'Chưa có mô tả chi tiết cho học liệu này.'}
                      </p>
                      <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap pt-2">
                        <button
                          type="button"
                          onClick={() => onViewResource(activePreviewItem)}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Xem nhanh tài liệu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onConvertToOnlineExam(activePreviewItem)}
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Chuyển sang Đề thi Online</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareResource(activePreviewItem)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Chia sẻ</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Horizontal Filmstrip */}
                <div className="flex items-center gap-3 overflow-x-auto py-2 px-1">
                  {activeResources.map(res => {
                    const isSelected = activePreviewItem?.id === res.id;
                    return (
                      <div
                        key={res.id}
                        onClick={() => setSelectedFileForPreview(res)}
                        className={`shrink-0 w-32 p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 ring-2 ring-sky-400/40 shadow-xs' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex justify-center mb-1.5">
                          <MacOsFileGraphic fileType={res.fileType} size={48} />
                        </div>
                        <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 line-clamp-1 block">
                          {res.title}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {formatFileSize(res.fileSize)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* macOS STATUS & PATH BAR (BOTTOM) */}
          {/* ========================================================================= */}
          <div className="px-4 py-2 bg-slate-100/90 dark:bg-slate-800/90 border-t border-slate-200/90 dark:border-slate-700/80 flex items-center justify-between text-[11px] text-slate-500 select-none">
            {/* Left: Breadcrumbs trail */}
            <div className="flex items-center gap-1.5 truncate">
              <span className="hover:text-slate-800 cursor-pointer" onClick={() => navigateToFolder(null)}>Macintosh HD</span>
              <span>›</span>
              <span className="hover:text-slate-800 cursor-pointer" onClick={() => navigateToFolder(null)}>Kho Học Liệu</span>
              {currentFolder && (
                <>
                  <span>›</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{currentFolder.name}</span>
                </>
              )}
            </div>

            {/* Center: Count & capacity */}
            <div className="hidden sm:block text-slate-400">
              {activeResources.length} mục • {formatFileSize(stats.totalBytes)} khả dụng
            </div>

            {/* Right: Icon zoom slider */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3 h-3 text-slate-400" />
              <input
                type="range"
                min="60"
                max="105"
                value={iconSize}
                onChange={(e) => setIconSize(Number(e.target.value))}
                className="w-16 sm:w-20 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-600"
                title="Kích thước biểu tượng"
              />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
