import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  FileText,
  ClipboardPaste,
  Users
} from 'lucide-react';
import * as XLSX from 'xlsx';

export interface ImportedStudentItem {
  name: string;
  sbd: string;
  tx1: number | string;
  tx2: number | string;
  tx3: number | string;
  gk: number | string;
  ck: number | string;
  behavior: 'Tốt' | 'Khá' | 'Đạt' | 'Cần cố gắng';
  comment: string;
}

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  classNameTitle: string;
  subjectTitle: string;
  onImportSuccess: (students: ImportedStudentItem[], mode: 'append' | 'replace') => void;
}

export function ExcelImportModal({
  isOpen,
  onClose,
  classNameTitle,
  subjectTitle,
  onImportSuccess
}: ExcelImportModalProps) {
  const [activeTab, setActiveTab] = useState<'file' | 'paste'>('file');
  const [parsedStudents, setParsedStudents] = useState<ImportedStudentItem[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [pasteText, setPasteText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Clean value to number or empty string
  const parseScore = (val: any): number | string => {
    if (val === undefined || val === null || val === '') return '';
    const num = Number(val);
    if (!isNaN(num) && num >= 0 && num <= 10) return num;
    return '';
  };

  // Helper to map row object to student item
  const mapRowToStudent = (row: any, index: number): ImportedStudentItem | null => {
    // Look for name field
    let name = '';
    let sbd = '';
    let tx1: number | string = '';
    let tx2: number | string = '';
    let tx3: number | string = '';
    let gk: number | string = '';
    let ck: number | string = '';
    let behavior: 'Tốt' | 'Khá' | 'Đạt' | 'Cần cố gắng' = 'Tốt';
    let comment = 'Ngoan ngoãn, hoàn thành tốt nhiệm vụ.';

    // Iterate keys with case-insensitive / accent-insensitive matching
    Object.keys(row).forEach((rawKey) => {
      const key = rawKey.trim().toLowerCase();
      const val = row[rawKey];

      // Name detection
      if (
        key.includes('tên') || 
        key.includes('ten') || 
        key.includes('họ') || 
        key.includes('ho') || 
        key.includes('name') ||
        key === 'học sinh' ||
        key === 'hoc sinh'
      ) {
        if (!name && val) name = String(val).trim();
      }
      // SBD detection
      else if (
        key.includes('sbd') || 
        key.includes('báo danh') || 
        key.includes('bao danh') || 
        key.includes('mã') || 
        key.includes('ma') ||
        key === 'code'
      ) {
        if (!sbd && val) sbd = String(val).trim();
      }
      // TX1
      else if (key.includes('tx1') || key === 'tx 1' || key.includes('miệng') || key.includes('15p')) {
        tx1 = parseScore(val);
      }
      // TX2
      else if (key.includes('tx2') || key === 'tx 2') {
        tx2 = parseScore(val);
      }
      // TX3
      else if (key.includes('tx3') || key === 'tx 3') {
        tx3 = parseScore(val);
      }
      // GK
      else if (key.includes('gk') || key.includes('giữa') || key.includes('giua')) {
        gk = parseScore(val);
      }
      // CK
      else if (key.includes('ck') || key.includes('cuối') || key.includes('cuoi') || key.includes('thi')) {
        ck = parseScore(val);
      }
      // Behavior
      else if (key.includes('hạnh') || key.includes('hanh') || key.includes('rèn')) {
        const bStr = String(val).trim().toLowerCase();
        if (bStr.includes('khá') || bStr.includes('kha')) behavior = 'Khá';
        else if (bStr.includes('đạt') || bStr.includes('dat')) behavior = 'Đạt';
        else if (bStr.includes('cố') || bStr.includes('co') || bStr.includes('chưa')) behavior = 'Cần cố gắng';
        else behavior = 'Tốt';
      }
      // Comment
      else if (key.includes('xét') || key.includes('xet') || key.includes('chú') || key.includes('chu')) {
        if (val) comment = String(val).trim();
      }
    });

    if (!name) return null;

    return {
      name,
      sbd: sbd || `HS-${(index + 1).toString().padStart(2, '0')}`,
      tx1,
      tx2,
      tx3,
      gk,
      ck,
      behavior,
      comment
    };
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rawData = XLSX.utils.sheet_to_json(ws);

        if (!rawData || rawData.length === 0) {
          setErrorMsg('Tệp Excel không có dữ liệu hoặc định dạng bảng trống!');
          return;
        }

        const list: ImportedStudentItem[] = [];
        rawData.forEach((row: any, i: number) => {
          const mapped = mapRowToStudent(row, i);
          if (mapped) list.push(mapped);
        });

        if (list.length === 0) {
          setErrorMsg('Không tìm thấy cột Họ và tên học sinh trong file! Vui lòng tải file mẫu để kiểm tra.');
          return;
        }

        setParsedStudents(list);
      } catch (err: any) {
        console.error('Lỗi đọc file Excel:', err);
        setErrorMsg('Không thể giải mã file Excel. Vui lòng thử lại với file .xlsx hoặc .csv hợp lệ!');
      }
    };
    reader.readAsBinaryString(file);
  };

  // Handle paste from clipboard
  const handleParseClipboard = () => {
    if (!pasteText.trim()) {
      setErrorMsg('Vui lòng dán nội dung bảng từ Excel vào ô trước khi bấm đọc!');
      return;
    }
    setErrorMsg('');
    try {
      const lines = pasteText.trim().split('\n');
      if (lines.length === 0) return;

      // Check if first row is header
      const headers = lines[0].split('\t').map(h => h.trim());
      const hasHeader = headers.some(h => 
        h.toLowerCase().includes('tên') || 
        h.toLowerCase().includes('họ') || 
        h.toLowerCase().includes('name')
      );

      const dataRows = hasHeader ? lines.slice(1) : lines;
      const list: ImportedStudentItem[] = [];

      dataRows.forEach((line, idx) => {
        const cols = line.split('\t').map(c => c.trim());
        if (cols.length === 0 || !cols[0]) return;

        let name = '';
        let sbd = '';
        let tx1: number | string = '';
        let tx2: number | string = '';
        let tx3: number | string = '';
        let gk: number | string = '';
        let ck: number | string = '';

        if (hasHeader) {
          const rowObj: any = {};
          headers.forEach((h, hIdx) => {
            rowObj[h] = cols[hIdx] || '';
          });
          const mapped = mapRowToStudent(rowObj, idx);
          if (mapped) list.push(mapped);
        } else {
          // Fallback simple column order: STT, SBD, Name, TX1, TX2, TX3, GK, CK
          if (cols.length === 1) {
            name = cols[0];
          } else if (cols.length >= 2 && isNaN(Number(cols[0])) && isNaN(Number(cols[1]))) {
            name = cols[0] + ' ' + cols[1];
          } else if (cols.length >= 3 && !isNaN(Number(cols[0]))) {
            sbd = cols[1];
            name = cols[2];
            tx1 = parseScore(cols[3]);
            tx2 = parseScore(cols[4]);
            tx3 = parseScore(cols[5]);
            gk = parseScore(cols[6]);
            ck = parseScore(cols[7]);
          } else {
            name = cols[1] || cols[0];
            sbd = cols[0];
          }

          if (name.trim()) {
            list.push({
              name: name.trim(),
              sbd: sbd || `HS-${(idx + 1).toString().padStart(2, '0')}`,
              tx1,
              tx2,
              tx3,
              gk,
              ck,
              behavior: 'Tốt',
              comment: 'Ngoan ngoãn, hoàn thành tốt nhiệm vụ.'
            });
          }
        }
      });

      if (list.length === 0) {
        setErrorMsg('Không tìm thấy học sinh nào từ dữ liệu dán vào!');
        return;
      }

      setParsedStudents(list);
      setFileName(`Dữ liệu bảng copy (${list.length} học sinh)`);
    } catch (err) {
      setErrorMsg('Lỗi phân tích dữ liệu dán!');
    }
  };

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        STT: 1,
        So_Bao_Danh: '10A1-01',
        Ho_Va_Ten: 'Nguyễn Văn An',
        Diem_TX1: 8.5,
        Diem_TX2: 9.0,
        Diem_TX3: 8.0,
        Diem_Giua_Ky: 8.5,
        Diem_Cuoi_Ky: 9.0,
        Hanh_Kiem: 'Tốt',
        Nhan_Xet: 'Hăng hái phát biểu, tiếp thu bài nhanh.'
      },
      {
        STT: 2,
        So_Bao_Danh: '10A1-02',
        Ho_Va_Ten: 'Trần Thị Bình',
        Diem_TX1: 9.0,
        Diem_TX2: 9.5,
        Diem_TX3: 9.0,
        Diem_Giua_Ky: 9.0,
        Diem_Cuoi_Ky: 9.5,
        Hanh_Kiem: 'Tốt',
        Nhan_Xet: 'Chăm chỉ, làm bài tập đầy đủ.'
      },
      {
        STT: 3,
        So_Bao_Danh: '10A1-03',
        Ho_Va_Ten: 'Lê Hoàng Cường',
        Diem_TX1: 7.0,
        Diem_TX2: 7.5,
        Diem_TX3: 8.0,
        Diem_Giua_Ky: 7.5,
        Diem_Cuoi_Ky: 8.0,
        Hanh_Kiem: 'Khá',
        Nhan_Xet: 'Cần chú ý tập trung nghe giảng hơn.'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Danh_Sach_Mau');
    XLSX.writeFile(wb, `File_Excel_Mau_Nhap_Hoc_Sinh_${classNameTitle.replace(/\s+/g, '_')}.xlsx`);
  };

  // Submit and confirm
  const handleConfirm = () => {
    if (parsedStudents.length === 0) return;
    onImportSuccess(parsedStudents, importMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-base">
                Nhập Danh Sách Học Sinh Từ File Excel
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                {classNameTitle} • Môn {subjectTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 hover:bg-teal-100 font-bold text-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải File Mẫu Excel</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="px-6 pt-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'file'
                ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Tải Lên File Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'paste'
                ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Dán Trực Tiếp Bảng Excel</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Tab 1: Upload File */}
          {activeTab === 'file' && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-teal-200 dark:border-teal-800/60 bg-teal-50/20 dark:bg-teal-950/10 hover:bg-teal-50/40 rounded-3xl p-8 text-center cursor-pointer transition-all hover:border-teal-400 group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">
                  {fileName ? fileName : 'Bấm để chọn file Excel hoặc kéo thả file vào đây'}
                </h4>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Hỗ trợ định dạng <span className="font-mono font-bold text-teal-600">.xlsx</span>, <span className="font-mono font-bold text-teal-600">.xls</span> hoặc <span className="font-mono font-bold text-teal-600">.csv</span>
                </p>
              </div>

              <div className="sm:hidden text-center">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 text-teal-700 font-bold text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải File Excel Mẫu Điền Sẵn</span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 2: Paste from Clipboard */}
          {activeTab === 'paste' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Mở file Excel của thầy cô, bôi đen danh sách học sinh (kèm hàng tiêu đề) rồi nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold">Ctrl+C</kbd>, sau đó nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold">Ctrl+V</kbd> vào khung dưới:
              </p>
              <textarea
                rows={5}
                placeholder="STT&#9;SBD&#9;Họ và tên&#9;TX1&#9;TX2&#9;GK&#9;CK&#10;1&#9;HS-01&#9;Nguyễn Văn An&#9;8&#9;9&#9;8.5&#9;9"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                className="w-full p-3 font-mono text-xs rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleParseClipboard}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <ClipboardPaste className="w-4 h-4" />
                <span>Phân Tích Dữ Liệu Đã Dán</span>
              </button>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          {/* Preview Table if students parsed */}
          {parsedStudents.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-teal-600" />
                    Đã đọc được {parsedStudents.length} học sinh sẵn sàng nhập:
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setParsedStudents([]);
                    setFileName('');
                  }}
                  className="text-slate-400 hover:text-rose-600 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa bảng đọc</span>
                </button>
              </div>

              {/* Table Preview */}
              <div className="max-h-56 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 text-xs custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black text-[10px] uppercase">
                    <tr>
                      <th className="p-2.5">STT</th>
                      <th className="p-2.5">SBD</th>
                      <th className="p-2.5">Họ và tên</th>
                      <th className="p-2.5 text-center">TX1</th>
                      <th className="p-2.5 text-center">TX2</th>
                      <th className="p-2.5 text-center">TX3</th>
                      <th className="p-2.5 text-center">GK</th>
                      <th className="p-2.5 text-center">CK</th>
                      <th className="p-2.5">Hạnh kiểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {parsedStudents.map((s, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5 text-slate-400 font-bold">{idx + 1}</td>
                        <td className="p-2.5 font-mono text-slate-600 dark:text-slate-400">{s.sbd}</td>
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white">{s.name}</td>
                        <td className="p-2.5 text-center font-bold text-indigo-600">{s.tx1 !== '' ? s.tx1 : '-'}</td>
                        <td className="p-2.5 text-center font-bold text-indigo-600">{s.tx2 !== '' ? s.tx2 : '-'}</td>
                        <td className="p-2.5 text-center font-bold text-indigo-600">{s.tx3 !== '' ? s.tx3 : '-'}</td>
                        <td className="p-2.5 text-center font-bold text-teal-600">{s.gk !== '' ? s.gk : '-'}</td>
                        <td className="p-2.5 text-center font-bold text-emerald-600">{s.ck !== '' ? s.ck : '-'}</td>
                        <td className="p-2.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
                            {s.behavior}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Import Mode Options */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Cách thức nhập vào lớp {classNameTitle}:
                </span>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">Thêm vào danh sách hiện tại</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="text-rose-600 focus:ring-rose-500"
                    />
                    <span className="font-bold text-rose-600 dark:text-rose-400">Thay thế toàn bộ lớp này</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Hủy Bỏ
          </button>
          <button
            type="button"
            disabled={parsedStudents.length === 0}
            onClick={handleConfirm}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Xác Nhận Nhập {parsedStudents.length > 0 ? `(${parsedStudents.length} HS)` : ''}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
