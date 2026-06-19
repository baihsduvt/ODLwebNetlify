import { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Menu, X, Atom, LogIn, User, LogOut, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuthStore } from '../stores/authStore';

const navLinks = [
  { nameKey: 'nav.home', href: '/' },
  { nameKey: 'nav.research', href: '/research' },
  { nameKey: 'nav.teaching', href: '/teaching' },
  { nameKey: 'nav.news', href: '/news' },
  { nameKey: 'nav.blogs', href: '/blogs' },
  { nameKey: 'nav.about', href: '/about' }
];

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === '/';
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const { isAuthenticated, currentUser, logout } = useAuthStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'zh' : 'en');
  };

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isHomePage
          ? (isScrolled ? 'bg-white/70 backdrop-blur-lg' : 'bg-transparent')
          : 'bg-white/80 backdrop-blur-sm'
      }`}
    >
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 group">
            <div className={`p-2 rounded-lg transition-colors ${
              isHomePage && !isScrolled ? 'bg-white/10' : 'bg-primary/10'
            }`}>
              <Atom className={`w-6 h-6 transition-colors ${
                isHomePage && !isScrolled ? 'text-white' : 'text-primary'
              } group-hover:rotate-180 transition-transform duration-500`} />
            </div>
            <span className={`text-xl font-bold transition-colors ${
              isHomePage && !isScrolled ? 'text-white' : 'text-gray-900'
            }`}>
              {language === 'en' ? 'Prof. Abdullajon Odilov' : '阿卜杜拉忠·奥迪洛夫教授'}
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.href;
              const isHomeLink = link.href === '/';
              return (
                <Link
                  key={link.nameKey}
                  to={link.href}
                  className={`text-sm font-medium transition-colors relative group ${
                    isActive
                      ? (isHomeLink && isHomePage && !isScrolled 
                          ? 'text-white' 
                          : 'text-primary')
                      : (isHomePage && !isScrolled ? 'text-white/90 hover:text-white' : 'text-gray-600 hover:text-gray-90')
                  }`}
                >
                  {t(link.nameKey)}
                  <span className={`absolute -bottom-1 left-0 w-full h-0.5 ${
                    isHomeLink && isHomePage && !isScrolled && isActive
                      ? 'bg-white'
                      : 'bg-primary'
                  } transform transition-transform duration-300 ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}></span>
                </Link>
              );
            })}
            
            <button
              onClick={toggleLanguage}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                isHomePage && !isScrolled
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {language === 'en' ? 'EN' : '中'}
            </button>

            {isAuthenticated && currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    isHomePage && !isScrolled
                      ? 'bg-white/10 text-white hover:bg-white/20'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>{currentUser.username}</span>
                  {currentUser.role === 'admin' && (
                    <Shield className="w-3 h-3 text-blue-500" />
                  )}
                </button>

                {isUserMenuOpen && (
                  <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg border py-1 ${
                    isHomePage && !isScrolled
                      ? 'bg-white/95 backdrop-blur-md border-gray-200'
                      : 'bg-white border-gray-200'
                  }`}>
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{currentUser.username}</p>
                      <p className="text-xs text-blue-600 mt-1">
                        {currentUser.role === 'admin' ? (language === 'en' ? 'Administrator' : '管理员') : (language === 'en' ? 'User' : '普通用户')}
                      </p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      {language === 'en' ? 'Logout' : '退出登录'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isHomePage && !isScrolled
                    ? 'bg-white text-blue-600 hover:bg-white/90'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <LogIn className="w-4 h-4" />
                {language === 'en' ? 'Login' : '登录'}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={toggleLanguage}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                isHomePage && !isScrolled
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {language === 'en' ? 'EN' : '中'}
            </button>
            
            {isAuthenticated && currentUser && (
              <div className="flex items-center gap-1">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  isHomePage && !isScrolled ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}>
                  {currentUser.username}
                </span>
              </div>
            )}
            
            <button
              className="p-2"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className={`w-6 h-6 ${isHomePage && !isScrolled ? 'text-white' : 'text-gray-900'}`} />
              ) : (
                <Menu className={`w-6 h-6 ${isHomePage && !isScrolled ? 'text-white' : 'text-gray-900'}`} />
              )}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-md border-t border-gray-100 py-4">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.nameKey}
                  to={link.href}
                  className={`block px-4 py-2 transition-colors ${
                    isActive
                      ? 'text-primary font-medium bg-primary/5'
                      : 'text-gray-700 hover:text-primary hover:bg-gray-50'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t(link.nameKey)}
                </Link>
              );
            })}
            
            <div className="border-t border-gray-100 mt-4 pt-4">
              {isAuthenticated && currentUser ? (
                <>
                  <div className="px-4 py-2">
                    <p className="text-sm font-medium text-gray-900">{currentUser.username}</p>
                    <p className="text-xs text-blue-600">
                      {currentUser.role === 'admin' ? (language === 'en' ? 'Administrator' : '管理员') : (language === 'en' ? 'User' : '普通用户')}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    {language === 'en' ? 'Logout' : '退出登录'}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="block px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <LogIn className="w-4 h-4" />
                    {language === 'en' ? 'Login' : '登录'}
                  </Link>
                  <Link
                    to="/register"
                    className="block px-4 py-2 text-sm text-emerald-600 hover:bg-emerald-50 flex items-center gap-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <User className="w-4 h-4" />
                    {language === 'en' ? 'Register' : '注册'}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
