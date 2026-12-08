import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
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
      <PageLoader />
      <BrowserRouter>
        <ToastContainer />
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
