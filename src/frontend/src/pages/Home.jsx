import { useAuth } from '../context/AuthContext';
import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import AboutSection from '../components/landing/AboutSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import TopicsSection from '../components/landing/TopicsSection';
import StepsSection from '../components/landing/StepsSection';
import RecommendationSection from '../components/landing/RecommendationSection';
import CtaSection from '../components/landing/CtaSection';
import LandingFooter from '../components/landing/LandingFooter';

/**
 * Trang chủ giới thiệu hệ thống (Landing Page).
 * Hiển thị cho cả khách và người đã đăng nhập; nút hành động tự thay đổi theo trạng thái đăng nhập.
 */
export default function Home() {
  const { user, loading } = useAuth();
  // Chờ xác thực xong để tránh nhấp nháy nút "Đăng nhập" với người đã đăng nhập
  const currentUser = loading ? null : user;

  return (
    <div className="min-h-screen overflow-x-hidden bg-white font-sans text-slate-900">
      <LandingNavbar user={currentUser} />
      <main>
        <HeroSection user={currentUser} />
        <AboutSection />
        <FeaturesSection />
        <TopicsSection user={currentUser} />
        <StepsSection />
        <RecommendationSection />
        <CtaSection user={currentUser} />
      </main>
      <LandingFooter />
    </div>
  );
}
