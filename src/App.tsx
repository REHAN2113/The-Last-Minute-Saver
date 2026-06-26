/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TaskProvider, useTasks } from './context/TaskContext';
import Dashboard from './components/Dashboard';
import RescueMode from './components/RescueMode';

function AppContent() {
  const { isRescueModeActive } = useTasks();

  return (
    <>
      {/* Prime content */}
      <Dashboard />
      
      {/* Persistent rescue intercept overlay blocks everything if crisis triggers */}
      {isRescueModeActive && <RescueMode />}
    </>
  );
}

export default function App() {
  return (
    <TaskProvider>
      <AppContent />
    </TaskProvider>
  );
}

