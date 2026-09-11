const solutionSectionRegex = /(?:^|\n)\s*(?:[-=*#~]{2,}\s*)?(?:PHẦN\s+HƯỚNG\s+DẪN\s+GIẢI|PHẦN\s+ĐÁP\s+ÁN\s+VÀ\s+LỜI\s+GIẢI|BẢNG\s+ĐÁP\s+ÁN\s+VÀ\s+LỜI\s+GIẢI\s+CHI\s+TIẾT|HƯỚNG\s+DẪN\s+CHẤM\s+CHI\s+TIẾT|ĐÁP\s+ÁN\s+CHI\s+TIẾT\s+ĐỀ\s+THI)[\s\S]*/i;

// Notice: "Lời giải:" or "Hướng dẫn giải:" by itself is NOT a whole exam cutoff regex!
