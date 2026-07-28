import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useStore, Student, Certificate } from '../../store';
import { X, Users, Calculator, Sparkles, CheckCircle2, Download, Send, Search, Check, Calendar, Trash2, ArrowRight, Info, Gift, BookOpen, MessageSquare, FileText } from 'lucide-react';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import { exportNodeToCanvas } from '../../utils/styleExporter';

interface CombinedReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  preSelectedStudentIds?: string[];
}

interface SelectedChildItem {
  student: Student;
  attendedSessions: number;
  absentSessions: number;
  hwDoneSessions: number;
  hwTotalSessions: number;
  studentComment: string;
  pricePerSession: number;
  additionalFees: number;
  feeReason: string;
  deductions: number;
  deductionReason: string;
  subtotal: number;
}

export function CombinedReceiptModal({ isOpen, onClose, preSelectedStudentIds }: CombinedReceiptModalProps) {
  const { students, certificates, drafts, updateDraft, addCertificate, updateCertificateStatus, currentUser } = useStore();

  const [activeTab, setActiveTab] = useState<'auto' | 'manual'>('auto');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Parent info
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  // Selected children list
  const [childrenItems, setChildrenItems] = useState<SelectedChildItem[]>([]);
  
  // Family level discount
  const [familyDiscount, setFamilyDiscount] = useState<number>(0);
  const [familyDiscountReason, setFamilyDiscountReason] = useState<string>('Chiết khấu ưu đãi gia đình (2+ con cùng học)');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('unpaid');
  const [autoSyncCertificates, setAutoSyncCertificates] = useState<boolean>(true);

  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  const receiptCardRef = useRef<HTMLDivElement>(null);

  // Helper to compute exact synchronized stats from main page certificates or drafts
  const calcChildStats = (st: Student, month: number, year: number): SelectedChildItem => {
    const cert = certificates?.find(c => c.studentId === st.id && c.month === month && c.year === year);
    const draft = drafts?.[st.id];

    let attended = 0;
    let absent = 0;
    let hwDone = 0;
    let hwTotal = 0;
    let comment = '';
    let price = st.pricePerSession || 100000;
    let addFee = 0;
    let addReason = '';
    let deduct = 0;
    let deductReason = '';

    const hasDraftAttendance = draft && Array.isArray(draft.attendedDays) && draft.attendedDays.length > 0;
    const isDraftMatchingPeriod = draft && (draft.month === month || !draft.month) && (draft.year === year || !draft.year);

    if (hasDraftAttendance && isDraftMatchingPeriod) {
      // Prioritize live attendance draft from ClassManager & QR check-in
      const days = draft.attendedDays || [];
      attended = days.filter((d: any) => !d.isAbsent).length;
      absent = days.filter((d: any) => d.isAbsent).length;
      hwDone = days.filter((d: any) => d.homework === 'done').length;
      hwTotal = days.filter((d: any) => d.homework && d.homework !== 'none').length || days.length;
      comment = draft.comments || cert?.comments || '';
      price = draft.pricePerSession ?? cert?.pricePerSession ?? price;
      addFee = draft.additionalFees ?? cert?.additionalFees ?? 0;
      addReason = draft.feeReason ?? cert?.feeReason ?? '';
      deduct = draft.deductions ?? cert?.deductions ?? 0;
      deductReason = draft.deductionReason ?? cert?.deductionReason ?? '';
    } else if (cert) {
      const days = cert.attendedDays || [];
      attended = days.filter(d => !d.isAbsent).length;
      absent = days.filter(d => d.isAbsent).length;
      hwDone = days.filter(d => d.homework === 'done').length;
      hwTotal = days.filter(d => d.homework && d.homework !== 'none').length || days.length;
      comment = cert.comments || '';
      price = cert.pricePerSession ?? price;
      addFee = cert.additionalFees ?? 0;
      addReason = cert.feeReason ?? '';
      deduct = cert.deductions ?? 0;
      deductReason = cert.deductionReason ?? '';
    } else if (draft) {
      const days = draft.attendedDays || [];
      attended = days.filter((d: any) => !d.isAbsent).length;
      absent = days.filter((d: any) => d.isAbsent).length;
      hwDone = days.filter((d: any) => d.homework === 'done').length;
      hwTotal = days.filter((d: any) => d.homework && d.homework !== 'none').length || days.length;
      comment = draft.comments || '';
      price = draft.pricePerSession ?? price;
      addFee = draft.additionalFees ?? 0;
      addReason = draft.feeReason ?? '';
      deduct = draft.deductions ?? 0;
      deductReason = draft.deductionReason ?? '';
    }

    return {
      student: st,
      attendedSessions: attended,
      absentSessions: absent,
      hwDoneSessions: hwDone,
      hwTotalSessions: hwTotal || attended,
      studentComment: comment,
      pricePerSession: price,
      additionalFees: addFee,
      feeReason: addReason,
      deductions: deduct,
      deductionReason: deductReason,
      subtotal: (attended * price) + addFee - deduct
    };
  };

  // Filter students belonging to this teacher
  const teacherStudents = useMemo(() => {
    if (!students) return [];
    if (!currentUser) return students;
    if (currentUser.role === 'admin') return students;
    return students.filter(s => !s.teacherId || s.teacherId === currentUser.id);
  }, [students, currentUser]);

  // Group students by phone or parentName to detect siblings automatically with smart graph clustering
  const autoFamilyGroups = useMemo(() => {
    if (!teacherStudents || teacherStudents.length === 0) return [];

    const normPhone = (p?: string) => {
      if (!p) return "";
      const digits = p.replace(/\D/g, "");
      if (digits.startsWith("84") && digits.length >= 10) return "0" + digits.slice(2);
      return digits;
    };

    const normParent = (n?: string) => {
      if (!n) return "";
      return n
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/^(phu huynh|me|ba|chi|anh|co|chu|chị|mẹ|bố)\s+/i, "")
        .trim();
    };

    const N = teacherStudents.length;
    const parentArr = Array.from({ length: N }, (_, i) => i);

    const find = (i: number): number => {
      if (parentArr[i] === i) return i;
      parentArr[i] = find(parentArr[i]);
      return parentArr[i];
    };

    const union = (i: number, j: number) => {
      const rootI = find(i);
      const rootJ = find(j);
      if (rootI !== rootJ) {
        parentArr[rootI] = rootJ;
      }
    };

    for (let i = 0; i < N; i++) {
      const pI = normPhone(teacherStudents[i].phone);
      const nameI = normParent(teacherStudents[i].parentName);

      for (let j = i + 1; j < N; j++) {
        const pJ = normPhone(teacherStudents[j].phone);
        const nameJ = normParent(teacherStudents[j].parentName);

        const samePhone = pI && pJ && pI.length >= 8 && pI === pJ;
        const sameParent = nameI && nameJ && nameI.length >= 2 && nameI === nameJ;

        if (samePhone || sameParent) {
          union(i, j);
        }
      }
    }

    const clusters: Record<number, Student[]> = {};
    for (let i = 0; i < N; i++) {
      const root = find(i);
      if (!clusters[root]) clusters[root] = [];
      clusters[root].push(teacherStudents[i]);
    }

    const result: { key: string; name: string; phone: string; students: Student[] }[] = [];

    Object.values(clusters).forEach((groupStudents, idx) => {
      const uniqueStudentsMap = new Map<string, Student>();
      groupStudents.forEach(s => uniqueStudentsMap.set(s.id, s));
      const uniqueList = Array.from(uniqueStudentsMap.values());

      if (uniqueList.length >= 2) {
        const stWithParent = uniqueList.find(s => s.parentName && s.parentName.trim().length > 0);
        const stWithPhone = uniqueList.find(s => s.phone && s.phone.trim().length > 0);

        const pName = stWithParent?.parentName?.trim() || `Phụ huynh các bé (${uniqueList.map(s => s.name).join(', ')})`;
        const pPhone = stWithPhone?.phone?.trim() || '';

        result.push({
          key: `family_cluster_${idx}_${uniqueList.map(s => s.id).join('_')}`,
          name: pName,
          phone: pPhone,
          students: uniqueList
        });
      }
    });

    return result;
  }, [teacherStudents]);

  // Helper to load or initialize child item
  const setupFamilySelection = (selectedList: Student[]) => {
    if (selectedList.length === 0) return;

    // Deduplicate selected list by student id
    const uniqueMap = new Map<string, Student>();
    selectedList.forEach(s => uniqueMap.set(s.id, s));
    const uniqueList = Array.from(uniqueMap.values());

    const firstWithPhone = uniqueList.find(s => s.phone && s.phone.trim().length > 0);
    const firstWithParent = uniqueList.find(s => s.parentName && s.parentName.trim().length > 0);

    setParentPhone(firstWithPhone?.phone || '');
    setParentName(firstWithParent?.parentName || `Phụ huynh các bé (${uniqueList.map(s => s.name).join(', ')})`);

    const items: SelectedChildItem[] = uniqueList.map(st => calcChildStats(st, selectedMonth, selectedYear));
    setChildrenItems(items);
  };

  // Re-sync attendance stats if selectedMonth, selectedYear, drafts, or certificates change
  useEffect(() => {
    if (childrenItems.length > 0) {
      const updated = childrenItems.map(item => {
        const newStats = calcChildStats(item.student, selectedMonth, selectedYear);
        return {
          ...item,
          attendedSessions: newStats.attendedSessions,
          absentSessions: newStats.absentSessions,
          hwDoneSessions: newStats.hwDoneSessions,
          hwTotalSessions: newStats.hwTotalSessions,
          studentComment: newStats.studentComment || item.studentComment,
          pricePerSession: newStats.pricePerSession,
          additionalFees: newStats.additionalFees,
          feeReason: newStats.feeReason || item.feeReason,
          deductions: newStats.deductions,
          deductionReason: newStats.deductionReason || item.deductionReason,
          subtotal: (newStats.attendedSessions * newStats.pricePerSession) + newStats.additionalFees - newStats.deductions
        };
      });
      setChildrenItems(updated);
    }
  }, [selectedMonth, selectedYear, drafts, certificates]);

  // Initialize selected children when opening modal with preSelectedStudentIds
  useEffect(() => {
    if (isOpen && preSelectedStudentIds && preSelectedStudentIds.length > 0) {
      const matched = teacherStudents.filter(s => preSelectedStudentIds.includes(s.id));
      if (matched.length > 0) {
        setupFamilySelection(matched);
      }
    }
  }, [isOpen, preSelectedStudentIds, teacherStudents]);

  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3500);
  };

  const handleToggleStudentSelection = (st: Student) => {
    const exists = childrenItems.some(item => item.student.id === st.id);
    if (exists) {
      const filtered = childrenItems.filter(item => item.student.id !== st.id);
      setChildrenItems(filtered);
    } else {
      const newItem = calcChildStats(st, selectedMonth, selectedYear);
      setChildrenItems([...childrenItems, newItem]);
      if (!parentPhone && st.phone) setParentPhone(st.phone);
      if (!parentName) setParentName(st.parentName || `Phụ huynh bé ${st.name}`);
    }
  };

  const updateChildItem = (index: number, fields: Partial<SelectedChildItem>) => {
    const copy = [...childrenItems];
    const current = copy[index];
    const updated = { ...current, ...fields };

    const attended = updated.attendedSessions || 0;
    const price = updated.pricePerSession || 0;
    const addFee = updated.additionalFees || 0;
    const deduct = updated.deductions || 0;

    updated.subtotal = (attended * price) + addFee - deduct;
    copy[index] = updated;
    setChildrenItems(copy);

    // Sync edited fields directly back to store draft for 100% two-way real-time alignment
    const stId = updated.student.id;
    const existingDraft = drafts[stId] || {};
    
    let updatedAttendedDays = existingDraft.attendedDays ? [...existingDraft.attendedDays] : [];
    const currentPresentCount = updatedAttendedDays.filter((d: any) => !d.isAbsent).length;
    
    if (updated.attendedSessions !== currentPresentCount) {
      updatedAttendedDays = Array.from({ length: updated.attendedSessions }, (_, i) => ({
        day: i + 1,
        homework: 'done' as const,
        isAbsent: false
      }));
    }

    updateDraft(stId, {
      ...existingDraft,
      id: existingDraft.id || `${stId}-draft`,
      studentId: stId,
      studentName: updated.student.name,
      className: updated.student.className,
      month: selectedMonth,
      year: selectedYear,
      attendedDays: updatedAttendedDays,
      pricePerSession: price,
      additionalFees: addFee,
      feeReason: updated.feeReason || existingDraft.feeReason || '',
      deductions: deduct,
      deductionReason: updated.deductionReason || existingDraft.deductionReason || '',
      comments: updated.studentComment,
      totalFee: updated.subtotal,
      paymentMethod: updated.student.paymentMethod || 'monthly'
    });

    // Also sync existing certificate if present in store
    const certId = `cert_${stId}_${selectedMonth}_${selectedYear}`;
    const existingCert = certificates?.find(c => c.id === certId || (c.studentId === stId && c.month === selectedMonth && c.year === selectedYear));
    if (existingCert) {
      useStore.setState((state) => ({
        certificates: state.certificates.map(c => c.id === existingCert.id ? {
          ...c,
          attendedDays: updatedAttendedDays,
          pricePerSession: price,
          additionalFees: addFee,
          feeReason: updated.feeReason || c.feeReason || '',
          deductions: deduct,
          deductionReason: updated.deductionReason || c.deductionReason || '',
          comments: updated.studentComment || c.comments || '',
          totalFee: updated.subtotal
        } : c)
      }));
    }
  };

  // Grand Total calculation
  const sumChildrenSubtotal = useMemo(() => {
    return childrenItems.reduce((acc, curr) => acc + curr.subtotal, 0);
  }, [childrenItems]);

  const grandTotalFee = useMemo(() => {
    return Math.max(0, sumChildrenSubtotal - (familyDiscount || 0));
  }, [sumChildrenSubtotal, familyDiscount]);

  // VietQR URL construction
  const teacherBank = currentUser?.bankConfig?.bankId ? currentUser.bankConfig : { bankId: 'MB Bank', accountNo: '0374527815', accountName: 'NGUYEN VAN A', customQrUrl: '' };
  
  const txInfo = `HOC PHI GOP THANG ${selectedMonth} - ${parentName || 'PHU HUYNH'}`;
  let vietQrUrl = "";
  if (teacherBank.customQrUrl) {
    vietQrUrl = teacherBank.customQrUrl;
  } else if (teacherBank.bankId && teacherBank.accountNo) {
    vietQrUrl = `https://img.vietqr.io/image/${teacherBank.bankId}-${teacherBank.accountNo}-compact2.jpg?accountName=${encodeURIComponent(teacherBank.accountName || '')}&amount=${grandTotalFee}&addInfo=${encodeURIComponent(txInfo)}`;
  }

  // Save & Sync Handler
  const handleSaveAndSync = () => {
    if (childrenItems.length === 0) {
      triggerToast("Vui lòng chọn ít nhất 2 học sinh để tính gộp học phí!");
      return;
    }

    if (autoSyncCertificates) {
      childrenItems.forEach(item => {
        const certId = `cert_${item.student.id}_${selectedMonth}_${selectedYear}`;
        const existingCert = certificates?.find(c => c.id === certId);

        if (existingCert) {
          updateCertificateStatus(existingCert.id, paymentStatus);
        } else {
          const syntheticDays = Array.from({ length: item.attendedSessions }, (_, i) => ({
            day: i + 1,
            homework: 'done' as const,
            isAbsent: false
          }));

          const newCert: Certificate = {
            id: certId,
            studentId: item.student.id,
            studentName: item.student.name,
            className: item.student.className,
            month: selectedMonth,
            year: selectedYear,
            paymentMethod: item.student.paymentMethod || 'monthly',
            attendedDays: syntheticDays,
            pricePerSession: item.pricePerSession,
            additionalFees: item.additionalFees,
            feeReason: item.feeReason,
            deductions: item.deductions,
            deductionReason: item.deductionReason,
            totalFee: item.subtotal,
            teacherId: currentUser?.id || 't1',
            teacherName: currentUser?.name || 'Giáo viên',
            comments: item.studentComment || `Phiếu học phí gộp gia đình. (Tổng gộp ${childrenItems.length} bé: ${grandTotalFee.toLocaleString('vi-VN')}đ)`,
            dateCreated: new Date().toISOString(),
            paymentStatus: paymentStatus
          };
          addCertificate(newCert);
        }
      });
      triggerToast(`Đã đồng bộ thành công phiếu học phí cho ${childrenItems.length} bé vào Sổ học phí!`);
    } else {
      triggerToast("Đã ghi nhận dữ liệu phiếu học phí gộp gia đình!");
    }
  };

  // Export Receipt Card PNG Image (Bypass oklch CSS errors)
  const handleDownloadImage = async () => {
    if (!receiptCardRef.current) return;
    setIsGeneratingImg(true);

    try {
      const canvas = await exportNodeToCanvas(receiptCardRef.current, "560px");

      canvas.toBlob((blob) => {
        if (blob) {
          saveAs(blob, `Phieu_Hoc_Phi_Gop_${parentName.replace(/\s+/g, '_') || 'GiaDinh'}_T${selectedMonth}_${selectedYear}.png`);
          triggerToast("Đã tải thành công ảnh Phiếu Học Phí Gộp Gia Đình (PNG)!");
        }
      });
    } catch (err: any) {
      console.error(err);
      triggerToast("Lỗi xuất ảnh phiếu gộp: " + (err?.message || "Vui lòng thử lại"));
    } finally {
      setIsGeneratingImg(false);
    }
  };

  // Export Receipt Card PDF File (Bypass oklch CSS errors)
  const handleDownloadPdf = async () => {
    if (!receiptCardRef.current) return;
    setIsGeneratingPdf(true);

    try {
      const canvas = await exportNodeToCanvas(receiptCardRef.current, "560px");
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm
      const margin = 12;
      const availableWidth = pdfWidth - margin * 2;
      const imgHeight = (canvas.height * availableWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", margin, margin, availableWidth, imgHeight);

      const fileName = `Phieu_Hoc_Phi_Gop_${parentName.replace(/\s+/g, '_') || 'GiaDinh'}_T${selectedMonth}_${selectedYear}.pdf`;
      pdf.save(fileName);

      triggerToast("Đã tải thành công tệp PDF Phiếu Học Phí Gộp!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Lỗi xuất file PDF: " + (err?.message || "Vui lòng thử lại"));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Open Zalo Chat & Copy pre-formatted message
  const handleSendZalo = () => {
    const cleanPhone = (parentPhone || '').replace(/\D/g, '');
    
    let msg = `Kính gửi Phụ huynh ${parentName || ''}!\n`;
    msg += `Trung tâm ${currentUser?.centerName || 'Phiếu Học Tập'} xin gửi Bảng tổng hợp học phí gộp Tháng ${selectedMonth}/${selectedYear} cho các bé:\n\n`;

    childrenItems.forEach((item, idx) => {
      msg += `${idx + 1}. Bé ${item.student.name} (${item.student.className}):\n`;
      msg += `   • Đi học: ${item.attendedSessions} buổi (Vắng: ${item.absentSessions} buổi)\n`;
      msg += `   • BTVN: ${item.hwDoneSessions}/${item.hwTotalSessions || item.attendedSessions} bài hoàn thành\n`;
      if (item.studentComment) msg += `   • Nhận xét: "${item.studentComment}"\n`;
      msg += `   • Đơn giá: ${item.pricePerSession.toLocaleString('vi-VN')}đ/buổi\n`;
      if (item.additionalFees > 0) msg += `   • Phụ phí: +${item.additionalFees.toLocaleString('vi-VN')}đ (${item.feeReason || 'Khác'})\n`;
      if (item.deductions > 0) msg += `   • Giảm trừ: -${item.deductions.toLocaleString('vi-VN')}đ (${item.deductionReason || 'Khác'})\n`;
      msg += `   👉 Thành tiền: ${item.subtotal.toLocaleString('vi-VN')}đ\n\n`;
    });

    if (familyDiscount > 0) {
      msg += `🎁 Chiết khấu gộp gia đình: -${familyDiscount.toLocaleString('vi-VN')}đ (${familyDiscountReason})\n`;
    }

    msg += `-----------------------------------\n`;
    msg += `💰 TỔNG CỘNG HỌC PHÍ GỘP CẦN THANH TOÁN: ${grandTotalFee.toLocaleString('vi-VN')}đ\n\n`;

    if (teacherBank.bankId && teacherBank.accountNo) {
      msg += `💳 Thông tin chuyển khoản VietQR:\n`;
      msg += `• Ngân hàng: ${teacherBank.bankId}\n`;
      msg += `• Số tài khoản: ${teacherBank.accountNo}\n`;
      msg += `• Chủ tài khoản: ${teacherBank.accountName}\n`;
      msg += `• Cú pháp CK: ${txInfo}\n\n`;
    }

    msg += `Xin chân thành cảm ơn Phụ huynh đã luôn đồng hành cùng trung tâm!`;

    navigator.clipboard.writeText(msg);
    triggerToast("Đã sao chép tin nhắn học phí gộp! Đang mở Zalo...");

    if (cleanPhone) {
      window.open(`https://zalo.me/${cleanPhone}`, '_blank');
    } else {
      window.open(`https://zalo.me`, '_blank');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      {/* Light-themed Modal Container */}
      <div className="bg-slate-50 border border-slate-200 text-slate-900 w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Modal - Bright Gradient */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white border border-white/30 shadow-inner">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                Tính Gộp Phiếu Học Phí Gia Đình (2+ Con)
              </h2>
              <p className="text-xs text-indigo-100 font-medium">Gộp chung học phí của 2 hoặc nhiều bé cùng nhà thành 1 phiếu VietQR duy nhất</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: Grid Split View */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50">
          
          {/* LEFT COLUMN: Controls & Input Forms (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">

            {/* Selection Strategy Tabs */}
            <div className="flex bg-slate-200/80 p-1 rounded-2xl border border-slate-300">
              <button
                onClick={() => setActiveTab('auto')}
                className={`flex-1 py-2 px-3 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'auto'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-700 hover:text-slate-900 font-bold'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Tự Động Tìm Nhóm Gia Đình ({autoFamilyGroups.length})
              </button>

              <button
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-2 px-3 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'manual'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-700 hover:text-slate-900 font-bold'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Chọn Thủ Công Học Sinh ({childrenItems.length} bé)
              </button>
            </div>

            {/* Month & Year Selection Bar */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Kỳ học phí gộp:</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-xl px-3 py-1.5 focus:outline-none focus:border-indigo-600 focus:bg-white"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                    <option key={m} value={m}>Tháng {m}</option>
                  ))}
                </select>

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-xl px-3 py-1.5 focus:outline-none focus:border-indigo-600 focus:bg-white"
                >
                  <option value={2026}>2026</option>
                  <option value={2025}>2025</option>
                </select>
              </div>
            </div>

            {/* TAB 1: AUTO FAMILY GROUPS */}
            {activeTab === 'auto' && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-600 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-indigo-600" />
                  Hệ thống tự phát hiện các học sinh trùng SĐT Zalo hoặc tên phụ huynh:
                </p>

                {autoFamilyGroups.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center text-slate-600 space-y-2 shadow-2xs">
                    <Users className="w-8 h-8 mx-auto text-indigo-400" />
                    <p className="text-xs font-bold text-slate-800">Chưa phát hiện tự động nhóm gia đình nào trùng SĐT Zalo.</p>
                    <p className="text-[11px] text-slate-500">
                      Thầy cô hãy bấm sang tab <strong className="text-indigo-600 cursor-pointer" onClick={() => setActiveTab('manual')}>"Chọn Thủ Công Học Sinh"</strong> để chọn 2 bé bất kỳ!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                    {autoFamilyGroups.map((group) => (
                      <div
                        key={group.key}
                        className="bg-white border border-slate-200 hover:border-indigo-500 p-3.5 rounded-2xl flex items-center justify-between transition-all shadow-2xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-900">{group.name}</span>
                            <span className="text-[10px] text-indigo-700 font-mono bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 font-bold">
                              {group.phone || 'SĐT chưa lưu'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600 font-medium">
                            {group.students.map((st) => (
                              <span key={st.id} className="bg-slate-100 border border-slate-200 text-slate-800 px-2 py-0.5 rounded-lg font-bold">
                                {st.name} ({st.className})
                              </span>
                            ))}
                          </div>
                        </div>

                        <button
                          onClick={() => setupFamilySelection(group.students)}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all shrink-0 shadow-sm"
                        >
                          <span>Chọn nhóm này</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: MANUAL STUDENT PICKER */}
            {activeTab === 'manual' && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Tìm tên học sinh hoặc tên lớp..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-slate-900 text-xs pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1">
                  {teacherStudents
                    .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.className.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map(st => {
                      const isChecked = childrenItems.some(item => item.student.id === st.id);
                      return (
                        <div
                          key={st.id}
                          onClick={() => handleToggleStudentSelection(st)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                              isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-slate-100'
                            }`}>
                              {isChecked && <Check className="w-3.5 h-3.5" />}
                            </div>
                            <div>
                              <span className="text-xs font-bold block leading-tight">{st.name}</span>
                              <span className="text-[10px] text-slate-500">Lớp {st.className} {st.phone ? `• SĐT: ${st.phone}` : ''}</span>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-extrabold text-indigo-700">
                            {(st.pricePerSession || 100000).toLocaleString('vi-VN')}đ/buổi
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* PARENT DETAILS & BREAKDOWN FORM */}
            <div className="bg-white p-4.5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-black uppercase text-indigo-700 tracking-wider flex items-center justify-between">
                <span>Thông Tin Phụ Huynh & Chi Tiết Các Bé ({childrenItems.length} con)</span>
                {childrenItems.length >= 2 ? (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-200 normal-case flex items-center gap-1">
                    <Check className="w-3 h-3 text-emerald-600" /> Đủ điều kiện gộp phiếu
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-2.5 py-0.5 rounded-full border border-amber-200 normal-case">
                    Cần chọn ít nhất 2 bé
                  </span>
                )}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Tên Phụ Huynh (Xưng hô):</label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Ví dụ: Chị Lan, Anh Hùng..."
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-600 focus:bg-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Số điện thoại Zalo Phụ huynh:</label>
                  <input
                    type="text"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="Ví dụ: 0901234567..."
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-600 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* LIST OF CHILDREN IN THE COMBINED RECEIPT */}
              {childrenItems.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-2xl text-center text-slate-500 text-xs border border-dashed border-slate-300">
                  Vui lòng chọn hoặc tick ít nhất 2 bé để thiết lập bảng học phí gộp gia đình!
                </div>
              ) : (
                <div className="space-y-3">
                  {childrenItems.map((item, idx) => (
                    <div key={item.student.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-black text-slate-900">{item.student.name}</span>
                          <span className="text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-bold">
                            Lớp {item.student.className}
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            const filtered = childrenItems.filter((_, i) => i !== idx);
                            setChildrenItems(filtered);
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition-colors"
                          title="Xóa bé này khỏi phiếu gộp"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Real Stats Badge from Main Page */}
                      <div className="flex items-center gap-3 text-[10.5px] font-semibold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                        <span className="flex items-center gap-1 text-indigo-700 font-bold">
                          <CheckCircle2 className="w-3 h-3 text-indigo-600" />
                          Đi học: {item.attendedSessions} buổi
                        </span>
                        {item.absentSessions > 0 && (
                          <span className="flex items-center gap-1 text-amber-700 font-bold">
                            <X className="w-3 h-3 text-amber-600" />
                            Vắng: {item.absentSessions} buổi
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-emerald-700 font-bold">
                          <BookOpen className="w-3 h-3 text-emerald-600" />
                          BTVN: {item.hwDoneSessions}/{item.hwTotalSessions || item.attendedSessions} bài
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Số buổi học thực tế:</label>
                          <input
                            type="number"
                            min="0"
                            value={item.attendedSessions}
                            onChange={(e) => updateChildItem(idx, { attendedSessions: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-300 text-slate-900 text-xs px-2.5 py-1.5 rounded-lg text-center font-bold focus:border-indigo-600"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Đơn giá/buổi (đ):</label>
                          <input
                            type="number"
                            step="5000"
                            value={item.pricePerSession}
                            onChange={(e) => updateChildItem(idx, { pricePerSession: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-300 text-slate-900 text-xs px-2.5 py-1.5 rounded-lg text-center font-mono font-bold focus:border-indigo-600"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Phụ phí (+đ):</label>
                          <input
                            type="number"
                            step="10000"
                            value={item.additionalFees}
                            onChange={(e) => updateChildItem(idx, { additionalFees: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-300 text-emerald-700 text-xs px-2.5 py-1.5 rounded-lg text-center font-mono font-bold focus:border-indigo-600"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Giảm trừ (-đ):</label>
                          <input
                            type="number"
                            step="10000"
                            value={item.deductions}
                            onChange={(e) => updateChildItem(idx, { deductions: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-300 text-rose-600 text-xs px-2.5 py-1.5 rounded-lg text-center font-mono font-bold focus:border-indigo-600"
                          />
                        </div>
                      </div>

                      {/* Comment Input for Child */}
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5 flex items-center gap-1">
                          <MessageSquare className="w-3 h-3 text-indigo-600" />
                          <span>Nhận xét riêng cho bé {item.student.name} (hiển thị trên phiếu):</span>
                        </label>
                        <input
                          type="text"
                          value={item.studentComment}
                          onChange={(e) => updateChildItem(idx, { studentComment: e.target.value })}
                          placeholder="VD: Tiếp thu tốt, đi học đúng giờ, hăng hái phát biểu..."
                          className="w-full bg-white border border-slate-200 text-slate-800 text-[11px] px-3 py-1.5 rounded-xl focus:border-indigo-600 font-medium placeholder:text-slate-400"
                        />
                      </div>

                      <div className="flex items-center justify-end text-[11px] font-bold text-slate-700 gap-1.5 pt-1.5 border-t border-slate-200">
                        <span>Thành tiền bé {item.student.name}:</span>
                        <span className="text-indigo-700 font-mono font-extrabold text-xs">{item.subtotal.toLocaleString('vi-VN')}đ</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* FAMILY DISCOUNT OVERRIDE */}
              <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-indigo-900 block mb-1">
                    Chiết khấu gộp gia đình (Giảm thêm -đ):
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={familyDiscount}
                    onChange={(e) => setFamilyDiscount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full bg-white border border-indigo-300 text-emerald-700 text-xs px-3 py-1.5 rounded-xl font-mono font-black focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-indigo-900 block mb-1">
                    Lý do giảm giá:
                  </label>
                  <input
                    type="text"
                    value={familyDiscountReason}
                    onChange={(e) => setFamilyDiscountReason(e.target.value)}
                    placeholder="Ví dụ: Ưu đãi 2 bé cùng học..."
                    className="w-full bg-white border border-indigo-300 text-slate-800 text-xs px-3 py-1.5 rounded-xl focus:border-indigo-600 font-medium"
                  />
                </div>
              </div>

              {/* PAYMENT STATUS TOGGLE & SYNC CHECKBOX */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Trạng thái thu tiền:</span>
                  <button
                    onClick={() => setPaymentStatus(paymentStatus === 'paid' ? 'unpaid' : 'paid')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all border flex items-center gap-1.5 ${
                      paymentStatus === 'paid'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                        : 'bg-rose-100 text-rose-800 border-rose-300 font-extrabold'
                    }`}
                  >
                    {paymentStatus === 'paid' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>ĐÃ THU HỌC PHÍ GỘP</span>
                      </>
                    ) : (
                      <>
                        <X className="w-3.5 h-3.5" />
                        <span>CHƯA THU / CÒN THIẾU</span>
                      </>
                    )}
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none font-bold">
                  <input
                    type="checkbox"
                    checked={autoSyncCertificates}
                    onChange={(e) => setAutoSyncCertificates(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-0 w-4 h-4"
                  />
                  <span>Đồng bộ ngay vào Sổ Học Phí từng bé</span>
                </label>
              </div>

            </div>

          </div>


          {/* RIGHT COLUMN: Live Printable Receipt Card Preview (5 Cols) */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-indigo-600" />
                  Xem Trước Phiếu Báo Học Phí Gộp
                </span>
                <span className="text-[10px] text-slate-500 font-bold">Kích thước chuẩn in/gửi ảnh</span>
              </div>

              {/* PRINTABLE RECEIPT CARD - LIGHT BACKGROUND & GOLD ACCENTS */}
              <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm flex justify-center overflow-x-auto">
                <div
                  ref={receiptCardRef}
                  className="bg-white text-slate-900 w-[380px] sm:w-[420px] p-5 shadow-xl rounded-none font-sans relative border-4 border-slate-900 overflow-hidden"
                >
                  {/* Outer border decoration */}
                  <div className="absolute inset-1 border border-amber-500/40 pointer-events-none"></div>

                  {/* Header */}
                  <div className="text-center pb-3 border-b-2 border-slate-200 mb-3">
                    <h2 className="text-xs font-black uppercase text-slate-800 tracking-wider">
                      {currentUser?.centerName || 'TRUNG TÂM DẠY HỌC PHIẾU HỌC TẬP'}
                    </h2>
                    {currentUser?.centerSlogan && (
                      <p className="text-[9px] italic text-slate-500">"{currentUser.centerSlogan}"</p>
                    )}
                    <h1 className="text-base font-black text-slate-900 mt-1 uppercase tracking-tight">
                      PHIẾU BÁO HỌC PHÍ GỘP GIA ĐÌNH
                    </h1>
                    <span className="text-[10px] bg-indigo-50 text-indigo-900 border border-indigo-200 font-extrabold px-2.5 py-0.5 rounded-full inline-block mt-1">
                      Kỳ thu: Tháng {selectedMonth}/{selectedYear}
                    </span>
                  </div>

                  {/* Parent Box */}
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs mb-3 space-y-0.5">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>Phụ huynh: {parentName || 'Chưa điền'}</span>
                      <span className="font-mono text-indigo-700">{parentPhone}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between items-center">
                      <span>Số lượng học sinh: <strong>{childrenItems.length} bé</strong></span>
                      <span className="font-bold">
                        {paymentStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-black">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ĐÃ THANH TOÁN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-black">
                            <X className="w-3 h-3 text-rose-600" />
                            CHƯA THU
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Itemized Children Breakdown Table */}
                  <div className="mb-3">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-300">
                          <th className="py-1 px-1.5">Học sinh & Lớp</th>
                          <th className="py-1 px-1 text-center">Chuyên cần</th>
                          <th className="py-1 px-1 text-right">Đơn giá</th>
                          <th className="py-1 px-1.5 text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {childrenItems.map((item) => (
                          <tr key={item.student.id} className="text-slate-800 font-medium">
                            <td className="py-2 px-1.5 leading-tight">
                              <span className="font-bold block text-slate-900">{item.student.name}</span>
                              <span className="text-[9px] text-slate-500">Lớp {item.student.className}</span>
                              {item.studentComment && (
                                <p className="text-[9px] text-indigo-900 italic mt-0.5 font-normal line-clamp-2">
                                  "{item.studentComment}"
                                </p>
                              )}
                            </td>
                            <td className="py-2 px-1 text-center">
                              <span className="font-bold block text-slate-900">{item.attendedSessions} buổi</span>
                              <span className="text-[9px] text-slate-500 block">
                                {item.absentSessions > 0 ? `Vắng: ${item.absentSessions}b` : 'Đi học đủ'}
                              </span>
                              <span className="text-[8.5px] text-emerald-700 font-bold block">
                                BTVN: {item.hwDoneSessions}/{item.hwTotalSessions || item.attendedSessions}
                              </span>
                            </td>
                            <td className="py-2 px-1 text-right font-mono text-[10px]">
                              {item.pricePerSession.toLocaleString('vi-VN')}đ
                            </td>
                            <td className="py-2 px-1.5 text-right font-mono font-bold text-slate-900">
                              {item.subtotal.toLocaleString('vi-VN')}đ
                            </td>
                          </tr>
                        ))}

                        {familyDiscount > 0 && (
                          <tr className="bg-amber-50 text-amber-900 font-bold">
                            <td colSpan={3} className="py-1.5 px-1.5 text-[10px]">
                              <span className="inline-flex items-center gap-1">
                                <Gift className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>{familyDiscountReason || 'Chiết khấu gộp gia đình'}:</span>
                              </span>
                            </td>
                            <td className="py-1.5 px-1.5 text-right font-mono text-emerald-700">
                              -{familyDiscount.toLocaleString('vi-VN')}đ
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Grand Total Box */}
                  <div className="bg-indigo-50 border-2 border-indigo-200 p-3 rounded-2xl flex items-center justify-between mb-3">
                    <div>
                      <span className="text-[10px] font-black uppercase text-indigo-800 block">TỔNG HỌC PHÍ GỘP</span>
                      <span className="text-[9px] text-indigo-600">Thanh toán 1 lần cho tất cả các bé</span>
                    </div>
                    <span className="text-lg font-black font-mono text-indigo-900">
                      {grandTotalFee.toLocaleString('vi-VN')}đ
                    </span>
                  </div>

                  {/* VietQR Section */}
                  {teacherBank.bankId && teacherBank.accountNo ? (
                    <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-2xl flex items-center gap-3">
                      <img
                        src={vietQrUrl}
                        alt="VietQR Code"
                        className="w-20 h-20 object-contain rounded-lg border border-slate-200 bg-white"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent('MBBank 0374527815 NGUYEN VAN A ' + txInfo)}`;
                        }}
                      />
                      <div className="text-[10px] space-y-0.5 text-slate-700">
                        <p className="font-extrabold text-slate-900">Quét VietQR Thanh Toán Nhanh</p>
                        <p>Ngân hàng: <strong>{teacherBank.bankId}</strong></p>
                        <p>STK: <strong className="font-mono text-indigo-800">{teacherBank.accountNo}</strong></p>
                        <p>Chủ TK: <strong>{teacherBank.accountName}</strong></p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic text-center py-1">
                      (Chưa cài đặt VietQR trong Hồ sơ giáo viên)
                    </p>
                  )}

                  {/* Footer */}
                  <div className="mt-3 pt-2.5 border-t border-slate-200 text-center text-[10px] font-bold text-slate-600 italic bg-slate-50 p-2 rounded-xl">
                    ❤️ Trân trọng cảm ơn Quý Phụ huynh đã luôn tin tưởng &amp; đồng hành cùng {currentUser?.centerName || 'Nhà trường / Trung tâm'}!
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="space-y-2 pt-2">
              {showToast && (
                <div className="p-2.5 bg-indigo-600 text-white text-xs font-bold rounded-xl text-center shadow-lg animate-bounce">
                  {showToast}
                </div>
              )}

              <button
                onClick={handleSaveAndSync}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-2xl shadow-md hover:shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition-all"
              >
                <CheckCircle2 className="w-4.5 h-4.5" />
                LƯU & ĐỒNG BỘ VÀO SỔ HỌC PHÍ ({childrenItems.length} BÉ)
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleDownloadImage}
                  disabled={isGeneratingImg || isGeneratingPdf}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isGeneratingImg ? 'Đang tạo...' : 'Tải Ảnh PNG'}
                </button>

                <button
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf || isGeneratingImg}
                  className="py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isGeneratingPdf ? 'Đang tạo...' : 'Tải File PDF'}
                </button>

                <button
                  onClick={handleSendZalo}
                  className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  Gửi Zalo
                </button>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
