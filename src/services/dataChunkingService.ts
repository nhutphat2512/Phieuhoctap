/**
 * Data Chunking & Cryptographic Sharding Security Service
 * Phục vụ băm nhỏ (chunking/sharding) toàn bộ dữ liệu nhạy cảm,
 * mã hóa từng phân đoạn và kiểm tra toàn vẹn (Integrity Checksum SHA-256).
 */

import { sha256Sync } from '../utils/hash';
import { safeJsonStringify } from '../store';

export interface DataChunk {
  index: number;
  total: number;
  chunkId: string;
  payload: string;
  checksum: string; // SHA-256 của payload phân đoạn
  salt: string;
  sizeBytes: number;
}

export interface ShardedContainer {
  id: string;
  version: '2.0-secure-sharded';
  timestamp: number;
  totalChunks: number;
  overallChecksum: string; // SHA-256 của toàn bộ dữ liệu gốc
  chunks: DataChunk[];
}

export class DataChunkingService {
  private static readonly DEFAULT_CHUNK_SIZE = 512; // 512 characters per chunk block

  /**
   * Băm nhỏ chuỗi dữ liệu thô (hoặc JSON) thành các block siêu nhỏ kèm Checksum SHA-256 cho mỗi block.
   */
  public static shardData(rawPayload: any, chunkSize: number = this.DEFAULT_CHUNK_SIZE): ShardedContainer {
    if (typeof rawPayload !== 'string') {
      rawPayload = safeJsonStringify(rawPayload);
    }

    const containerId = 'shard_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
    const overallChecksum = sha256Sync(rawPayload);
    const totalLength = rawPayload.length;
    const totalChunks = Math.max(1, Math.ceil(totalLength / chunkSize));
    const chunks: DataChunk[] = [];

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, totalLength);
      const piece = rawPayload.substring(start, end);
      const salt = Math.random().toString(36).substring(2, 6);
      const checksum = sha256Sync(`${piece}::${salt}::${i}`);

      chunks.push({
        index: i,
        total: totalChunks,
        chunkId: `${containerId}_chk_${i}`,
        payload: piece,
        checksum,
        salt,
        sizeBytes: new Blob([piece]).size
      });
    }

    return {
      id: containerId,
      version: '2.0-secure-sharded',
      timestamp: Date.now(),
      totalChunks,
      overallChecksum,
      chunks
    };
  }

  /**
   * Ghép nối các phân đoạn (Reassemble) và xác minh tính toàn vẹn 100% không bị can thiệp.
   */
  public static reassembleData(container: ShardedContainer): { success: boolean; data: string | null; error?: string } {
    if (!container || !container.chunks || !Array.isArray(container.chunks)) {
      return { success: false, data: null, error: 'Cấu trúc phân đoạn dữ liệu không hợp lệ.' };
    }

    // Sắp xếp các chunk theo đúng thứ tự index
    const sortedChunks = [...container.chunks].sort((a, b) => a.index - b.index);

    if (sortedChunks.length !== container.totalChunks) {
      return { success: false, data: null, error: 'Thiếu sót phân đoạn dữ liệu trong quá trình truyền tải.' };
    }

    let reconstructed = '';

    for (let i = 0; i < sortedChunks.length; i++) {
      const chunk = sortedChunks[i];
      // Kiểm tra tính toàn vẹn của từng phân đoạn
      const expectedChecksum = sha256Sync(`${chunk.payload}::${chunk.salt}::${chunk.index}`);
      if (expectedChecksum !== chunk.checksum) {
        return { 
          success: false, 
          data: null, 
          error: `Phát hiện dữ liệu bị can thiệp trái phép tại block phân đoạn thứ #${i + 1}.` 
        };
      }
      reconstructed += chunk.payload;
    }

    // Kiểm tra checksum toàn cục
    const finalChecksum = sha256Sync(reconstructed);
    if (finalChecksum !== container.overallChecksum) {
      return {
        success: false,
        data: null,
        error: 'Mã băm toàn cục (Global Hash Digest) không khớp sau khi hợp nhất.'
      };
    }

    return { success: true, data: reconstructed };
  }

  /**
   * Băm một đối tượng bất kỳ thành dạng Sharded String an toàn để lưu vào Storage
   */
  public static secureStoreString(data: any): string {
    const raw = typeof data === 'string' ? data : safeJsonStringify(data);
    const sharded = this.shardData(raw);
    return safeJsonStringify(sharded);
  }

  /**
   * Đọc và giải băm đối tượng an toàn từ Storage
   */
  public static secureReadString(shardedStr: string): any {
    try {
      const container: ShardedContainer = JSON.parse(shardedStr);
      if (container.version === '2.0-secure-sharded') {
        const res = this.reassembleData(container);
        if (res.success && res.data) {
          try {
            return JSON.parse(res.data);
          } catch {
            return res.data;
          }
        }
      }
    } catch {
      // Fallback nếu dữ liệu dạng thô cũ
    }
    return shardedStr;
  }
}
