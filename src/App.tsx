import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AdminAuthGuard } from './components/admin/AdminAuthGuard';
import { AdminLayout } from './components/admin/AdminLayout';
import { ToastProvider } from './components/admin/ToastContext';
import { ClinicSiteProvider } from './context/ClinicSiteContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './i18n';
import { PageTransition } from './motion';
import { AboutPage } from './pages/AboutPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { BlogPage } from './pages/BlogPage';
import { BookPage } from './pages/BookPage';
import { ContactPage } from './pages/ContactPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { DoctorDetailPage } from './pages/DoctorDetailPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { FaqsPage } from './pages/FaqsPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ServicesPage } from './pages/ServicesPage';
import { TermsPage } from './pages/TermsPage';
import { TestimonialsPage } from './pages/TestimonialsPage';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminDoctorsPage } from './pages/admin/AdminDoctorsPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
import { AdminGalleryPage } from './pages/admin/AdminGalleryPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminServicesPage } from './pages/admin/AdminServicesPage';
import { AdminTestimonialsPage } from './pages/admin/AdminTestimonialsPage';
import { AdminTimingsPage } from './pages/admin/AdminTimingsPage';
import { AdminWhatsAppPage } from './pages/admin/AdminWhatsAppPage';
import { initializeStorage } from './services/storage';

function AppRoutes() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  if (location.pathname === '/admin/login') {
    return (
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Routes location={location}>
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Routes>
        </PageTransition>
      </AnimatePresence>
    );
  }

  if (location.pathname.startsWith('/admin')) {
    return (
      <AdminAuthGuard>
        <AdminLayout>
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname}>
              <Routes location={location}>
                <Route path="/admin" element={<AdminOverviewPage />} />
                <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
                <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
                <Route path="/admin/services" element={<AdminServicesPage />} />
                <Route path="/admin/gallery" element={<AdminGalleryPage />} />
                <Route path="/admin/testimonials" element={<AdminTestimonialsPage />} />
                <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
                <Route path="/admin/whatsapp" element={<AdminWhatsAppPage />} />
                <Route path="/admin/timings" element={<AdminTimingsPage />} />
                <Route path="/admin/content" element={<AdminContentPage />} />
                <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </PageTransition>
          </AnimatePresence>
        </AdminLayout>
      </AdminAuthGuard>
    );
  }

  return (
    <Layout>
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/doctors/:id" element={<DoctorDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/book" element={<BookPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:id" element={<BlogDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PageTransition>
      </AnimatePresence>
    </Layout>
  );
}

export default function App() {
  useEffect(() => {
    void initializeStorage();
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <ClinicSiteProvider>
            <ToastProvider>
              <HashRouter>
                <AppRoutes />
              </HashRouter>
            </ToastProvider>
          </ClinicSiteProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
