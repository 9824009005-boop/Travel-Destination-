import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plane,
  MapPin,
  Calendar,
  DollarSign,
  Plus,
  Sparkles,
  ArrowRight,
  Clock,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';

interface Trip {
  id: string;
  source: string;
  destination: string;
  startDate: string;
  endDate: string;
  budgetMin: number;
  budgetMax: number;
  travelType: string;
  travelMood: string[];
  status: string;
  createdAt: any;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  // ... (useEffect remains same, verify line numbers carefully)

  useEffect(() => {
    if (!user) return;

    // Remove orderBy to avoid needing a composite index for now
    // We will sort client-side instead
    const q = query(
      collection(db, 'trips'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tripsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Trip[];

      // Sort client-side by createdAt descending
      // Handle cases where createdAt might be null (optimistic writes) or Firestore timestamp
      tripsData.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : (a.createdAt ? new Date(a.createdAt) : new Date());
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : (b.createdAt ? new Date(b.createdAt) : new Date());
        return dateB.getTime() - dateA.getTime();
      });

      setTrips(tripsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching trips:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDeleteTrip = async (tripId: string) => {
    try {
      await deleteDoc(doc(db, 'trips', tripId));
      toast({
        title: "Trip Deleted",
        description: "The trip has been permanently removed.",
      });
    } catch (error) {
      console.error("Error deleting trip:", error);
      toast({
        title: "Error",
        description: "Failed to delete trip.",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getDaysUntil = (dateStr: string) => {
    const diff = Math.ceil(
      (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (diff < 0) return t('dash.past');
    if (diff === 0) return t('dash.today');
    if (diff === 1) return t('dash.tomorrow');
    return `${diff} ${t('dash.days')}`;
  };

  const getMoodColor = (mood: string) => {
    const colors: Record<string, string> = {
      relaxation: 'bg-coral-light text-coral',
      spiritual: 'bg-sunset/20 text-sunset',
      adventure: 'bg-forest-light text-forest',
      nature: 'bg-ocean-light text-ocean',
      luxury: 'bg-accent/20 text-accent',
      exploration: 'bg-primary/10 text-primary',
    };
    return colors[mood] || 'bg-muted text-muted-foreground';
  };

  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');

  const upcomingTrips = trips.filter(trip => {
    // Trip is upcoming if endDate is in the future OR if it's today
    // Use string comparison or normalize to local midnight to avoid timezone issues
    const end = new Date(trip.endDate + 'T23:59:59'); // End of the trip day
    const now = new Date(); // Now
    return end >= now;
  });

  const historyTrips = trips.filter(trip => {
    const end = new Date(trip.endDate + 'T23:59:59');
    const now = new Date();
    return end < now;
  });

  const displayTrips = activeTab === 'upcoming' ? upcomingTrips : historyTrips;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
                {t('home.welcome')} {user?.displayName?.split(' ')[0] || 'Traveler'}!
              </h1>
              <p className="text-muted-foreground">
                {t('dash.manageTrips')}
              </p>
            </div>
            <Link to="/plan">
              <Button variant="hero" size="lg" className="gap-2">
                <Plus className="w-5 h-5" />
                {t('dash.planNew')}
              </Button>
            </Link>
          </div>


          {/* Tabs */}
          <div className="flex gap-4 mb-8 border-b border-border">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`pb-3 px-1 font-medium text-sm transition-all ${activeTab === 'upcoming'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              {t('dash.upcoming')} ({upcomingTrips.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 px-1 font-medium text-sm transition-all ${activeTab === 'history'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              {t('dash.history')} ({historyTrips.length})
            </button>
          </div>

          {/* Trips Grid */}
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="glass-card p-6 rounded-3xl animate-pulse"
                >
                  <div className="h-6 bg-muted rounded-lg w-3/4 mb-4" />
                  <div className="h-4 bg-muted rounded-lg w-1/2 mb-6" />
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded-lg w-full" />
                    <div className="h-4 bg-muted rounded-lg w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayTrips.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 rounded-3xl hero-gradient flex items-center justify-center mx-auto mb-6 shadow-travel-lg">
                <Plane className="w-10 h-10 text-primary-foreground" />
              </div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">
                {activeTab === 'upcoming' ? t('dash.noUpcoming') : t('dash.noHistory')}
              </h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                {activeTab === 'upcoming'
                  ? t('dash.startPlanning')
                  : t('dash.noHistoryMsg')}
              </p>
              {activeTab === 'upcoming' && (
                <Link to="/plan">
                  <Button variant="hero" size="lg" className="gap-2">
                    <Sparkles className="w-5 h-5" />
                    {t('dash.planFirst')}
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayTrips.map((trip, index) => (
                <Link
                  key={trip.id}
                  to={`/trip/${trip.id}`}
                  className="glass-card p-6 rounded-3xl hover:shadow-travel-lg transition-all duration-300 group animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                        {trip.destination}
                      </h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {t('dash.from')} {trip.source}
                      </p>
                    </div>
                    {/* 3 Dots Menu */}
                    <div onClick={(e) => e.preventDefault()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-muted"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTrip(trip.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete Trip
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="w-4 h-4" />
                      <span>
                        ₹{trip.budgetMin.toLocaleString()} - ₹
                        {trip.budgetMax.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span
                        className={`font-medium ${activeTab === 'history'
                          ? 'text-muted-foreground'
                          : 'text-primary'
                          }`}
                      >
                        {getDaysUntil(trip.startDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {trip.travelMood.slice(0, 3).map((mood) => (
                      <span
                        key={mood}
                        className={`px-2 py-1 rounded-lg text-xs font-medium ${getMoodColor(
                          mood
                        )}`}
                      >
                        {mood.charAt(0).toUpperCase() + mood.slice(1)}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${trip.status === 'saved'
                        ? 'bg-forest-light text-forest'
                        : trip.status === 'planning'
                          ? 'bg-sky/20 text-sky'
                          : 'bg-muted text-muted-foreground'
                        }`}
                    >
                      {trip.status === 'saved' ? t('dash.saved') : trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                    </span>
                    <span className="text-sm text-primary font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                      {t('dash.viewDetails')}
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
