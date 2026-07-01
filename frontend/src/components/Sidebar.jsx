import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
    LayoutDashboard, MessageSquare, Trophy, LogOut,
    Menu, User, ChevronRight, Shield, Activity, Layers, Users, UserPlus, Settings,
    ShieldAlert, HeartPulse, Info
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen, onToggle, onClose, unreadCounts }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    if (!user) return null;

    const getNavItems = () => {
        const baseItems = [
            { label: 'Squad Chat', path: '/volunteer/chat', icon: MessageSquare },
        ];

        if (user.role === 'superadmin') {
            return [
                { label: 'System Hub', path: '/super-admin', icon: Shield },
                { label: 'Cloud QR', path: '/super-admin/qr-upload', icon: Trophy },
                { label: 'Monitoring', path: '/super-admin/monitoring', icon: HeartPulse },
                { label: 'Admin Chat', path: '/super-admin/command-chat', icon: MessageSquare },
                { label: 'Authorize Admin', path: '/super-admin/create-admin', icon: UserPlus },
                { label: 'About HQ', path: '/super-admin/about', icon: Info },
                { label: 'Settings', path: '/super-admin/settings', icon: Settings },
            ];
        }

        if (user.role === 'admin') {
            return [
                { label: 'Command Hub', path: '/admin', icon: LayoutDashboard },
                { label: 'Squad Control', path: '/admin/squad', icon: Users },
                { label: 'Monitoring', path: '/admin/monitoring', icon: HeartPulse },
                { label: 'Admin Chat', path: '/admin/command-chat', icon: MessageSquare },
                { label: 'About HQ', path: '/admin/about', icon: Info },
                { label: 'Settings', path: '/admin/settings', icon: Settings },
            ];
        }

        if (user.role === 'team_lead') {
            return [
                { label: 'Sector Hub', path: '/team-lead', icon: LayoutDashboard },
                { label: 'Special Care', path: '/team-lead/special-care', icon: ShieldAlert },
                { label: 'My Squad', path: '/team-lead/squad', icon: Users },
                { label: 'Admin Chat', path: '/team-lead/command-chat', icon: Shield },
                ...baseItems,
                { label: 'About HQ', path: '/team-lead/about', icon: Info },
                { label: 'Settings', path: '/team-lead/settings', icon: Settings },
            ];
        }

        return [
            { label: 'Field Hub', path: '/volunteer', icon: LayoutDashboard },
            { label: 'Special Care', path: '/volunteer/special-care', icon: ShieldAlert },
            { label: 'Missions', path: '/volunteer/achievements', icon: Trophy },
            ...baseItems,
            { label: 'About HQ', path: '/volunteer/about', icon: Info },
            { label: 'Settings', path: '/volunteer/settings', icon: Settings },
        ];
    };

    const navItems = getNavItems();
    const adminUnread = unreadCounts?.admin || 0;
    const squadUnread = unreadCounts?.squad || 0;
    const specialCareUnread = unreadCounts?.specialCare || 0;

    const handleLogout = () => {
        logout();
        onClose();
        navigate('/');
    };

    return (
        <>
            {/* Overlay for mobile */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] lg:hidden transition-opacity"
                    onClick={onClose}
                />
            )}

            {/* Sidebar Container */}
            <aside className={`fixed top-0 left-0 h-screen z-[201] transition-all duration-200 ease-in-out font-body bg-[#1B3D1B] border-r border-white/5 flex flex-col overflow-hidden ${isOpen ? 'w-64' : 'w-20'}`}>

                {/* Header - Fixed to be symmetric */}
                <div className={`flex items-center border-b border-white/5 h-16 shrink-0 px-4 transition-all duration-200 ${isOpen ? 'justify-start gap-3' : 'justify-center'}`}>
                    <button
                        onClick={onToggle}
                        className={`text-white hover:text-white/80 transition-all p-2 rounded-lg hover:bg-white/10 active:scale-95 border border-white/10 flex items-center justify-center shrink-0`}
                    >
                        <Menu size={20} strokeWidth={2.5} />
                    </button>

                    {isOpen && (
                        <Link to="/" className="flex items-center gap-2.5 animate-in fade-in slide-in-from-left-4 duration-200 overflow-hidden hover:opacity-80 transition-opacity">
                            <div className="w-8 h-8 flex items-center justify-center shrink-0">
                                <img src="/rc-logo.png" alt="RC Logo" className="w-full h-full object-contain invert" />
                            </div>
                            <span className="text-white font-black text-base tracking-tight uppercase whitespace-nowrap" style={{ fontFamily: "'Outfit', sans-serif" }}>RoverCare</span>
                        </Link>
                    )}
                </div>

                {/* Navigation Links - Perfect Centering Logic */}
                <nav className={`flex-1 py-8 flex flex-col gap-4 ${isOpen ? 'px-4' : 'items-center'}`}>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname.replace(/\/$/, '') === item.path.replace(/\/$/, '');
                        let count =
                            item.label === 'Admin Chat' ? adminUnread :
                                item.label === 'Squad Chat' ? squadUnread :
                                    item.label === 'Special Care' ? specialCareUnread : 0;

                        // Critical Shield: Never show badges for the page we are currently looking at
                        if (isActive) count = 0;

                        return (
                            <Link
                                key={item.label}
                                to={item.path}
                                onClick={onClose}
                                className={`flex items-center rounded-xl transition-all duration-150 group relative ${isOpen ? 'h-11 w-full px-4 gap-3' : 'h-10 w-10 justify-center'
                                    } ${isActive ? 'bg-white text-black shadow-lg shadow-black/20' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}
                            >
                                <div className="flex items-center justify-center shrink-0 relative">
                                    <Icon size={22} />
                                    {count > 0 && (
                                        <span className={`absolute -top-1.5 -right-1.5 min-w-[16px] h-4 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center px-1 border-2 border-[#1B3D1B] shadow-lg`}>
                                            {count > 9 ? '9+' : count}
                                        </span>
                                    )}
                                </div>

                                {isOpen && (
                                    <span className={`text-[10px] font-black uppercase tracking-[0.15em] whitespace-nowrap animate-in fade-in slide-in-from-left-2 duration-150 flex-1 flex items-center justify-between`}>
                                        {item.label}
                                        {count > 0 && (
                                            <span className="bg-rose-500 text-white text-[8px] px-1.5 py-0.5 rounded-md ml-2 border border-white/20">
                                                NEW
                                            </span>
                                        )}
                                    </span>
                                )}

                                {/* Collapsed Tooltip */}
                                {!isOpen && (
                                    <div className="absolute left-[calc(100%+15px)] px-3 py-2 bg-white text-[#1B3D1B] text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-[#1B3D1B]/10">
                                        {item.label} {count > 0 ? `(${count})` : ''}
                                    </div>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Bottom Profile Section */}
                <div className={`p-3 border-t border-white/5 flex flex-col transition-all duration-300 ${isOpen ? '' : 'items-center'}`}>
                    <div className={`flex items-center rounded-xl transition-all duration-200 ${isOpen ? 'bg-white/5 p-2.5 h-14' : 'h-10 w-10 justify-center hover:bg-white/5'}`}>
                        <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0 overflow-hidden">
                            {user?.profilePic ? (
                                <img src={`http://localhost:5000${user.profilePic}`} alt="Profile" className="w-full h-full object-cover" crossOrigin="anonymous" />
                            ) : (
                                <User size={20} />
                            )}
                        </div>
                        {isOpen && (
                            <div className="ml-2.5 flex-1 min-w-0 animate-in fade-in duration-300">
                                <p className="text-white font-black text-[9px] uppercase truncate tracking-widest">{user?.name || 'Unit 01'}</p>
                                <p className="text-white/40 text-[7px] font-black uppercase tracking-widest mt-0.5">Clearance: {user?.role.replace('_', ' ')}</p>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handleLogout}
                        className={`mt-3 flex items-center rounded-lg transition-all duration-200 text-white/30 hover:text-white hover:bg-red-500/10 ${isOpen ? 'px-4 h-10 gap-3 w-full' : 'h-10 w-10 justify-center'
                            }`}
                    >
                        <LogOut size={20} />
                        {isOpen && <span className="text-[9px] font-black uppercase tracking-widest">Sign Out</span>}
                    </button>
                </div>

            </aside>
        </>
    );
};

export default Sidebar;
