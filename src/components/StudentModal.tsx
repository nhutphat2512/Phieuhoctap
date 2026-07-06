import React, { useState, useEffect } from 'react';
import { useStore, Student } from '../store';
import { X, Check } from 'lucide-react';

export function StudentModal({ isOpen, onClose, studentId, defaultClassName, forceTeacherId, onSaved }: { isOpen: boolean; onClose: () => void; studentId?: string; defaultClassName?: string; forceTeacherId?: string; onSaved?: (id: string) => void }) {
  const { students, addStudent, updateStudent, users } = useStore();
  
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

  useEffect(() => {
    if (!isOpen) {
      setHasInitialized(false);
      return;
    }

    if (isOpen && !hasInitialized) {
      setImportMode('single');
      setBulkNamesText('');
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
      const names = bulkNamesText
        .split(/[\n,;]+/)
        .map(n => n.trim())
        .filter(n => n.length > 0);

      if (names.length === 0) {
        alert("Vui lòng nhập ít nhất một tên học sinh!");
        return;
      }

      names.forEach((studentName) => {
        const newStudent: Student = {
          id: Math.random().toString(36).substring(2, 9),
          teacherId: forceTeacherId || selectedTeacherId || undefined,
          name: studentName,
          phone: '',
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
            teacherId: forceTeacherId || selectedTeacherId || undefined,
          });
        }
        if (onSaved) onSaved(studentId);
      } else {
        const newStudent: Student = {
          id: Math.random().toString(36).substring(2, 9),
          teacherId: forceTeacherId || selectedTeacherId || undefined,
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
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Danh sách học sinh mới
              </label>
              <textarea
                value={bulkNamesText}
                onChange={(e) => setBulkNamesText(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm min-h-[140px] leading-relaxed resize-none font-medium"
                placeholder="Ví dụ:&#10;Nguyễn Văn An&#10;Trần Thị Bình&#10;Phan Hoàng Châu"
                required={importMode === 'bulk'}
              />
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 italic leading-normal ml-1">
                Nhập danh sách học sinh (mỗi học sinh một dòng hoặc tách nhau bằng dấu phẩy). Hệ thống sẽ tự động khởi tạo từng học sinh trong danh sách.
              </p>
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
