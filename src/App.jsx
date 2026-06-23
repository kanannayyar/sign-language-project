import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import LessonPage from './pages/LessonPage.jsx';

const currentRoute = () => window.location.hash.replace('#', '') || '/';

export default function App() {
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    const syncRoute = () => setRoute(currentRoute());
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  const navigate = (nextRoute) => {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return route === '/lesson' ? <LessonPage onNavigate={navigate} /> : <HomePage onNavigate={navigate} />;
}
