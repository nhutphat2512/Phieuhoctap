import React, { useState, useEffect } from 'react';
import { useStore, Student } from '../store';
import { X, Check } from 'lucide-react';

export function StudentModal({ isOpen, onClose, studentId, defaultClassName, forceTeacherId, onSaved }: { isOpen: boolean; onClose: () => void; studentId?: string; defaultClassName?: string; forceTeacherId?: string; onSaved?: (id: string) => void }) {
  const { students, addStudent, updateStudent, users } = useStore();
  
  const teachers = React.useMemo(() => {
    return (users || []).filter(u => u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com');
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

  useEffect(() => {
    if (!isOpen) {
      setHasInitialized(false);
      return;
    }

    if (isOpen && !hasInitialized) {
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

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
        name,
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
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{studentId ? 'Sửa Thông Tin Học Sinh' : 'Thêm Học Sinh Mới'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 hover:text-slate-700 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!forceTeacherId && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Giáo viên phụ trách</label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 shadow-sm cursor-pointer"
                required
              >
                <option value="" disabled>-- Chọn Giáo Viên --</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Tên Học Sinh</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
              placeholder="VD: Nguyễn Văn A"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
              <span>Số điện thoại Zalo</span>
              <span className="text-[10px] text-slate-400 lowercase normal-case italic font-normal">(để mở chat gửi phiếu nhanh)</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
              placeholder="VD: 0912345678"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Lớp</label>
            <input
              type="text"
              value={className}
              onChange={(e) => handleClassNameChange(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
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

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Hình thức đóng phí</label>
            <div className="grid grid-cols-2 gap-2">
               <button
                 type="button"
                 onClick={() => setPaymentMethod('monthly')}
                 className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${paymentMethod === 'monthly' ? 'border-indigo-200 bg-indigo-50 text-indigo-600 shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
               >
                 Theo Tháng
               </button>
               <button
                 type="button"
                 onClick={() => setPaymentMethod('package')}
                 className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${paymentMethod === 'package' ? 'border-teal-200 bg-teal-50 text-teal-600 shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
               >
                 Theo Khoá
               </button>
            </div>
          </div>

          {paymentMethod === 'monthly' ? (
             <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Đơn giá / buổi (VNĐ)</label>
                <input
                  type="text"
                  value={pricePerSession === 0 ? '' : pricePerSession.toLocaleString('vi-VN')}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setPricePerSession(Number(val));
                  }}
                  className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
                />
             </div>
          ) : (
             <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Tổng buổi</label>
                  <input
                    type="number"
                    value={packageTotal}
                    onChange={(e) => setPackageTotal(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Còn lại</label>
                  <input
                    type="number"
                    value={packageRemaining}
                    onChange={(e) => setPackageRemaining(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm"
                  />
                </div>
             </div>
          )}

          <button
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
