import React, { useState, useEffect } from 'react';
import { useStore, Student } from '../store';
import { X, Check, UploadCloud, FileText, Loader2, AlertCircle, FileCheck } from 'lucide-react';

export function StudentModal({ isOpen, onClose, studentId, defaultClassName, forceTeacherId, onSaved }: { isOpen: boolean; onClose: () => void; studentId?: string; defaultClassName?: string; forceTeacherId?: string; onSaved?: (id: string) => void }) {
  const { students, addStudent, updateStudent, users, currentUser } = useStore();
  
  const teachers = React.useMemo(() => {
    return (users || []).filter(u => u && u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com');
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

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [className, setClassName] = useState(defaultClassName || '');
  const [paymentMethod, setPaymentMethod] = useState<'monthly' | 'package'>('monthly');
  const [pricePerSession, setPricePerSession] = useState(100000);
  const [packageTotal, setPackageTotal] = useState(10);
  const [packageRemaining, setPackageRemaining] = useState(10);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [importMode, setImportMode] = useState<'single' | 'bulk'>('single');
  const [bulkNamesText, setBulkNamesText] = useState('');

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
        setClassName(initialClass);
        setSelectedTeacherId(forceTeacherId || (teachers.length > 0 ? teachers[0].id : ''));
        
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

      const resolvedTeacherId = forceTeacherId || selectedTeacherId || (users.find(u => u.role === 'teacher')?.id) || currentUser?.id;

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

      const resolvedTeacherId = forceTeacherId || selectedTeacherId || (users.find(u => u.role === 'teacher')?.id) || currentUser?.id;

      if (studentId) {
        const existing = students.find(st => st.id === studentId);
        if (existing) {
          updateStudent({
            ...existing,
            name,
            phone,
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
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{studentId ? 'Sửa Thông Tin Học Sinh' : 'Thêm Học Sinh Mới'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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



          {false ? (
             <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Đơn giá / buổi (VNĐ)</label>
                <input
                  type="text"
                  value={pricePerSession === 0 ? '' : pricePerSession.toLocaleString('vi-VN')}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setPricePerSession(Number(val));
                  }}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                />
             </div>
          ) : false ? (
             <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Tổng buổi</label>
                  <input
                    type="number"
                    value={packageTotal}
                    onChange={(e) => setPackageTotal(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Còn lại</label>
                  <input
                    type="number"
                    value={packageRemaining}
                    onChange={(e) => setPackageRemaining(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>
             </div>
          ) : null}

          <button
            ref={submitBtnRef}
            type="submit"
            className="mt-6 w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white rounded-2xl py-3.5 font-bold shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 border border-indigo-400/20"
          >
            <Check className="w-5 h-5" />
            Xác nhận
          </button>
        </form>
      </div>
    </div>
  );
}
