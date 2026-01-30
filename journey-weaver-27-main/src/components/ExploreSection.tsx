import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BedDouble,
    Landmark,
    Utensils,
    CloudSun,
    Search,
    MapPin,
    ArrowRight,
    Star,
    ChevronRight,
    Car,
    CarTaxiFront
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATEGORIES, INDIAN_STATES, getExploreData, CategoryType, ExploreItem } from '@/lib/exploreData';

import { useLanguage } from '@/contexts/LanguageContext';
const ExploreSection: React.FC = () => {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [activeCategory, setActiveCategory] = useState<CategoryType | null>(null);
    const [selectedType, setSelectedType] = useState<string>('');
    const [selectedState, setSelectedState] = useState<string>('');
    const [results, setResults] = useState<ExploreItem[] | null>(null);
    const [isSearching, setIsSearching] = useState(false);

    const categories = [
        { id: 'Hotels', key: 'explore.cat.hotels', icon: BedDouble, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-200' },
        { id: 'Famous Places', key: 'explore.cat.famousPlaces', icon: Landmark, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
        { id: 'Restaurants', key: 'explore.cat.restaurants', icon: Utensils, color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-200' },
        { id: 'Weather', key: 'explore.cat.weather', icon: CloudSun, color: 'text-yellow-500', bg: 'bg-yellow-50', border: 'border-yellow-200' },
        { id: 'Travels/Rentals', key: 'explore.cat.travels', icon: Car, color: 'text-purple-500', bg: 'bg-purple-50', border: 'border-purple-200' },
        { id: 'Local Rides', key: 'explore.cat.localRides', icon: CarTaxiFront, color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-200' },
    ] as const;

    const handleCategoryClick = (category: CategoryType) => {
        if (activeCategory === category) {
            // Toggle off if clicking same category
            setActiveCategory(null);
            setResults(null);
        } else {
            setActiveCategory(category);
            setSelectedType('');
            setResults(null);
        }
    };

    const handleSearch = () => {
        if (!activeCategory || !selectedType) return;

        // Handle specific external redirect categories
        if (activeCategory === 'Local Rides') {
            if (selectedType === 'Ola') window.open('https://book.olacabs.com/', '_blank');
            if (selectedType === 'Rapido') window.open('https://www.rapido.bike/', '_blank');
            return;
        }

        // For all other categories, navigate to the Explore page with parameters
        if (!selectedState) return;

        const tabMap: Record<string, string> = {
            'Hotels': 'hotels',
            'Famous Places': 'famous places',
            'Restaurants': 'restaurants',
            'Weather': 'weather',
            'Travels/Rentals': 'travels'
        };
        const tab = tabMap[activeCategory] || 'hotels';

        // Navigate with search param to filter results on Explore page
        navigate(`/explore?category=${activeCategory}&state=${selectedState}&tab=${tab}&search=${selectedType}`);
    };

    return (
        <div className="w-full">
            {/* Category Pills */}
            <div className="flex flex-wrap gap-4 mb-8">
                {categories.map((cat) => (
                    <button
                        key={cat.id}
                        onClick={() => handleCategoryClick(cat.id as CategoryType)}
                        className={`
              flex items-center gap-3 px-8 py-4 rounded-full text-base font-bold transition-all duration-300 border shadow-sm hover:shadow-md
              ${activeCategory === cat.id
                                ? `${cat.bg} ${cat.border} ${cat.color} border-2 font-extrabold scale-105 ring-2 ring-offset-2 ring-primary/20`
                                : 'bg-white/80 backdrop-blur-sm hover:bg-white border-white/50 hover:border-gray-200 text-gray-700 hover:text-gray-900 hover:-translate-y-0.5'}
            `}
                    >
                        <cat.icon className={`w-6 h-6 ${activeCategory === cat.id ? 'fill-current' : ''}`} />
                        {t(cat.key)}
                    </button>
                ))}
            </div>

            {/* Expanded Search Card */}
            {activeCategory && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="glass-card p-6 rounded-3xl border border-white/40 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-32 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                        <div className="relative z-10">
                            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                                {t('explore.findPerfect')} <span className="text-primary">{activeCategory ? t(categories.find(c => c.id === activeCategory)?.key || '') : ''}</span> {t('explore.forYou')}
                            </h3>

                            <div className="flex flex-col md:flex-row gap-4 items-end">
                                {/* Type Selection */}
                                <div className="flex-1 w-full space-y-2">
                                    <label className="text-xs font-medium text-muted-foreground ml-1">{t('explore.selectInterest')}</label>
                                    <div className="relative">
                                        <select
                                            className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/60 focus:bg-white focus:border-primary/20 focus:ring-2 focus:ring-primary/10 transition-all outline-none appearance-none cursor-pointer text-gray-900"
                                            value={selectedType}
                                            onChange={(e) => setSelectedType(e.target.value)}
                                        >
                                            <option value="" disabled className="text-gray-500">{t('explore.chooseType')}</option>
                                            {CATEGORIES[activeCategory].map(type => (
                                                <option key={type} value={type} className="text-gray-900">{type}</option>
                                            ))}
                                        </select>

                                        {/* Action Button - Integrated for Local Rides */}
                                        {activeCategory === 'Local Rides' && (
                                            <Button
                                                onClick={handleSearch}
                                                disabled={!selectedType}
                                                className="absolute right-1 top-1 h-[40px] w-[40px] rounded-lg shrink-0"
                                                size="icon"
                                            >
                                                <ArrowRight className="w-5 h-5" />
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* State Selection - Hide for Local Rides */}
                                {activeCategory !== 'Local Rides' && (
                                    <div className="flex-1 w-full space-y-2">
                                        <label className="text-xs font-medium text-muted-foreground ml-1">{t('explore.selectLocation')}</label>
                                        <div className="relative">
                                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                            <select
                                                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/50 border border-white/60 focus:bg-white focus:border-primary/20 focus:ring-2 focus:ring-primary/10 transition-all outline-none appearance-none cursor-pointer text-gray-900"
                                                value={selectedState}
                                                onChange={(e) => setSelectedState(e.target.value)}
                                            >
                                                <option value="" disabled className="text-gray-500">{t('explore.selectState')}</option>
                                                {INDIAN_STATES.map(state => (
                                                    <option key={state} value={state} className="text-gray-900">{state}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {/* Action Button - Regular Position for other categories */}
                                {activeCategory !== 'Local Rides' && (
                                    <Button
                                        onClick={handleSearch}
                                        disabled={!selectedType || !selectedState}
                                        className="h-[46px] w-[46px] rounded-xl shrink-0"
                                        size="icon"
                                    >
                                        <ArrowRight className="w-5 h-5" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExploreSection;
