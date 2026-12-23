import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import WelcomePopup from './components/WelcomePopup.jsx';

import Home from './pages/Home.jsx';
import Browse from './pages/Browse.jsx';
import Genres from './pages/Genres.jsx';
import GenreDetail from './pages/GenreDetail.jsx';
import Search from './pages/Search.jsx';
import TitleDetails from './pages/TitleDetails.jsx';
import CollectionDetail from './pages/CollectionDetail.jsx';
import Posts from './pages/Posts.jsx';
import AnnouncementDetail from './pages/AnnouncementDetail.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import ActorDetail from './pages/ActorDetail.jsx';
import Privacy from './pages/Privacy.jsx';
import Terms from './pages/Terms.jsx';
import Dmca from './pages/Dmca.jsx';
import Recommend from './pages/Recommend.jsx';
import MovieFinder from './pages/MovieFinder.jsx';

import AdminLogin from './pages/admin/Login.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import ManageTitles from './pages/admin/ManageTitles.jsx';
import TitleForm from './pages/admin/TitleForm.jsx';
import Collections from './pages/admin/Collections.jsx';
import CollectionForm from './pages/admin/CollectionForm.jsx';
import HomeOrder from './pages/admin/HomeOrder.jsx';
import AdminAnnouncements from './pages/admin/Announcements.jsx';
import AnnouncementForm from './pages/admin/AnnouncementForm.jsx';
import Settings from './pages/admin/Settings.jsx';
import BotStatus from './pages/admin/BotStatus.jsx';
import Recommendations from './pages/admin/Recommendations.jsx';
import AdminMessages from './pages/admin/Messages.jsx';
import PopupSettings from './pages/admin/PopupSettings.jsx';
import SecurityHealth from './pages/admin/SecurityHealth.jsx';
import Analytics from './pages/admin/Analytics.jsx';
import { trackPageView } from './lib/analytics.js';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith('/admin')) trackPageView(pathname);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-ink">
      <ScrollToTop />
      <PageTracker />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Browse type="movie" heading="Movies" />} />
          <Route path="/tv-shows" element={<Browse type="tv" heading="TV Shows" />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/genres/:name" element={<GenreDetail />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:id" element={<TitleDetails />} />
          <Route path="/collections/:slug" element={<CollectionDetail />} />
          <Route path="/posts" element={<Posts />} />
          <Route path="/announcements" element={<Posts />} />
          <Route path="/newsletters/:slug" element={<AnnouncementDetail />} />
          <Route path="/announcements/:slug" element={<AnnouncementDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/actor/:id" element={<ActorDetail />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/dmca" element={<Dmca />} />
          <Route path="/recommend" element={<Recommend />} />
          <Route path="/movie-finder" element={<MovieFinder />} />

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/titles" element={<ProtectedRoute><ManageTitles /></ProtectedRoute>} />
          <Route path="/admin/titles/new" element={<ProtectedRoute><TitleForm /></ProtectedRoute>} />
          <Route path="/admin/titles/:id/edit" element={<ProtectedRoute><TitleForm /></ProtectedRoute>} />
          <Route path="/admin/collections" element={<ProtectedRoute><Collections /></ProtectedRoute>} />
          <Route path="/admin/collections/new" element={<ProtectedRoute><CollectionForm /></ProtectedRoute>} />
          <Route path="/admin/collections/:id/edit" element={<ProtectedRoute><CollectionForm /></ProtectedRoute>} />
          <Route path="/admin/home-order" element={<ProtectedRoute><HomeOrder /></ProtectedRoute>} />
          <Route path="/admin/announcements" element={<ProtectedRoute><AdminAnnouncements /></ProtectedRoute>} />
          <Route path="/admin/announcements/new" element={<ProtectedRoute><AnnouncementForm /></ProtectedRoute>} />
          <Route path="/admin/announcements/:id/edit" element={<ProtectedRoute><AnnouncementForm /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/admin/bot-status" element={<ProtectedRoute><BotStatus /></ProtectedRoute>} />
          <Route path="/admin/recommendations" element={<ProtectedRoute><Recommendations /></ProtectedRoute>} />
          <Route path="/admin/messages" element={<ProtectedRoute><AdminMessages /></ProtectedRoute>} />
          <Route path="/admin/popup" element={<ProtectedRoute><PopupSettings /></ProtectedRoute>} />
          <Route path="/admin/security" element={<ProtectedRoute><SecurityHealth /></ProtectedRoute>} />
        </Routes>
      </main>
      <Footer />
      {pathname === '/' && <WelcomePopup />}
    </div>
  );
}
