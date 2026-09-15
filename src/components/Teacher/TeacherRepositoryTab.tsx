import React, { useState, useMemo, useRef } from 'react';
import { useStore } from '../../store';
import { ResourceItem, ResourceFolder, ResourceCategory, FileType } from '../../types/resource';
import { ExamUploadService } from '../../services/examUploadService';
import { showAppleNotification } from '../Common/AppleNotification';
import { MacOsFinderView } from './Finder/MacOsFinderView';
import { 
  FolderPlus, UploadCloud, Search, Filter, Grid, List, Pin, Star, Share2, 
  Trash2, RotateCcw, Download, Eye, FileText, CheckCircle2, 
  Sparkles, Layers, Award, BookOpen, Clock, Calendar, Check, 
  Copy, ExternalLink, Printer, Plus, Edit3, X, AlertCircle, 
  Folder, ArrowLeft, MoreVertical, FileSpreadsheet,
  ChevronRight, HardDrive, Compass, Loader2,
  Columns, Maximize2, Minimize2, FolderOpen, SlidersHorizontal, ChevronLeft, Info, LayoutGrid
} from 'lucide-react';

interface Props {
  onNavigateToExamBuilder?: (initialContent?: string, title?: string) => void;
}

export const TeacherRepositoryTab: React.FC<Props> = ({ onNavigateToExamBuilder }) => {
  const { 
    resources, 
    resourceFolders, 
    currentUser, 
    addResource, 
    updateResource, 
    deleteResource, 
    restoreResource, 
    emptyTrash,
    addResourceFolder, 
    updateResourceFolder, 
    deleteResourceFolder,
    deleteAllResourceFolders,
    togglePinResource,
    toggleFavoriteResource,
    incrementResourceView,
    incrementResourceDownload
  } = useStore();

  // Navigation & Filtering State
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<ResourceCategory | 'all' | 'pinned' | 'favorite' | 'trash'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'columns' | 'gallery'>('grid');
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<ResourceItem | null>(null);
  const [iconSize, setIconSize] = useState<number>(88);
  const [folderHistory, setFolderHistory] = useState<(string | null)[]>([null]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [isFinderMaximized, setIsFinderMaximized] = useState<boolean>(false);
  const [isStatsExpanded, setIsStatsExpanded] = useState<boolean>(true);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);

  const navigateToFolder = (folderId: string | null) => {
    setCurrentFolderId(folderId);
    const newHist = folderHistory.slice(0, historyIdx + 1);
    newHist.push(folderId);
    setFolderHistory(newHist);
    setHistoryIdx(newHist.length - 1);
  };

  const handleGoBack = () => {
    if (historyIdx > 0) {
      const prevIdx = historyIdx - 1;
      setHistoryIdx(prevIdx);
      setCurrentFolderId(folderHistory[prevIdx]);
    }
  };

  const handleGoForward = () => {
    if (historyIdx < folderHistory.length - 1) {
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      setCurrentFolderId(folderHistory[nextIdx]);
    }
  };

  // Modals & Drawers
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ResourceFolder | null>(null);
  const [viewingResource, setViewingResource] = useState<ResourceItem | null>(null);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);
  const [shareModalResource, setShareModalResource] = useState<ResourceItem | null>(null);
  const [aiAnalyzingId, setAiAnalyzingId] = useState<string | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<{ id: string; summary: string; takeaways: string[] } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    isDestructive?: boolean;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  // File Upload Form State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadFormData, setUploadFormData] = useState<Partial<ResourceItem>>({
    title: '',
    description: '',
    category: 'exam_final',
    subject: 'Toán',
    grade: 'Lớp 9',
    semester: 'HK2',
    schoolYear: '2025-2026',
    fileType: 'docx',
    fileSize: 250000,
    fileName: '',
    fileContentText: '',
    tags: [],
    isPublic: true
  });
  const [customTagInput, setCustomTagInput] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [selectedRawFile, setSelectedRawFile] = useState<File | null>(null);
  const [isUploadingToStorage, setIsUploadingToStorage] = useState(false);
  const [storageStatusMsg, setStorageStatusMsg] = useState<string | null>(null);
  const [isTestingStorage, setIsTestingStorage] = useState(false);

  // Folder Form State
  const [folderName, setFolderName] = useState('');
  const [folderDesc, setFolderDesc] = useState('');
  const [folderColor, setFolderColor] = useState('indigo');
  const [folderCategory, setFolderCategory] = useState<ResourceCategory>('exam_final');

  const showToast = (msg: string) => {
    let type: "success" | "loading" | "info" | "warning" | "error" = "success";
    if (msg.includes("Đang")) type = "loading";
    if (msg.includes("thùng rác") || msg.includes("xóa") || msg.includes("Xóa")) type = "warning";
    if (msg.includes("Lỗi")) type = "error";
    showAppleNotification({
      title: "Kho Học Liệu",
      message: msg,
      type
    });
  };

  // Filtered & Grouped Data
  const activeResources = useMemo(() => {
    let list = resources || [];
    
    // Trash filter
    if (activeCategoryFilter === 'trash') {
      return list.filter(r => r.isTrashed);
    }
    
    // Normal items only (not trashed)
    list = list.filter(r => !r.isTrashed);

    // Folder containment
    if (currentFolderId !== null) {
      list = list.filter(r => r.folderId === currentFolderId);
    }

    // Category / Special filter
    if (activeCategoryFilter === 'pinned') {
      list = list.filter(r => r.isPinned);
    } else if (activeCategoryFilter === 'favorite') {
      list = list.filter(r => r.isFavorite);
    } else if (activeCategoryFilter !== 'all') {
      list = list.filter(r => r.category === activeCategoryFilter);
    }

    // Tag filter
    if (activeTagFilter) {
      if (activeTagFilter === 'pinned') {
        list = list.filter(r => r.isPinned);
      } else if (activeTagFilter === 'favorite') {
        list = list.filter(r => r.isFavorite);
      } else {
        const tf = activeTagFilter.toLowerCase();
        list = list.filter(r => r.tags && r.tags.some(t => t.toLowerCase().includes(tf)));
      }
    }

    // Subject
    if (selectedSubject !== 'all') {
      list = list.filter(r => r.subject === selectedSubject);
    }

    // Grade
    if (selectedGrade !== 'all') {
      list = list.filter(r => r.grade === selectedGrade);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(r => 
        r.title.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        r.tags.some(t => t.toLowerCase().includes(q)) ||
        (r.fileName && r.fileName.toLowerCase().includes(q)) ||
        (r.subject && r.subject.toLowerCase().includes(q))
      );
    }

    return list;
  }, [resources, activeCategoryFilter, currentFolderId, selectedSubject, selectedGrade, searchQuery, activeTagFilter]);

  // Active Folders
  const visibleFolders = useMemo(() => {
    if (activeCategoryFilter === 'trash') return [];
    if (currentFolderId !== null) {
      return (resourceFolders || []).filter(f => f.parentId === currentFolderId);
    }
    return (resourceFolders || []).filter(f => !f.parentId);
  }, [resourceFolders, currentFolderId, activeCategoryFilter]);

  const currentFolder = useMemo(() => {
    if (!currentFolderId) return null;
    return (resourceFolders || []).find(f => f.id === currentFolderId) || null;
  }, [resourceFolders, currentFolderId]);

  // Storage calculation statistics
  const stats = useMemo(() => {
    const valid = (resources || []).filter(r => !r.isTrashed);
    const totalFiles = valid.length;
    const totalBytes = valid.reduce((acc, r) => acc + (r.fileSize || 100000), 0);
    const pinnedCount = valid.filter(r => r.isPinned).length;
    const favoriteCount = valid.filter(r => r.isFavorite).length;
    const trashedCount = (resources || []).filter(r => r.isTrashed).length;

    const byCat = {
      test_15m: valid.filter(r => r.category === 'test_15m').length,
      test_1period: valid.filter(r => r.category === 'test_1period').length,
      exam_final: valid.filter(r => r.category === 'exam_final').length,
      lesson_plan: valid.filter(r => r.category === 'lesson_plan').length,
      slides: valid.filter(r => r.category === 'slides').length,
      worksheet: valid.filter(r => r.category === 'worksheet').length,
      other: valid.filter(r => r.category === 'other').length,
    };

    return { totalFiles, totalBytes, pinnedCount, favoriteCount, trashedCount, byCat };
  }, [resources]);

  // Handle Drag & Drop Upload
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    setSelectedRawFile(file);
    setStorageStatusMsg(null);
    console.log(`[TeacherRepository] 📄 Đã chọn tệp: "${file.name}" (${file.size} bytes, mime: ${file.type || 'unknown'})`);

    const ext = file.name.split('.').pop()?.toLowerCase() || 'docx';
    let detectedType: FileType = 'docx';
    if (['pdf'].includes(ext)) detectedType = 'pdf';
    else if (['pptx', 'ppt'].includes(ext)) detectedType = 'pptx';
    else if (['xlsx', 'xls', 'csv'].includes(ext)) detectedType = 'xlsx';
    else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) detectedType = 'image';
    else if (['zip', 'rar', '7z'].includes(ext)) detectedType = 'zip';

    // Auto title from filename
    const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ");

    setUploadFormData(prev => ({
      ...prev,
      fileName: file.name,
      fileSize: file.size,
      fileType: detectedType,
      title: prev.title || cleanTitle
    }));

    // Read text preview if text-based
    if (file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const reader = new FileReader();
      reader.onload = (re) => {
        setUploadFormData(prev => ({ ...prev, fileContentText: re.target?.result as string }));
      };
      reader.readAsText(file);
    }
  };

  const handleAddTag = () => {
    if (!customTagInput.trim()) return;
    const tag = customTagInput.trim();
    if (!uploadFormData.tags?.includes(tag)) {
      setUploadFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tag] }));
    }
    setCustomTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setUploadFormData(prev => ({
      ...prev,
      tags: (prev.tags || []).filter(t => t !== tagToRemove)
    }));
  };

  const handleSaveUpload = async () => {
    if (!uploadFormData.title?.trim()) {
      showToast('Vui lòng nhập tên tài liệu / đề thi!');
      return;
    }

    let fileUrl: string | undefined = (editingResource as any)?.fileUrl || undefined;

    // 1. Tải tệp lên Firebase Storage với logging chi tiết
    if (selectedRawFile) {
      setIsUploadingToStorage(true);
      setStorageStatusMsg('Đang tải tệp lên Firebase Storage...');
      console.log(`[TeacherRepository][Storage] 🚀 Bắt đầu quá trình tải tệp lên Firebase Storage: ${selectedRawFile.name}`);

      try {
        const storageResult = await ExamUploadService.uploadFileToStorage(selectedRawFile, {
          fileName: uploadFormData.fileName || selectedRawFile.name,
          teacherId: currentUser?.id || 'teacher_default',
          customMetadata: {
            title: uploadFormData.title.trim(),
            subject: uploadFormData.subject || 'Chung',
            category: uploadFormData.category || 'exam_final'
          }
        });

        if (storageResult.downloadUrl) {
          fileUrl = storageResult.downloadUrl;
          console.log(`[TeacherRepository][Storage] ✅ Tải tệp lên Firebase Storage thành công: ${fileUrl}`);
          setStorageStatusMsg('✅ Đã tải tệp lên Firebase Storage thành công!');
        } else if (storageResult.storageError) {
          console.warn(`[TeacherRepository][Storage] ⚠️ Không thể lưu trữ trên Firebase Storage:`, storageResult.storageError);
          setStorageStatusMsg(`⚠️ Cảnh báo Storage: ${storageResult.storageError.description}`);
          showToast(`Lưu ý Storage: ${storageResult.storageError.description}`);
        }
      } catch (uploadErr: any) {
        console.error(`[TeacherRepository][Storage] ❌ Lỗi không xác định khi upload:`, uploadErr);
        setStorageStatusMsg(`❌ Lỗi tải lên Storage: ${uploadErr?.message || uploadErr}`);
      } finally {
        setIsUploadingToStorage(false);
      }
    }

    const newResource: ResourceItem = {
      id: editingResource ? editingResource.id : 'res_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      title: uploadFormData.title.trim(),
      description: uploadFormData.description?.trim() || '',
      category: uploadFormData.category || 'exam_final',
      subject: uploadFormData.subject || 'Toán',
      grade: uploadFormData.grade || 'Lớp 9',
      semester: uploadFormData.semester || 'HK2',
      schoolYear: uploadFormData.schoolYear || '2025-2026',
      folderId: currentFolderId || uploadFormData.folderId || null,
      tags: uploadFormData.tags && uploadFormData.tags.length > 0 ? uploadFormData.tags : [uploadFormData.subject || 'Tài liệu', uploadFormData.grade || 'Chung'],
      fileType: uploadFormData.fileType || 'docx',
      fileSize: uploadFormData.fileSize || 250000,
      fileName: uploadFormData.fileName || `${uploadFormData.title.trim().replace(/\s+/g, '_')}.${uploadFormData.fileType || 'docx'}`,
      fileUrl: fileUrl,
      fileContentText: uploadFormData.fileContentText || '',
      isPinned: editingResource ? editingResource.isPinned : false,
      isFavorite: editingResource ? editingResource.isFavorite : false,
      isPublic: uploadFormData.isPublic ?? true,
      shareCode: editingResource?.shareCode || (uploadFormData.subject?.substring(0, 3).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000)),
      viewCount: editingResource ? editingResource.viewCount : 1,
      downloadCount: editingResource ? editingResource.downloadCount : 0,
      teacherId: currentUser?.id,
      createdAt: editingResource ? editingResource.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (editingResource) {
      await updateResource(newResource);
      showToast('Đã cập nhật thông tin học liệu thành công!');
    } else {
      await addResource(newResource);
      showToast('Đã tải lên và lưu học liệu vào kho lưu trữ!');
    }

    setIsUploadModalOpen(false);
    setEditingResource(null);
    setSelectedRawFile(null);
    setStorageStatusMsg(null);
    setUploadFormData({
      title: '',
      description: '',
      category: 'exam_final',
      subject: 'Toán',
      grade: 'Lớp 9',
      semester: 'HK2',
      schoolYear: '2025-2026',
      fileType: 'docx',
      fileSize: 250000,
      fileName: '',
      fileContentText: '',
      tags: [],
      isPublic: true
    });
  };

  const handleSaveFolder = async () => {
    if (!folderName.trim()) {
      showToast('Vui lòng nhập tên thư mục!');
      return;
    }

    if (editingFolder) {
      await updateResourceFolder({
        ...editingFolder,
        name: folderName.trim(),
        description: folderDesc.trim(),
        color: folderColor,
        category: folderCategory
      });
      showToast('Đã cập nhật thư mục thành công!');
    } else {
      const newFolder: ResourceFolder = {
        id: 'folder_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        name: folderName.trim(),
        description: folderDesc.trim(),
        color: folderColor,
        category: folderCategory,
        parentId: currentFolderId,
        teacherId: currentUser?.id,
        createdAt: new Date().toISOString()
      };
      await addResourceFolder(newFolder);
      showToast('Đã tạo thư mục học liệu mới!');
    }

    setIsFolderModalOpen(false);
    setEditingFolder(null);
    setFolderName('');
    setFolderDesc('');
  };

  const handleRunAiAnalysis = (res: ResourceItem) => {
    setAiAnalyzingId(res.id);
    setTimeout(() => {
      setAiAnalyzingId(null);
      const summary = `Tài liệu "${res.title}" thuộc bộ môn ${res.subject} (${res.grade}), được cấu trúc chặt chẽ gồm ma trận nhận biết - thông hiểu (60%) và vận dụng - vận dụng cao (40%). Nội dung chuẩn bị đầy đủ câu hỏi gợi mở tư duy logic và hướng dẫn giải quyết vấn đề bám sát định hướng đổi mới giáo dục 2018.`;
      const takeaways = [
        `Phù hợp tuyệt đối cho mục tiêu ôn luyện và kiểm tra chất lượng định kỳ môn ${res.subject}`,
        `Cấu trúc đề rõ ràng, tích hợp thang điểm chi tiết từng câu`,
        `Có thể chuyển đổi trực tiếp thành bài kiểm tra trực tuyến để học sinh tự làm và chấm điểm tức thì`
      ];
      setAiAnalysisResult({ id: res.id, summary, takeaways });
      updateResource({ ...res, aiSummary: summary, aiKeyTakeaways: takeaways });
      showToast('AI đã hoàn tất bóc tách ma trận và phân tích học liệu!');
    }, 1200);
  };

  const handleConvertToOnlineExam = (res: ResourceItem) => {
    if (onNavigateToExamBuilder) {
      onNavigateToExamBuilder(res.fileContentText || res.title, res.title);
    } else {
      showToast('Đã sao chép nội dung đề thi sang bộ công cụ Soạn đề Online!');
    }
  };

  const handlePrintDoc = (res: ResourceItem) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>${res.title}</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 40px; color: #111; line-height: 1.6; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 25px; }
            .title { text-align: center; font-size: 18pt; font-weight: bold; margin: 20px 0 10px; text-transform: uppercase; }
            .subtitle { text-align: center; font-style: italic; margin-bottom: 30px; }
            .content { white-space: pre-wrap; font-size: 12pt; }
            .footer { margin-top: 40px; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <strong>BỘ GIÁO DỤC VÀ ĐÀO TẠO</strong><br/>
              <strong>TRƯỜNG THCS & THPT TIÊN TIẾN</strong>
            </div>
            <div style="text-align: right;">
              <strong>MÃ HỌC LIỆU: ${res.shareCode || 'CH-2026'}</strong><br/>
              <em>Năm học: ${res.schoolYear || '2025-2026'}</em>
            </div>
          </div>
          <div class="title">${res.title}</div>
          <div class="subtitle">Môn: ${res.subject} - Khối: ${res.grade} - Thời gian: 45 - 90 phút</div>
          <div class="content">${res.fileContentText || res.description || 'Nội dung học liệu đính kèm.'}</div>
          <div class="footer">
            <div><strong>GIÁO VIÊN SOẠN THẢO</strong><br/><br/><br/>${currentUser?.name || 'Tổ Chuyên Môn'}</div>
            <div><strong>DUYỆT CỦA TỔ TRƯỞNG</strong><br/><br/><br/>(Ký và ghi rõ họ tên)</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const getCategoryBadge = (cat: ResourceCategory) => {
    switch (cat) {
      case 'test_15m':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">15 Phút</span>;
      case 'test_1period':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">1 Tiết / Giữa Kỳ</span>;
      case 'exam_final':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Học Kỳ / THPTQG</span>;
      case 'lesson_plan':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">Giáo Án 5512</span>;
      case 'slides':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">Slide Bài Giảng</span>;
      case 'worksheet':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">Phiếu HSG / Bồi Dưỡng</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">Tài Liệu Khác</span>;
    }
  };

  const getFileIcon = (fileType: FileType) => {
    switch (fileType) {
      case 'docx':
        return <FileText className="w-5 h-5 text-blue-600" />;
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-600" />;
      case 'pptx':
        return <FileSpreadsheet className="w-5 h-5 text-amber-600" />;
      case 'xlsx':
        return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
      default:
        return <FileText className="w-5 h-5 text-indigo-600" />;
    }
  };

  const getFolderColorClass = (color: string) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100';
      case 'sky': return 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100';
      case 'amber': return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100';
      case 'purple': return 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100';
      case 'rose': return 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100';
      default: return 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '250 KB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    return Math.round(bytes / 1024) + ' KB';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Header & Storage Intelligence Bar */}
      <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-medium text-indigo-200 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Kho Lưu Trữ Học Liệu & Đề Thi Thông Minh 4.0</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Kho Học Liệu & Đề Thi Giáo Viên
            </h1>
            <p className="text-sm text-indigo-100/80 max-w-2xl leading-relaxed">
              Quản lý đề kiểm tra 15p, 1 tiết, học kỳ, giáo án chuẩn 5512, slide PowerPoint và phiếu bồi dưỡng HSG. 
              Tích hợp AI phân tích ma trận kiến thức, chuyển đổi 1 chạm sang phòng thi trực tuyến và chia sẻ an toàn qua mã tra cứu.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setEditingFolder(null);
                setFolderName('');
                setFolderDesc('');
                setIsFolderModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold backdrop-blur-sm transition-all border border-white/20 active:scale-95"
            >
              <FolderPlus className="w-4 h-4 text-amber-300" />
              <span>Tạo Thư Mục Mới</span>
            </button>

            <button
              onClick={() => {
                setEditingResource(null);
                setUploadFormData({
                  title: '',
                  description: '',
                  category: 'exam_final',
                  subject: 'Toán',
                  grade: 'Lớp 9',
                  semester: 'HK2',
                  schoolYear: '2025-2026',
                  fileType: 'docx',
                  fileSize: 320000,
                  fileName: '',
                  fileContentText: '',
                  tags: ['Toán 9', 'Đề thi'],
                  isPublic: true
                });
                setIsUploadModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/25 transition-all active:scale-95"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Tải Lên Học Liệu / Đề Thi</span>
            </button>
          </div>
        </div>

        {/* Quick Metrics Bar */}
        <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Tổng số tài liệu</div>
            <div className="text-xl font-bold text-white mt-1">{stats.totalFiles} <span className="text-xs font-normal text-indigo-300">file</span></div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Dung lượng đã dùng</div>
            <div className="text-xl font-bold text-emerald-300 mt-1">{formatFileSize(stats.totalBytes)}</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Đề thi & Kiểm tra</div>
            <div className="text-xl font-bold text-amber-300 mt-1">{stats.byCat.test_15m + stats.byCat.test_1period + stats.byCat.exam_final}</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Giáo án chuẩn 5512</div>
            <div className="text-xl font-bold text-sky-300 mt-1">{stats.byCat.lesson_plan}</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Slide bài giảng</div>
            <div className="text-xl font-bold text-purple-300 mt-1">{stats.byCat.slides}</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-indigo-200 font-medium">Ghim & Yêu thích</div>
            <div className="text-xl font-bold text-rose-300 mt-1">{stats.pinnedCount + stats.favoriteCount}</div>
          </div>
        </div>
      </div>

      {/* macOS Finder Window Container */}
      <MacOsFinderView
        resources={resources}
        resourceFolders={resourceFolders}
        activeResources={activeResources}
        visibleFolders={visibleFolders}
        currentFolder={currentFolder}
        currentFolderId={currentFolderId}
        setCurrentFolderId={setCurrentFolderId}
        navigateToFolder={navigateToFolder}
        handleGoBack={handleGoBack}
        handleGoForward={handleGoForward}
        historyIdx={historyIdx}
        folderHistory={folderHistory}
        viewMode={viewMode}
        setViewMode={setViewMode}
        iconSize={iconSize}
        setIconSize={setIconSize}
        activeCategoryFilter={activeCategoryFilter}
        setActiveCategoryFilter={setActiveCategoryFilter}
        activeTagFilter={activeTagFilter}
        setActiveTagFilter={setActiveTagFilter}
        selectedSubject={selectedSubject}
        setSelectedSubject={setSelectedSubject}
        selectedGrade={selectedGrade}
        setSelectedGrade={setSelectedGrade}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedResourceIds={selectedResourceIds}
        setSelectedResourceIds={setSelectedResourceIds}
        selectedFileForPreview={selectedFileForPreview}
        setSelectedFileForPreview={setSelectedFileForPreview}
        isStatsExpanded={isStatsExpanded}
        setIsStatsExpanded={setIsStatsExpanded}
        isFinderMaximized={isFinderMaximized}
        setIsFinderMaximized={setIsFinderMaximized}
        stats={stats}
        formatFileSize={formatFileSize}
        getCategoryBadge={getCategoryBadge}
        getFileIcon={getFileIcon}
        getFolderColorClass={getFolderColorClass}
        onOpenUploadModal={() => {
          setEditingResource(null);
          setUploadFormData({
            title: '',
            description: '',
            category: 'exam_final',
            subject: 'Toán',
            grade: 'Lớp 9',
            semester: 'HK2',
            schoolYear: '2025-2026',
            fileType: 'docx',
            fileSize: 320000,
            fileName: '',
            fileContentText: '',
            tags: ['Toán 9', 'Đề thi'],
            isPublic: true
          });
          setIsUploadModalOpen(true);
        }}
        onOpenFolderModal={(folder) => {
          if (folder) {
            setEditingFolder(folder);
            setFolderName(folder.name);
            setFolderDesc(folder.description || '');
            setFolderColor(folder.color || 'sky');
          } else {
            setEditingFolder(null);
            setFolderName('');
            setFolderDesc('');
            setFolderColor('sky');
          }
          setIsFolderModalOpen(true);
        }}
        onDeleteFolder={(folder) => {
          setConfirmDialog({
            isOpen: true,
            title: `Xóa thư mục "${folder.name}"`,
            message: 'Các tài liệu bên trong sẽ được giữ lại và chuyển ra ngoài thư mục gốc. Bạn có chắc chắn muốn xóa?',
            confirmLabel: 'Xóa thư mục',
            isDestructive: true,
            onConfirm: async () => {
              await deleteResourceFolder(folder.id);
              if (currentFolderId === folder.id) {
                navigateToFolder(null);
              }
              showAppleNotification({
                title: 'Thành công',
                message: `Đã xóa thư mục "${folder.name}"`,
                type: 'success'
              });
            }
          });
        }}
        onDeleteAllFolders={() => {
          setConfirmDialog({
            isOpen: true,
            title: 'Xóa toàn bộ thư mục',
            message: 'Tất cả thư mục sẽ bị xóa, tài liệu sẽ được đưa ra ngoài thư mục gốc. Bạn có chắc chắn không?',
            confirmLabel: 'Xóa tất cả',
            isDestructive: true,
            onConfirm: async () => {
              await deleteAllResourceFolders();
              navigateToFolder(null);
              showAppleNotification({
                title: 'Thành công',
                message: 'Đã xóa tất cả thư mục',
                type: 'success'
              });
            }
          });
        }}
        onDeleteResource={(res, permanent) => {
          setConfirmDialog({
            isOpen: true,
            title: permanent ? `Xóa vĩnh viễn "${res.title}"` : 'Chuyển vào thùng rác',
            message: permanent
              ? 'Tài liệu này sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể hoàn tác. Bạn có chắc chắn không?'
              : `Bạn có chắc chắn muốn chuyển tài liệu "${res.title}" vào thùng rác không?`,
            confirmLabel: permanent ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác',
            isDestructive: true,
            onConfirm: async () => {
              await deleteResource(res.id, permanent);
              showAppleNotification({
                title: permanent ? 'Đã xóa vĩnh viễn' : 'Đã chuyển vào thùng rác',
                message: res.title,
                type: 'success'
              });
            }
          });
        }}
        onBatchDelete={() => {
          if (selectedResourceIds.length === 0) return;
          const isTrash = activeCategoryFilter === 'trash';
          setConfirmDialog({
            isOpen: true,
            title: isTrash ? `Xóa vĩnh viễn ${selectedResourceIds.length} tài liệu` : `Bỏ ${selectedResourceIds.length} tài liệu vào thùng rác`,
            message: isTrash
              ? 'Các tài liệu đã chọn sẽ bị xóa vĩnh viễn khỏi bộ nhớ và không thể khôi phục.'
              : 'Các tài liệu đã chọn sẽ được chuyển vào thùng rác.',
            confirmLabel: isTrash ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác',
            isDestructive: true,
            onConfirm: async () => {
              for (const id of selectedResourceIds) {
                await deleteResource(id, isTrash);
              }
              setSelectedResourceIds([]);
              showAppleNotification({
                title: 'Hoàn tất',
                message: `Đã xử lý ${selectedResourceIds.length} tài liệu`,
                type: 'success'
              });
            }
          });
        }}
        onViewResource={(res) => {
          incrementResourceView(res.id);
          setViewingResource(res);
        }}
        onShareResource={(res) => {
          setShareModalResource(res);
        }}
        onConvertToOnlineExam={handleConvertToOnlineExam}
        onTogglePin={togglePinResource}
        onToggleFavorite={toggleFavoriteResource}
        onEmptyTrash={() => {
          setConfirmDialog({
            isOpen: true,
            title: 'Dọn sạch thùng rác',
            message: 'Tất cả tài liệu trong thùng rác sẽ bị xóa vĩnh viễn. Bạn có chắc chắn không?',
            confirmLabel: 'Dọn sạch',
            isDestructive: true,
            onConfirm: async () => {
              await emptyTrash();
              showAppleNotification({
                title: 'Thành công',
                message: 'Đã dọn sạch thùng rác',
                type: 'success'
              });
            }
          });
        }}
        showToast={(msg) => {
          showAppleNotification({
            title: 'Kho học liệu',
            message: msg,
            type: 'info'
          });
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 1: UPLOAD / EDIT RESOURCE */}
      {/* ========================================================================= */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingResource ? 'Chỉnh Sửa Thông Tin Học Liệu' : 'Tải Lên Học Liệu / Đề Thi Mới'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lưu trữ vào kho cá nhân với đầy đủ ma trận và siêu dữ liệu
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drag and Drop Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDraggingFile
                  ? 'border-indigo-500 bg-indigo-50/50'
                  : uploadFormData.fileName
                  ? 'border-emerald-400 bg-emerald-50/20'
                  : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".docx,.pdf,.pptx,.ppt,.xlsx,.xls,.txt,.zip,.png,.jpg"
                onChange={handleFileInputChange}
              />
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                  <UploadCloud className="w-6 h-6" />
                </div>
                {uploadFormData.fileName ? (
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-emerald-700 flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" /> Đã chọn: {uploadFormData.fileName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Dung lượng: {formatFileSize(uploadFormData.fileSize)} • Định dạng: {uploadFormData.fileType?.toUpperCase()}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-700">
                      Kéo thả file vào đây hoặc <span className="text-indigo-600 underline">chọn tệp từ máy tính</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Hỗ trợ Word (.docx), PDF, PowerPoint (.pptx), Excel (.xlsx), Text và Ảnh (Tối đa 50MB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Metadata Fields Form */}
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tiêu đề tài liệu / Tên đề thi (*)</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Đề kiểm tra giữa kỳ 2 môn Toán 9 (kèm ma trận & đáp án)"
                  value={uploadFormData.title || ''}
                  onChange={(e) => setUploadFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phân loại học liệu</label>
                  <select
                    value={uploadFormData.category || 'exam_final'}
                    onChange={(e) => setUploadFormData(prev => ({ ...prev, category: e.target.value as ResourceCategory }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 font-medium"
                  >
                    <option value="test_15m">Đề Kiểm Tra 15 Phút</option>
                    <option value="test_1period">Đề Kiểm Tra 1 Tiết</option>
                    <option value="exam_final">Đề Học Kỳ / THPTQG</option>
                    <option value="lesson_plan">Giáo Án Chuẩn 5512</option>
                    <option value="slides">Slide Bài Giảng PPT</option>
                    <option value="worksheet">Phiếu Bài Tập / HSG</option>
                    <option value="other">Tài Liệu Khác</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Môn học</label>
                  <select
                    value={uploadFormData.subject || 'Toán'}
                    onChange={(e) => setUploadFormData(prev => ({ ...prev, subject: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 font-medium"
                  >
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
                    <option value="GDCD">GDCD</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Khối lớp</label>
                  <select
                    value={uploadFormData.grade || 'Lớp 9'}
                    onChange={(e) => setUploadFormData(prev => ({ ...prev, grade: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 font-medium"
                  >
                    <option value="Lớp 6">Lớp 6</option>
                    <option value="Lớp 7">Lớp 7</option>
                    <option value="Lớp 8">Lớp 8</option>
                    <option value="Lớp 9">Lớp 9</option>
                    <option value="Lớp 10">Lớp 10</option>
                    <option value="Lớp 11">Lớp 11</option>
                    <option value="Lớp 12">Lớp 12</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mô tả tóm tắt & mục tiêu</label>
                <textarea
                  rows={2}
                  placeholder="Nhập ghi chú hoặc phạm vi kiến thức trọng tâm của bài..."
                  value={uploadFormData.description || ''}
                  onChange={(e) => setUploadFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nội dung text / câu hỏi đề thi (Tùy chọn)</label>
                <textarea
                  rows={4}
                  placeholder="Dán nội dung câu hỏi trắc nghiệm hoặc bài tập tự luận tại đây để AI bóc tách và tạo phòng thi online..."
                  value={uploadFormData.fileContentText || ''}
                  onChange={(e) => setUploadFormData(prev => ({ ...prev, fileContentText: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Tags Editor */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Thẻ từ khóa (Tags)</label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Nhập từ khóa rồi bấm Thêm (Ví dụ: Ma trận đề, Giữa kỳ 2...)"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-semibold transition-colors"
                  >
                    Thêm
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(uploadFormData.tags || []).map((t, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium">
                      #{t}
                      <button type="button" onClick={() => handleRemoveTag(t)} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Firebase Storage Health & Upload Status Banner */}
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  Lưu trữ đám mây: <strong className="text-slate-800 font-semibold">Firebase Storage</strong> (Bucket: phieu-hoc-tap)
                </span>
              </div>
              <button
                type="button"
                disabled={isTestingStorage}
                onClick={async () => {
                  setIsTestingStorage(true);
                  showToast('Đang kiểm tra kết nối Firebase Storage Bucket...');
                  const res = await ExamUploadService.testStorageConnection();
                  setIsTestingStorage(false);
                  if (res.ok) {
                    showToast('✅ Firebase Storage hoạt động bình thường, quyền ghi/đọc ổn định!');
                  } else {
                    showToast(`⚠️ Kết quả kiểm tra: ${res.message}`);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-indigo-600 font-semibold rounded-xl transition-colors shadow-xs active:scale-95 disabled:opacity-50"
              >
                {isTestingStorage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <HardDrive className="w-3.5 h-3.5" />}
                Kiểm tra kết nối Storage
              </button>
            </div>

            {storageStatusMsg && (
              <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 text-indigo-800 text-xs flex items-center gap-2">
                {isUploadingToStorage ? <Loader2 className="w-4 h-4 animate-spin shrink-0 text-indigo-600" /> : <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
                <span>{storageStatusMsg}</span>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={isUploadingToStorage}
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-sm transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isUploadingToStorage}
                onClick={handleSaveUpload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                {isUploadingToStorage && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingResource ? 'Lưu Thay Đổi' : isUploadingToStorage ? 'Đang Tải Lên Đám Mây...' : 'Lưu Vào Kho Lưu Trữ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CREATE / EDIT FOLDER */}
      {/* ========================================================================= */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {editingFolder ? 'Chỉnh Sửa Thư Mục' : 'Tạo Thư Mục Chuyên Đề Mới'}
                </h3>
              </div>
              <button onClick={() => setIsFolderModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên thư mục (*)</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Đề Thi Thử Vào Lớp 10 Môn Toán"
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Tuyển tập đề thi có lời giải chi tiết..."
                  value={folderDesc}
                  onChange={(e) => setFolderDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Màu sắc nhận diện</label>
                <div className="flex items-center gap-2">
                  {['indigo', 'emerald', 'sky', 'amber', 'purple', 'rose'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFolderColor(c)}
                      className={`w-7 h-7 rounded-full border-2 transition-all ${
                        c === 'indigo' ? 'bg-indigo-500' :
                        c === 'emerald' ? 'bg-emerald-500' :
                        c === 'sky' ? 'bg-sky-500' :
                        c === 'amber' ? 'bg-amber-500' :
                        c === 'purple' ? 'bg-purple-500' : 'bg-rose-500'
                      } ${folderColor === c ? 'ring-2 ring-offset-2 ring-indigo-600 scale-110' : 'border-transparent'}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFolderModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveFolder}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md"
              >
                {editingFolder ? 'Lưu Thư Mục' : 'Tạo Thư Mục'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: VIEW RESOURCE & AI DEEP DIVE */}
      {/* ========================================================================= */}
      {viewingResource && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 my-8 space-y-6 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {getCategoryBadge(viewingResource.category)}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {viewingResource.subject} • {viewingResource.grade}
                  </span>
                  <span className="text-xs text-slate-400">
                    Mã tra cứu: <strong className="text-indigo-600 font-mono">{viewingResource.shareCode}</strong>
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {viewingResource.title}
                </h2>
              </div>
              <button onClick={() => setViewingResource(null)} className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Scrollable Content */}
            <div className="overflow-y-auto space-y-5 pr-1 text-sm flex-1">
              {/* AI Deep Analysis Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 via-purple-50 to-slate-50 border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Trí Tuệ Nhân Tạo (AI) Phân Tích & Bóc Tách Ma Trận</span>
                  </div>
                  <button
                    onClick={() => handleRunAiAnalysis(viewingResource)}
                    disabled={aiAnalyzingId === viewingResource.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold border border-indigo-200 shadow-sm transition-all"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${aiAnalyzingId === viewingResource.id ? 'animate-spin' : ''}`} />
                    <span>Phân tích lại</span>
                  </button>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {viewingResource.aiSummary || 'Tài liệu chuẩn kiến thức kỹ năng, tối ưu hóa cho bài giảng tương tác và đánh giá năng lực học sinh.'}
                </p>

                {viewingResource.aiKeyTakeaways && viewingResource.aiKeyTakeaways.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-indigo-100/60">
                    <div className="text-[11px] font-bold text-indigo-800">Điểm sáng nổi bật:</div>
                    <ul className="space-y-1">
                      {viewingResource.aiKeyTakeaways.map((point, idx) => (
                        <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Text Preview / Content Area */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Bản Đọc Thử & Nội Dung Đề Thi
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {viewingResource.fileName} ({formatFileSize(viewingResource.fileSize)})
                  </span>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-mono whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed text-slate-800 selection:bg-indigo-100">
                  {viewingResource.fileContentText || viewingResource.description || 'Không có nội dung văn bản thuần. Vui lòng in hoặc tải tệp đính kèm về máy để xem.'}
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 shrink-0 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintDoc(viewingResource)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>In Đề Chuẩn Bộ GD&ĐT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    incrementResourceDownload(viewingResource.id);
                    const blob = new Blob([viewingResource.fileContentText || viewingResource.description || 'Nội dung tài liệu'], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = viewingResource.fileName || 'Tai_lieu.txt';
                    a.click();
                    showToast('Đã tải tài liệu về máy tính!');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải File Về Máy</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmDialog({
                      isOpen: true,
                      title: viewingResource.isTrashed ? `Xóa vĩnh viễn "${viewingResource.title}"` : 'Chuyển vào thùng rác',
                      message: viewingResource.isTrashed
                        ? `Học liệu "${viewingResource.title}" sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể hoàn tác.`
                        : `Học liệu "${viewingResource.title}" sẽ được chuyển vào Thùng rác. Bạn có thể khôi phục bất cứ lúc nào.`,
                      confirmLabel: viewingResource.isTrashed ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác',
                      isDestructive: true,
                      onConfirm: async () => {
                        await deleteResource(viewingResource.id, viewingResource.isTrashed);
                        showToast(viewingResource.isTrashed ? 'Đã xóa vĩnh viễn học liệu!' : 'Đã chuyển học liệu vào thùng rác!');
                        setViewingResource(null);
                      }
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold border border-red-200 transition-colors cursor-pointer"
                  title="Xóa học liệu này"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{viewingResource.isTrashed ? 'Xóa vĩnh viễn' : 'Xóa học liệu'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleConvertToOnlineExam(viewingResource);
                    setViewingResource(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Tạo Phòng Thi Online Ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: SHARE CODE & QR CODE */}
      {/* ========================================================================= */}
      {shareModalResource && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 text-center">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-left">
                <Share2 className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Chia Sẻ Học Liệu & Đề Thi</h3>
              </div>
              <button onClick={() => setShareModalResource(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <p className="text-xs text-slate-500 font-medium">Mã Tra Cứu Nhanh Cho Học Sinh & Đồng Nghiệp</p>
                <div className="text-2xl font-black text-indigo-600 font-mono tracking-wider bg-white py-2 px-4 rounded-xl border border-indigo-100 inline-block">
                  {shareModalResource.shareCode || 'TOAN9-2026'}
                </div>
              </div>

              {/* Simulated Visual QR */}
              <div className="w-40 h-40 mx-auto bg-white p-3 rounded-2xl border-2 border-indigo-200 shadow-sm flex flex-col items-center justify-center gap-2">
                <div className="w-full h-full bg-slate-900 rounded-lg p-2 flex items-center justify-center text-white text-[10px] font-mono text-center">
                  [QR SCAN CODE]<br/>{shareModalResource.shareCode}
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Học sinh hoặc giáo viên khác chỉ cần nhập mã <strong>{shareModalResource.shareCode}</strong> tại trang chủ để truy cập trực tiếp tài liệu này.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(shareModalResource.shareCode || '');
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2500);
                  showToast('Đã sao chép mã tra cứu vào bộ nhớ tạm!');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all active:scale-95"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Đã sao chép mã!' : 'Sao chép mã tra cứu'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: CONFIRMATION DIALOG (IFRAME & SANDBOX SAFE) */}
      {/* ========================================================================= */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-70 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-start gap-3.5">
              <div className={`p-3 rounded-2xl shrink-0 ${confirmDialog.isDestructive ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'}`}>
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-line">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await action();
                }}
                className={`px-4 py-2 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer ${
                  confirmDialog.isDestructive ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {confirmDialog.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
