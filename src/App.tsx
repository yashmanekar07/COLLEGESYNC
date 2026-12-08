import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsTrackerView } from './components/AnalyticsTrackerView';
import { AssignmentsView } from './components/AssignmentsView';
import { AuthScreen } from './components/AuthScreen';
import { ClassStudentsView } from './components/ClassStudentsView';
import { FacultyVaultView } from './components/FacultyVaultView';
import { MessagesView } from './components/MessagesView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { RequestBoardView } from './components/RequestBoardView';
import { SettingsView } from './components/SettingsView';
import { SidebarLayout } from './components/SidebarLayout';
import { StudentHubView } from './components/StudentHubView';
import { TechBackdrop } from './components/TechBackdrop';
import { CampusProvider, useCampus } from './context/CampusContext';
import type { ActiveTab } from './types/campus';

function CampusShell() {
  const { currentUser } = useCampus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [messagePeerId, setMessagePeerId] = useState<string | null>(null);

  const handleMessagePeer = (peerId: string) => {
    setMessagePeerId(peerId);
    setActiveTab('messages');
  };

  // Strict Role-Based Routing guard whenever user changes
  useEffect(() => {
    if (!currentUser) {
      setActiveTab('overview');
      setMessagePeerId(null);
      return;
    }
    if (
      currentUser.role === 'student' &&
      (activeTab === 'class-students' || activeTab === 'faculty-vault')
    ) {
      setActiveTab('overview');
    }
    if (
      currentUser.role === 'teacher' &&
      !currentUser.isClassTeacher &&
      activeTab === 'class-students'
    ) {
      setActiveTab('overview');
    }
  }, [currentUser, activeTab]);

  const renderTab = () => {
    if (!currentUser) return null;
    switch (activeTab) {
      case 'class-students':
        return currentUser.role === 'teacher' && currentUser.isClassTeacher ? (
          <ClassStudentsView onMessageStudent={handleMessagePeer} />
        ) : (
          <OverviewDashboard onNavigate={setActiveTab} />
        );
      case 'faculty-vault':
        return currentUser.role === 'teacher' ? (
          <FacultyVaultView />
        ) : (
          <OverviewDashboard onNavigate={setActiveTab} />
        );
      case 'student-hub':
        return <StudentHubView />;
      case 'request-board':
        return <RequestBoardView />;
      case 'assignments':
        return <AssignmentsView />;
      case 'messages':
        return (
          <MessagesView
            initialPeerId={messagePeerId}
            onConsumedInitialPeer={() => setMessagePeerId(null)}
          />
        );
      case 'analytics':
        return <AnalyticsTrackerView />;
      case 'settings':
        return <SettingsView />;
      case 'overview':
      default:
        return <OverviewDashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0A0612] text-slate-100">
      <TechBackdrop />
      <div className="relative z-10">
        {!currentUser ? (
          <AuthScreen />
        ) : (
          <SidebarLayout activeTab={activeTab} onSelectTab={setActiveTab}>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentUser.id}-${activeTab}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {renderTab()}
              </motion.div>
            </AnimatePresence>
          </SidebarLayout>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <CampusProvider>
      <CampusShell />
    </CampusProvider>
  );
}
