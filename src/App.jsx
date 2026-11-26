import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ErrorBoundary from './components/ui/ErrorBoundary';
import useSmoothScroll from './hooks/useSmoothScroll';
import useReveal from './hooks/useReveal';
import Home from './pages/Home';
import Workouts from './pages/Workouts';
import Pricing from './pages/Pricing';
import NotFound from './pages/NotFound';
import TrainerApp from './app/TrainerApp';

const PageFallback = (
  <div className="container center" style={{ paddingTop: '30vh' }}>
    <p>Something went wrong on this page. <a href="#/">Go home</a></p>
  </div>
);

export default function App() {
  const location = useLocation();
  const inApp = location.pathname.startsWith('/app');
  useSmoothScroll();
  useReveal();

  if (inApp) {
    return (
      <ErrorBoundary fallback={PageFallback}>
        <Routes location={location}><Route path="/app/*" element={<TrainerApp />} /></Routes>
      </ErrorBoundary>
    );
  }

  return (
    <>
      <Navbar />
      <main className="page-enter" key={location.pathname}>
        <ErrorBoundary fallback={PageFallback}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/workouts" element={<Workouts />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </>
  );
}
