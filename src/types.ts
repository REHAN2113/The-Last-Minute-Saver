export type TaskMode = 'planner' | 'watch' | 'rescue';
export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue';
export type TaskCategory = 
  | 'assignment' 
  | 'meeting' 
  | 'payment' 
  | 'interview' 
  | 'project' 
  | 'personal' 
  | 'other';

export interface TaskStep {
  id: string;
  description: string;
  estimatedMinutes: number;
  completed: boolean;
  scheduledTime?: string;    // ISO timestamp
}

export interface ProcrastinationPattern {
  avoidsLargeAbstractTasks: boolean;
  underestimatesDesignWork: boolean;
  underestimatesResearchWork: boolean;
  tendencyScore: number;     // 0-100, higher = more likely to procrastinate
  commonExcuses: string[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  deadline: string;          // ISO timestamp
  createdAt: string;         // ISO timestamp
  priority: TaskPriority;
  status: TaskStatus;
  mode: TaskMode;
  steps: TaskStep[];
  estimatedTotalMinutes: number;
  completedSteps: number;
  aiNotes: string;           // AI's personal notes on this task
  procrastinationRisk: number;  // 0-100
  lastCheckIn?: string;      // ISO timestamp
  commitmentContract?: string;  // User-set consequence for missing deadline
}

export interface AppState {
  tasks: Task[];
  userPatterns: ProcrastinationPattern;
  currentMode: TaskMode;
  lastMorningBriefing?: string;  // ISO date
  totalTasksCompleted: number;
  totalTasksMissed: number;
}

export interface GeminiMessage {
  role: 'user' | 'model';
  content: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  urgency: 'low' | 'medium' | 'high';
  createdAt: string;
  dismissed: boolean;
}
