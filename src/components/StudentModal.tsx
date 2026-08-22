import React, { useState, useEffect } from 'react';
import { useStore, Student } from '../store';
import { X, Check, UploadCloud, FileText, Loader2, AlertCircle, FileCheck, Users } from 'lucide-react';

export function StudentModal({ isOpen, onClose, studentId, defaultClassName, forceTeacherId, onSaved }: { isOpen: boolean; onClose: () => void; studentId?: string; defaultClassName?: string; forceTeacherId?: string; onSaved?: (id: string) => void }) {
  const { students, addStudent, updateStudent, users, currentUser } = useStore();
  
  const teachers = React.useMemo(() => {
    return (users || []).filter(u => u && u.role === 'teacher' && u.username !== 'nhutphat2512@gmail.com');
  }, [users]);

  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  const existingClasses = React.useMemo(() => {
    if (!students) return [];
    const classes = new Set<string>();
    for (const student of students) {
      if (forceTeacherId && student.teacherId === forceTeacherId && student.className) {
        classes.add(student.className);
      } else if (!forceTeacherId && student.className) {
        classes.add(student.className);
      }
    }
    return Array.from(classes);
  }, [students, forceTeacherId]);

  const existingParents = React.useMemo(() => {
    if (!students) return [];
    const map = new Map<string, { parentName: string; phone?: string; childrenNames: string[] }>();
    for (const s of students) {
      if (s.parentName && s.parentName.trim().length >= 2) {
        const trimmed = s.parentName.trim();
        const key = trimmed.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { parentName: trimmed, phone: s.phone || '', childrenNames: [s.name] });
        } else {
          const item = map.get(key)!;
          if (s.phone && !item.phone) item.phone = s.phone;
          if (s.name && !item.childrenNames.includes(s.name)) item.childrenNames.push(s.name);
        }
      }
    }
    return Array.from(map.values());
  }, [students]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [className, setClassName] = useState(defaultClassName || '');
  const [paymentMethod, setPaymentMethod] = useState<'monthly' | 'package'>('monthly');
  const [pricePerSession, setPricePerSession] = useState(100000);
  const [packageTotal, setPackageTotal] = useState(10);
  const [packageRemaining, setPackageRemaining] = useState(10);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [importMode, setImportMode] = useState<'single' | 'bulk'>('single');
  const [bulkNamesText, setBulkNamesText] = useState('');

  const [showParentSuggestions, setShowParentSuggestions] = useState(false);

  const filteredParentSuggestions = React.useMemo(() => {
    if (!parentName.trim()) return existingParents.slice(0, 5);
    const q = parentName.trim().toLowerCase();
    return existingParents.filter(p => p.parentName.toLowerCase().includes(q) || (p.phone && p.phone.includes(q)));
  }, [parentName, existingParents]);

  const [isDragActive, setIsDragActive] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedStudents, setParsedStudents] = useState<{ name: string; phone?: string }[] | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const isWord = fileExtension === 'docx';
    const isTxt = fileExtension === 'txt';
    const isCsv = fileExtension === 'csv';
    const isPdf = fileExtension === 'pdf';

    if (!isPdf && !isWord && !isTxt && !isCsv) {
      setParseError("Chỉ chấp nhận các tệp định dạng PDF, Word (.docx), TXT, hoặc CSV.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setParseError("Tệp quá lớn. Vui lòng tải lên tệp nhẹ dưới 10MB.");
      return;
    }

    setIsParsingFile(true);
    setParseError(null);
    setParsedStudents(null);

    try {
      const reader = new FileReader();
      
      if (isTxt || isCsv) {
        reader.onload = async (e) => {
          const text = e.target?.result as string;
          await sendToParseApi({ rawText: text });
        };
        reader.readAsText(file);
      } else {
        reader.onload = async (e) => {
          const dataUrl = e.target?.result as string;
          const base64Data = dataUrl.split(',')[1];
          let mimeType = file.type;
          if (!mimeType) {
            if (isPdf) mimeType = "application/pdf";
            if (isWord) mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
          }
          await sendToParseApi({ fileBase64: base64Data, mimeType, fileName: file.name });
        };
        reader.readAsDataURL(file);
      }
    } catch (err: any) {
      console.error("Lỗi đọc tệp:", err);
      setParseError("Không thể đọc tệp này. Chi tiết: " + (err.message || err));
      setIsParsingFile(false);
    }
  };

  const sendToParseApi = async (payload: any) => {
    try {
      const response = await fetch("/api/parse-student-list", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || "Gặp lỗi trong quá trình phân tích bằng AI.");
      }

      if (result.status === "success" && result.data) {
        const data = result.data;
        if (data.className && data.className.trim()) {
          setClassName(data.className.trim());
        }
        
        if (data.students && data.students.length > 0) {
          setParsedStudents(data.students);
          const textNames = data.students.map((s: any) => s.name + (s.phone ? ` (${s.phone})` : "")).join("\n");
          setBulkNamesText(textNames);
        } else {
          setParseError("Không tìm thấy học sinh nào trong tệp tài liệu này.");
        }
      } else {
        throw new Error("Không thể xử lý dữ liệu trả về từ AI.");
      }
    } catch (err: any) {
      console.error("Lỗi phân tích tệp:", err);
      setParseError(err.message || "Đã xảy ra lỗi khi gửi yêu cầu phân tích.");
    } finally {
      setIsParsingFile(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setHasInitialized(false);
      return;
    }

    if (isOpen && !hasInitialized) {
      setImportMode('single');
      setBulkNamesText('');
      setParsedStudents(null);
      setParseError(null);
      setIsDragActive(false);
      setIsParsingFile(false);
      if (studentId) {
        const s = students.find(s => s.id === studentId);
        if (s) {
          setName(s.name);
          setPhone(s.phone || '');
          setParentName(s.parentName || '');
          setClassName(s.className);
          setPaymentMethod(s.paymentMethod);
          setSelectedTeacherId(s.teacherId || '');
          if (s.paymentMethod === 'monthly') {
             setPricePerSession(s.pricePerSession);
          } else {
             setPackageTotal(s.packageTotalSessions || 10);
             setPackageRemaining(s.packageRemainingSessions || 10);
          }
        }
      } else {
        const initialClass = defaultClassName || (existingClasses.length > 0 ? existingClasses[existingClasses.length - 1] : '');
        setName('');
        setPhone('');
        setParentName('');
        setClassName(initialClass);
        setSelectedTeacherId(forceTeacherId || currentUser?.id || (teachers.length > 0 ? teachers[0].id : ''));
        
        const peer = students?.find(s => s.className === initialClass && (!forceTeacherId || s.teacherId === forceTeacherId));
        if (peer) {
          setPaymentMethod(peer.paymentMethod);
          if (peer.paymentMethod === 'monthly') {
            setPricePerSession(peer.pricePerSession);
            setPackageTotal(10);
          } else {
            setPackageTotal(peer.packageTotalSessions || 10);
            setPricePerSession(100000);
          }
        } else {
          setPaymentMethod('monthly');
          setPricePerSession(100000);
          setPackageTotal(10);
        }
        setPackageRemaining(10);
      }
      setHasInitialized(true);
    }
  }, [isOpen, studentId, hasInitialized, defaultClassName, existingClasses, forceTeacherId, students, teachers]);

  const submitBtnRef = React.useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        submitBtnRef.current?.click();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (importMode === 'bulk' && !studentId) {
      const studentsParsed = bulkNamesText
        .split(/[\n;]+/)
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => {
          // Trích xuất họ tên và số điện thoại phụ huynh nếu có
          // Ví dụ: "Nguyễn Văn An (0912345678)" hoặc "Nguyễn Văn An - 0912345678" hoặc "Nguyễn Văn An: 0912345678"
          const phoneInParens = line.match(/^([^(]+)\(([^)]+)\)$/);
          if (phoneInParens) {
            return {
              name: phoneInParens[1].trim(),
              phone: phoneInParens[2].replace(/\D/g, '').trim()
            };
          }
          const separatorMatch = line.match(/^([^-:]+)[-:]\s*(\d+)$/);
          if (separatorMatch) {
            return {
              name: separatorMatch[1].trim(),
              phone: separatorMatch[2].trim()
            };
          }
          return {
            name: line,
            phone: ""
          };
        });

      if (studentsParsed.length === 0) {
        alert("Vui lòng nhập hoặc quét tệp để lấy danh sách học sinh!");
        return;
      }

      const resolvedTeacherId = forceTeacherId || selectedTeacherId || currentUser?.id || (users.find(u => u.role === 'teacher')?.id);

      studentsParsed.forEach((s) => {
        const newStudent: Student = {
          id: Math.random().toString(36).substring(2, 9),
          teacherId: resolvedTeacherId,
          name: s.name,
          phone: s.phone || '',
          className: className || 'Lớp chưa đặt tên',
          paymentMethod,
          pricePerSession: paymentMethod === 'monthly' ? pricePerSession : 0,
          packageTotalSessions: paymentMethod === 'package' ? packageTotal : undefined,
          packageRemainingSessions: paymentMethod === 'package' ? packageTotal : undefined,
        };
        addStudent(newStudent);
      });
      if (onSaved) onSaved("");
    } else {
      if (!name.trim()) return;

      const resolvedTeacherId = forceTeacherId || selectedTeacherId || currentUser?.id || (users.find(u => u.role === 'teacher')?.id);

      if (studentId) {
        const existing = students.find(st => st.id === studentId);
        if (existing) {
          updateStudent({
            ...existing,
            name,
            phone,
            parentName,
            className: className || 'Lớp chưa đặt tên',
            paymentMethod,
            pricePerSession: paymentMethod === 'monthly' ? pricePerSession : 0,
            packageTotalSessions: paymentMethod === 'package' ? packageTotal : undefined,
            packageRemainingSessions: paymentMethod === 'package' ? packageRemaining : undefined,
            teacherId: resolvedTeacherId,
          });
        }
        if (onSaved) onSaved(studentId);
      } else {
        const newStudent: Student = {
          id: Math.random().toString(36).substring(2, 9),
          teacherId: resolvedTeacherId,
          name: name.trim(),
          phone,
          parentName,
          className: className || 'Lớp chưa đặt tên',
          paymentMethod,
          pricePerSession: paymentMethod === 'monthly' ? pricePerSession : 0,
          packageTotalSessions: paymentMethod === 'package' ? packageTotal : undefined,
          packageRemainingSessions: paymentMethod === 'package' ? packageTotal : undefined,
        };
        addStudent(newStudent);
        if (onSaved) onSaved(newStudent.id);
      }
    }

    onClose();
  };

  const handleClassNameChange = (newClassName: string) => {
    setClassName(newClassName);
    const peer = students?.find(s => s.className === newClassName && (!forceTeacherId || s.teacherId === forceTeacherId));
    if (peer) {
      setPaymentMethod(peer.paymentMethod);
      if (peer.paymentMethod === 'monthly') {
        setPricePerSession(peer.pricePerSession);
      } else {
        setPackageTotal(peer.packageTotalSessions || 10);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[85vh] sm:max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">{studentId ? 'Sửa Thông Tin Học Sinh' : 'Thêm Học Sinh Mới'}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="space-y-4 overflow-y-auto pr-1.5 flex-1 custom-scrollbar pb-2">
            {!forceTeacherId && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Giáo viên phụ trách</label>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 shadow-sm cursor-pointer"
                  required
                >
                  <option value="" disabled className="dark:bg-slate-800 dark:text-slate-400">-- Chọn Giáo Viên --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id} className="dark:bg-slate-800 dark:text-slate-100">{t.name}</option>
                  ))}
                </select>
              </div>
            )}
            {!studentId && (
              <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 mb-2">
                <button
                  type="button"
                  onClick={() => setImportMode('single')}
                  className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${importMode === 'single' ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                >
                  Nhập lẻ học sinh
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('bulk')}
                  className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${importMode === 'bulk' ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                >
                  Nhập danh sách nhanh
                </button>
              </div>
            )}

            {importMode === 'single' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Tên Học Sinh</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                    placeholder="VD: Nguyễn Văn A"
                    required={importMode === 'single'}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <span>Số điện thoại Zalo</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 lowercase normal-case italic font-normal">(để mở chat gửi phiếu nhanh)</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                    placeholder="VD: 0912345678"
                  />
                </div>

                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span>Tên Phụ Huynh / Đại Diện Gia Đình</span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 lowercase normal-case italic font-normal">(để gộp phiếu)</span>
                    </div>
                    {existingParents.length > 0 && (
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                        {existingParents.length} phụ huynh đã lưu
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => {
                      setParentName(e.target.value);
                      setShowParentSuggestions(true);
                    }}
                    onFocus={() => setShowParentSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowParentSuggestions(false), 250)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                    placeholder="VD: Chị Lan, Anh Hùng... (gõ để chọn nhanh)"
                  />

                  {/* Smart Parent Suggestions Dropdown */}
                  {showParentSuggestions && filteredParentSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 max-h-52 overflow-y-auto p-1.5 space-y-1">
                      <div className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 px-3 py-1 uppercase tracking-wider flex items-center gap-1 border-b border-slate-100 dark:border-slate-700">
                        <Users className="w-3 h-3" />
                        <span>Đề xuất Phụ Huynh Đã Có (Bấm chọn điền nhanh):</span>
                      </div>
                      {filteredParentSuggestions.map((item, i) => (
                        <div
                          key={i}
                          onMouseDown={() => {
                            setParentName(item.parentName);
                            if (!phone && item.phone) setPhone(item.phone);
                            setShowParentSuggestions(false);
                          }}
                          className="px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-xl cursor-pointer transition-colors flex items-center justify-between text-xs group"
                        >
                          <div>
                            <span className="font-extrabold text-slate-900 dark:text-slate-100 block group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                              {item.parentName}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Đang có bé: <strong>{item.childrenNames.join(', ')}</strong>
                            </span>
                          </div>
                          {item.phone && (
                            <span className="text-[10px] font-mono font-extrabold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md">
                              {item.phone}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-4">
                {/* Drag and Drop Zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`relative border-2 border-dashed rounded-2xl p-4 transition-all duration-200 text-center flex flex-col items-center justify-center cursor-pointer ${
                    isDragActive
                      ? "border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/10"
                  }`}
                  onClick={() => document.getElementById("file-upload-input")?.click()}
                >
                  <input
                    id="file-upload-input"
                    type="file"
                    accept=".pdf,.docx,.txt,.csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  
                  {isParsingFile ? (
                    <div className="py-4 space-y-3 flex flex-col items-center justify-center">
                      <Loader2 className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-spin" />
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">AI đang quét & phân tích danh sách...</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 italic">Vui lòng chờ trong giây lát</p>
                      </div>
                    </div>
                  ) : parsedStudents && parsedStudents.length > 0 ? (
                    <div className="py-2 space-y-2 flex flex-col items-center justify-center">
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-full">
                        <FileCheck className="w-6 h-6 animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">Tải tệp & phân tích thành công!</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Tìm thấy <span className="font-bold text-indigo-650 dark:text-indigo-400">{parsedStudents.length} học sinh</span></p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setParsedStudents(null);
                          setBulkNamesText("");
                          setParseError(null);
                        }}
                        className="mt-1 text-[10px] text-rose-500 hover:text-rose-600 font-extrabold underline uppercase tracking-wider cursor-pointer active:scale-95 transition-all"
                      >
                        Xóa & Quét tệp khác
                      </button>
                    </div>
                  ) : (
                    <div className="py-4 space-y-2 flex flex-col items-center justify-center">
                      <div className="p-2 bg-indigo-50 dark:bg-slate-850 text-indigo-600 dark:text-indigo-400 rounded-2xl border border-indigo-100/30 dark:border-slate-750">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Kéo thả danh sách hoặc <span className="text-indigo-600 dark:text-indigo-400 underline">bấm để chọn</span></p>
                        <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-wider font-extrabold font-mono">PDF • DOCX • TXT • CSV (TỐI ĐA 10MB)</p>
                      </div>
                    </div>
                  )}
                </div>

                {parseError && (
                  <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-2xl p-3 flex gap-2 items-start text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-extrabold uppercase tracking-wide text-[10px]">Lỗi phân tích tệp</p>
                      <p className="leading-normal font-medium">{parseError}</p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    {parsedStudents ? "Danh sách học sinh nhận diện được" : "Hoặc tự nhập tay danh sách"}
                  </label>
                  <textarea
                    value={bulkNamesText}
                    onChange={(e) => {
                      setBulkNamesText(e.target.value);
                      if (parsedStudents) {
                        // Nếu bắt đầu gõ trực tiếp, chuyển sang phân tích tay
                        setParsedStudents(null);
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm min-h-[140px] leading-relaxed resize-none font-medium"
                    placeholder="Ví dụ:&#10;Nguyễn Văn An&#10;Trần Thị Bình&#10;Phan Hoàng Châu"
                    required={importMode === 'bulk'}
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 italic leading-normal ml-1">
                    {parsedStudents 
                      ? "Bạn có thể chỉnh sửa trực tiếp danh sách học sinh nhận diện ở trên trước khi bấm Xác nhận."
                      : "Nhập danh sách học sinh (mỗi học sinh một dòng hoặc tách nhau bằng dấu phẩy). Hệ thống sẽ tự động khởi tạo từng học sinh trong danh sách."}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Lớp</label>
              <input
                type="text"
                value={className}
                onChange={(e) => handleClassNameChange(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                placeholder="VD: TOÁN LỚP 9"
                required
              />
              {existingClasses.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                   {existingClasses.map(c => (
                     <button
                       key={c}
                       type="button"
                       onClick={() => handleClassNameChange(c)}
                       className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all ${className === c ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'}`}
                     >
                       {c}
                     </button>
                   ))}
                </div>
              )}
            </div>
          </div>

          {/* Sticky Footer với nút Hủy và nút Lưu cố định luôn hiển thị ở đáy */}
          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-xs transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              ref={submitBtnRef}
              type="submit"
              className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white rounded-xl py-2.5 px-4 font-bold text-xs shadow-md transition-transform active:scale-95 flex items-center justify-center gap-1.5 border border-indigo-400/20 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
