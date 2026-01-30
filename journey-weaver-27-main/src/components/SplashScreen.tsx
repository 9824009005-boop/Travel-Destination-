import React, { useEffect, useState, useRef } from 'react';
import { Plane } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface SplashScreenProps {
    onComplete: () => void;
}

const backgrounds = [
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=2021&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=2070&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=2073&auto=format&fit=crop', // Urban
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=2070&auto=format&fit=crop', // Luxury Resort
];

const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
    const { t } = useLanguage();
    const [stage, setStage] = useState<'initial' | 'text' | 'tagline' | 'interactive'>('initial');
    const [isExiting, setIsExiting] = useState(false);
    const [bgIndex, setBgIndex] = useState(0);
    const [progress, setProgress] = useState(0);

    // Parallax state
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        // Parallax Handler
        const handleMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;
            const { innerWidth, innerHeight } = window;
            const x = (e.clientX / innerWidth - 0.5) * 2; // -1 to 1
            const y = (e.clientY / innerHeight - 0.5) * 2;
            setMousePos({ x, y });
        };
        window.addEventListener('mousemove', handleMouseMove);

        // Canvas Particles (The "Chain" Effect)
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;

                const particles: Array<{ x: number, y: number, vx: number, vy: number, size: number }> = [];
                // More particles for better effect
                for (let i = 0; i < 80; i++) {
                    particles.push({
                        x: Math.random() * canvas.width,
                        y: Math.random() * canvas.height,
                        vx: (Math.random() - 0.5) * 0.5,
                        vy: (Math.random() - 0.5) * 0.5,
                        size: Math.random() * 2 + 0.5
                    });
                }

                const animateParticles = () => {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'; // Subtle chain links

                    particles.forEach((p, i) => {
                        p.x += p.vx;
                        p.y += p.vy;

                        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                        // Twinkle effect
                        ctx.globalAlpha = Math.random() * 0.5 + 0.3;
                        ctx.fill();
                        ctx.globalAlpha = 1.0;

                        // Connect
                        particles.slice(i + 1).forEach(p2 => {
                            const dx = p.x - p2.x;
                            const dy = p.y - p2.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist < 120) {
                                ctx.beginPath();
                                ctx.moveTo(p.x, p.y);
                                ctx.lineTo(p2.x, p2.y);
                                ctx.lineWidth = (1 - (dist / 120)) * 0.5;
                                ctx.stroke();
                            }
                        });
                    });
                    requestAnimationFrame(animateParticles);
                };
                animateParticles();
            }
        }

        const bgInterval = setInterval(() => {
            setBgIndex((prev) => (prev + 1) % backgrounds.length);
        }, 3000);

        const progressInterval = setInterval(() => {
            setProgress(old => {
                const next = old + 1;
                if (next >= 100) return 100;
                return next;
            });
        }, 40);

        const timers: NodeJS.Timeout[] = [];
        timers.push(setTimeout(() => setStage('text'), 500));
        timers.push(setTimeout(() => setStage('tagline'), 1200));
        timers.push(setTimeout(() => setStage('interactive'), 2000));
        timers.push(setTimeout(() => handleComplete(), 5000));

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            clearInterval(bgInterval);
            clearInterval(progressInterval);
            timers.forEach(clearTimeout);
        };
    }, []);

    const handleComplete = () => {
        setIsExiting(true);
        setTimeout(onComplete, 1000);
    };

    const appName = t('app.name');
    const letters = appName.split('');
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (progress / 100) * circumference;

    return (
        <div
            ref={containerRef}
            className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black overflow-hidden transition-all duration-1000 ${isExiting ? 'opacity-0 scale-105 pointer-events-none blur-2xl grayscale' : 'opacity-100 scale-100 blur-0 grayscale-0'
                }`}
        >
            {/* Dynamic Backgrounds */}
            <div
                className="absolute inset-0 transition-transform duration-200 ease-out will-change-transform"
                style={{ transform: `translate(${-mousePos.x * 20}px, ${-mousePos.y * 20}px) scale(1.1)` }}
            >
                {backgrounds.map((bg, index) => (
                    <div
                        key={bg}
                        className={`absolute inset-0 bg-cover bg-center transition-all duration-[2000ms] ease-in-out ${index === bgIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
                            }`}
                        style={{
                            backgroundImage: `url("${bg}")`,
                            filter: 'brightness(0.5) contrast(1.2)'
                        }}
                    />
                ))}
            </div>

            {/* Cinematic Overlays */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/20 via-transparent to-orange-900/20 mix-blend-overlay" />
            <div className="absolute inset-0 bg-black/40" />


            {/* Canvas Constellation */}
            <canvas ref={canvasRef} className="absolute inset-0 opacity-60 pointer-events-none" />

            {/* Main Content */}
            <div
                className="relative z-10 flex flex-col items-center text-white text-center px-4 w-full max-w-5xl transition-transform duration-200 ease-out"
                style={{
                    transform: `perspective(1000px) rotateX(${mousePos.y * 3}deg) rotateY(${-mousePos.x * 3}deg)`
                }}
            >

                {/* Animated Logo with Progress Ring */}
                <div className="relative mb-16 group perspective-container">

                    {/* Ring Container */}
                    <div className="absolute inset-0 -m-6 flex items-center justify-center">
                        <svg className="w-36 h-36 transform -rotate-90 drop-shadow-[0_0_15px_rgba(62,174,255,0.5)]">
                            <defs>
                                <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#3EAEFF" />
                                    <stop offset="100%" stopColor="#FF8450" />
                                </linearGradient>
                            </defs>
                            {/* Background Track */}
                            <circle
                                cx="72" cy="72" r={radius}
                                stroke="rgba(255,255,255,0.1)" strokeWidth="2" fill="none"
                            />
                            {/* Progress Arc */}
                            <circle
                                cx="72" cy="72" r={radius}
                                stroke="url(#ringGradient)"
                                strokeWidth="3"
                                fill="none"
                                strokeDasharray={circumference}
                                strokeDashoffset={offset}
                                strokeLinecap="round"
                                className="transition-all duration-300 ease-out"
                            />
                        </svg>
                    </div>

                    {/* Central Icon Box */}
                    <div className={`relative w-24 h-24 flex items-center justify-center rounded-2xl bg-white/10 backdrop-blur-3xl border border-white/20 shadow-[0_0_60px_rgba(0,0,0,0.5)] transition-all duration-1000 transform ${stage !== 'initial' ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-180 scale-50'
                        }`}
                    >
                        <Plane className="w-10 h-10 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] z-10" />
                    </div>
                </div>

                {/* Cinematic Title */}
                <div className="relative mb-8">
                    <h1 className="font-display font-serif text-6xl md:text-8xl lg:text-9xl font-bold tracking-tight leading-none flex justify-center gap-1 select-none">
                        {letters.map((char, i) => (
                            <span
                                key={i}
                                className={`inline-block transition-all duration-[1000ms] cubic-bezier(0.34, 1.56, 0.64, 1) transform ${stage === 'initial'
                                    ? 'opacity-0 translate-y-[60px] rotateX(90deg) scale-y-0'
                                    : 'opacity-100 translate-y-0 rotateX(0deg) scale-y-100'
                                    }`}
                                style={{
                                    transitionDelay: `${150 + i * 40}ms`,
                                    textShadow: '0 0 40px rgba(255,255,255,0.3)',
                                    fontFamily: '"Playfair Display", serif'
                                }}
                            >
                                <span className="bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/60">
                                    {char === ' ' ? '\u00A0' : char}
                                </span>
                            </span>
                        ))}
                    </h1>
                </div>

                {/* Elegant Tagline */}
                <div className={`relative overflow-hidden transition-all duration-1000 delay-500 ${['tagline', 'interactive'].includes(stage) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                    <div className="flex items-center justify-center gap-4">
                        <span className="w-2 h-2 rounded-full bg-[#3EAEFF] shadow-[0_0_10px_#3EAEFF] animate-pulse" />
                        <p className="text-sm md:text-lg text-white/80 tracking-[0.4em] uppercase font-light">
                            {t('splash.tagline')}
                        </p>
                        <span className="w-2 h-2 rounded-full bg-[#FF8450] shadow-[0_0_10px_#FF8450] animate-pulse delay-700" />
                    </div>
                </div>


            </div>

            <style>{`
        .perspective-container {
            perspective: 1000px;
        }
        @keyframes spin-slow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
      `}</style>
        </div>
    );
};

export default SplashScreen;
