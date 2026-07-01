import { useNavigate, useLocation, Link } from 'react-router-dom';
import { User, Menu, ChevronDown, Shield, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';
import { useState, useEffect, useRef } from 'react';

// Pages where the navbar should be fully hidden
const AUTH_PAGES = ['/login', '/volunteer-signup', '/admin-login', '/team-lead-login', '/super-admin-login'];

const Navbar = ({ onToggleSidebar, isSidebarOpen }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { lang, setLang } = useLanguage();
    const t = translations[lang];
    const [scrolled, setScrolled] = useState(false);
    const [langOpen, setLangOpen] = useState(false);
    const langRef = useRef(null);

    // ALL hooks must run before any conditional return
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const handler = (e) => {
            if (langRef.current && !langRef.current.contains(e.target)) {
                setLangOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Conditional return AFTER all hooks
    const isDashboard = location.pathname.startsWith('/volunteer') ||
        location.pathname.startsWith('/admin') ||
        location.pathname.startsWith('/super-admin') ||
        location.pathname.startsWith('/team-lead');

    if (AUTH_PAGES.includes(location.pathname) || isDashboard) {
        return null;
    }

    return (
        <nav className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-200 font-body border-b border-[#82B882]/20 bg-[#1B3D1B] ${scrolled ? 'py-3 shadow-md' : 'py-3'
            } ${isSidebarOpen ? 'lg:left-72' : 'left-0'}`}>
            <div className="max-w-[1400px] mx-auto px-6 lg:px-12 flex items-center justify-between">

                {/* Branding */}
                <div className="flex items-center gap-8 lg:gap-12">
                    <Link
                        to="/"
                        onClick={(e) => {
                            if (location.pathname === '/') {
                                const main = document.querySelector('main');
                                if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                        }}
                        className="flex items-center gap-3 group cursor-pointer transition-all"
                    >
                        <div className="w-14 h-14 flex items-center justify-center">
                            <img src="/rc-logo.png" alt="RC Logo" className="w-full h-full object-contain invert" />
                        </div>
                        <div className="flex items-center">
                            <span className="text-[1.5rem] font-black tracking-tight text-white antialiased" style={{ fontFamily: "'Outfit', sans-serif" }}>RoverCare</span>
                        </div>
                    </Link>

                    {/* Nav Links */}
                    <div className="hidden xl:flex items-center gap-8 font-bold uppercase tracking-[0.2em] text-white/80">
                        <Link to="/" className={`hover:text-white transition-colors py-2 ${lang === 'ta' ? 'text-[13px]' : 'text-xs'} ${location.pathname === '/' ? 'text-white' : ''}`}>{t.nav_protocol}</Link>
                        <Link to="/report" className={`hover:text-white transition-colors py-2 ${lang === 'ta' ? 'text-[13px]' : 'text-xs'} ${location.pathname === '/report' ? 'text-white' : ''}`}>{t.nav_rescues}</Link>
                        <Link to="/donate" className={`hover:text-white transition-colors py-2 ${lang === 'ta' ? 'text-[13px]' : 'text-xs'} ${location.pathname === '/donate' ? 'text-white' : ''}`}>{t.nav_fund}</Link>
                    </div>
                </div>

                {/* Right actions */}
                <div className="flex items-center gap-4">

                    {/* Globe language dropdown */}
                    <div className="relative" ref={langRef}>
                        <button
                            onClick={() => setLangOpen(!langOpen)}
                            className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 transition-colors duration-200 ${langOpen
                                ? 'bg-white text-[#1B3D1B] border-white'
                                : 'bg-transparent text-white border-white/40 hover:border-white hover:bg-white/10'
                                }`}
                            title="Select Language"
                        >
                            <Globe size={20} />
                        </button>

                        {langOpen && (
                            <div className="absolute right-0 mt-2 w-40 bg-white border-2 border-[#C8DCC8] rounded-xl shadow-xl overflow-hidden z-50">
                                <button
                                    onClick={() => { setLang('en'); setLangOpen(false); }}
                                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-black transition-colors ${lang === 'en' ? 'bg-[#2D6B2D] text-white' : 'text-[#2D6B2D] hover:bg-[#F5F8F5]'}`}
                                >
                                    <span>🇬🇧</span> English {lang === 'en' && <span className="ml-auto">✓</span>}
                                </button>
                                <div className="h-px bg-[#C8DCC8]"></div>
                                <button
                                    onClick={() => { setLang('ta'); setLangOpen(false); }}
                                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-black transition-colors ${lang === 'ta' ? 'bg-[#2D6B2D] text-white' : 'text-[#2D6B2D] hover:bg-[#F5F8F5]'}`}
                                >
                                    <span>🇮🇳</span> தமிழ் {lang === 'ta' && <span className="ml-auto">✓</span>}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Auth */}
                    <div className="flex items-center gap-3">
                        {!user ? (
                            <>
                                <Link to="/login" className="w-[120px] text-center flex items-center justify-center py-2.5 bg-transparent text-white border-2 border-white/50 rounded-lg font-extrabold text-[13px] hover:border-white hover:bg-white/10 transition-all">
                                    {lang === 'ta' ? 'நுழை' : 'Login'}
                                </Link>
                                <Link to="/volunteer-signup" className="w-[120px] text-center flex items-center justify-center py-2.5 bg-white text-[#1B3D1B] border-2 border-white rounded-lg font-extrabold text-[13px] shadow-sm hover:bg-[#F5F8F5] transition-all">
                                    {lang === 'ta' ? 'பதிவு செய்' : 'Sign Up'}
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link to={user.role === 'admin' ? '/admin' : user.role === 'superadmin' ? '/super-admin' : user.role === 'team_lead' ? '/team-lead' : '/volunteer'} className="hidden md:flex w-[120px] text-center items-center justify-center py-2.5 bg-transparent text-white border-2 border-white/50 rounded-lg font-extrabold text-[13px] hover:border-white hover:bg-white/10 transition-all">
                                    {lang === 'ta' ? 'கட்டுப்பாட்டகம்' : 'Dashboard'}
                                </Link>
                                <button onClick={() => { localStorage.removeItem('user'); localStorage.removeItem('token'); window.location.href = '/'; }} className="w-[120px] text-center flex items-center justify-center py-2.5 bg-white text-[#1B3D1B] border-2 border-white rounded-lg font-extrabold text-[13px] shadow-sm hover:bg-[#F5F8F5] transition-all">
                                    {lang === 'ta' ? 'வெளியேறு' : 'Sign Out'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
