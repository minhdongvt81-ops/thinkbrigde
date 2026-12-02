/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, BookOpen, Trophy, ShoppingBag, Users, ShieldAlert, 
  HelpCircle, Send, Image as ImageIcon, CheckCircle2, AlertTriangle, 
  ChevronRight, Award, Flame, RefreshCw, X, Check, Menu, LogOut, Heart
} from 'lucide-react';
import { StudentProfile, TeacherProfile, ChatMessage, ShopItem, StudentRecord, RiskLevel } from './types';
import { initialDemoStudent, initialDemoTeacher, demoStudentsList, sampleProblems, shopItemsList } from './data';

export default function App() {
  // Role & User state
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [student, setStudent] = useState<StudentProfile>(() => {
    const saved = localStorage.getItem('tb_student');
    return saved ? JSON.parse(saved) : initialDemoStudent;
  });
  const [teacher] = useState<TeacherProfile>(initialDemoTeacher);

  // Active view tab
  const [studentTab, setStudentTab] = useState<'home' | 'chat' | 'journal' | 'shop'>('home');
  const [teacherTab, setTeacherTab] = useState<'dashboard'>('dashboard');

  // Login modal state
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'ai',
      text: 'Chào em! Sóc thông thái đây 🐿️. Hôm nay em gặp bài toán nào cần hỗ trợ? Hãy nhớ nguyên tắc của ThinkBridge: Tự nghĩ trước, hỏi AI sau để rèn luyện tư duy nhé!',
      timestamp: '19:00',
    }
  ]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [selectedProblem, setSelectedProblem] = useState<string>('');

  // Self-trial modal state
  const [showSelfTrialModal, setShowSelfTrialModal] = useState<boolean>(false);
  const [studentAttemptText, setStudentAttemptText] = useState<string>('');
  const [pendingActionType, setPendingActionType] = useState<'solution' | 'hint' | 'continue'>('solution');

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Teacher students list state with local storage
  const [studentsRecords, setStudentsRecords] = useState<StudentRecord[]>(() => {
    const saved = localStorage.getItem('tb_students_records');
    return saved ? JSON.parse(saved) : demoStudentsList;
  });
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [selectedStudentForNotes, setSelectedStudentForNotes] = useState<StudentRecord | null>(null);
  const [tempInterventionNote, setTempInterventionNote] = useState<string>('');

  // Shop state & inventory
  const [userRedemptions, setUserRedemptions] = useState<string[]>(() => {
    const saved = localStorage.getItem('tb_redemptions');
    return saved ? JSON.parse(saved) : [];
  });

  // Save student to localStorage
  useEffect(() => {
    localStorage.setItem('tb_student', JSON.stringify(student));
  }, [student]);

  useEffect(() => {
    localStorage.setItem('tb_students_records', JSON.stringify(studentsRecords));
  }, [studentsRecords]);

  useEffect(() => {
    localStorage.setItem('tb_redemptions', JSON.stringify(userRedemptions));
  }, [userRedemptions]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handle sending chat message
  const handleSendMessage = async (textToSend?: string, actionType?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() && !actionType) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if (!textToSend) setInputMessage('');
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.sender, text: m.text })),
          action: actionType || 'normal',
          problem: selectedProblem,
        }),
      });

      const data = await response.json();
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: data.reply || 'Sóc thông thái đã ghi nhận. Em hãy tiếp tục suy nghĩ nhé!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSolutionUnlocked: actionType === 'solution',
      };

      setMessages(prev => [...prev, aiMsg]);

      // Reward chestnuts if user completed self-trial or asked thoughtfully
      if (actionType === 'solution') {
        setStudent(prev => ({
          ...prev,
          chestnuts: prev.chestnuts + 10,
          stepsSubmitted: prev.stepsSubmitted + 1,
        }));
        showToast('🎉 Tuyệt vời! Bạn nhận được +10 hạt dẻ 🌰 từ cổng tự thử!');
      }
    } catch (err) {
      console.error(err);
      // Fallback AI reply
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: '🐿️ Sóc thông thái đây: Hãy thử phân tích đề bài ra giấy nháp, viết điều kiện xác định rồi cho thầy/cô biết ý tưởng đầu tiên nhé!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Trigger Action Buttons in Chat (Gợi ý thêm, Tiếp tục, Xem lời giải)
  const handleChatActionClick = (type: 'hint' | 'continue' | 'solution') => {
    setPendingActionType(type);
    if (type === 'solution') {
      // Open self-trial gate modal
      setShowSelfTrialModal(true);
    } else {
      const actionLabels = {
        hint: 'Cho tôi thêm gợi ý hướng dẫn',
        continue: 'Tiếp tục bước kế tiếp',
        solution: 'Xem lời giải chi tiết',
      };
      handleSendMessage(actionLabels[type], type);
    }
  };

  // Submit self-trial attempt and unlock solution
  const handleSubmitSelfTrial = async () => {
    if (!studentAttemptText.trim()) {
      alert('Vui lòng viết ít nhất một bước làm của bạn trước khi mở lời giải nhé!');
      return;
    }

    setShowSelfTrialModal(false);
    
    // Add user attempt to chat
    const attemptMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: `[Bước tự làm của tôi]: ${studentAttemptText}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      userAttempt: studentAttemptText,
    };

    const updated = [...messages, attemptMsg];
    setMessages(updated);
    setStudentAttemptText('');
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updated.map(m => ({ role: m.sender, text: m.text })),
          action: 'solution',
          studentAttempt: studentAttemptText,
        }),
      });

      const data = await response.json();
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `🌟 **Cổng tự thử thành công!** Sóc thông thái đã mở khóa lời giải chi tiết:\n\n${data.reply}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSolutionUnlocked: true,
      };

      setMessages(prev => [...prev, aiMsg]);
      
      // Update student stats
      setStudent(prev => ({
        ...prev,
        chestnuts: prev.chestnuts + 15,
        points: prev.points + 25,
        independentRate: Math.min(100, prev.independentRate + 2),
        stepsSubmitted: prev.stepsSubmitted + 1,
      }));

      showToast('🌰 Nhận thưởng +15 hạt dẻ và +25 điểm tư duy! Xuất sắc!');
    } catch (err) {
      console.error(err);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Buy shop item
  const handleRedeemItem = (item: ShopItem) => {
    if (student.chestnuts < item.cost) {
      alert('Số lượng hạt dẻ 🌰 của bạn chưa đủ để đổi món quà này. Hãy chăm chỉ giải bài tập nhé!');
      return;
    }

    if (confirm(`Bạn có chắc muốn dùng ${item.cost} hạt dẻ để đổi "${item.title}" không?`)) {
      setStudent(prev => ({
        ...prev,
        chestnuts: prev.chestnuts - item.cost,
      }));
      setUserRedemptions(prev => [...prev, item.id]);
      showToast(`🎁 Đổi quà thành công! Bạn nhận được: ${item.title}`);
    }
  };

  // Switch demo login
  const handleLoginAsDemoStudent = () => {
    setRole('student');
    setStudent(initialDemoStudent);
    setShowLoginModal(false);
    showToast('Đã đăng nhập với tư cách: Học sinh demo (Nguyễn Minh An)');
  };

  const handleLoginAsDemoTeacher = () => {
    setRole('teacher');
    setShowLoginModal(false);
    showToast('Đã đăng nhập với tư cách: Giáo viên demo (Cô Trần Thanh Lan)');
  };

  // Save teacher intervention notes
  const handleSaveNotes = () => {
    if (!selectedStudentForNotes) return;
    setStudentsRecords(prev => prev.map(s => {
      if (s.id === selectedStudentForNotes.id) {
        return { ...s, notes: tempInterventionNote };
      }
      return s;
    }));
    setSelectedStudentForNotes(null);
    showToast('Đã lưu ghi chú can thiệp thành công!');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-amber-500/50 animate-bounce">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Slogan */}
      <header className="bg-gradient-to-r from-sky-50 via-sky-100 to-indigo-50 text-slate-800 shadow-sm border-b border-sky-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          
          {/* Logo & Slogan */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setStudentTab('home')}>
            <div className="w-11 h-11 bg-amber-100 border border-amber-300 rounded-2xl flex items-center justify-center shadow-sm transform rotate-3 hover:rotate-6 transition">
              <span className="text-2xl">🐿️</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">ThinkBridge</h1>
                <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full border border-amber-200">
                  Bản Demo
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium italic">
                "Hỏi AI thông minh – Tự nghĩ trước khi xem đáp án"
              </p>
            </div>
          </div>

          {/* User info & Role Switcher */}
          <div className="flex items-center gap-4">
            {role === 'student' ? (
              <div className="hidden sm:flex items-center gap-3 bg-white/80 px-3.5 py-1.5 rounded-xl border border-sky-200 shadow-sm">
                <div className="flex items-center gap-1.5 text-amber-700 font-bold text-sm" title="Hạt dẻ tích lũy">
                  <span>🌰</span>
                  <span>{student.chestnuts} hạt dẻ</span>
                </div>
                <div className="w-px h-4 bg-sky-200" />
                <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-sm" title="Hạng thành viên">
                  <Award className="w-4 h-4" />
                  <span>{student.rank}</span>
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 bg-white/80 px-3.5 py-1.5 rounded-xl border border-indigo-200 text-xs font-semibold text-indigo-900 shadow-sm">
                <span>👩‍🏫 {teacher.name} ({teacher.className})</span>
              </div>
            )}

            <button
              onClick={() => setShowLoginModal(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-sm flex items-center gap-2 transition transform active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Đổi vai / Đăng nhập thử</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white/90 border-t border-sky-100 px-4 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between overflow-x-auto py-2">
            <div className="flex items-center gap-1 sm:gap-2">
              {role === 'student' ? (
                <>
                  <button
                    onClick={() => setStudentTab('home')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${
                      studentTab === 'home'
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Trang chủ</span>
                  </button>

                  <button
                    onClick={() => setStudentTab('chat')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${
                      studentTab === 'chat'
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>AI Chat Gia Sư</span>
                  </button>

                  <button
                    onClick={() => setStudentTab('journal')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${
                      studentTab === 'journal'
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <Flame className="w-4 h-4" />
                    <span>Nhật ký tư duy</span>
                  </button>

                  <button
                    onClick={() => setStudentTab('shop')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${
                      studentTab === 'shop'
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Xếp hạng & Đổi quà</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setTeacherTab('dashboard')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${
                      teacherTab === 'dashboard'
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Bảng điều khiển lớp học</span>
                  </button>
                </>
              )}
            </div>

            <div className="text-xs text-slate-500 font-medium hidden md:block">
              Vai trò: <strong className="text-slate-700">{role === 'student' ? `Học sinh (${student.name})` : `Giáo viên (${teacher.name})`}</strong>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        
        {/* ==================== STUDENT VIEWS ==================== */}
        {role === 'student' && studentTab === 'home' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Hero Welcome Card */}
            <div className="bg-gradient-to-br from-sky-50 via-blue-50/50 to-amber-50/60 rounded-3xl p-6 sm:p-10 text-slate-800 shadow-sm border border-sky-100 relative overflow-hidden">
              <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-10 translate-y-10">
                <span className="text-9xl">🐿️</span>
              </div>
              <div className="max-w-2xl relative z-10">
                <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-900 font-bold px-3.5 py-1 rounded-full text-xs mb-4 border border-amber-200">
                  <span>✨ Chào mừng bạn trở lại, {student.name}!</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-4 text-slate-900">
                  Học tập chủ động cùng Gia sư AI Sóc Thông Thái
                </h2>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-6">
                  ThinkBridge giúp bạn rèn luyện tư duy tự chủ qua từng bước gợi ý thông minh. Không làm hộ ngay lập tức, mà đồng hành cùng bạn chinh phục mọi đỉnh cao tri thức!
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setStudentTab('chat')}
                    className="bg-sky-600 hover:bg-sky-500 text-white font-bold px-6 py-3 rounded-xl shadow-sm flex items-center gap-2 transition transform active:scale-95 text-sm sm:text-base"
                  >
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <span>Hỏi bài ngay với AI</span>
                  </button>
                  <button
                    onClick={() => setStudentTab('journal')}
                    className="bg-white hover:bg-sky-50 text-slate-700 border border-slate-200 font-semibold px-6 py-3 rounded-xl transition text-sm sm:text-base shadow-sm"
                  >
                    Xem Nhật ký tư duy 📊
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Steps Guide */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="w-12 h-12 bg-sky-100 text-sky-700 rounded-2xl flex items-center justify-center font-bold text-xl mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Hỏi bài</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Gửi câu hỏi bài tập hoặc chụp ảnh đề bài. AI sẽ phân tích và bắt đầu đồng hành cùng bạn.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center font-bold text-xl mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Tự thử với gợi ý</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Qua cổng tự thử, bạn viết ra ít nhất 1 bước giải của mình để nhận gợi ý sâu hơn hoặc mở khóa lời giải chi tiết.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center font-bold text-xl mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Nhận thưởng xứng đáng</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Tích lũy hạt dẻ 🌰, thăng hạng Đồng - Bạc - Vàng - Bạch kim và đổi những món quà tuyệt vời!
                </p>
              </div>
            </div>

            {/* Quick Stats Summary */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Tổng quan tuần này</h3>
                <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-3 py-1 rounded-full">
                  Cực kỳ tích cực 🌟
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Hạt dẻ tích lũy</div>
                  <div className="text-xl font-extrabold text-amber-600 flex items-center gap-1">
                    <span>🌰</span> {student.chestnuts}
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Tỷ lệ tự thử trước</div>
                  <div className="text-xl font-extrabold text-sky-600">{student.independentRate}%</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Bước làm đã gửi</div>
                  <div className="text-xl font-extrabold text-emerald-600">{student.stepsSubmitted} bước</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Xếp hạng hiện tại</div>
                  <div className="text-xl font-extrabold text-purple-600">🌟 {student.rank}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== AI CHAT VIEW (TRÁI TIM THINKBRIDGE) ==================== */}
        {role === 'student' && studentTab === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-13rem)] min-h-[550px]">
            
            {/* Sidebar sample problems & tips */}
            <div className="lg:col-span-1 bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col gap-4 overflow-y-auto">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-sky-600" />
                  <span>Bài tập mẫu nhanh</span>
                </h3>
                <p className="text-xs text-slate-500 mb-3">Chọn một bài tập mẫu bên dưới để hỏi Sóc thông thái:</p>
                
                <div className="space-y-2">
                  {sampleProblems.map(prob => (
                    <div
                      key={prob.id}
                      onClick={() => {
                        setSelectedProblem(prob.content);
                        setInputMessage(`Thầy/cô hướng dẫn giúp em bài toán: "${prob.content}"`);
                      }}
                      className="p-3 rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer transition text-xs group"
                    >
                      <div className="font-semibold text-slate-800 group-hover:text-sky-700 mb-1">{prob.title}</div>
                      <div className="text-slate-500 line-clamp-2">{prob.content}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-auto">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-xs mb-1">
                  <span>🐿️ Lời khuyên Sóc thông thái</span>
                </div>
                <p className="text-xs text-amber-900/80 leading-relaxed">
                  Hãy cố gắng viết ít nhất một bước làm của riêng bạn trước khi bấm nút "Xem lời giải" để nhận phần thưởng hạt dẻ nhé!
                </p>
              </div>
            </div>

            {/* Main Chat Box */}
            <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
              
              {/* Chat Header */}
              <div className="bg-sky-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-amber-500 rounded-full flex items-center justify-center text-lg shadow">
                    🐿️
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Gia sư AI Sóc Thông Thái</h3>
                    <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                      Đang sẵn sàng hướng dẫn từng bước
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                  Cổng tự thử: <strong className="text-amber-600">Đang bật</strong>
                </div>
              </div>

              {/* Chat Messages List */}
              <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex items-start gap-2 max-w-[85%] sm:max-w-[75%]`}>
                      {msg.sender === 'ai' && (
                        <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-sm shadow flex-shrink-0 mt-1">
                          🐿️
                        </div>
                      )}
                      <div
                        className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                          msg.sender === 'user'
                            ? 'bg-sky-600 text-white rounded-br-none'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                        <div className={`text-[10px] mt-1.5 text-right ${msg.sender === 'user' ? 'text-sky-200' : 'text-slate-400'}`}>
                          {msg.timestamp}
                        </div>
                      </div>
                      {msg.sender === 'user' && (
                        <div className="w-8 h-8 rounded-full bg-sky-700 text-white flex items-center justify-center text-xs font-bold shadow flex-shrink-0 mt-1">
                          {student.avatar}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center animate-spin text-xs">
                        🐿️
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Sóc thông thái đang suy nghĩ gợi ý cho bạn...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Action Buttons Bar */}
              <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 hidden sm:block">
                  Gợi ý hỗ trợ:
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => handleChatActionClick('hint')}
                    className="flex-1 sm:flex-none bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold px-3 py-2 rounded-xl transition flex items-center justify-center gap-1.5"
                  >
                    <span>💡 Gợi ý thêm</span>
                  </button>
                  <button
                    onClick={() => handleChatActionClick('continue')}
                    className="flex-1 sm:flex-none bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold px-3 py-2 rounded-xl transition flex items-center justify-center gap-1.5"
                  >
                    <span>🚀 Tiếp tục</span>
                  </button>
                  <button
                    onClick={() => handleChatActionClick('solution')}
                    className="flex-1 sm:flex-none bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold px-3 py-2 rounded-xl transition flex items-center justify-center gap-1.5"
                    title="Cổng tự thử mở lời giải"
                  >
                    <span>🔓 Xem lời giải</span>
                  </button>
                </div>
              </div>

              {/* Chat Input Bar */}
              <div className="bg-white border-t border-slate-200 p-3 flex items-center gap-2">
                <label className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 cursor-pointer text-slate-500 transition" title="Tải ảnh đề bài">
                  <ImageIcon className="w-5 h-5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        showToast('📷 Đã tải ảnh lên! Sóc thông thái đang đọc đề bài...');
                        handleSendMessage('Em đã gửi ảnh đề bài lên ạ. Xin thầy/cô hướng dẫn giúp em.');
                      }
                    }}
                  />
                </label>

                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Nhập câu hỏi bài tập của bạn ở đây..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500 focus:bg-white transition"
                />

                <button
                  onClick={() => handleSendMessage()}
                  className="bg-sky-600 hover:bg-sky-500 text-white p-3 rounded-xl shadow transition flex items-center justify-center active:scale-95"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>

            </div>

          </div>
        )}

        {/* ==================== THINKING JOURNAL VIEW ==================== */}
        {role === 'student' && studentTab === 'journal' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Nhật ký tư duy của {student.name}</h2>
                  <p className="text-sm text-slate-500">Khen là chính, không phạt — Ghi nhận mọi nỗ lực tự chủ học tập trong tuần!</p>
                </div>
                <div className="bg-amber-100 text-amber-800 font-bold px-4 py-1.5 rounded-xl text-xs flex items-center gap-2">
                  <span>🐿️ Đánh giá từ Sóc thông thái:</span>
                  <span className="text-slate-900">"Tư duy rất tiến bộ!"</span>
                </div>
              </div>

              {/* 3 Weekly Metrics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                
                <div className="bg-gradient-to-br from-sky-50 to-blue-50 border border-sky-200/60 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-sky-800 uppercase tracking-wider">1. Tự thử trước khi hỏi</span>
                    <span className="text-2xl">🎯</span>
                  </div>
                  <div className="text-3xl font-extrabold text-sky-700 mb-2">{student.independentRate}%</div>
                  <p className="text-xs text-sky-900/70 leading-relaxed">
                    Tỷ lệ bạn tự suy nghĩ và viết bước làm trước khi nhờ AI hỗ trợ. Rất tuyệt vời!
                  </p>
                </div>

                <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">2. Tỷ lệ chủ động</span>
                    <span className="text-2xl">🔥</span>
                  </div>
                  <div className="text-3xl font-extrabold text-amber-700 mb-2">{student.proactiveRate}%</div>
                  <p className="text-xs text-amber-900/70 leading-relaxed">
                    Mức độ tương tác sâu, chủ động đặt câu hỏi định hướng thay vì nhận đáp án sẵn.
                  </p>
                </div>

                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/60 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">3. Bước làm đã gửi</span>
                    <span className="text-2xl">✍️</span>
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-700 mb-2">{student.stepsSubmitted} bước</div>
                  <p className="text-xs text-emerald-900/70 leading-relaxed">
                    Tổng số bước làm tự túc đã được ghi nhận vào hệ thống tuần này.
                  </p>
                </div>

              </div>

              {/* Weekly Goal Progress */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900 text-base">Mục tiêu tuần này</h3>
                  <span className="text-xs font-bold text-sky-700 bg-sky-100 px-3 py-1 rounded-full">
                    Hoàn thành 5 bài toán tự chủ
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden mb-3">
                  <div className="bg-sky-600 h-full rounded-full transition-all duration-500" style={{ width: '80%' }}></div>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Đã đạt: 4 / 5 bài toán</span>
                  <span className="text-emerald-600 font-semibold">Còn 1 bài nữa là hoàn thành mục tiêu tuần! 🎉</span>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== LEADERBOARD & SHOP VIEW ==================== */}
        {role === 'student' && studentTab === 'shop' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
            
            {/* Leaderboard Column */}
            <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>Bảng xếp hạng</span>
                </h3>
                <span className="text-xs bg-purple-100 text-purple-800 font-semibold px-2.5 py-1 rounded-full">
                  🌟 {student.rank}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">Xếp hạng tư duy Đồng – Bạc – Vàng – Bạch kim</p>

              <div className="space-y-3">
                {studentsRecords.slice(0, 5).map((s, idx) => (
                  <div
                    key={s.id}
                    className={`p-3 rounded-xl border flex items-center justify-between transition ${
                      s.name === student.name
                        ? 'bg-amber-50/80 border-amber-300 shadow-sm'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        idx === 0 ? 'bg-amber-400 text-slate-900 shadow' :
                        idx === 1 ? 'bg-slate-300 text-slate-800' :
                        idx === 2 ? 'bg-amber-700/60 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-sm">{s.name}</div>
                        <div className="text-[11px] text-slate-500">Tự thử: {s.independentRate}%</div>
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-amber-600 flex items-center gap-1">
                      <span>🌰</span> {s.chestnuts}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shop Column */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-amber-500" />
                    <span>Cửa hàng đổi quà hạt dẻ</span>
                  </h3>
                  <p className="text-xs text-slate-500">Dùng hạt dẻ 🌰 tích lũy từ việc học tập chăm chỉ để đổi quà hấp dẫn</p>
                </div>
                <div className="bg-amber-500 text-slate-900 font-extrabold px-4 py-2 rounded-xl text-sm shadow flex items-center gap-2">
                  <span>🌰</span>
                  <span>{student.chestnuts} Hạt dẻ của bạn</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {shopItemsList.map(item => {
                  const isRedeemed = userRedemptions.includes(item.id);
                  return (
                    <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-amber-400 transition group">
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="w-12 h-12 bg-amber-100 text-2xl rounded-2xl flex items-center justify-center shadow-sm">
                            {item.icon}
                          </div>
                          <span className="bg-amber-400/20 text-amber-800 font-extrabold text-xs px-3 py-1 rounded-full border border-amber-300">
                            🌰 {item.cost} hạt dẻ
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-base mb-1 group-hover:text-amber-700 transition">{item.title}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed mb-4">{item.description}</p>
                      </div>

                      <button
                        onClick={() => handleRedeemItem(item)}
                        disabled={isRedeemed}
                        className={`w-full py-2.5 rounded-xl font-bold text-xs shadow transition flex items-center justify-center gap-2 ${
                          isRedeemed
                            ? 'bg-emerald-100 text-emerald-800 cursor-default'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-900 active:scale-95'
                        }`}
                      >
                        {isRedeemed ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Đã đổi thành công</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4" />
                            <span>Đổi quà ngay</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* ==================== TEACHER DASHBOARD VIEW ==================== */}
        {role === 'teacher' && teacherTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Teacher Dashboard Header */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Bảng điều khiển lớp học — {teacher.className}</h2>
                  <p className="text-sm text-slate-500">Theo dõi mức độ rủi ro tư duy, danh sách học sinh cần quan tâm và ghi chú can thiệp.</p>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-sky-500"
                  >
                    <option value="all">🔍 Lọc tất cả học sinh</option>
                    <option value="green">🟢 Xanh (Ổn định - Tự chủ tốt)</option>
                    <option value="yellow">🟡 Vàng (Cần chú ý)</option>
                    <option value="red">🔴 Đỏ (Cần hỗ trợ khẩn cấp)</option>
                  </select>
                </div>
              </div>

              {/* Risk Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">Ổn định (Xanh)</div>
                    <div className="text-2xl font-extrabold text-emerald-700">
                      {studentsRecords.filter(s => s.riskLevel === 'green').length} học sinh
                    </div>
                  </div>
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-amber-800">Cần chú ý (Vàng)</div>
                    <div className="text-2xl font-extrabold text-amber-700">
                      {studentsRecords.filter(s => s.riskLevel === 'yellow').length} học sinh
                    </div>
                  </div>
                  <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                </div>

                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-rose-800">Cần hỗ trợ (Đỏ)</div>
                    <div className="text-2xl font-extrabold text-rose-700">
                      {studentsRecords.filter(s => s.riskLevel === 'red').length} học sinh
                    </div>
                  </div>
                  <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
                </div>
              </div>

              {/* Students Table / Grid */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs uppercase font-bold tracking-wider">
                      <th className="p-3 rounded-l-xl">Học sinh</th>
                      <th className="p-3">Mức rủi ro</th>
                      <th className="p-3">Tỷ lệ tự thử</th>
                      <th className="p-3">Bài học gần nhất</th>
                      <th className="p-3">Ghi chú can thiệp</th>
                      <th className="p-3 rounded-r-xl text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {studentsRecords
                      .filter(s => riskFilter === 'all' || s.riskLevel === riskFilter)
                      .map(s => (
                        <tr key={s.id} className="hover:bg-slate-50 transition">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-full bg-sky-100 text-sky-800 flex items-center justify-center text-xs">
                              👦
                            </span>
                            {s.name}
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                              s.riskLevel === 'green' ? 'bg-emerald-100 text-emerald-800' :
                              s.riskLevel === 'yellow' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              <span className={`w-2 h-2 rounded-full ${
                                s.riskLevel === 'green' ? 'bg-emerald-500' :
                                s.riskLevel === 'yellow' ? 'bg-amber-500' : 'bg-rose-500'
                              }`}></span>
                              {s.riskLevel === 'green' ? 'Ổn định' : s.riskLevel === 'yellow' ? 'Cần chú ý' : 'Rủi ro cao'}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-sky-700">{s.independentRate}%</td>
                          <td className="p-3 text-slate-600 text-xs">{s.recentTopic}</td>
                          <td className="p-3 text-slate-600 text-xs italic max-w-xs truncate">{s.notes}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedStudentForNotes(s);
                                setTempInterventionNote(s.notes);
                              }}
                              className="bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-xs px-3 py-1.5 rounded-xl border border-sky-200 transition"
                            >
                              Ghi chú / Can thiệp
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4 text-center text-xs text-slate-500 mt-auto">
        <p>© 2026 ThinkBridge — Nền tảng gia sư AI định hướng tư duy học đường. Mọi dữ liệu được lưu trên trình duyệt của bạn.</p>
      </footer>

      {/* ==================== LOGIN / ROLE SWITCHER MODAL ==================== */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scaleUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-extrabold text-slate-900">Chọn vai trò đăng nhập thử</h3>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              ThinkBridge hỗ trợ nhanh 2 vai trò mẫu để người xem trải nghiệm tính năng trong vài giây:
            </p>

            <div className="space-y-3 mb-6">
              <button
                onClick={handleLoginAsDemoStudent}
                className="w-full bg-sky-50 hover:bg-sky-100 border border-sky-200 p-4 rounded-2xl flex items-center gap-4 transition text-left group"
              >
                <div className="w-12 h-12 bg-sky-600 text-white rounded-2xl flex items-center justify-center text-2xl shadow">
                  👦
                </div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-sky-700 text-sm">Học sinh demo (Nguyễn Minh An)</div>
                  <div className="text-xs text-slate-500">Hỏi bài AI, cổng tự thử, nhận hạt dẻ 🌰, đổi quà & nhật ký tư duy.</div>
                </div>
              </button>

              <button
                onClick={handleLoginAsDemoTeacher}
                className="w-full bg-blue-50 hover:bg-blue-100 border border-blue-200 p-4 rounded-2xl flex items-center gap-4 transition text-left group"
              >
                <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-2xl shadow">
                  👩‍🏫
                </div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-blue-700 text-sm">Giáo viên demo (Cô Trần Thanh Lan)</div>
                  <div className="text-xs text-slate-500">Bảng điều khiển lớp học 8A2, lọc mức rủi ro, ghi chú can thiệp học sinh.</div>
                </div>
              </button>
            </div>

            <button
              onClick={() => setShowLoginModal(false)}
              className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 rounded-xl transition text-xs"
            >
              Đóng cửa sổ
            </button>
          </div>
        </div>
      )}

      {/* ==================== SELF-TRIAL GATE MODAL ==================== */}
      {showSelfTrialModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-amber-300 animate-scaleUp">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-2xl shadow">
                🔓
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Cổng tự thử ThinkBridge</h3>
                <p className="text-xs text-amber-700 font-semibold">Tự nghĩ trước khi xem đáp án</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Để giữ vững tư duy tự chủ và nhận ngay <strong>+15 hạt dẻ 🌰</strong>, em hãy viết ít nhất một bước làm hoặc ý tưởng giải của mình trước khi mở lời giải chi tiết nhé!
            </p>

            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-700 mb-2">Bước tự làm / Ý tưởng của bạn:</label>
              <textarea
                rows={4}
                value={studentAttemptText}
                onChange={(e) => setStudentAttemptText(e.target.value)}
                placeholder="Ví dụ: Em đặt điều kiện x khác 1 và x khác -1, sau đó quy đồng mẫu thức hai vế..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:border-amber-500 focus:bg-white transition"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowSelfTrialModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-100 transition"
              >
                Suy nghĩ thêm
              </button>
              <button
                onClick={handleSubmitSelfTrial}
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 text-sm active:scale-95"
              >
                <span>Gửi bước làm & Mở lời giải (+15 🌰)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TEACHER INTERVENTION NOTE MODAL ==================== */}
      {selectedStudentForNotes && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scaleUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-extrabold text-slate-900">Ghi chú can thiệp học sinh</h3>
              <button
                onClick={() => setSelectedStudentForNotes(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="font-bold text-slate-900 text-sm">{selectedStudentForNotes.name}</div>
              <div className="text-xs text-slate-500">Tỷ lệ tự thử: {selectedStudentForNotes.independentRate}% • Hạt dẻ: {selectedStudentForNotes.chestnuts} 🌰</div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-700 mb-2">Nội dung ghi chú & hướng dẫn hỗ trợ:</label>
              <textarea
                rows={4}
                value={tempInterventionNote}
                onChange={(e) => setTempInterventionNote(e.target.value)}
                placeholder="Nhập ghi chú hỗ trợ cho học sinh..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:border-sky-500 focus:bg-white transition"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedStudentForNotes(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-100 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveNotes}
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold px-6 py-2.5 rounded-xl shadow transition text-sm active:scale-95"
              >
                Lưu ghi chú
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
