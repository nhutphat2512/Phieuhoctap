import React from 'react';
import { MessageSquare } from 'lucide-react';

// Thiết lập kiểu dữ liệu cho Học sinh
interface HocSinh {
  id: number;
  tenHS: string;
  tenPH: string;
  sdtPH: string;
}

const DanhSachLop: React.FC = () => {
  // Mẫu danh sách học sinh, bạn có thể sửa tên và SĐT ở đây nha
  const danhSach: HocSinh[] = [
    { id: 1, tenHS: "Nguyễn Văn A", tenPH: "Ông Nguyễn Văn B", sdtPH: "0901234567" },
    { id: 2, tenHS: "Trần Thị C", tenPH: "Bà Lê Thị D", sdtPH: "0987654321" },
    { id: 3, tenHS: "Lê Hoàng M", tenPH: "Ông Lê Hoàng N", sdtPH: "0911223344" }
  ];

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ color: '#333', marginBottom: '20px' }}>Danh Sách Lớp Học - Liên Hệ Phụ Huynh</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
          <thead>
            <tr style={{ backgroundColor: '#007bff', color: '#fff', textAlign: 'left' }}>
              <th style={{ padding: '12px' }}>STT</th>
              <th style={{ padding: '12px' }}>Tên Học Sinh</th>
              <th style={{ padding: '12px' }}>Tên Phụ Huynh</th>
              <th style={{ padding: '12px' }}>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            {danhSach.map((hs, index) => (
              <tr key={hs.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px' }}>{index + 1}</td>
                <td style={{ padding: '12px', fontWeight: 'bold' }}>{hs.tenHS}</td>
                <td style={{ padding: '12px' }}>{hs.tenPH} ({hs.sdtPH})</td>
                <td style={{ padding: '12px' }}>
                  <a 
                    href={`https://zalo.me/${hs.sdtPH.replace(/\s+/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{
                      backgroundColor: '#0068ff',
                      color: '#fff',
                      padding: '6px 12px',
                      borderRadius: '20px',
                      textDecoration: 'none',
                      fontSize: '14px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <MessageSquare size={14} />
                    <span>Nhắn Zalo PH</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DanhSachLop;
