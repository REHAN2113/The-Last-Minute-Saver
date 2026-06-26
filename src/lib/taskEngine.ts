import { Task, TaskMode, TaskPriority, ProcrastinationPattern } from "../types";

export function calculateTimeUntilDeadline(deadline: string): number {
  const deadlineMs = new Date(deadline).getTime();
  const nowMs = new Date().getTime();
  const diffMs = deadlineMs - nowMs;
  return Math.max(0, Math.floor(diffMs / (1000 * 60)));
}

export function determineMode(deadline: string): TaskMode {
  const diffMinutes = calculateTimeUntilDeadline(deadline);
  if (diffMinutes === 0) return "rescue"; // Overdue is treated as rescue or emergency
  if (diffMinutes < 120) return "rescue"; // < 2 hours
  if (diffMinutes < 1440) return "watch";  // < 24 hours
  return "planner";                        // >= 24 hours
}

export function determinePriority(task: Task): TaskPriority {
  const diffMinutes = calculateTimeUntilDeadline(task.deadline);
  if (diffMinutes < 120 || task.procrastinationRisk > 80) return "critical";
  if (diffMinutes < 1440 || task.procrastinationRisk > 60) return "high";
  if (task.priority === "critical" || task.priority === "high") return task.priority;
  if (diffMinutes < 4320) return "medium"; // < 3 days
  return "low";
}

export function calculateDoomScore(task: Task): number {
  if (task.status === "completed") return 0;

  const mLeft = calculateTimeUntilDeadline(task.deadline);
  let urgencyScore = 0;

  if (mLeft <= 0) {
    urgencyScore = 100; // Overdue
  } else if (mLeft < 120) {
    // Escalate from 75 to 100 within last 2 hours
    urgencyScore = 75 + ((120 - mLeft) / 120) * 25;
  } else if (mLeft < 1440) {
    // Escalate from 30 to 75 within last 24 hours
    urgencyScore = 30 + ((1440 - mLeft) / 1440) * 45;
  } else {
    // De-escalate based on days left
    const daysLeft = mLeft / 1440;
    urgencyScore = Math.max(10, Math.min(30, 30 - daysLeft));
  }

  const completionPct = task.steps.length > 0 
    ? (task.steps.filter(s => s.completed).length / task.steps.length) * 100 
    : 0;

  const completionGap = 100 - completionPct;

  // Formula: (procrastinationRisk * 0.4) + (urgencyScore * 0.4) + (completionGap * 0.2)
  const score = (task.procrastinationRisk * 0.4) + (urgencyScore * 0.4) + (completionGap * 0.2);
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function sortTasksByUrgency(tasks: Task[]): Task[] {
  const modeVal = (mode: TaskMode) => {
    if (mode === "rescue") return 3;
    if (mode === "watch") return 2;
    return 1;
  };

  return [...tasks].sort((a, b) => {
    // First completed tasks go at the bottom
    if (a.status === "completed" && b.status !== "completed") return 1;
    if (a.status !== "completed" && b.status === "completed") return -1;
    if (a.status === "completed" && b.status === "completed") {
      return new Date(b.deadline).getTime() - new Date(a.deadline).getTime();
    }

    // Sort active tasks: highest mode value first
    const modeDiff = modeVal(b.mode) - modeVal(a.mode);
    if (modeDiff !== 0) return modeDiff;

    // Within same mode, sort by Doom score desc
    const doomDiff = calculateDoomScore(b) - calculateDoomScore(a);
    if (doomDiff !== 0) return doomDiff;

    // Finally sort by remaining deadline asc
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });
}

export function detectProcrastinationPattern(completedOrOverdueTasks: Task[]): ProcrastinationPattern {
  let tendencyScore = 30;
  let avoidsLargeAbstractTasks = false;
  let underestimatesDesignWork = false;
  let underestimatesResearchWork = false;
  const commonExcuses = ["I work better under pressure", "I'll do it tomorrow", "It's not that urgent"];

  if (completedOrOverdueTasks.length === 0) {
    return {
      avoidsLargeAbstractTasks,
      underestimatesDesignWork,
      underestimatesResearchWork,
      tendencyScore,
      commonExcuses,
    };
  }

  let delayCount = 0;
  completedOrOverdueTasks.forEach(task => {
    // Overdue tasks increase risk score
    if (task.status === "overdue") {
      delayCount++;
      tendencyScore += 15;
    }

    // Large/vague tasks
    if (task.title.length < 15 && task.steps.length > 5) {
      avoidsLargeAbstractTasks = true;
      tendencyScore += 5;
    }

    const titleLower = task.title.toLowerCase();
    const descLower = (task.description || "").toLowerCase();

    // Design-heavy references
    if (titleLower.includes("design") || titleLower.includes("ui") || descLower.includes("mock") || descLower.includes("framer")) {
      if (task.status === "overdue" || task.procrastinationRisk > 70) {
        underestimatesDesignWork = true;
        tendencyScore += 10;
      }
    }

    // Research-heavy references
    if (titleLower.includes("research") || titleLower.includes("gather") || titleLower.includes("read") || descLower.includes("study")) {
      if (task.status === "overdue" || task.procrastinationRisk > 70) {
        underestimatesResearchWork = true;
        tendencyScore += 10;
      }
    }
  });

  tendencyScore = Math.min(95, Math.max(10, tendencyScore));

  return {
    avoidsLargeAbstractTasks,
    underestimatesDesignWork,
    underestimatesResearchWork,
    tendencyScore,
    commonExcuses,
  };
}
