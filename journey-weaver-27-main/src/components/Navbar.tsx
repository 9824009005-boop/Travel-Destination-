import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import {
  Home,
  Plane,
  Menu,
  X,
  User,
  LogOut,
  Map,
  Plus,
  Languages,
  Bell,

  Calendar,
  Search,
  Youtube,
  Chrome,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLanguage } from '@/contexts/LanguageContext';
import { useNotification } from '@/contexts/NotificationContext';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);


  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-border/30">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center shadow-travel-sm group-hover:shadow-glow transition-all duration-300">
              <Plane className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold text-foreground">
              {t('app.name')}
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link to="/">
              <Button
                variant={location.pathname === '/' ? 'default' : 'ghost'}
                className={`gap-2 rounded-full transition-all duration-300 ${location.pathname === '/'
                  ? 'bg-[#FCA5A5] hover:bg-[#FCA5A5]/90 text-white font-extrabold shadow-md scale-105 border-2 border-transparent px-6'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Home className={`w-4 h-4 ${location.pathname === '/' ? 'stroke-[3px]' : ''}`} />
                {t('nav.home')}
              </Button>
            </Link>
            <Link to="/explore">
              <Button
                variant={isActive('/explore') ? 'default' : 'ghost'}
                className={`gap-2 rounded-full transition-all duration-300 ${isActive('/explore')
                  ? 'bg-[#FCA5A5] hover:bg-[#FCA5A5]/90 text-white font-extrabold shadow-md scale-105 border-2 border-transparent px-6'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Map className={`w-4 h-4 ${isActive('/explore') ? 'stroke-[3px]' : ''}`} />
                {t('nav.explore')}
              </Button>
            </Link>
            <Link to="/calendar">
              <Button
                variant={isActive('/calendar') ? 'default' : 'ghost'}
                className={`gap-2 rounded-full transition-all duration-300 ${isActive('/calendar')
                  ? 'bg-[#FCA5A5] hover:bg-[#FCA5A5]/90 text-white font-extrabold shadow-md scale-105 border-2 border-transparent px-6'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Calendar className={`w-4 h-4 ${isActive('/calendar') ? 'stroke-[3px]' : ''}`} />
                {t('nav.calendar')}
              </Button>
            </Link>



            <ModeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Languages className="h-[1.2rem] w-[1.2rem]" />
                  <span className="sr-only">Toggle language</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setLanguage('en')}>
                  English {language === 'en' && '✓'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('te')}>
                  Telugu (తెలుగు) {language === 'te' && '✓'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('hi')}>
                  Hindi (हिंदी) {language === 'hi' && '✓'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {user ? (
              <>
                <Link to="/plan">
                  <Button variant="coral" size="icon" className="rounded-full w-10 h-10 shadow-lg hover:shadow-xl transition-all hover:scale-105">
                    <Plus className="w-6 h-6" />
                  </Button>
                </Link>



                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full relative">
                      <Bell className="w-[1.2rem] h-[1.2rem]" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-background animate-pulse" />
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80 p-0">
                    <div className="flex items-center justify-between px-4 py-3 border-b">
                      <h4 className="font-semibold text-sm">{t('nav.notifications')}</h4>
                      {unreadCount > 0 && (
                        <Button variant="ghost" className="text-xs h-auto py-1 px-2" onClick={markAllAsRead}>
                          {t('nav.markAllRead')}
                        </Button>
                      )}
                    </div>
                    <ScrollArea className="h-[300px]">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground text-sm">
                          <Bell className="w-8 h-8 mx-auto mb-3 opacity-20" />
                          {t('nav.noNotifications')}
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          {notifications.map((notif) => {
                            // Translation hack for notification titles
                            let title = notif.title;
                            if (title === 'Trip Completed') title = t('trip.completedTitle');
                            else if (title === 'Get Ready!') title = t('trip.readyTitle');
                            else if (title === 'Upcoming Adventure') title = t('trip.upcomingTitle');

                            return (
                              <div
                                key={notif.id}
                                className={`p-4 border-b last:border-0 hover:bg-muted/50 transition-colors cursor-pointer relative group ${notif.read ? 'opacity-60' : ''}`}
                                onClick={() => markAsRead(notif.id)}
                              >
                                {!notif.read && (
                                  <span className="absolute top-4 right-4 w-2 h-2 bg-primary rounded-full" />
                                )}

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeNotification(notif.id);
                                  }}
                                  className="absolute top-2 right-2 p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>

                                <h5 className="font-medium text-sm mb-1 pr-6">{title}</h5>
                                <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                                  {notif.description}
                                </p>
                                <span className="text-[10px] text-muted-foreground/80">
                                  {new Date(notif.timestamp).toLocaleDateString()} • {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </ScrollArea>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Link to="/dashboard">
                  <Button
                    variant={isActive('/dashboard') ? 'default' : 'ghost'}
                    className={`gap-2 rounded-full transition-all duration-300 ${isActive('/dashboard')
                      ? 'bg-[#FCA5A5] hover:bg-[#FCA5A5]/90 text-white font-extrabold shadow-md scale-105 border-2 border-transparent px-6'
                      : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    <Plane className={`w-4 h-4 ${isActive('/dashboard') ? 'stroke-[3px]' : ''}`} />
                    {t('nav.trips')}
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full" title="Search Apps">
                      <Search className="w-[1.2rem] h-[1.2rem]" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => window.open('https://www.google.com', '_blank')} className="cursor-pointer">
                      <Chrome className="mr-2 h-4 w-4" />
                      <span>{t('nav.apps.google')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => window.open('https://maps.google.com', '_blank')} className="cursor-pointer">
                      <Map className="mr-2 h-4 w-4" />
                      <span>{t('nav.apps.maps')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => window.open('https://www.youtube.com', '_blank')} className="cursor-pointer">
                      <Youtube className="mr-2 h-4 w-4" />
                      <span>{t('nav.apps.youtube')}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Link to="/profile">
                  <Button
                    variant={isActive('/profile') ? 'default' : 'ghost'}
                    className={`gap-2 rounded-full transition-all duration-300 ${isActive('/profile')
                      ? 'bg-[#FCA5A5] hover:bg-[#FCA5A5]/90 text-white font-extrabold shadow-md scale-105 border-2 border-transparent px-6'
                      : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="Profile" className="w-6 h-6 rounded-full" />
                    ) : (
                      <User className={`w-4 h-4 ${isActive('/profile') ? 'stroke-[3px]' : ''}`} />
                    )}
                    {t('nav.profile')}
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost">{t('nav.signin')}</Button>
                </Link>
                <Link to="/auth?mode=signup">
                  <Button variant="hero">{t('nav.getstarted')}</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-border/30 animate-fade-in">
            <Link to="/" onClick={() => setIsMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 mb-2">
                <Home className="w-4 h-4" />
                Home
              </Button>
            </Link>
            <Link to="/calendar" onClick={() => setIsMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 mb-2">
                <Calendar className="w-4 h-4" />
                Calendar
              </Button>
            </Link>
            <div className="mb-2 px-4">
              <ModeToggle />
            </div>
            {user ? (
              <div className="space-y-3">
                <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start gap-2">
                    <Map className="w-4 h-4" />
                    My Trips
                  </Button>
                </Link>
                <Link to="/plan" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="coral" className="w-full gap-2">
                    <Plane className="w-4 h-4" />
                    Plan Trip
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 text-destructive"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Link to="/auth" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="ghost" className="w-full">Sign In</Button>
                </Link>
                <Link to="/auth?mode=signup" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="hero" className="w-full">Get Started</Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
