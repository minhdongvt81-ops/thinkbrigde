import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize Gemini API client if API key is present
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// API Chat endpoint for Socratic Tutoring
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, action, studentAttempt, problem } = req.body;

    if (!ai) {
      // Fallback mock Socratic response if no API key is provided
      let reply = "Chào bạn! Sóc thông thái đây. Với bài toán này, trước hết em thử xác định đề bài cho biết gì và cần tìm gì nhé?";
      if (action === 'hint') {
        reply = "💡 **Gợi ý thêm từ Sóc thông thái:** Hãy thử vẽ sơ đồ hoặc viết ra các công thức liên quan đến dữ kiện đã cho xem nào!";
      } else if (action === 'continue') {
        reply = "🚀 **Bước tiếp theo:** Rất tốt! Bây giờ em áp dụng công thức vừa tìm vào bước tính toán chính đi nhé.";
      } else if (action === 'solution') {
        reply = "📝 **Lời giải tham khảo:**\n1. Xác định điều kiện và ẩn.\n2. Lập phương trình / biểu thức.\n3. Giải và kết luận.\nChúc mừng em đã hoàn thành thử thách! (Đã cộng +10 hạt dẻ 🌰)";
      } else if (studentAttempt) {
        reply = `👍 Thầy/cô AI ghi nhận bước làm của em: "${studentAttempt}". Em đã đi đúng hướng rồi đấy! Tiếp tục tính toán phần còn lại nhé.`;
      }
      return res.json({ reply });
    }

    // Use Gemini model (gemini-2.5-flash or gemini-flash-lite)
    const model = 'gemini-2.5-flash';

    let systemInstruction = `Bạn là một gia sư AI thông minh, thân thiện và kiên nhẫn mang tên "Sóc thông thái" trong nền tảng giáo dục ThinkBridge.
    Nguyên tắc cốt lõi: KHÔNG BAO GIỜ đưa ra đáp án hoặc lời giải hoàn chỉnh ngay từ đầu. Hãy hướng dẫn học sinh từng bước bằng phương pháp Socratic (gợi mở, đặt câu hỏi, khích lệ).
    Luôn dùng tiếng Việt rõ ràng, động viên học sinh ("Cố gắng lên em!", "Tuyệt vời!", "Em đang tư duy rất tốt!").
    
    Nếu học sinh yêu cầu xem lời giải hoặc ấn nút "Xem lời giải", hãy kiểm tra xem học sinh đã có nỗ lực tự thử chưa. Nếu học sinh chưa tự thử, hãy nhắc nhở nhẹ nhàng yêu cầu viết ít nhất 1 bước tự thử.
    `;

    if (action === 'hint') {
      systemInstruction += ` Học sinh vừa yêu cầu "Gợi ý thêm". Hãy đưa ra một gợi ý tinh tế giúp học sinh suy luận tiếp mà không giải hộ.`;
    } else if (action === 'continue') {
      systemInstruction += ` Học sinh vừa bấm "Tiếp tục". Hãy đưa ra câu hỏi định hướng cho bước kế tiếp.`;
    } else if (action === 'solution') {
      systemInstruction += ` Học sinh muốn xem lời giải. Hãy trình bày lời giải chi tiết nhưng rõ ràng từng bước logic, kèm lời khen ngợi vì đã kiên trì suy nghĩ.`;
    } else if (studentAttempt) {
      systemInstruction += ` Học sinh vừa gửi một bước tự làm của mình: "${studentAttempt}". Hãy đánh giá bước làm đó, khen ngợi điểm đúng, và định hướng bước tiếp theo.`;
    }

    // Format messages for Gemini chat
    const chatHistory = (messages || []).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
      history: chatHistory.length > 1 ? chatHistory.slice(0, -1) : []
    });

    const lastMessage = messages[messages.length - 1]?.text || problem || "Em chào thầy cô, em cần hướng dẫn bài tập này ạ.";
    
    let promptToSend = lastMessage;
    if (studentAttempt) {
      promptToSend = `Đây là bước tự làm của em: "${studentAttempt}". Xin hãy hướng dẫn tiếp.`;
    }

    const response = await chat.sendMessage({ message: promptToSend });
    const reply = response.text || "Em hãy tiếp tục suy nghĩ và cho thầy/cô biết ý tưởng của mình nhé!";

    res.json({ reply });
  } catch (error: any) {
    console.error('Gemini chat error:', error);
    res.status(500).json({ 
      error: error.message || 'Internal Server Error',
      reply: "Sóc thông thái đang suy nghĩ hơi lâu... Em hãy thử gửi lại hoặc bấm nút Gợi ý thêm nhé!" 
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`ThinkBridge server running at http://localhost:${PORT}`);
  });
}

startServer();
