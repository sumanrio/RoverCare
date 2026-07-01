import { Link } from 'react-router-dom';
import { Shield, ArrowRight, Zap, Globe, Server, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';

const Home = () => {
    const [stats, setStats] = useState({ totalRescues: 0, totalVolunteers: 0 });
    const { lang } = useLanguage();
    const t = translations[lang];

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/stats');
                setStats(res.data);
            } catch (error) {
                console.error('Error fetching stats:', error);
            }
        };

        fetchStats();
        // Live update pulse: Refresh stats every 5 seconds
        const pulse = setInterval(fetchStats, 5000);
        return () => clearInterval(pulse);
    }, []);

    return (
        <div className="min-h-screen bg-[#F5F8F5] text-[#2D6B2D] font-body selection:bg-[#C8DCC8] selection:text-[#1B3D1B]">

            {/* Hero */}
            <section className="relative pt-32 pb-32 overflow-hidden bg-[#F5F8F5]">
                <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-[#82B882] opacity-20 blur-[120px]"></div>

                {/* Decorative Images */}
                <img src="/assets/woof.png" alt="" className="absolute bottom-6 left-8 md:left-24 w-32 md:w-40 h-auto opacity-15 mix-blend-multiply -rotate-6 pointer-events-none z-0" />

                <div className="w-full px-6 lg:px-16 relative z-10 flex flex-col lg:flex-row items-center justify-between">
                    <div className="text-center lg:text-left lg:w-1/2 lg:pr-8">
                        <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter mb-6 leading-[0.9] text-[#1B3D1B] font-heading pt-[5%]">
                            <span className="text-[#2D6B2D]">{t.home_hero_title1}</span><br />{t.home_hero_title2}
                        </h1>
                        <p className="text-base md:text-lg text-[#4A8A4A] mb-10 max-w-xl mx-auto lg:mx-0 leading-relaxed font-semibold">
                            {t.home_hero_sub}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start items-center">
                            <Link to="/report" className="px-7 py-3.5 bg-[#2D6B2D] text-white rounded-xl font-bold hover:bg-[#1B3D1B] transition-all shadow-lg shadow-[#2D6B2D]/20 flex items-center gap-2 hover:-translate-y-0.5 border border-[#2D6B2D]">
                                {t.home_btn_report} <ArrowRight size={18} />
                            </Link>
                            <Link to="/volunteer-signup" className="px-7 py-3.5 bg-transparent text-[#2D6B2D] border-2 border-[#2D6B2D] rounded-xl font-bold hover:bg-[#2D6B2D]/10 transition-all flex items-center gap-2 hover:-translate-y-0.5">
                                {t.home_btn_console} <ChevronRight size={18} />
                            </Link>
                        </div>
                    </div>

                    <div className="lg:w-1/2 mt-12 lg:mt-0 relative hidden md:flex justify-end flex-shrink-0 z-0 text-right pr-4">
                        <img src="/assets/cartoon-playing-dog.png" alt="Playing Dog" className="w-[320px] lg:w-[420px] xl:w-[500px] h-auto drop-shadow-2xl z-0" />
                    </div>
                </div>
            </section>

            {/* Partners/Promo Banner - Small scale separator */}
            <section className="bg-white/50 py-6">
                <div className="w-full px-6 lg:px-16">
                    <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 transition-all duration-700">
                        <div className="flex items-center gap-2 group cursor-default">
                            <Shield size={18} className="text-[#2D6B2D]" />
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1B3D1B]">{t.partner_shelters}</span>
                        </div>
                        <div className="flex items-center gap-2 group cursor-default">
                            <Zap size={18} className="text-[#E67E22]" />
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1B3D1B]">{t.partner_redcross}</span>
                        </div>
                        <div className="flex items-center gap-2 group cursor-default">
                            <Globe size={18} className="text-[#3498DB]" />
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1B3D1B]">{t.partner_alliance}</span>
                        </div>
                        <div className="flex items-center gap-2 group cursor-default hidden md:flex">
                            <Server size={18} className="text-[#2D6B2D]" />
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1B3D1B]">{t.partner_secure}</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Stats */}
            <section className="py-16 border-b-2 border-[#C8DCC8] bg-white relative z-20 overflow-visible">
                {/* Sleeping dog positioned precisely on top of the border */}
                <img src="/assets/cartoon-sleeping-dog.png" alt="Sleeping Dog" className="absolute -bottom-8 left-[-20px] w-32 md:w-48 h-auto opacity-100 pointer-events-none z-0" />

                <div className="w-full px-6 lg:px-16 relative z-10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 divide-x-2 divide-[#C8DCC8]">
                        {[
                            { val: stats.totalRescues > 999 ? `${(stats.totalRescues / 1000).toFixed(1)}k+` : `${stats.totalRescues}+`, label: t.home_stat_rescued },
                            { val: stats.totalVolunteers > 999 ? `${(stats.totalVolunteers / 1000).toFixed(1)}k+` : `${stats.totalVolunteers}+`, label: t.home_stat_humans },
                            { val: '24/7', label: t.home_stat_watch },
                            { val: '99.9%', label: t.home_stat_uptime }
                        ].map((stat, i) => (
                            <div key={i} className="text-center px-4">
                                <p className="text-4xl md:text-6xl font-black text-[#2D6B2D] mb-2 tracking-tighter font-heading">{stat.val}</p>
                                <p className="text-xs font-extrabold text-[#4A8A4A] uppercase tracking-widest">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="py-32 bg-[#F5F8F5] relative">
                <div className="w-full px-6 lg:px-16">
                    <div className="mb-20 max-w-3xl text-center mx-auto relative z-10">
                        <h2 className="text-4xl md:text-5xl font-black text-[#1B3D1B] mb-6 tracking-tighter font-heading">{t.home_feat_title}</h2>
                        <p className="text-lg text-[#4A8A4A] leading-relaxed font-semibold">{t.home_feat_sub}</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8 relative z-10">
                        {[
                            { icon: <Zap size={28} />, title: t.home_feat1_title, desc: t.home_feat1_desc },
                            { icon: <Globe size={28} />, title: t.home_feat2_title, desc: t.home_feat2_desc },
                            { icon: <Server size={28} />, title: t.home_feat3_title, desc: t.home_feat3_desc },
                        ].map((f, i) => (
                            <div key={i} className="p-8 rounded-2xl bg-white border-2 border-[#C8DCC8] shadow-sm hover:border-[#82B882] hover:shadow-xl transition-all duration-300 group relative overflow-hidden">
                                <div className="absolute top-0 left-0 right-0 h-1 bg-[#82B882] opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                <div className="w-14 h-14 bg-[#C8DCC8]/50 rounded-xl flex items-center justify-center text-[#2D6B2D] mb-6 group-hover:bg-[#2D6B2D] group-hover:text-white transition-colors border border-[#82B882]/30">
                                    {f.icon}
                                </div>
                                <h3 className="text-2xl font-black text-[#1B3D1B] mb-4 font-heading tracking-tight">{f.title}</h3>
                                <p className="text-[#4A8A4A] leading-relaxed font-medium">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-24 bg-[#2D6B2D] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-[#82B882]/30 rounded-full blur-[100px] pointer-events-none translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#1B3D1B]/40 rounded-full blur-[100px] pointer-events-none -translate-x-1/2 translate-y-1/2"></div>

                {/* Decorative Pattern / Illustration */}
                <img src="/assets/cartoon-hug-transparent.png" alt="" className="absolute -bottom-6 left-4 md:left-20 w-48 md:w-80 h-auto opacity-100 pointer-events-none z-0" />
                <img src="/assets/love-paw.png" alt="" className="absolute bottom-4 right-8 md:right-32 w-24 md:w-32 h-auto opacity-[0.15] mix-blend-screen -rotate-6 pointer-events-none z-0" />

                <div className="w-full px-6 lg:px-16 relative z-10 text-center">
                    <h2 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tighter font-heading">{t.home_cta_title}</h2>
                    <p className="text-xl text-[#82B882] mb-10 max-w-2xl mx-auto font-bold">{t.home_cta_sub}</p>
                    <div className="flex justify-center">
                        <Link to="/donate" className="px-10 py-5 bg-white text-[#2D6B2D] rounded-xl font-black text-lg hover:bg-[#C8DCC8] transition-all flex items-center justify-center gap-3 hover:-translate-y-1 shadow-xl shadow-[#1B3D1B]/10">
                            {t.home_cta_btn} <ArrowRight size={22} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Gallery Section */}
            <section className="py-24 bg-white border-t-2 border-[#C8DCC8]">
                <div className="w-full px-6 lg:px-16">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl md:text-5xl font-black text-[#1B3D1B] tracking-tighter font-heading mb-4">{t.home_gallery_title}</h2>
                        <p className="text-[#4A8A4A] font-semibold text-lg max-w-2xl mx-auto">{t.home_gallery_sub}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="rounded-3xl overflow-hidden shadow-lg shadow-[#1B3D1B]/5 group h-[300px]">
                            <img src="/gallery/img1.jpg" alt="Rescue Moment 1" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out" />
                        </div>
                        <div className="rounded-3xl overflow-hidden shadow-lg shadow-[#1B3D1B]/5 group h-[300px]">
                            <img src="/gallery/img3.jpg" alt="Rescue Moment 2" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out" />
                        </div>
                        <div className="rounded-3xl overflow-hidden shadow-lg shadow-[#1B3D1B]/5 group h-[300px] lg:col-span-2">
                            <img src="/gallery/img2.png" alt="Rescue Moment 3" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out object-top" />
                        </div>
                        <div className="rounded-3xl overflow-hidden shadow-lg shadow-[#1B3D1B]/5 group h-[300px] lg:col-span-4 lg:h-[400px]">
                            <img src="/gallery/img4.jpg" alt="Rescue Moment 4" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out object-top" />
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 bg-[#F5F8F5] border-t-2 border-[#C8DCC8]">
                <div className="w-full px-6 lg:px-16 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2">
                        <Shield className="w-6 h-6 text-[#2D6B2D]" />
                        <span className="text-lg font-black text-[#2D6B2D] tracking-tighter font-heading">RoverCare</span>
                    </div>
                    <div className="text-sm font-bold text-[#4A8A4A]">&copy; {new Date().getFullYear()} {t.home_footer_copy}</div>
                    <div className="flex gap-6 text-sm font-bold text-[#4A8A4A]">
                        <span className="hover:text-[#2D6B2D] cursor-pointer transition-colors">{t.home_footer_privacy}</span>
                        <span className="hover:text-[#2D6B2D] cursor-pointer transition-colors">{t.home_footer_terms}</span>
                        <span className="hover:text-[#2D6B2D] cursor-pointer transition-colors">{t.home_footer_status}</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Home;

