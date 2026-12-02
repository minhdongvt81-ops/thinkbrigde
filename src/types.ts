export type Role = 'student' | 'teacher';

export type RankType = 'Đồng' | 'Bạc' | 'Vàng' | 'Bạch kim';

export type RiskLevel = 'green' | 'yellow' | 'red';

export interface StudentProfile {
  id: string;
  name: string;
  avatar: string;
  role: 'student';
  chestnuts: number; // Hạt dẻ
  points: number;
  rank: RankType;
  independentRate: number; // % tự thử trước khi hỏi
  proactiveRate: number; // % chủ động
  stepsSubmitted: number;
  weeklyGoalCompleted: boolean;
  riskLevel: RiskLevel;
  lastActive: string;
}

export interface TeacherProfile {
  id: string;
  name: string;
  avatar: string;
  role: 'teacher';
  className: string;
}

export type UserProfile = StudentProfile | TeacherProfile;

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  isSolutionUnlocked?: boolean;
  userAttempt?: string;
  image?: string;
}

export interface ShopItem {
  id: string;
  title: string;
  cost: number;
  category: 'voucher' | 'badge' | 'reward';
  icon: string;
  description: string;
  stock: number;
}

export interface StudentRecord {
  id: string;
  name: string;
  riskLevel: RiskLevel;
  independentRate: number;
  lastActive: string;
  notes: string;
  needsAttention: boolean;
  recentTopic: string;
  chestnuts: number;
}
