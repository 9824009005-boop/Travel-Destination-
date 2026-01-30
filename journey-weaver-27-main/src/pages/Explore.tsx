import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import {
    Compass,
    MapPin,
    CloudRain,
    Wallet,
    Sparkles,
    Search,
    ArrowRight,
    Mountain,
    Umbrella,
    Palmtree,
    Tent,
    Sun,
    Snowflake,
    Flower2,
    Leaf,
    BedDouble,
    Landmark,
    Utensils,
    UtensilsCrossed,
    Coffee,
    Car,
    Bike,
    CloudSun,
    CarTaxiFront,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from '@/contexts/LanguageContext';
import { getExploreData, CategoryType, INDIAN_STATES } from '@/lib/exploreData';

const Explore: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [searchSearchParams] = useSearchParams();
    const [searchTerm, setSearchTerm] = useState(searchSearchParams.get('search') || '');
    const [categoryFilter, setCategoryFilter] = useState(searchSearchParams.get('category') || '');
    const [activeTab, setActiveTab] = useState(searchSearchParams.get('tab') || 'hotels');
    const [rentalType, setRentalType] = useState<'cars' | 'bikes'>('cars');
    const [selectedState, setSelectedState] = useState('Karnataka');
    const { user } = useAuth();
    const [selectedItem, setSelectedItem] = useState<any | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleSavePlace = async () => {
        if (!user || !selectedItem) {
            toast.error("You must be logged in to save places.");
            return;
        }

        setIsSaving(true);
        try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                savedPlaces: arrayUnion({
                    id: selectedItem.id || Date.now().toString(),
                    name: selectedItem.name,
                    description: selectedItem.description,
                    image: selectedItem.image,
                    rating: selectedItem.rating || null,
                    address: selectedItem.address || selectedState,
                    savedAt: new Date().toISOString()
                })
            });
            toast.success("Place saved to your profile!");
            setSelectedItem(null); // Close modal
        } catch (error) {
            console.error("Error saving place:", error);
            toast.error("Failed to save place.");
        } finally {
            setIsSaving(false);
        }
    };

    // Effect to update search term and category if URL changes
    useEffect(() => {
        const query = searchSearchParams.get('search');
        const category = searchSearchParams.get('category');
        const tab = searchSearchParams.get('tab');
        const state = searchSearchParams.get('state');

        if (query !== null) setSearchTerm(query);
        if (category !== null) setCategoryFilter(category);
        if (tab !== null) setActiveTab(tab);
        if (state !== null) setSelectedState(state);
    }, [searchSearchParams]);

    // Map active tab to CategoryType
    const getCategoryFromTab = (tab: string): CategoryType => {
        const map: Record<string, CategoryType> = {
            'hotels': 'Hotels',
            'famous places': 'Famous Places',
            'restaurants': 'Restaurants',
            'weather': 'Weather',
            'travels': 'Travels/Rentals',
            'local rides': 'Local Rides'
        };
        return map[tab] || 'Hotels';
    };

    // Search State
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    // Debounced Search Effect
    useEffect(() => {
        const fetchResults = async () => {
            setIsSearching(true);
            try {
                // Construct query based on context if user hasn't typed anything
                let queryBase = activeTab;
                if (activeTab === 'famous places') queryBase = 'Tourist attractions';
                else if (activeTab === 'local rides') queryBase = 'Taxi service';
                else if (activeTab === 'travels') queryBase = 'Car rental agency';

                const query = searchTerm || `${queryBase} in ${selectedState || 'India'}`;

                // Pass the active tab as 'type' to the backend to select the right engine/logic
                const response = await fetch(`http://localhost:3001/api/search-places?q=${encodeURIComponent(query)}&type=${activeTab}`);
                const data = await response.json();

                if (data.success) {
                    setSearchResults(data.results);
                }
            } catch (error) {
                console.error("Search failed:", error);
            } finally {
                setIsSearching(false);
            }
        };

        const timeoutId = setTimeout(fetchResults, 1000); // 1s debounce to save API calls
        return () => clearTimeout(timeoutId);
    }, [searchTerm, selectedState, activeTab]);

    // Use searchResults relative to the view
    const dynamicResults = searchResults;

    // Dynamic Collections Configuration
    const collectionConfigs = [
        {
            id: 'monsoon',
            title: t('col.monsoon.title'),
            description: t('col.monsoon.desc'),
            icon: CloudRain,
            color: 'bg-blue-100 text-blue-600',
            query: 'best monsoon travel destinations in India'
        },
        {
            id: 'summer',
            title: t('col.summer.title'),
            description: t('col.summer.desc'),
            icon: Sun,
            color: 'bg-amber-100 text-amber-600',
            query: 'best summer vacation places in India'
        },
        {
            id: 'winter',
            title: t('col.winter.title'),
            description: t('col.winter.desc'),
            icon: Snowflake,
            color: 'bg-cyan-100 text-cyan-600',
            query: 'best winter destinations in India'
        },
        {
            id: 'budget',
            title: t('col.budget.title'),
            description: t('col.budget.desc'),
            icon: Wallet,
            color: 'bg-green-100 text-green-600',
            query: 'budget friendly tourist places in India'
        },
        {
            id: 'gems',
            title: t('col.gems.title'),
            description: t('col.gems.desc'),
            icon: Sparkles,
            color: 'bg-purple-100 text-purple-600',
            query: 'hidden gems tourist places in India'
        },
        {
            id: 'spring',
            title: t('col.spring.title'),
            description: t('col.spring.desc'),
            icon: Flower2,
            color: 'bg-pink-100 text-pink-600',
            query: 'best places to visit in spring in India'
        },
        {
            id: 'autumn',
            title: t('col.autumn.title'),
            description: t('col.autumn.desc'),
            icon: Leaf,
            color: 'bg-orange-100 text-orange-600',
            query: 'best places to visit in autumn in India'
        },
        // Hotels & Stays
        {
            id: 'luxury_hotels',
            title: "Luxury Stays 💎",
            description: t('col.luxury.desc'),
            icon: BedDouble,
            color: 'bg-indigo-100 text-indigo-600',
            query: `Best hotels in ${selectedState}`
        },
        {
            id: 'resorts',
            title: "Nature Resorts 🌴",
            description: t('col.resorts.desc'),
            icon: Palmtree,
            color: 'bg-teal-100 text-teal-600',
            query: `Resorts in ${selectedState}`
        },
        // Famous Places
        {
            id: 'historical',
            title: t('col.historical.title'),
            description: t('col.historical.desc'),
            icon: Landmark,
            color: 'bg-amber-100 text-amber-700',
            query: `Historical places in ${selectedState}`
        },
        {
            id: 'spiritual',
            title: t('col.spiritual.title'),
            description: t('col.spiritual.desc'),
            icon: Flower2,
            color: 'bg-orange-100 text-orange-600',
            query: `Spiritual places in ${selectedState}`
        },
        // Restaurants
        {
            id: 'fine_dining',
            title: t('col.dining.title'),
            description: t('col.dining.desc'),
            icon: Utensils,
            color: 'bg-rose-100 text-rose-600',
            query: `Fine dining restaurants in ${selectedState}`
        },
        {
            id: 'street_food',
            title: t('col.street.title'),
            description: t('col.street.desc'),
            icon: UtensilsCrossed,
            color: 'bg-yellow-100 text-yellow-600',
            query: `Famous street food spots in ${selectedState}`
        },
        {
            id: 'cafes',
            title: t('col.cafes.title'),
            description: t('col.cafes.desc'),
            icon: Coffee,
            color: 'bg-brown-100 text-brown-600',
            query: `Best cafes in ${selectedState}`
        }
    ];

    const categories = [
        { name: t('cat.mountains'), icon: Mountain },
        { name: t('cat.beaches'), icon: Palmtree },
        { name: 'Camping', icon: Tent },
        { name: t('cat.historical'), icon: Compass },
        { name: t('mood.relaxation'), icon: Umbrella },
    ];

    // State to store dynamic items for each collection
    const [collectionItems, setCollectionItems] = useState<Record<string, any[]>>({});
    const [loadingCollections, setLoadingCollections] = useState<Record<string, boolean>>({});

    // Fetch data for collections based on active view
    useEffect(() => {
        const fetchCollectionData = async (config: typeof collectionConfigs[0]) => {
            if (loadingCollections[config.id] || (collectionItems[config.id] && collectionItems[config.id].length > 0)) return;

            setLoadingCollections(prev => ({ ...prev, [config.id]: true }));
            try {
                // Determine 'type' for fallback images
                let type = 'general';
                if (['luxury_hotels', 'resorts'].includes(config.id)) type = 'hotels';
                else if (['fine_dining', 'street_food', 'cafes'].includes(config.id)) type = 'restaurants';
                else if (['historical', 'spiritual', 'gems'].includes(config.id)) type = 'famous places';

                const response = await fetch(`http://localhost:3001/api/search-places?q=${encodeURIComponent(config.query)}&type=${type}`);
                const data = await response.json();
                if (data.success) {
                    setCollectionItems(prev => ({ ...prev, [config.id]: data.results.slice(0, 3) }));
                }
            } catch (error) {
                console.error(`Failed to fetch for ${config.id}`, error);
            } finally {
                setLoadingCollections(prev => ({ ...prev, [config.id]: false }));
            }
        };

        // Identify which collections are relevant to the current view
        const relevantIds: string[] = [];
        if (activeTab === 'hotels') relevantIds.push('luxury_hotels', 'resorts');
        else if (activeTab === 'famous places') relevantIds.push('historical', 'spiritual', 'gems');
        else if (activeTab === 'restaurants') relevantIds.push('fine_dining', 'street_food', 'cafes');
        else if (activeTab === 'weather') relevantIds.push('monsoon', 'summer', 'winter', 'spring', 'autumn');

        // Trigger fetches
        relevantIds.forEach(id => {
            const config = collectionConfigs.find(c => c.id === id);
            if (config) {
                // We re-fetch if the state has changed (implicit in the fact that config.query changes with state)
                // To force re-fetch on state change, we check if the existing items match the current state? 
                // Easier: Just reset collectionItems when state changes? 
                // For now, we'll just fetch. The dependency array includes selectedState.
                fetchCollectionData(config);
            }
        });

    }, [activeTab, selectedState]);

    // Reset collections when state changes so they are re-fetched
    useEffect(() => {
        setCollectionItems({});
    }, [selectedState]);

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="pt-24 pb-12">
                <div className="container mx-auto px-4">

                    {/* Header search */}
                    <div className="mb-12 text-center max-w-2xl mx-auto">
                        <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
                            {t('explore.title')}
                        </h1>
                        <p className="text-muted-foreground mb-8 text-lg">
                            {t('explore.subtitle')}
                        </p>

                        <div className="relative max-w-xl mx-auto">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <Search className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <input
                                type="text"
                                placeholder={t('explore.searchPlaceholder')}
                                className="w-full pl-11 pr-4 py-4 rounded-full bg-card border border-border/50 shadow-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {isSearching && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                    <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Categories */}
                    <div className="mb-16">
                        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar justify-start md:justify-center">
                            {categories.map((cat) => (
                                <div
                                    key={cat.name}
                                    className="flex flex-col items-center gap-2 min-w-[80px]"
                                >
                                    <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                                        <cat.icon className="w-6 h-6 text-muted-foreground" />
                                    </div>
                                    <span className="text-xs font-medium text-muted-foreground">{cat.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* New Tabbed Interface */}
                    <div className="mb-8">
                        <div className="flex flex-wrap gap-4 justify-center">
                            {[
                                { id: 'hotels', label: 'Hotels', icon: BedDouble },
                                { id: 'famous places', label: 'Famous Places', icon: Landmark },
                                { id: 'restaurants', label: 'Restaurants', icon: Utensils },
                                { id: 'weather', label: 'Weather', icon: CloudSun },
                                { id: 'travels', label: 'Travels/Rentals', icon: Car },
                                { id: 'local rides', label: 'Local Rides', icon: CarTaxiFront },
                            ].map((tab) => (
                                <Button
                                    key={tab.id}
                                    variant={activeTab === tab.id ? "default" : "outline"}
                                    className={`rounded-full px-6 py-2 h-auto text-base ${activeTab === tab.id
                                        ? 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200'
                                        : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-600'
                                        }`}
                                    onClick={() => setActiveTab(tab.id)}
                                >
                                    <tab.icon className="w-4 h-4 mr-2" />
                                    {tab.label}
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="space-y-16">
                        {/* Dynamic Results Section for ALL tabs */}
                        {isSearching && (
                            <div className="text-center py-12">
                                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
                                <p className="text-muted-foreground">Finding the best {activeTab} for you...</p>
                            </div>
                        )}

                        {!isSearching && (activeTab === 'travels' ? (
                            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-fade-in">
                                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-8 text-center md:text-left">
                                    {t('explore.ride.title')}
                                </h2>

                                <div className="grid md:grid-cols-2 gap-12">
                                    <div className="space-y-4">
                                        <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('explore.ride.interest')}</label>
                                        <div className="flex gap-4">
                                            <div
                                                className={`flex-1 p-4 rounded-2xl border-2 cursor-pointer transition-all ${rentalType === 'cars' ? 'border-primary bg-primary/5' : 'border-dashed border-gray-200 hover:border-gray-300'}`}
                                                onClick={() => setRentalType('cars')}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${rentalType === 'cars' ? 'bg-primary text-primary-foreground' : 'bg-gray-100 text-gray-500'}`}>
                                                        <Car className="w-5 h-5" />
                                                    </div>
                                                    <span className={`font-semibold ${rentalType === 'cars' ? 'text-primary' : 'text-gray-600'}`}>{t('explore.ride.cars')}</span>
                                                </div>
                                            </div>
                                            <div
                                                className={`flex-1 p-4 rounded-2xl border-2 cursor-pointer transition-all ${rentalType === 'bikes' ? 'border-primary bg-primary/5' : 'border-dashed border-gray-200 hover:border-gray-300'}`}
                                                onClick={() => setRentalType('bikes')}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${rentalType === 'bikes' ? 'bg-primary text-primary-foreground' : 'bg-gray-100 text-gray-500'}`}>
                                                        <Bike className="w-5 h-5" />
                                                    </div>
                                                    <span className={`font-semibold ${rentalType === 'bikes' ? 'text-primary' : 'text-gray-600'}`}>{t('explore.ride.bikes')}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('explore.ride.location')}</label>
                                        <div className="relative">
                                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <select
                                                className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-200 bg-gray-50/50 appearance-none outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer text-gray-900"
                                                value={selectedState}
                                                onChange={(e) => setSelectedState(e.target.value)}
                                            >
                                                <option value="" disabled className="text-gray-500">{t('explore.selectState')}</option>
                                                {INDIAN_STATES.map((state) => (
                                                    <option key={state} value={state} className="text-gray-900">{state}</option>
                                                ))}
                                            </select>
                                            <ArrowRight className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary bg-primary/10 rounded-full p-0.5" />
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-8 flex justify-end">
                                    <Button
                                        size="lg"
                                        className="rounded-full px-8"
                                        onClick={() => setSearchTerm(`${rentalType} rental in ${selectedState}`)}
                                        disabled={!selectedState}
                                    >
                                        {t('explore.ride.search')} {rentalType === 'cars' ? t('explore.ride.cars') : t('explore.ride.bikes')} <ArrowRight className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>

                                {/* SerpAPI Results for Travels if any */}
                                {searchResults.length > 0 && (
                                    <div className="mt-12 grid md:grid-cols-3 gap-6">
                                        {searchResults.map((item) => (
                                            <div key={item.id} className="group relative h-64 rounded-3xl overflow-hidden cursor-pointer shadow-md hover:shadow-xl transition-all">
                                                <img src={item.image} alt={item.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                                                <div className="absolute bottom-0 left-0 p-6">
                                                    <h3 className="text-xl font-bold text-white leading-tight mb-1">{item.name}</h3>
                                                    <p className="text-white/80 text-sm line-clamp-2">{item.description}</p>
                                                    {item.rating && <div className="flex items-center gap-1 mt-2 text-yellow-400 text-sm">★ {item.rating} ({item.reviews})</div>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : activeTab === 'local rides' ? (
                            <div className="space-y-12">
                                <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-fade-in">
                                    <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-8 text-center md:text-left">
                                        {t('explore.ride.bookOla')}
                                    </h2>

                                    <div className="grid md:grid-cols-2 gap-8">
                                        <div
                                            className="bg-gray-50 p-8 rounded-3xl border-2 border-dashed border-gray-200 hover:border-black hover:bg-gray-100 cursor-pointer transition-all group flex flex-col items-center justify-center text-center space-y-4"
                                            onClick={() => window.open('https://book.olacabs.com/', '_blank')}
                                        >
                                            <div className="w-20 h-20 bg-black rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                <span className="text-white font-bold text-2xl tracking-tighter">OLA</span>
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-xl">{t('explore.ride.bookOla')}</h3>
                                                <p className="text-muted-foreground text-sm">{t('explore.ride.olaDesc')}</p>
                                            </div>
                                        </div>

                                        <div
                                            className="bg-yellow-50 p-8 rounded-3xl border-2 border-dashed border-yellow-200 hover:border-yellow-400 hover:bg-yellow-100 cursor-pointer transition-all group flex flex-col items-center justify-center text-center space-y-4"
                                            onClick={() => window.open('https://www.rapido.bike/Home', '_blank')}
                                        >
                                            <div className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                <span className="text-black font-bold text-2xl tracking-tighter">Rapido</span>
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-xl">{t('explore.ride.bookRapido')}</h3>
                                                <p className="text-yellow-700 text-sm">{t('explore.ride.rapidoDesc')}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* SerpAPI Results for Taxi Services */}
                                {searchResults.length > 0 && (
                                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-fade-in">
                                        <h3 className="font-display text-xl font-bold mb-6">Local Taxi Services in {selectedState}</h3>
                                        <div className="grid md:grid-cols-3 gap-6">
                                            {searchResults.map((item) => (
                                                <div key={item.id} className="bg-gray-50 rounded-2xl p-4 hover:bg-gray-100 transition-colors">
                                                    <h4 className="font-bold text-lg mb-1">{item.name}</h4>
                                                    <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                                                    {item.rating && <div className="text-sm text-yellow-600 font-medium">★ {item.rating} ({item.reviews})</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : activeTab === 'weather' ? (
                            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-fade-in">
                                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-8 text-center md:text-left">
                                    {t('explore.weather.title')}
                                </h2>

                                {/* Dynamic Weather Results */}
                                {searchResults.length > 0 && (
                                    <div className="mb-12">
                                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                            {searchResults.map((item) => (
                                                <div key={item.id} className="bg-blue-50/50 border border-blue-100 rounded-3xl p-6 flex flex-col justify-between hover:shadow-lg transition-all">
                                                    <div>
                                                        <h3 className="text-xl font-bold text-blue-900 mb-2">{item.name}</h3>
                                                        <p className="text-blue-700 text-lg font-medium">{item.description}</p>
                                                        {item.extra && (
                                                            <div className="mt-4 text-sm text-blue-600 space-y-1">
                                                                {item.extra.precipitation && <p>Precipitation: {item.extra.precipitation}</p>}
                                                                {item.extra.humidity && <p>Humidity: {item.extra.humidity}</p>}
                                                                {item.extra.wind && <p>Wind: {item.extra.wind}</p>}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="mt-4 pt-4 border-t border-blue-100 flex items-center gap-2 text-blue-500 text-sm">
                                                        <CloudSun className="w-4 h-4" />
                                                        <span>Live Forecast</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Weather collections reused here */}
                                <div className="grid md:grid-cols-3 gap-6">
                                    {collectionConfigs.filter(c => ['monsoon', 'summer', 'winter', 'spring', 'autumn'].includes(c.id)).map(collection => (
                                        <div key={collection.id} className="group relative h-48 rounded-3xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all" onClick={() => setSearchTerm(`best places to visit in ${collection.title.split(' ')[0]} india`)}>
                                            <div className={`absolute inset-0 ${collection.color} opacity-20 group-hover:opacity-30 transition-opacity`} />
                                            <div className="absolute inset-0 p-6 flex flex-col justify-end">
                                                <div className="w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm flex items-center justify-center mb-3 text-primary">
                                                    <collection.icon className="w-5 h-5" />
                                                </div>
                                                <h3 className="font-bold text-lg text-foreground">{collection.title}</h3>
                                                <p className="text-xs text-muted-foreground">{collection.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            // Default view (Hotels, Famous Places, Restaurants)
                            (() => {
                                const currentCategory = getCategoryFromTab(activeTab);

                                // Create a dynamic collection if we have results
                                const dynamicCollection = {
                                    id: 'search-results',
                                    title: searchResults.length > 0 ? (searchTerm || `${activeTab} in ${selectedState}`) : 'No Results',
                                    description: `Curated ${currentCategory} just for you`,
                                    icon: Search,
                                    color: 'bg-primary/10 text-primary',
                                    items: searchResults // Use fetched results
                                };

                                // Get static collections for fallback or mixing
                                const filteredStatic = collectionConfigs.filter(collection => {
                                    if (activeTab === 'hotels') return ['luxury_hotels', 'resorts'].includes(collection.id);
                                    if (activeTab === 'famous places') return ['historical', 'spiritual', 'gems'].includes(collection.id);
                                    if (activeTab === 'restaurants') return ['fine_dining', 'street_food', 'cafes'].includes(collection.id);
                                    return true;
                                }).map(config => ({
                                    ...config,
                                    items: collectionItems[config.id] || []
                                }));

                                // If we have search results, prioritize them at top. 
                                // But if user hasn't explicitly searched (just tab switch), we might want to show static structure + dynamic.
                                // Simplification: Always show dynamic collection first if it has items.
                                const displayCollections = dynamicCollection.items.length > 0
                                    ? [dynamicCollection, ...filteredStatic]
                                    : filteredStatic;

                                return (
                                    <div className="space-y-12">
                                        {displayCollections.map((collection) => {
                                            // Skip if no items and not loading
                                            if (!collection.items?.length && !loadingCollections[collection.id]) return null;

                                            return (
                                                <section key={collection.id} className="animate-fade-in-up">
                                                    <div className="flex items-end justify-between mb-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-12 h-12 rounded-2xl ${collection.color} flex items-center justify-center`}>
                                                                <collection.icon className="w-6 h-6" />
                                                            </div>
                                                            <div>
                                                                <h2 className="font-display text-2xl font-bold capitalize">{collection.title}</h2>
                                                                <p className="text-muted-foreground text-sm">{collection.description}</p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="grid md:grid-cols-3 gap-6">
                                                        {loadingCollections[collection.id] ? (
                                                            // Skeleton Loading
                                                            [1, 2, 3].map(i => (
                                                                <div key={i} className="h-64 rounded-3xl bg-gray-100 animate-pulse border border-gray-200" />
                                                            ))
                                                        ) : (
                                                            collection.items.map((item: any, idx: number) => (
                                                                <div
                                                                    key={item.id}
                                                                    className="group relative h-64 rounded-3xl overflow-hidden cursor-pointer shadow-md hover:shadow-xl transition-all duration-500"
                                                                    onClick={() => setSelectedItem(item)}
                                                                    style={{ animationDelay: `${idx * 0.1}s` }}
                                                                >
                                                                    <img
                                                                        src={item.image}
                                                                        alt={item.name}
                                                                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                                    />
                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                                                    <div className="absolute bottom-0 left-0 p-6 w-full transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                                                        <div className="flex justify-between items-end">
                                                                            <div>
                                                                                <h3 className="text-xl font-bold text-white mb-1">{item.name}</h3>
                                                                                <p className="text-white/80 text-sm line-clamp-1">{item.description}</p>
                                                                                {item.rating && <p className="text-yellow-400 text-xs mt-1">★ {item.rating} ({item.reviews})</p>}
                                                                            </div>
                                                                            <div className="bg-white/20 backdrop-blur-md p-2 rounded-full">
                                                                                <ArrowRight className="w-4 h-4 text-white" />
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </section>
                                            )
                                        })}

                                        {displayCollections.length === 0 && !isSearching && (
                                            <div className="text-center py-20">
                                                <div className="bg-gray-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                                                    <Search className="w-8 h-8 text-gray-400" />
                                                </div>
                                                <h3 className="text-xl font-bold text-gray-900 mb-2">No results found</h3>
                                                <p className="text-gray-500">Try adjusting your search or filters</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })()
                        ))}

                        <div className="mt-16 p-8 rounded-3xl hero-gradient text-center">
                            <h2 className="text-2xl font-bold text-primary-foreground mb-4">{t('explore.cantFind')}</h2>
                            <Button variant="glass" size="lg" onClick={() => navigate('/plan')} className="bg-white/20 border-white/40 text-white hover:bg-white/30">
                                {searchTerm ? `Create a Custom Plan for ${searchTerm} with AI` : "Create a Custom Plan with AI"}
                            </Button>
                        </div>

                    </div>
                </div>
            </div>
            {/* Detail Modal */}
            <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden rounded-3xl">
                    <div className="relative h-64">
                        <img
                            src={selectedItem?.image}
                            alt={selectedItem?.name}
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-6 left-6 text-white">
                            <h2 className="text-3xl font-display font-bold">{selectedItem?.name}</h2>
                            {selectedItem?.rating && (
                                <div className="flex items-center gap-1 mt-2 text-yellow-400 font-medium">
                                    ★ {selectedItem.rating}
                                    <span className="text-white/80 text-sm font-normal">({selectedItem.reviews})</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="p-8 space-y-6">
                        <div>
                            <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">About</h4>
                            <p className="text-foreground leading-relaxed">
                                {selectedItem?.description}
                            </p>
                        </div>

                        {selectedItem?.address && (
                            <div className="flex items-start gap-3 text-muted-foreground">
                                <MapPin className="w-5 h-5 shrink-0 mt-0.5" />
                                <span>{selectedItem.address}</span>
                            </div>
                        )}

                        <div className="flex gap-4 pt-4">
                            <Button
                                className="flex-1 rounded-full text-lg h-12"
                                size="lg"
                                onClick={handleSavePlace}
                                disabled={isSaving}
                            >
                                {isSaving ? "Saving..." : "Save to Profile"}
                            </Button>
                            <Button
                                variant="outline"
                                className="rounded-full w-12 h-12 p-0"
                                onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(selectedItem?.name + ' ' + selectedState)}`, '_blank')}
                            >
                                <Search className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

        </div>
    );
};

export default Explore;
