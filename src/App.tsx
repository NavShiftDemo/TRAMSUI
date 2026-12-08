import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import AppRoutes from './routes/AppRoutes';
import { ErrorBoundary, ToastContainer } from './components/feedback';
import { PageLoader } from './components/PageLoader';
import { useAuthStore } from './store/authStore';

export const App: React.FC = () => {
  const hydrateSession = useAuthStore((s) => s.hydrateSession);
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (token) {
      void hydrateSession();
    }
  }, [token, hydrateSession]);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <PageLoader />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ToastContainer />
          <AppRoutes />
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
};

export default App;
