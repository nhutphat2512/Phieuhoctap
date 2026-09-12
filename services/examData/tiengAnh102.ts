import { ComputerExam } from "../../types/computerExam";

export const EXAM_TIENG_ANH_102: ComputerExam = {
  id: "exam-tieng-anh-102",
  title: "Đề Thi Thử Tốt Nghiệp THPT Trên Máy Tính - Môn Tiếng Anh (Mã Đề 102)",
  subject: "Tiếng Anh",
  grade: "Lớp 12 / THPT",
  durationMinutes: 50,
  examCode: "102",
  totalQuestions: 40,
  published: true,
  createdAt: "2026-03-10T08:00:00.000Z",
  updatedAt: new Date().toISOString(),
  hasListening: true,
  maxListeningPlays: 2,
  questions: [
    // ==========================================
    // SECTION 1: LISTENING COMPREHENSION (Q1 - Q4)
    // ==========================================
    {
      id: "eng-q1",
      number: 1,
      part: "I",
      type: "mcq",
      question: "Listen to the conversation between Mark and Sarah about renewable energy. What is the main topic of their discussion?",
      listeningTranscript: "Mark: Hey Sarah, did you read the latest report on solar energy developments in Southeast Asia?\nSarah: Yes, Mark! It highlighted how rooftop solar panels are becoming affordable for typical suburban households, drastically cutting greenhouse emissions.\nMark: Exactly. The government is also offering tax incentives to promote green transition.",
      options: [
        "The increasing adoption and affordability of solar energy",
        "The harmful effects of traditional fossil fuel power plants",
        "New policies regarding electric vehicle manufacturing",
        "The rising costs of household electricity in Southeast Asia"
      ],
      correctAnswer: 0,
      explanation: "Sarah mentions that rooftop solar panels are becoming affordable and cutting emissions, while Mark agrees on government incentives for solar energy adoption.",
      points: 0.25
    },
    {
      id: "eng-q2",
      number: 2,
      part: "I",
      type: "mcq",
      question: "According to the speaker, what is the government offering to encourage citizens to install solar panels?",
      listeningTranscript: "Mark: Exactly. The government is also offering tax incentives to promote green transition.\nSarah: That will surely help families reduce the initial setup investment.",
      options: [
        "Direct cash grants to all families",
        "Tax incentives and subsidies",
        "Free maintenance for ten years",
        "Guaranteed low interest bank loans"
      ],
      correctAnswer: 1,
      explanation: "Mark clearly mentions: 'The government is also offering tax incentives to promote green transition.'",
      points: 0.25
    },
    {
      id: "eng-q3",
      number: 3,
      part: "I",
      type: "mcq",
      question: "Listen to a guide speaking at a nature reserve. What are visitors requested NOT to do during the tour?",
      listeningTranscript: "Guide: Welcome everyone to Cuc Phuong National Park. As we enter the ancient forest, please stay on the designated boardwalk trails and remember that feeding wild primates and littering plastics are strictly prohibited to preserve this delicate ecosystem.",
      options: [
        "Feed wild animals and drop plastic waste",
        "Take photographs of the flora and fauna",
        "Walk along the designated wooden boardwalks",
        "Ask questions to the park rangers"
      ],
      correctAnswer: 0,
      explanation: "The guide warns: 'feeding wild primates and littering plastics are strictly prohibited'.",
      points: 0.25
    },
    {
      id: "eng-q4",
      number: 4,
      part: "I",
      type: "mcq",
      question: "Why are the visitors advised to stay strictly on the designated trails?",
      listeningTranscript: "Guide: ...please stay on the designated boardwalk trails and remember that feeding wild primates and littering plastics are strictly prohibited to preserve this delicate ecosystem.",
      options: [
        "To avoid getting lost in the dense mist",
        "To preserve the fragile ecosystem and natural habitat",
        "To finish the walking tour before lunchtime",
        "To prevent dangerous encounters with venomous reptiles"
      ],
      correctAnswer: 1,
      explanation: "The speaker concludes 'to preserve this delicate ecosystem', which corresponds to preserving the fragile ecosystem.",
      points: 0.25
    },

    // ==========================================
    // SECTION 2: PHONETICS & PRONUNCIATION (Q5 - Q6)
    // ==========================================
    {
      id: "eng-q5",
      number: 5,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word whose underlined part differs from the other three in pronunciation:\n\nA. plann<u>ed</u>\nB. watch<u>ed</u>\nC. play<u>ed</u>\nD. liv<u>ed</u>",
      options: ["planned", "watched", "played", "lived"],
      correctAnswer: 1,
      explanation: "'watched' có đuôi -ed phát âm là /t/ sau âm vô thanh /tʃ/. Các từ còn lại 'planned', 'played', 'lived' đuôi -ed phát âm là /d/.",
      points: 0.25
    },
    {
      id: "eng-q6",
      number: 6,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word whose underlined part differs from the other three in pronunciation:\n\nA. gr<u>ea</u>t\nB. br<u>ea</u>d\nC. h<u>ea</u>vy\nD. h<u>ea</u>d",
      options: ["great", "bread", "heavy", "head"],
      correctAnswer: 0,
      explanation: "'great' phát âm là /eɪ/. Ba từ còn lại 'bread', 'heavy', 'head' phát âm là /e/.",
      points: 0.25
    },

    // ==========================================
    // SECTION 3: STRESS PATTERNS (Q7 - Q8)
    // ==========================================
    {
      id: "eng-q7",
      number: 7,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word that differs from the other three in the position of primary stress:\n\nA. provide\nB. listen\nC. apply\nD. agree",
      options: ["provide", "listen", "apply", "agree"],
      correctAnswer: 1,
      explanation: "'listen' nhấn trọng âm ở âm tiết thứ 1 (/ˈlɪs.ən/). Ba từ còn lại 'provide' /prəˈvaɪd/, 'apply' /əˈplaɪ/, 'agree' /əˈɡriː/ nhấn trọng âm ở âm tiết thứ 2.",
      points: 0.25
    },
    {
      id: "eng-q8",
      number: 8,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word that differs from the other three in the position of primary stress:\n\nA. essential\nB. difficult\nC. practical\nD. dangerous",
      options: ["essential", "difficult", "practical", "dangerous"],
      correctAnswer: 0,
      explanation: "'essential' nhấn trọng âm 2 (/ɪˈsen.ʃəl/). Ba từ còn lại 'difficult', 'practical', 'dangerous' nhấn trọng âm 1.",
      points: 0.25
    },

    // ==========================================
    // SECTION 4: GRAMMAR & VOCABULARY (Q9 - Q18)
    // ==========================================
    {
      id: "eng-q9",
      number: 9,
      part: "I",
      type: "mcq",
      question: "The students were extremely enthusiastic about the upcoming graduation ceremony, ______?",
      options: ["weren't they", "were they", "didn't they", "aren't they"],
      correctAnswer: 0,
      explanation: "Mệnh đề chính khẳng định ở quá khứ đơn với to be 'were' $\\rightarrow$ Câu hỏi đuôi phủ định là 'weren't they?'.",
      points: 0.25
    },
    {
      id: "eng-q10",
      number: 10,
      part: "I",
      type: "mcq",
      question: "By the time Dr. Ha arrived at the auditorium, the seminar on artificial intelligence ______ for nearly twenty minutes.",
      options: [
        "had started",
        "has started",
        "started",
        "was starting"
      ],
      correctAnswer: 0,
      explanation: "Cấu trúc 'By the time + S + V(quá khứ đơn), S + had + P2 (quá khứ hoàn thành)' diễn tả hành động bắt đầu trước một mốc thời gian trong quá khứ.",
      points: 0.25
    },
    {
      id: "eng-q11",
      number: 11,
      part: "I",
      type: "mcq",
      question: "If I ______ more time during the final revision week, I would have joined the coding workshop.",
      options: ["had had", "have", "had", "would have"],
      correctAnswer: 0,
      explanation: "Câu điều kiện loại 3 (giả định trái với quá khứ): Mệnh đề If dùng Past Perfect: 'If I had had...', mệnh đề chính 'would have joined'.",
      points: 0.25
    },
    {
      id: "eng-q12",
      number: 12,
      part: "I",
      type: "mcq",
      question: "Mount Everest is considered ______ highest mountain peak on Earth above sea level.",
      options: ["the", "a", "an", "Ø (no article)"],
      correctAnswer: 0,
      explanation: "Trước tính từ so sánh nhất ('highest') luôn dùng mạo từ xác định 'the'.",
      points: 0.25
    },
    {
      id: "eng-q13",
      number: 13,
      part: "I",
      type: "mcq",
      question: "The flight to Tokyo was postponed ______ the sudden typhoon approaching the coastline.",
      options: ["because of", "because", "although", "in spite of"],
      correctAnswer: 0,
      explanation: "'because of + Noun phrase' chỉ nguyên nhân ('the sudden typhoon...'). 'Although/in spite of' mang nghĩa nhượng bộ.",
      points: 0.25
    },
    {
      id: "eng-q14",
      number: 14,
      part: "I",
      type: "mcq",
      question: "After years of constant stress, the young entrepreneur decided to ______ running and meditation to restore his mental balance.",
      options: ["take up", "give away", "turn down", "look after"],
      correctAnswer: 0,
      explanation: "Cụm động từ 'take up (a hobby/sport)' nghĩa là bắt đầu tham gia một sở thích, môn thể thao mới.",
      points: 0.25
    },
    {
      id: "eng-q15",
      number: 15,
      part: "I",
      type: "mcq",
      question: "______ in the laboratory for six consecutive months, the new vaccine proved remarkably effective against the seasonal virus.",
      options: [
        "Tested",
        "Testing",
        "Having tested",
        "To test"
      ],
      correctAnswer: 0,
      explanation: "Rút gọn mệnh đề đồng chủ ngữ ở thể bị động: (Being/Having been) Tested in the laboratory... $\\rightarrow$ dùng phân từ quá khứ 'Tested'.",
      points: 0.25
    },
    {
      id: "eng-q16",
      number: 16,
      part: "I",
      type: "mcq",
      question: "The committee unanimously agreed that urgent measures must be taken to ______ the digital divide between urban and rural schools.",
      options: ["bridge", "cross", "connect", "widen"],
      correctAnswer: 0,
      explanation: "Collocation chuẩn xác: 'bridge the gap / bridge the divide' (thu hẹp khoảng cách/sự chênh lệch).",
      points: 0.25
    },
    {
      id: "eng-q17",
      number: 17,
      part: "I",
      type: "mcq",
      question: "Sarah always manages to keep her ______ even during the most demanding customer negotiations.",
      options: ["cool", "cold", "heat", "warmth"],
      correctAnswer: 0,
      explanation: "Thành ngữ: 'keep one's cool' có nghĩa là giữ bình tĩnh, điềm tĩnh.",
      points: 0.25
    },
    {
      id: "eng-q18",
      number: 18,
      part: "I",
      type: "mcq",
      question: "Lan has made remarkable ______ in her spoken English since she began practicing with native mentors.",
      options: ["progress", "progresses", "advancements", "step"],
      correctAnswer: 0,
      explanation: "Collocation: 'make progress' (tiến bộ), 'progress' là danh từ không đếm được.",
      points: 0.25
    },

    // ==========================================
    // SECTION 5: CLOSEST & OPPOSITE MEANING (Q19 - Q22)
    // ==========================================
    {
      id: "eng-q19",
      number: 19,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word CLOSEST in meaning to the underlined word:\n\nClear communication is <u>crucial</u> for maintaining strong teamwork in remote working environments.",
      options: ["vital", "optional", "minor", "harmful"],
      correctAnswer: 0,
      explanation: "'crucial' = 'vital' (cực kỳ quan trọng, thiết yếu).",
      points: 0.25
    },
    {
      id: "eng-q20",
      number: 20,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word CLOSEST in meaning to the underlined word:\n\nDespite severe financial hardships, the local farming cooperative remained <u>resilient</u> and gradually recovered.",
      options: ["strong and adaptable", "fragile and weak", "hesitant", "hopeless"],
      correctAnswer: 0,
      explanation: "'resilient' nghĩa là kiên cường, có khả năng phục hồi nhanh chóng trước khó khăn = 'strong and adaptable'.",
      points: 0.25
    },
    {
      id: "eng-q21",
      number: 21,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word OPPOSITE in meaning to the underlined word:\n\nThe council decided to install <u>temporary</u> flood barriers while waiting for permanent sea wall construction.",
      options: ["permanent", "short-term", "makeshift", "unreliable"],
      correctAnswer: 0,
      explanation: "'temporary' (tạm thời) đối nghĩa với 'permanent' (vĩnh viễn, lâu dài).",
      points: 0.25
    },
    {
      id: "eng-q22",
      number: 22,
      part: "I",
      type: "mcq",
      question: "Mark the letter A, B, C, or D to indicate the word OPPOSITE in meaning to the underlined word:\n\nMany elders were <u>reluctant</u> to adopt mobile banking due to fears of internet fraud.",
      options: ["eager", "hesitant", "afraid", "careful"],
      correctAnswer: 0,
      explanation: "'reluctant' (lưỡng lự, miễn cưỡng, ngại ngần) đối nghĩa với 'eager' (háo hức, sẵn lòng).",
      points: 0.25
    },

    // ==========================================
    // SECTION 6: SOCIAL COMMUNICATION (Q23 - Q24)
    // ==========================================
    {
      id: "eng-q23",
      number: 23,
      part: "I",
      type: "mcq",
      question: "Daisy and Laura are chatting after their final presentation:\n- Daisy: 'Thank you so much for assisting me with the slide designs!'\n- Laura: '______'",
      options: [
        "You're very welcome! I'm glad I could help.",
        "Don't say that, it's terrible.",
        "I don't think you can do that.",
        "Never mind, it was my fault."
      ],
      correctAnswer: 0,
      explanation: "Đáp lại lời cảm ơn một cách lịch sự chuẩn mực: 'You're very welcome! I'm glad I could help.'",
      points: 0.25
    },
    {
      id: "eng-q24",
      number: 24,
      part: "I",
      type: "mcq",
      question: "Tom and Peter are discussing study habits:\n- Tom: 'I believe studying in short 25-minute intervals with breaks improves concentration.'\n- Peter: '______. It definitely prevents mental exhaustion.'",
      options: [
        "I couldn't agree with you more",
        "I'm afraid I totally disagree",
        "That sounds like a waste of time",
        "You should not think about that"
      ],
      correctAnswer: 0,
      explanation: "Peter đồng tình với Tom và giải thích thêm lý do: 'I couldn't agree with you more' (Tôi hoàn toàn đồng ý với bạn).",
      points: 0.25
    },

    // ==========================================
    // SECTION 7: CLOZE READING TEXT (Q25 - Q29)
    // ==========================================
    {
      id: "eng-q25",
      number: 25,
      part: "I",
      type: "mcq",
      passageText: "Urban green spaces, such as public parks and rooftop gardens, play a crucial role in modern metropolitan life. They provide citizens with tranquil retreats (25)______ help reduce mental fatigue caused by bustling city life. In addition to improving psychological well-being, vegetation absorbs carbon dioxide and filters airborne pollutants, (26)______ enhances urban air quality significantly. (27)______, urban planners often face challenges securing land because commercial developers prioritize commercial skyscrapers over recreational greenery. To solve this dilemma, many progressive cities are enacting regulations (28)______ require new residential complexes to incorporate vertical foliage and energy-saving designs. (29)______ individual can also contribute by nurturing potted plants on balconies, creating a collective positive ecological footprint.",
      question: "Read the passage above and choose the best word for blank (25):",
      options: ["which", "who", "whom", "where"],
      correctAnswer: 0,
      explanation: "'tranquil retreats' là danh từ chỉ vật làm chủ ngữ trong mệnh đề quan hệ $\\rightarrow$ dùng 'which'.",
      points: 0.25
    },
    {
      id: "eng-q26",
      number: 26,
      part: "I",
      type: "mcq",
      question: "Read the passage above and choose the best word for blank (26):",
      options: ["which", "what", "that", "this"],
      correctAnswer: 0,
      explanation: "Mệnh đề quan hệ không xác định đứng sau dấu phẩy thay thế cho toàn bộ mệnh đề phía trước $\\rightarrow$ dùng ', which'.",
      points: 0.25
    },
    {
      id: "eng-q27",
      number: 27,
      part: "I",
      type: "mcq",
      question: "Read the passage above and choose the best word for blank (27):",
      options: ["However", "Therefore", "Moreover", "Because"],
      correctAnswer: 0,
      explanation: "Câu trước nêu lợi ích, câu sau nêu thử thách các nhà quy hoạch gặp phải (trái ngược ý) $\\rightarrow$ dùng 'However' (Tuy nhiên).",
      points: 0.25
    },
    {
      id: "eng-q28",
      number: 28,
      part: "I",
      type: "mcq",
      question: "Read the passage above and choose the best word for blank (28):",
      options: ["that", "where", "who", "whose"],
      correctAnswer: 0,
      explanation: "Thay thế cho danh từ 'regulations' làm chủ ngữ $\\rightarrow$ dùng đại từ quan hệ 'that'.",
      points: 0.25
    },
    {
      id: "eng-q29",
      number: 29,
      part: "I",
      type: "mcq",
      question: "Read the passage above and choose the best word for blank (29):",
      options: ["Each", "All", "Many", "Several"],
      correctAnswer: 0,
      explanation: "Đằng sau là danh từ số ít 'individual' và động từ số ít 'can contribute' $\\rightarrow$ dùng 'Each'.",
      points: 0.25
    },

    // ==========================================
    // SECTION 8: READING COMPREHENSION 1 (Q30 - Q34)
    // ==========================================
    {
      id: "eng-q30",
      number: 30,
      part: "I",
      type: "mcq",
      passageText: "Artificial intelligence (AI) has rapidly transformed the educational landscape, offering personalized learning pathways tailored to individual student needs. Traditional classroom structures have historically relied on a one-size-fits-all approach, where teachers deliver standardized curriculum regardless of varying comprehension speeds. With AI-driven adaptive software, learning algorithms can analyze homework submissions, pinpoint specific conceptual weaknesses, and instantly deliver customized practice exercises.\n\nFurthermore, automated feedback systems allow students to learn from mistakes in real-time rather than waiting days for paper exams to be graded. For educators, AI tools handle administrative duties such as attendance tracking and grading basic assignments, freeing up valuable hours to mentor struggling pupils personally. Nonetheless, experts caution that technology should augment rather than supplant human educators. Emotional intelligence, empathy, and moral guidance remain uniquely human attributes that algorithmic systems cannot replicate.",
      question: "What is the primary topic of the passage?",
      options: [
        "The impact and role of AI in personalizing education",
        "The complete replacement of human teachers by robots",
        "How traditional classrooms outperform digital learning",
        "The high costs of implementing software in public schools"
      ],
      correctAnswer: 0,
      explanation: "Đoạn văn trình bày toàn diện về tác động của AI trong việc cá nhân hóa lộ trình học tập, hỗ trợ giáo viên và học sinh.",
      points: 0.25
    },
    {
      id: "eng-q31",
      number: 31,
      part: "I",
      type: "mcq",
      question: "According to paragraph 1, how do AI-driven learning algorithms assist students?",
      options: [
        "By identifying individual weaknesses and generating custom practice",
        "By eliminating all written examinations permanently",
        "By forcing everyone to learn at the identical speed",
        "By replacing all textbook materials with video games"
      ],
      correctAnswer: 0,
      explanation: "Đoạn 1 nêu: 'pinpoint specific conceptual weaknesses, and instantly deliver customized practice exercises'.",
      points: 0.25
    },
    {
      id: "eng-q32",
      number: 22,
      part: "I",
      type: "mcq",
      question: "The word 'supplant' in the second paragraph is closest in meaning to:",
      options: ["replace", "support", "encourage", "criticize"],
      correctAnswer: 0,
      explanation: "'supplant' = 'replace' (thay thế).",
      points: 0.25
    },
    {
      id: "eng-q33",
      number: 33,
      part: "I",
      type: "mcq",
      question: "The word 'They' in the text would refer to which of the following?",
      options: [
        "Teachers and students",
        "Adaptive software systems",
        "Traditional classroom structures",
        "Empathy and moral qualities"
      ],
      correctAnswer: 1,
      explanation: "Hệ thống phần mềm tương thích thông minh (adaptive software systems).",
      points: 0.25
    },
    {
      id: "eng-q34",
      number: 34,
      part: "I",
      type: "mcq",
      question: "Which of the following attributes is mentioned as uniquely human that AI cannot replicate?",
      options: [
        "Empathy and moral guidance",
        "Fast mathematical computation",
        "Grading multiple-choice questions",
        "Storing vast amounts of lecture recordings"
      ],
      correctAnswer: 0,
      explanation: "Đoạn cuối nhấn mạnh: 'Emotional intelligence, empathy, and moral guidance remain uniquely human attributes...'",
      points: 0.25
    },

    // ==========================================
    // SECTION 9: READING COMPREHENSION 2 (Q35 - Q40)
    // ==========================================
    {
      id: "eng-q35",
      number: 35,
      part: "I",
      type: "mcq",
      passageText: "The circular economy model has emerged as a revolutionary alternative to the conventional 'take-make-dispose' linear industrial framework. In a traditional linear system, natural resources are extracted, processed into consumer goods, and discarded into landfills when no longer desired. This relentless cycle has contributed to resource depletion, catastrophic biodiversity loss, and immense greenhouse emissions worldwide.\n\nIn stark contrast, a circular economy prioritizes regenerative design, where products and materials are kept in circulation at their highest utility and value through repairing, remanufacturing, and recycling. Companies are reimagining consumer relationships by shifting from selling physical products to offering product-as-a-service subscriptions. For example, prominent lighting manufacturers now lease illuminating services rather than selling light bulbs, incentivizing them to engineer exceptionally durable, easily repairable fixtures.\n\nAdopting circular principles also unlocks substantial economic gains. Recent global studies estimate that transition toward circular business models could generate billions of dollars in net material savings and catalyze millions of green technology jobs. However, realizing this vision demands coordinated cross-sector collaboration among governments, industries, and conscious consumers. Stringent policies against planned obsolescence, combined with widespread consumer commitment to sustainable purchasing, will be indispensable in ensuring a thriving planet for future generations.",
      question: "Which of the following best expresses the central idea of the passage?",
      options: [
        "The transformative benefits and necessity of transitioning to a circular economy",
        "The complete history of global waste management in industrial nations",
        "Why light bulb manufacturing companies are struggling financially",
        "The disadvantages of recycling plastics compared to composting"
      ],
      correctAnswer: 0,
      explanation: "Toàn bộ bài đọc làm nổi bật lợi ích kinh tế, môi trường và tầm quan trọng của việc chuyển đổi sang mô hình kinh tế tuần hoàn (circular economy).",
      points: 0.25
    },
    {
      id: "eng-q36",
      number: 36,
      part: "I",
      type: "mcq",
      question: "According to paragraph 1, what characterizes the conventional linear economic model?",
      options: [
        "Extracting natural resources and discarding finished goods after usage",
        "Continuous recycling and repair of all electronic components",
        "Relying solely on renewable solar and wind energy",
        "Leasing services instead of selling physical items"
      ],
      correctAnswer: 0,
      explanation: "Đoạn 1 định nghĩa mô hình tuyến tính: 'natural resources are extracted, processed into consumer goods, and discarded into landfills...'",
      points: 0.25
    },
    {
      id: "eng-q37",
      number: 37,
      part: "I",
      type: "mcq",
      question: "The word 'depletion' in paragraph 1 is closest in meaning to:",
      options: ["exhaustion", "expansion", "abundance", "discovery"],
      correctAnswer: 0,
      explanation: "'depletion' (sự cạn kiệt, suy giảm tài nguyên) = 'exhaustion'.",
      points: 0.25
    },
    {
      id: "eng-q38",
      number: 38,
      part: "I",
      type: "mcq",
      question: "Why does the author cite the example of lighting manufacturers in paragraph 2?",
      options: [
        "To illustrate how shifting to product-as-a-service encourages durable design",
        "To demonstrate that lighting products cause more pollution than automobiles",
        "To criticize modern lighting designs for having short lifespans",
        "To prove that leasing products is always more expensive for customers"
      ],
      correctAnswer: 0,
      explanation: "Ví dụ về nhà sản xuất đèn để minh họa cho mô hình 'product-as-a-service', khuyến khích thiết kế bền vững, dễ sửa chữa.",
      points: 0.25
    },
    {
      id: "eng-q39",
      number: 39,
      part: "I",
      type: "mcq",
      question: "The word 'them' in paragraph 2 refers to:",
      options: [
        "lighting manufacturers",
        "light bulbs",
        "consumer relationships",
        "landfills"
      ],
      correctAnswer: 0,
      explanation: "'them' quy chiếu về 'lighting manufacturers' (các nhà sản xuất thiết bị chiếu sáng).",
      points: 0.25
    },
    {
      id: "eng-q40",
      number: 40,
      part: "I",
      type: "mcq",
      question: "Which of the following is NOT mentioned as a necessary factor for achieving a circular economy?",
      options: [
        "Strict policies against planned obsolescence",
        "Cross-sector collaboration between governments and industries",
        "Banning all international maritime trade routes",
        "Conscious and sustainable consumer purchasing choices"
      ],
      correctAnswer: 2,
      explanation: "Phương án 'Banning all international maritime trade routes' (cấm toàn bộ tuyến vận tải biển quốc tế) hoàn toàn KHÔNG được đề cập trong bài đọc.",
      points: 0.25
    }
  ]
};
