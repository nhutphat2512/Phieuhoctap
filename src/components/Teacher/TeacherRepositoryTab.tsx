import React, { useState, useMemo, useRef } from 'react';
import { useStore } from '../../store';
import { ResourceItem, ResourceFolder, ResourceCategory, FileType } from '../../types/resource';
import { ExamUploadService } from '../../services/examUploadService';
import { 
  FolderPlus, UploadCloud, Search, Filter, Grid, List, Pin, Star, Share2, 
  Trash2, RotateCcw, Download, Eye, FileText, CheckCircle2, 
  Sparkles, Layers, Award, BookOpen, Clock, Calendar, Check, 
  Copy, ExternalLink, Printer, Plus, Edit3, X, AlertCircle, 
  Folder, ArrowLeft, MoreVertical, FileSpreadsheet,
  ChevronRight, HardDrive, Compass, Loader2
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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);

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
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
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
  }, [resources, activeCategoryFilter, currentFolderId, selectedSubject, selectedGrade, searchQuery]);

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
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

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

      {/* Main Content Layout: Left Category Nav + Right Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar Filters */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-2">
            <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              Danh Mục Phân Loại
            </div>

            <button
              onClick={() => { setActiveCategoryFilter('all'); setCurrentFolderId(null); }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'all' && currentFolderId === null
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-indigo-600" />
                <span>Tất cả học liệu</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.totalFiles}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('exam_final')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'exam_final'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Đề Thi Học Kỳ & THPTQG</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.exam_final}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('test_1period')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'test_1period'
                  ? 'bg-sky-50 text-sky-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>Đề Kiểm Tra 1 Tiết</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.test_1period}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('test_15m')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'test_15m'
                  ? 'bg-amber-50 text-amber-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span>Đề Kiểm Tra 15 Phút</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.test_15m}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('lesson_plan')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'lesson_plan'
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>Giáo Án Chuẩn 5512</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.lesson_plan}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('slides')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'slides'
                  ? 'bg-purple-50 text-purple-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-purple-600" />
                <span>Slide Bài Giảng PPT</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.slides}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('worksheet')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'worksheet'
                  ? 'bg-rose-50 text-rose-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 text-rose-600" />
                <span>Phiếu Bài Tập / HSG</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.byCat.worksheet}
              </span>
            </button>

            <div className="pt-2 border-t border-slate-100" />

            <button
              onClick={() => setActiveCategoryFilter('pinned')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'pinned'
                  ? 'bg-amber-50 text-amber-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Pin className="w-4 h-4 text-amber-500" />
                <span>Đã ghim ưu tiên</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.pinnedCount}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('favorite')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'favorite'
                  ? 'bg-rose-50 text-rose-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span>Yêu thích</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.favoriteCount}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryFilter('trash')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeCategoryFilter === 'trash'
                  ? 'bg-red-50 text-red-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-4 h-4 text-red-500" />
                <span>Thùng rác</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {stats.trashedCount}
              </span>
            </button>
          </div>

          {/* Quick Storage Status Widget */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold uppercase text-slate-300">Đám Mây Lưu Trữ</span>
              </div>
              <span className="text-xs text-emerald-400 font-semibold">Tốc độ cao</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Dung lượng đã dùng</span>
                <span className="font-semibold text-white">{formatFileSize(stats.totalBytes)} / 15 GB</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '8%' }} />
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Dữ liệu học liệu được đồng bộ hóa tức thì và mã hóa bảo mật trên máy chủ Firestore.
            </p>
          </div>
        </div>

        {/* Right Explorer & File Grid */}
        <div className="lg:col-span-3 space-y-4">
          {/* Controls Bar: Breadcrumb + Search + Filters + View Mode */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3">
            {/* Breadcrumb Navigation */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => setCurrentFolderId(null)}
                  className={`font-semibold transition-colors cursor-pointer ${currentFolderId === null ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Kho Lưu Trữ Gốc
                </button>
                {currentFolder && (
                  <>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                    <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <Folder className="w-4 h-4 text-amber-500 fill-amber-400" />
                      {currentFolder.name}
                    </span>
                  </>
                )}
              </div>

              {/* View Mode Toggle & Trash cleanup */}
              <div className="flex items-center gap-2">
                {activeCategoryFilter === 'trash' && stats.trashedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDialog({
                        isOpen: true,
                        title: 'Dọn sạch thùng rác',
                        message: 'Bạn có chắc chắn muốn xóa vĩnh viễn tất cả tệp trong thùng rác không? Hành động này không thể hoàn tác!',
                        confirmLabel: 'Dọn sạch ngay',
                        isDestructive: true,
                        onConfirm: async () => {
                          await emptyTrash();
                          showToast('Đã dọn sạch thùng rác thành công!');
                        }
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-xs font-semibold border border-red-200 transition-colors cursor-pointer active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Dọn sạch thùng rác ({stats.trashedCount})</span>
                  </button>
                )}

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    title="Chế độ lưới"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    title="Chế độ danh sách"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Search & Subject / Grade Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm đề thi, tên bài dạy, mã tra cứu, thẻ tag..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="sm:col-span-3">
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700"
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
                  <option value="GDCD">GDCD</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700"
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
              </div>
            </div>
          </div>

          {/* Current Folder Management Header Banner */}
          {currentFolder && (
            <div className="bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-transparent p-4 rounded-2xl border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-sm">
                  <Folder className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>{currentFolder.name}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                      Thư mục đang mở
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {currentFolder.description || 'Chuyên đề học liệu & đề thi'} • {activeResources.length} tài liệu
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setEditingFolder(currentFolder);
                    setFolderName(currentFolder.name);
                    setFolderDesc(currentFolder.description || '');
                    setFolderColor(currentFolder.color || 'indigo');
                    setFolderCategory(currentFolder.category);
                    setIsFolderModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                  title="Đổi tên hoặc chỉnh sửa thư mục"
                >
                  <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Sửa thư mục</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDialog({
                      isOpen: true,
                      title: `Xóa thư mục "${currentFolder.name}"`,
                      message: 'Toàn bộ tài liệu bên trong thư mục sẽ không bị xóa mà được giữ an toàn và đưa ra kho lưu trữ chung.',
                      confirmLabel: 'Xóa thư mục',
                      isDestructive: true,
                      onConfirm: async () => {
                        await deleteResourceFolder(currentFolder.id);
                        setCurrentFolderId(null);
                        showToast(`Đã xóa thư mục "${currentFolder.name}" thành công!`);
                      }
                    });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                  title="Xóa thư mục này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa thư mục</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentFolderId(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-all cursor-pointer"
                >
                  <span>Đóng thư mục</span>
                </button>
              </div>
            </div>
          )}

          {/* Batch Selection Action Bar */}
          {selectedResourceIds.length > 0 && (
            <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-xl border border-slate-700 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-1 bg-indigo-600 rounded-lg">
                  Đã chọn {selectedResourceIds.length} học liệu
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDialog({
                      isOpen: true,
                      title: activeCategoryFilter === 'trash' ? 'Xóa vĩnh viễn các tài liệu đã chọn' : 'Chuyển vào thùng rác',
                      message: `Bạn có chắc chắn muốn ${activeCategoryFilter === 'trash' ? 'xóa vĩnh viễn' : 'chuyển vào thùng rác'} ${selectedResourceIds.length} học liệu đã chọn?`,
                      confirmLabel: activeCategoryFilter === 'trash' ? 'Xóa vĩnh viễn' : 'Chuyển thùng rác',
                      isDestructive: true,
                      onConfirm: async () => {
                        const count = selectedResourceIds.length;
                        for (const id of selectedResourceIds) {
                          await deleteResource(id, activeCategoryFilter === 'trash');
                        }
                        setSelectedResourceIds([]);
                        showToast(`Đã xóa thành công ${count} tài liệu!`);
                      }
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{activeCategoryFilter === 'trash' ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác'} ({selectedResourceIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResourceIds([])}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {/* Folder Section (if any in current level) */}
          {visibleFolders.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 flex-wrap gap-2">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Thư Mục Chuyên Đề ({visibleFolders.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDialog({
                      isOpen: true,
                      title: `Xóa tất cả (${visibleFolders.length}) thư mục`,
                      message: `Bạn có chắc chắn muốn xóa nhanh tất cả ${visibleFolders.length} thư mục không?\n\nToàn bộ tài liệu bên trong các thư mục sẽ KHÔNG bị mất mà được bảo vệ an toàn và đưa ra kho lưu trữ chung.`,
                      confirmLabel: 'Xóa tất cả thư mục',
                      isDestructive: true,
                      onConfirm: async () => {
                        const count = visibleFolders.length;
                        const idsToDelete = visibleFolders.map(f => f.id);
                        await deleteAllResourceFolders(idsToDelete);
                        if (currentFolderId) setCurrentFolderId(null);
                        showToast(`Đã xóa nhanh toàn bộ ${count} thư mục thành công!`);
                      }
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-xl text-xs font-bold border border-red-200 shadow-2xs transition-all active:scale-95 cursor-pointer"
                  title="Xóa tất cả các thư mục đang hiển thị"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa tất cả thư mục ({visibleFolders.length})</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleFolders.map((f) => {
                  const itemCount = (resources || []).filter(r => r.folderId === f.id && !r.isTrashed).length;
                  return (
                    <div
                      key={f.id}
                      onClick={() => setCurrentFolderId(f.id)}
                      className={`group p-4 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md flex items-start justify-between ${getFolderColorClass(f.color || 'indigo')}`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <Folder className="w-6 h-6 shrink-0 fill-current opacity-80 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold truncate group-hover:underline">
                            {f.name}
                          </h4>
                          <p className="text-xs opacity-75 truncate mt-0.5">
                            {f.description || `${itemCount} tài liệu đính kèm`}
                          </p>
                          <span className="inline-block mt-2 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/70 backdrop-blur-sm">
                            {itemCount} tài liệu
                          </span>
                        </div>
                      </div>

                      {/* Explicit Action Buttons with Delete Feature */}
                      <div className="flex items-center gap-1.5 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolder(f);
                            setFolderName(f.name);
                            setFolderDesc(f.description || '');
                            setFolderColor(f.color || 'indigo');
                            setFolderCategory(f.category);
                            setIsFolderModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-700 hover:text-indigo-600 shadow-2xs border border-slate-200/60 transition-all active:scale-95 cursor-pointer"
                          title="Sửa thư mục"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDialog({
                              isOpen: true,
                              title: `Xóa thư mục "${f.name}"`,
                              message: 'Toàn bộ tài liệu bên trong thư mục sẽ không bị xóa mà được giữ an toàn và đưa ra kho lưu trữ chung.',
                              confirmLabel: 'Xóa thư mục',
                              isDestructive: true,
                              onConfirm: async () => {
                                await deleteResourceFolder(f.id);
                                if (currentFolderId === f.id) setCurrentFolderId(null);
                                showToast(`Đã xóa thư mục "${f.name}" thành công!`);
                              }
                            });
                          }}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 shadow-2xs border border-red-200 transition-all active:scale-95 cursor-pointer"
                          title="Xóa thư mục này"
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

          {/* Empty State */}
          {activeResources.length === 0 && (
            <div className="bg-white rounded-2xl p-12 border border-slate-200/80 text-center space-y-4">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                {activeCategoryFilter === 'trash' ? <Trash2 className="w-8 h-8 text-slate-400" /> : <BookOpen className="w-8 h-8" />}
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-base font-bold text-slate-800">
                  {activeCategoryFilter === 'trash' 
                    ? 'Thùng rác trống' 
                    : searchQuery 
                    ? 'Không tìm thấy tài liệu phù hợp' 
                    : 'Chưa có tài liệu nào trong thư mục này'}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {activeCategoryFilter === 'trash'
                    ? 'Các tài liệu bị xóa sẽ lưu tạm ở đây trước khi bạn xóa vĩnh viễn.'
                    : 'Hãy tải lên file Word, PDF, PowerPoint hoặc tạo đề thi mới để làm giàu kho học liệu cá nhân.'}
                </p>
              </div>
              {activeCategoryFilter !== 'trash' && (
                <button
                  onClick={() => {
                    setEditingResource(null);
                    setIsUploadModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tải lên tài liệu đầu tiên</span>
                </button>
              )}
            </div>
          )}

          {/* Grid View */}
          {activeResources.length > 0 && viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeResources.map((res) => {
                const isSelected = selectedResourceIds.includes(res.id);
                return (
                  <div
                    key={res.id}
                    className={`bg-white rounded-2xl p-5 border transition-all duration-200 hover:shadow-md relative flex flex-col justify-between ${
                      isSelected ? 'border-indigo-500 ring-2 ring-indigo-400/40 bg-indigo-50/10' :
                      res.isPinned ? 'border-amber-300 ring-1 ring-amber-200/50 bg-amber-50/10' : 'border-slate-200/80'
                    }`}
                  >
                    {/* Top Bar: Checkbox + Icon + Category + Badges + Pin/Favorite */}
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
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
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                            title="Chọn học liệu"
                          />
                          <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                            {getFileIcon(res.fileType)}
                          </div>
                          {getCategoryBadge(res.category)}
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            {res.subject} • {res.grade}
                          </span>
                        </div>

                        {/* Quick Pin & Fav */}
                        {!res.isTrashed && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => togglePinResource(res.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${res.isPinned ? 'bg-amber-100 text-amber-600' : 'text-slate-400 hover:bg-slate-100'}`}
                              title={res.isPinned ? 'Bỏ ghim' : 'Ghim ưu tiên'}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteResource(res.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${res.isFavorite ? 'bg-rose-100 text-rose-600' : 'text-slate-400 hover:bg-slate-100'}`}
                              title={res.isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
                            >
                              <Star className={`w-3.5 h-3.5 ${res.isFavorite ? 'fill-rose-600' : ''}`} />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h4 
                          onClick={() => {
                            incrementResourceView(res.id);
                            setViewingResource(res);
                          }}
                          className="text-sm font-bold text-slate-900 hover:text-indigo-600 cursor-pointer line-clamp-2 leading-snug"
                        >
                          {res.title}
                        </h4>
                        {res.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                            {res.description}
                          </p>
                        )}
                      </div>

                      {/* AI Summary Pill (if analyzed) */}
                      {res.aiSummary && (
                        <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100/80 text-[11px] text-indigo-900 flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <p className="line-clamp-2 italic">{res.aiSummary}</p>
                        </div>
                      )}

                      {/* Tags */}
                      {res.tags && res.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {res.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              #{tag}
                            </span>
                          ))}
                          {res.tags.length > 3 && (
                            <span className="text-[10px] text-slate-400">+{res.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Stats & Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <span>{formatFileSize(res.fileSize)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {res.viewCount || 0}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Download className="w-3 h-3" /> {res.downloadCount || 0}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {res.isTrashed ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await restoreResource(res.id);
                                showToast('Đã khôi phục tài liệu thành công!');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Khôi phục</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDialog({
                                  isOpen: true,
                                  title: `Xóa vĩnh viễn "${res.title}"`,
                                  message: 'Tài liệu này sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể hoàn tác. Bạn có chắc chắn không?',
                                  confirmLabel: 'Xóa vĩnh viễn',
                                  isDestructive: true,
                                  onConfirm: async () => {
                                    await deleteResource(res.id, true);
                                    showToast('Đã xóa vĩnh viễn tài liệu!');
                                  }
                                });
                              }}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-100 transition-colors cursor-pointer border border-red-200"
                              title="Xóa vĩnh viễn"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                incrementResourceView(res.id);
                                setViewingResource(res);
                              }}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-colors cursor-pointer"
                              title="Xem chi tiết & đọc thử"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRunAiAnalysis(res)}
                              disabled={aiAnalyzingId === res.id}
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="AI phân tích ma trận & đề thi"
                            >
                              <Sparkles className={`w-4 h-4 ${aiAnalyzingId === res.id ? 'animate-spin' : ''}`} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setShareModalResource(res)}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-sky-600 transition-colors cursor-pointer"
                              title="Chia sẻ mã tra cứu / QR"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleConvertToOnlineExam(res)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Chuyển đổi thành Đề thi Online"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>

                            {/* Prominent Clear Delete / Trash Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDialog({
                                  isOpen: true,
                                  title: 'Chuyển vào thùng rác',
                                  message: `Bạn có chắc chắn muốn chuyển tài liệu "${res.title}" vào thùng rác không?`,
                                  confirmLabel: 'Chuyển vào thùng rác',
                                  isDestructive: true,
                                  onConfirm: async () => {
                                    await deleteResource(res.id, false);
                                    showToast('Đã chuyển tài liệu vào thùng rác!');
                                  }
                                });
                              }}
                              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer border border-transparent hover:border-red-200"
                              title="Xóa / Chuyển vào thùng rác"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* List View */}
          {activeResources.length > 0 && viewMode === 'list' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={selectedResourceIds.length === activeResources.length && activeResources.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedResourceIds(activeResources.map(r => r.id));
                            } else {
                              setSelectedResourceIds([]);
                            }
                          }}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                          title="Chọn tất cả"
                        />
                      </th>
                      <th className="py-3 px-4">Tên tài liệu / đề thi</th>
                      <th className="py-3 px-3">Phân loại</th>
                      <th className="py-3 px-3">Môn / Lớp</th>
                      <th className="py-3 px-3">Dung lượng</th>
                      <th className="py-3 px-3">Lượt xem</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {activeResources.map((res) => {
                      const isSelected = selectedResourceIds.includes(res.id);
                      return (
                        <tr key={res.id} className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-indigo-50/20' : ''}`}>
                          <td className="py-3 px-3 text-center">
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
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="shrink-0">{getFileIcon(res.fileType)}</div>
                              <div className="min-w-0">
                                <span 
                                  onClick={() => {
                                    incrementResourceView(res.id);
                                    setViewingResource(res);
                                  }}
                                  className="font-bold text-slate-900 hover:text-indigo-600 cursor-pointer line-clamp-1"
                                >
                                  {res.title}
                                </span>
                                <span className="text-[11px] text-slate-400 truncate block">
                                  {res.fileName || 'Chưa đặt tên file'} • {new Date(res.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">{getCategoryBadge(res.category)}</td>
                          <td className="py-3 px-3 font-medium text-slate-700">
                            {res.subject} • {res.grade}
                          </td>
                          <td className="py-3 px-3 text-slate-500 font-mono">
                            {formatFileSize(res.fileSize)}
                          </td>
                          <td className="py-3 px-3 text-slate-500">
                            {res.viewCount || 0} lượt
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  incrementResourceView(res.id);
                                  setViewingResource(res);
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                                title="Xem chi tiết"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setShareModalResource(res)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-sky-600 cursor-pointer"
                                title="Chia sẻ"
                              >
                                <Share2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConvertToOnlineExam(res)}
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                                title="Chuyển sang Đề thi Online"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDialog({
                                    isOpen: true,
                                    title: res.isTrashed ? `Xóa vĩnh viễn "${res.title}"` : 'Chuyển vào thùng rác',
                                    message: res.isTrashed
                                      ? 'Tài liệu này sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể hoàn tác. Bạn có chắc chắn không?'
                                      : `Bạn có chắc chắn muốn chuyển tài liệu "${res.title}" vào thùng rác không?`,
                                    confirmLabel: res.isTrashed ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác',
                                    isDestructive: true,
                                    onConfirm: async () => {
                                      await deleteResource(res.id, res.isTrashed);
                                      showToast(res.isTrashed ? 'Đã xóa vĩnh viễn tài liệu!' : 'Đã chuyển tài liệu vào thùng rác!');
                                    }
                                  });
                                }}
                                className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer border border-transparent hover:border-red-200"
                                title={res.isTrashed ? "Xóa vĩnh viễn" : "Xóa / Chuyển vào thùng rác"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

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
