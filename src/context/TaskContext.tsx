import React, { createContext, useContext, useReducer, useEffect, ReactNode, useState } from 'react';
import { Task, TaskMode, ProcrastinationPattern, AppState, AppNotification, TaskPriority, TaskCategory, TaskStep } from '../types';
import { determineMode, calculateDoomScore, sortTasksByUrgency, detectProcrastinationPattern } from '../lib/taskEngine';
import { sendNotification } from '../lib/notifications';

interface TaskContextType {
  state: AppState;
  isRescueModeActive: boolean;
  activeRescueTaskId: string | null;
  morningBriefing: { urgentTask: string; riskReason: string; gamePlan: string } | null;
  notifications: AppNotification[];
  isLoadingBriefing: boolean;
  addTask: (title: string, category: TaskCategory, deadline: string, description: string, commitmentContract?: string) => Promise<void>;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  toggleStep: (taskId: string, stepId: string) => void;
  recalculateAllModes: () => void;
  generateBriefing: () => Promise<void>;
  dismissBriefing: () => void;
  addNotification: (title: string, body: string, urgency: 'low' | 'medium' | 'high') => void;
  clearNotifications: () => void;
  dismissNotification: (id: string) => void;
  loadDemoData: () => void;
  resetAll: () => void;
  startRescueSprint: (taskId: string) => void;
  cancelRescueSprint: () => void;
}

const defaultPatterns: ProcrastinationPattern = {
  avoidsLargeAbstractTasks: false,
  underestimatesDesignWork: false,
  underestimatesResearchWork: false,
  tendencyScore: 40,
  commonExcuses: ["I work better under pressure", "I'll do it tomorrow", "It's not that urgent"]
};

const initialAppState: AppState = {
  tasks: [],
  userPatterns: defaultPatterns,
  currentMode: 'planner',
  lastMorningBriefing: undefined,
  totalTasksCompleted: 0,
  totalTasksMissed: 0
};

type Action =
  | { type: 'HYDRATE_STATE'; payload: AppState }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Task }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'SET_TASKS'; payload: Task[] }
  | { type: 'UPDATE_PATTERNS'; payload: ProcrastinationPattern }
  | { type: 'UPDATE_CURRENT_MODE'; payload: TaskMode }
  | { type: 'COMPLETE_STATS'; payload: { completed: number; missed: number } }
  | { type: 'SET_MORNING_BRIEFING_DATE'; payload: string }
  | { type: 'RESET_STATE' };

function taskReducer(state: AppState, action: Action): AppState {
  let newState: AppState;
  switch (action.type) {
    case 'HYDRATE_STATE': {
      const payload = action.payload;
      newState = {
        ...initialAppState,
        ...payload,
        tasks: Array.isArray(payload?.tasks) ? payload.tasks : [],
        userPatterns: payload?.userPatterns ? {
          ...defaultPatterns,
          ...payload.userPatterns
        } : defaultPatterns
      };
      break;
    }
    case 'ADD_TASK':
      newState = { ...state, tasks: [...(state.tasks || []), action.payload] };
      break;
    case 'UPDATE_TASK':
      newState = {
        ...state,
        tasks: state.tasks.map(t => t.id === action.payload.id ? action.payload : t)
      };
      break;
    case 'DELETE_TASK':
      newState = {
        ...state,
        tasks: state.tasks.filter(t => t.id !== action.payload)
      };
      break;
    case 'SET_TASKS':
      newState = { ...state, tasks: action.payload };
      break;
    case 'UPDATE_PATTERNS':
      newState = { ...state, userPatterns: action.payload };
      break;
    case 'UPDATE_CURRENT_MODE':
      newState = { ...state, currentMode: action.payload };
      break;
    case 'COMPLETE_STATS':
      newState = {
        ...state,
        totalTasksCompleted: action.payload.completed,
        totalTasksMissed: action.payload.missed
      };
      break;
    case 'SET_MORNING_BRIEFING_DATE':
      newState = { ...state, lastMorningBriefing: action.payload };
      break;
    case 'RESET_STATE':
      newState = { ...initialAppState, tasks: [] };
      break;
    default:
      return state;
  }

  // Recalculate highest current app mode
  let maxMode: TaskMode = 'planner';
  const activeTasks = newState.tasks.filter(t => t.status !== 'completed' && t.status !== 'overdue');
  if (activeTasks.some(t => t.mode === 'rescue')) {
    maxMode = 'rescue';
  } else if (activeTasks.some(t => t.mode === 'watch')) {
    maxMode = 'watch';
  }
  newState.currentMode = maxMode;

  return newState;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export const TaskProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(taskReducer, initialAppState);
  const [activeRescueTaskId, setActiveRescueTaskId] = useState<string | null>(null);
  const [morningBriefing, setMorningBriefing] = useState<TaskContextType['morningBriefing']>(null);
  const [isLoadingBriefing, setIsLoadingBriefing] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // 1. Initial State Hydration
  useEffect(() => {
    try {
      const persisted = localStorage.getItem('lifesaver_state');
      if (persisted) {
        const parsed = JSON.parse(persisted);
        // Correct time issues and parse ISO strings back to dynamic dates if we want, or load them directly
        dispatch({ type: 'HYDRATE_STATE', payload: parsed });
      } else {
        // Load default custom demo data for nice first experience!
        loadInitialDefaultTasks();
      }
    } catch (e) {
      console.error("Local storage hydration failed:", e);
    }
  }, []);

  // 2. Local Storage Sync
  useEffect(() => {
    if (state !== initialAppState || state.tasks.length > 0) {
      localStorage.setItem('lifesaver_state', JSON.stringify(state));
    }
  }, [state]);

  const loadInitialDefaultTasks = () => {
    const now = new Date();
    
    // Task 1: Rescue mode (due in 1 hour 15 minutes)
    const d1 = new Date(now.getTime() + 75 * 60 * 1000).toISOString();
    const task1: Task = {
      id: "demo-rescue",
      title: "Complete Final CS Assignment",
      description: "Submit final report to CS Portal. Code has to compile without warning, and documentation must have a flowchart.",
      category: "assignment",
      deadline: d1,
      createdAt: now.toISOString(),
      priority: "critical",
      status: "pending",
      mode: "rescue",
      steps: [
        { id: "step1-1", description: "Review assignment grading rubric", estimatedMinutes: 10, completed: true },
        { id: "step1-2", description: "Refactor error handler in main function", estimatedMinutes: 20, completed: false },
        { id: "step1-3", description: "Format LaTeX documentation and references", estimatedMinutes: 25, completed: false },
        { id: "step1-4", description: "Submit PDF report to the submissions portal", estimatedMinutes: 10, completed: false },
      ],
      estimatedTotalMinutes: 65,
      completedSteps: 1,
      aiNotes: "You are severely running out of time. Skip secondary styling, get the functional build submitted immediately!",
      procrastinationRisk: 92,
      commitmentContract: "Pay roommate $20 to do dishes for a week."
    };

    // Task 2: Watch mode (due in 15 hours)
    const d2 = new Date(now.getTime() + 15 * 60 * 60 * 1000).toISOString();
    const task2: Task = {
      id: "demo-watch",
      title: "Pitch Deck for Tech Venture",
      description: "Create presentation slide deck for the pitch session. Cover financial forecasting and customer Acquisition strategy.",
      category: "project",
      deadline: d2,
      createdAt: now.toISOString(),
      priority: "high",
      status: "pending",
      mode: "watch",
      steps: [
        { id: "step2-1", description: "Outline market sizing metrics (TAM, SAM, SOM)", estimatedMinutes: 30, completed: false },
        { id: "step2-2", description: "Design marketing and financial slides in Canva", estimatedMinutes: 120, completed: false },
        { id: "step2-3", description: "Rehearse presentation voice pitch twice", estimatedMinutes: 30, completed: false },
      ],
      estimatedTotalMinutes: 180,
      completedSteps: 0,
      aiNotes: "You typically spend too long adjusting layouts and fonts. Lock down content first, polish only at the extreme end.",
      procrastinationRisk: 68,
      commitmentContract: "No video games or Netflix for the entire weekend."
    };

    // Task 3: Planner mode (due in 3 days)
    const d3 = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const task3: Task = {
      id: "demo-planner",
      title: "Renew Vehicle Insurance Policy",
      description: "Compare online insurance quotes, choose the premium package, and make the transfer.",
      category: "payment",
      deadline: d3,
      createdAt: now.toISOString(),
      priority: "medium",
      status: "pending",
      mode: "planner",
      steps: [
        { id: "step3-1", description: "Search for 3 online quote comparison sites", estimatedMinutes: 15, completed: false },
        { id: "step3-2", description: "Retrieve current vehicle registration number", estimatedMinutes: 10, completed: false },
        { id: "step3-3", description: "Finalize policy contract and sign off", estimatedMinutes: 20, completed: false },
      ],
      estimatedTotalMinutes: 45,
      completedSteps: 0,
      aiNotes: "Low risk overall, but minor tasks like this tend to slip indefinitely until coverage is fully expired.",
      procrastinationRisk: 35
    };

    const initialDemoState: AppState = {
      tasks: [task1, task2, task3],
      userPatterns: defaultPatterns,
      currentMode: "rescue",
      lastMorningBriefing: undefined,
      totalTasksCompleted: 3,
      totalTasksMissed: 1
    };

    dispatch({ type: 'HYDRATE_STATE', payload: initialDemoState });
  };

  const loadDemoData = () => {
    loadInitialDefaultTasks();
    addNotification("Demo Mode Activated", "Loaded 3 active tasks demonstrating Planner, Watch and Rescue modes simultaneously.", "medium");
  };

  const resetAll = () => {
    dispatch({ type: 'RESET_STATE' });
    setMorningBriefing(null);
    setNotifications([]);
    setActiveRescueTaskId(null);
  };

  const addNotification = (title: string, body: string, urgency: 'low' | 'medium' | 'high') => {
    const newNotif: AppNotification = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      body,
      urgency,
      createdAt: new Date().toISOString(),
      dismissed: false
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 30));
    sendNotification(title, body, urgency);
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, dismissed: true } : n));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  // Recalculates modes and triggers alerts when deadline threshold is crossed
  const recalculateAllModes = () => {
    const now = new Date();
    let modesChanged = false;

    const updatedTasks = state.tasks.map(t => {
      if (t.status === 'completed' || t.status === 'overdue') return t;

      const timeDiffMs = new Date(t.deadline).getTime() - now.getTime();
      const minutesRemaining = Math.max(0, Math.floor(timeDiffMs / (1000 * 60)));
      
      let nextStatus = t.status;
      if (minutesRemaining <= 0) {
        nextStatus = 'overdue';
        addNotification(`💀 DEADLINE MISSED: ${t.title}`, `You failed to submit ${t.title} on time. Check your commitment contract.`, "high");
        modesChanged = true;
      }

      const nextMode = minutesRemaining <= 0 ? 'rescue' : (minutesRemaining < 120 ? 'rescue' : (minutesRemaining < 1440 ? 'watch' : 'planner'));
      
      if (nextMode !== t.mode || nextStatus !== t.status) {
        modesChanged = true;
        
        // Notify of state escalation
        if (nextMode === 'watch' && t.mode === 'planner') {
          addNotification(`⚠️ ESCALATED TO WATCH MODE: ${t.title}`, `Only 24 hours left before the deadline. Keep moving!`, "medium");
        } else if (nextMode === 'rescue' && t.mode === 'watch') {
          addNotification(`🚨 RESCUE MODE ACTIVATED: ${t.title}`, `Crisis mode. Less than 2 hours remaining! Starting micro-sprint.`, "high");
          setActiveRescueTaskId(t.id);
        }

        return {
          ...t,
          mode: nextMode,
          status: nextStatus
        };
      }
      return t;
    });

    if (modesChanged) {
      dispatch({ type: 'SET_TASKS', payload: updatedTasks });
    }
  };

  // Trigger recalculation on intervals
  useEffect(() => {
    const timer = setInterval(() => {
      recalculateAllModes();
    }, 20000); // Check every 20 seconds for precise demo updates

    return () => clearInterval(timer);
  }, [state.tasks]);

  // Generates step schedule in backend using server-side Gemini
  const addTask = async (
    title: string,
    category: TaskCategory,
    deadline: string,
    description: string,
    commitmentContract?: string
  ) => {
    try {
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          deadline,
          description,
          userPatterns: state.userPatterns
        })
      });

      if (!response.ok) {
        throw new Error("Backend failed to generate schedule");
      }

      const info = await response.json();
      
      const timeDiffMs = new Date(deadline).getTime() - new Date().getTime();
      const minutesRemaining = Math.max(0, Math.floor(timeDiffMs / (1000 * 60)));
      const initialMode = minutesRemaining < 120 ? 'rescue' : (minutesRemaining < 1440 ? 'watch' : 'planner');

      const stepsWithIds: TaskStep[] = (info.steps || []).map((s: any, i: number) => ({
        id: `step-${Date.now()}-${i}`,
        description: s.description,
        estimatedMinutes: s.estimatedMinutes,
        completed: false
      }));

      const newTask: Task = {
        id: `task-${Date.now()}`,
        title,
        description,
        category,
        deadline,
        createdAt: new Date().toISOString(),
        priority: initialMode === 'rescue' ? 'critical' : (initialMode === 'watch' ? 'high' : 'medium'),
        status: 'pending',
        mode: initialMode,
        steps: stepsWithIds,
        estimatedTotalMinutes: info.estimatedTotalMinutes || 60,
        completedSteps: 0,
        aiNotes: info.aiNotes || "Created successfully with custom steps.",
        procrastinationRisk: info.procrastinationRisk || 50,
        commitmentContract
      };

      dispatch({ type: 'ADD_TASK', payload: newTask });
      addNotification("💼 Task Analyzed & Scheduled", `AI analyzed "${title}" and broke it down into ${stepsWithIds.length} steps.`, "low");
    } catch (err) {
      console.error(err);
      // Fallback local scheduling if Gemini key is missing or offline
      const genericSteps: TaskStep[] = [
        { id: `step-${Date.now()}-1`, description: "Initial setup & research", estimatedMinutes: 30, completed: false },
        { id: `step-${Date.now()}-2`, description: "Draft core contents and implement", estimatedMinutes: 60, completed: false },
        { id: `step-${Date.now()}-3`, description: "Polishing and final submission", estimatedMinutes: 30, completed: false }
      ];

      const timeDiffMs = new Date(deadline).getTime() - new Date().getTime();
      const minutesRemaining = Math.max(0, Math.floor(timeDiffMs / (1000 * 60)));
      const initialMode = minutesRemaining < 120 ? 'rescue' : (minutesRemaining < 1440 ? 'watch' : 'planner');

      const newTask: Task = {
        id: `task-${Date.now()}`,
        title,
        description,
        category,
        deadline,
        createdAt: new Date().toISOString(),
        priority: 'medium',
        status: 'pending',
        mode: initialMode,
        steps: genericSteps,
        estimatedTotalMinutes: 120,
        completedSteps: 0,
        aiNotes: "Offline mode active or Gemini Key is unconfigured. Generated default plan structure.",
        procrastinationRisk: 42,
        commitmentContract
      };
      dispatch({ type: 'ADD_TASK', payload: newTask });
      addNotification("💼 Task Scheduled (Offline)", `Created standard steps list for "${title}".`, "low");
    }
  };

  const updateTask = (task: Task) => {
    dispatch({ type: 'UPDATE_TASK', payload: task });
  };

  const deleteTask = (id: string) => {
    dispatch({ type: 'DELETE_TASK', payload: id });
    if (activeRescueTaskId === id) {
      setActiveRescueTaskId(null);
    }
  };

  const toggleStep = (taskId: string, stepId: string) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedSteps = task.steps.map(s => s.id === stepId ? { ...s, completed: !s.completed } : s);
    const completedCount = updatedSteps.filter(s => s.completed).length;
    
    let nextStatus = task.status;
    if (completedCount === updatedSteps.length && updatedSteps.length > 0) {
      nextStatus = 'completed';
      
      // Update procrastination metrics upon successful completion
      const originalTimeDiff = new Date(task.deadline).getTime() - new Date(task.createdAt).getTime();
      const completedTimeDiff = new Date().getTime() - new Date(task.createdAt).getTime();
      const onTime = new Date().getTime() <= new Date(task.deadline).getTime();
      
      const newCompletedTotal = state.totalTasksCompleted + 1;
      const newMissedTotal = state.totalTasksMissed + (onTime ? 0 : 0); // Already logged on overdue trigger
      
      dispatch({ type: 'COMPLETE_STATS', payload: { completed: newCompletedTotal, missed: newMissedTotal } });

      // Run new pattern tracking
      const updatedPatterns = detectProcrastinationPattern([...state.tasks.filter(t => t.id !== taskId), { ...task, steps: updatedSteps, status: 'completed' }]);
      dispatch({ type: 'UPDATE_PATTERNS', payload: updatedPatterns });

      addNotification("🎉 DEADLINE CONQUERED!", `You completed "${task.title}" before it expired. Great effort!`, "low");
    } else {
      nextStatus = 'pending';
    }

    const updatedTask: Task = {
      ...task,
      steps: updatedSteps,
      completedSteps: completedCount,
      status: nextStatus as any
    };

    updateTask(updatedTask);
  };

  const generateBriefing = async () => {
    setIsLoadingBriefing(true);
    try {
      const response = await fetch('/api/gemini/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: state.tasks.filter(t => t.status !== 'completed'),
          userPatterns: state.userPatterns
        })
      });

      if (!response.ok) throw new Error();
      const data = await response.json();
      setMorningBriefing(data);
      dispatch({ type: 'SET_MORNING_BRIEFING_DATE', payload: new Date().toLocaleDateString() });
    } catch {
      // Fallback
      setMorningBriefing({
        urgentTask: state.tasks.find(t => t.status !== 'completed')?.title || "Get Organized!",
        riskReason: "You have upcoming deadlines. Keep active steps short and immediate.",
        gamePlan: "Begin on the items listed at the top of your dashboard. Focus on achieving 15 minutes of uninterrupted focus."
      });
    } finally {
      setIsLoadingBriefing(false);
    }
  };

  const dismissBriefing = () => {
    setMorningBriefing(null);
  };

  const startRescueSprint = (taskId: string) => {
    setActiveRescueTaskId(taskId);
  };

  const cancelRescueSprint = () => {
    setActiveRescueTaskId(null);
  };

  // Determine if active rescue trigger is real
  const activeRescueTask = state.tasks.find(t => t.id === activeRescueTaskId && t.status !== 'completed' && t.status !== 'overdue');
  const isRescueModeActive = !!activeRescueTask;

  return (
    <TaskContext.Provider
      value={{
        state,
        isRescueModeActive,
        activeRescueTaskId: activeRescueTask ? activeRescueTask.id : null,
        morningBriefing,
        notifications,
        isLoadingBriefing,
        addTask,
        updateTask,
        deleteTask,
        toggleStep,
        recalculateAllModes,
        generateBriefing,
        dismissBriefing,
        addNotification,
        clearNotifications,
        dismissNotification,
        loadDemoData,
        resetAll,
        startRescueSprint,
        cancelRescueSprint
      }}
    >
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (context === undefined) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
};
