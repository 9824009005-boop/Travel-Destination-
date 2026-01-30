import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Plane,
  Calendar,
  MapPin,
  ArrowRight,
  Star,
  Sparkles,
  Search,
  Hotel,
  Landmark,
  Utensils,
  CloudSun,
  Car,
  Bike,
  Menu,
  X,
  Languages,
  DollarSign,
  Wind,
  Mountain
} from 'lucide-react';

// Import for User Home logic
import Navbar from '@/components/Navbar';
import { Input } from '@/components/ui/input';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Helper types for User Home
interface Trip {
  id: string;
  destination: string;
  source: string;
  startDate: string;
  endDate: string;
  budgetMin: number;
  budgetMax: number;
  status: string;
  travelMood: string[];
}



// Translation Keys Mapping
const CATEGORY_KEYS: Record<string, string> = {
  'Hotels': 'explore.cat.hotels',
  'Famous Places': 'explore.cat.famousPlaces',
  'Restaurants': 'explore.cat.restaurants',
  'Weather': 'explore.cat.weather',
  'Travels/Rentals': 'explore.cat.travels',
  'Local Rides': 'explore.cat.localRides'
};

const MOOD_KEYS: Record<string, string> = {
  'Adventure': 'mood.adventure',
  'Exploration': 'mood.exploration',
  'Relaxation': 'mood.relaxation',
  'Luxury': 'mood.luxury',
  'Nature': 'mood.nature',
  'Cultural': 'mood.culture'
};

const SUB_OPTION_KEYS: Record<string, string> = {
  'Luxury': 'opt.luxury',
  'Budget': 'opt.budget',
  'Resort': 'opt.resort',
  'Homestay': 'opt.homestay',
  'Historical': 'opt.historical',
  'Religious': 'opt.religious',
  'Nature': 'opt.nature',
  'Adventure': 'opt.adventure',
  'Street Food': 'opt.street',
  'Fine Dining': 'opt.fineDining',
  'Cafe': 'opt.cafe',
  'Casual': 'opt.casual',
  'Summer': 'opt.summer',
  'Winter': 'opt.winter',
  'Monsoon': 'opt.monsoon',
  'Spring': 'opt.spring',
  'Cars': 'opt.cars',
  'Bikes': 'opt.bikes',
  'Ola': 'opt.ola',
  'Rapido': 'opt.rapido'
};

const Index: React.FC = () => {
  const { user } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  // Landing Page State
  const [isLandingMenuOpen, setIsLandingMenuOpen] = React.useState(false);
  // User Home State
  const [nextTrip, setNextTrip] = useState<Trip | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Explore Dialog State
  const [exploreDialog, setExploreDialog] = useState<{ isOpen: boolean; category: string | null }>({ isOpen: false, category: null });
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedSubOption, setSelectedSubOption] = useState<string>('');

  // Results State
  const [showResults, setShowResults] = useState(false);
  const [searchResults, setSearchResults] = useState<ExploreResult[]>([]);

  const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry"
  ];

  const EXPLORE_CATEGORIES: Record<string, string[]> = {
    'Hotels': ['Luxury', 'Budget', 'Resort', 'Homestay'],
    'Famous Places': ['Historical', 'Religious', 'Nature', 'Adventure'],
    'Restaurants': ['Street Food', 'Fine Dining', 'Cafe', 'Casual'],
    'Weather': ['Summer', 'Winter', 'Monsoon', 'Spring'],
    'Travels/Rentals': ['Cars', 'Bikes'],
    'Local Rides': ['Ola', 'Rapido']
  };

  // Mood Suggestions Data
  const MOOD_SUGGESTIONS: Record<string, { name: string; description: string }[]> = {
    'Adventure': [
      { name: 'Rishikesh, Uttarakhand', description: 'White water rafting and bungee jumping.' },
      { name: 'Manali, Himachal Pradesh', description: 'Paragliding and skiing in Solang Valley.' },
      { name: 'Andaman Islands', description: 'Scuba diving and sea walking.' }
    ],
    'Exploration': [
      { name: 'Hampi, Karnataka', description: 'Explore ancient ruins and boulders.' },
      { name: 'Ellora Caves, Maharashtra', description: 'Ancient rock-cut caves and temples.' },
      { name: 'Meghalaya', description: 'Living root bridges and caves.' }
    ],
    'Relaxation': [
      { name: 'Alleppey, Kerala', description: 'Serene houseboat backwater cruises.' },
      { name: 'Gokarna, Karnataka', description: 'Pristine beaches and laid-back vibe.' },
      { name: 'Pondicherry', description: 'French colonial calmness and cafes.' }
    ],
    'Luxury': [
      { name: 'Udaipur, Rajasthan', description: 'Royal palaces and lake-side luxury.' },
      { name: 'Kumarakom Lake Resort', description: 'High-end backwater stays.' },
      { name: 'Oberoi Vanyavilas, Ranthambore', description: 'Luxury jungle camping.' }
    ],
    'Nature': [
      { name: 'Coorg, Karnataka', description: 'Coffee plantations and misty hills.' },
      { name: 'Munnar, Kerala', description: 'Tea gardens and rolling green hills.' },
      { name: 'Valley of Flowers, Uttarakhand', description: 'Vibrant alpine flower meadows.' }
    ],
    'Cultural': [
      { name: 'Varanasi, Uttar Pradesh', description: 'Spiritual capital on the banks of Ganges.' },
      { name: 'Jaipur, Rajasthan', description: 'The Pink City rich in history and forts.' },
      { name: 'Madurai, Tamil Nadu', description: 'Temple city with Dravidian architecture.' }
    ]
  };

  interface ExploreResult {
    id: string;
    name: string;
    category: string;
    state: string;
    type: string;
    rating: number;
    image: string;
    location: string;
    price?: string;
    description: string;
  }

  const EXPLORE_RESULTS_DATA: ExploreResult[] = [
    // --- DELHI ---
    // Hotels
    { id: 'dl-h1', name: 'The Leela Palace', category: 'Hotels', state: 'Delhi', type: 'Luxury', rating: 4.9, location: 'Chanakyapuri, New Delhi', price: '₹25,000/night', image: 'https://images.unsplash.com/photo-1590053912648-fb9e2b10a26d?auto=format&fit=crop&q=80', description: 'Experience modern royalty at the capital.' },
    { id: 'dl-h2', name: 'Zostel Delhi', category: 'Hotels', state: 'Delhi', type: 'Budget', rating: 4.3, location: 'Paharganj, New Delhi', price: '₹900/night', image: 'https://images.unsplash.com/photo-1620332372374-f109c5eaa2e4?auto=format&fit=crop&q=80', description: 'Vibrant backpacker hostel near Connaught Place.' },
    { id: 'dl-h3', name: 'Oberoi New Delhi', category: 'Hotels', state: 'Delhi', type: 'Luxury', rating: 4.9, location: 'Dr. Zakir Hussain Marg', price: '₹30,000/night', image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80', description: 'Iconic luxury hotel with views of the Delhi Golf Course.' },
    // Restaurants
    { id: 'dl-r1', name: 'Karim\'s', category: 'Restaurants', state: 'Delhi', type: 'Street Food', rating: 4.6, location: 'Jama Masjid, Old Delhi', price: '₹800 for two', image: 'https://images.unsplash.com/photo-1606471191009-63994c53433b?auto=format&fit=crop&q=80', description: 'Legendary Mughal cuisine, famous for kebabs.' },
    { id: 'dl-r2', name: 'Indian Accent', category: 'Restaurants', state: 'Delhi', type: 'Fine Dining', rating: 4.9, location: 'Lodhi Road, New Delhi', price: '₹5,000 for two', image: 'https://images.unsplash.com/photo-1550966871-3ed3c47e2ce2?auto=format&fit=crop&q=80', description: 'Innovative Indian cuisine by Chef Manish Mehrotra.' },
    { id: 'dl-r3', name: 'Diggin', category: 'Restaurants', state: 'Delhi', type: 'Cafe', rating: 4.5, location: 'Chanakyapuri, New Delhi', price: '₹1,500 for two', image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80', description: 'Beautiful European-style cafe with lush greenery.' },
    // Famous Places
    { id: 'dl-p1', name: 'Red Fort', category: 'Famous Places', state: 'Delhi', type: 'Historical', rating: 4.7, location: 'Old Delhi', image: 'https://images.unsplash.com/photo-1524230507669-5ff97982bb5e?auto=format&fit=crop&q=80', description: 'A historic fort in the city of Delhi.' },
    { id: 'dl-p2', name: 'Qutub Minar', category: 'Famous Places', state: 'Delhi', type: 'Historical', rating: 4.8, location: 'Mehrauli', image: 'https://images.unsplash.com/photo-1545231499-5eaad5b41249?auto=format&fit=crop&q=80', description: 'Soaring 73-meter victory tower.' },
    { id: 'dl-p3', name: 'Lotus Temple', category: 'Famous Places', state: 'Delhi', type: 'Religious', rating: 4.6, location: 'Kalkaji', image: 'https://images.unsplash.com/photo-1594199964522-82dc9925622a?auto=format&fit=crop&q=80', description: 'Baháʼí House of Worship known for its flowerlike shape.' },
    // Weather
    { id: 'dl-w1', name: 'Winter Mornings', category: 'Weather', state: 'Delhi', type: 'Winter', rating: 4.5, location: 'New Delhi', description: 'Experience mystical foggy mornings and pleasant sun. Best for picnics.', image: 'https://images.unsplash.com/photo-1517330357046-3ab5a5dd42a1?auto=format&fit=crop&q=80' },
    { id: 'dl-w2', name: 'Monsoon at Lodhi Garden', category: 'Weather', state: 'Delhi', type: 'Monsoon', rating: 4.7, location: 'Lodhi Road', description: 'Lush greenery comes alive with rain. Perfect for walks.', image: 'https://images.unsplash.com/photo-1515238152791-8216bfdf89a7?auto=format&fit=crop&q=80' },
    // Travels
    { id: 'dl-t1', name: 'Zoomcar Delhi', category: 'Travels/Rentals', state: 'Delhi', type: 'Cars', rating: 4.2, location: 'Multiple Locations', price: 'Starts ₹300/hr', image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80', description: 'Self-drive car rentals.' },

    // --- MAHARASHTRA ---
    // Hotels
    { id: 'mh-h1', name: 'Taj Mahal Palace', category: 'Hotels', state: 'Maharashtra', type: 'Luxury', rating: 4.9, location: 'Colaba, Mumbai', price: '₹22,000/night', image: 'https://images.unsplash.com/photo-1577717903315-1691ae25ab3f?auto=format&fit=crop&q=80', description: 'Heritage hotel facing the Gateway of India.' },
    { id: 'mh-h2', name: 'The Machan', category: 'Hotels', state: 'Maharashtra', type: 'Resort', rating: 4.7, location: 'Lonavala', price: '₹15,000/night', image: 'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&q=80', description: 'Eco-resort with unique treehouses.' },
    // Famous Places
    { id: 'mh-p1', name: 'Gateway of India', category: 'Famous Places', state: 'Maharashtra', type: 'Historical', rating: 4.8, location: 'Mumbai', image: 'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?auto=format&fit=crop&q=80', description: 'Arch monument built in the 20th century.' },
    { id: 'mh-p2', name: 'Ellora Caves', category: 'Famous Places', state: 'Maharashtra', type: 'Historical', rating: 4.8, location: 'Aurangabad', image: 'https://images.unsplash.com/photo-1598501421272-bce7e01b3472?auto=format&fit=crop&q=80', description: 'UNESCO World Heritage site featuring Buddhist, Hindu and Jain monuments.' },
    // Weather
    { id: 'mh-w1', name: 'Monsoon in Lonavala', category: 'Weather', state: 'Maharashtra', type: 'Monsoon', rating: 4.8, location: 'Lonavala', description: 'Misty hills, waterfalls and hot chai.', image: 'https://images.unsplash.com/photo-1536768396043-f66f91fce2d6?auto=format&fit=crop&q=80' },

    // --- GOA ---
    // Hotels
    { id: 'g1', name: 'Taj Exotica', category: 'Hotels', state: 'Goa', type: 'Luxury', rating: 4.9, location: 'Benaulim, Goa', price: '₹28,000/night', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80', description: 'Mediterranean-style resort overlooking the Arabian Sea.' },
    { id: 'g2', name: 'Zostel Goa', category: 'Hotels', state: 'Goa', type: 'Budget', rating: 4.5, location: 'Anjuna, Goa', price: '₹1,200/night', image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80', description: 'Social hostel pulsing with energy.' },
    { id: 'g3', name: 'ITC Grand Goa', category: 'Hotels', state: 'Goa', type: 'Resort', rating: 4.8, location: 'Arossim, Goa', price: '₹22,000/night', image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80', description: 'Village-style luxury resort with direct beach access.' },
    // Restaurants
    { id: 'g4', name: 'Gunpowder', category: 'Restaurants', state: 'Goa', type: 'Casual', rating: 4.6, location: 'Assagao, Goa', price: '₹1,500 for two', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80', description: 'South Indian cuisine in a heritage Portuguese home.' },
    { id: 'g5', name: 'Thalassa', category: 'Restaurants', state: 'Goa', type: 'Fine Dining', rating: 4.7, location: 'Siolim, Goa', price: '₹3,000 for two', image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80', description: 'Greek tavern with stunning sunset views.' },
    { id: 'g6', name: 'Burger Factory', category: 'Restaurants', state: 'Goa', type: 'Casual', rating: 4.5, location: 'Anjuna', price: '₹1,000 for two', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80', description: 'Best gourmet burgers in town.' },
    // Travels
    { id: 'g-t1', name: 'Goa Bike Rentals', category: 'Travels/Rentals', state: 'Goa', type: 'Bikes', rating: 4.6, location: 'Panjim/North Goa', price: '₹400/day', image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80', description: 'Rent scooters and explore Goa at your own pace.' },

    // --- KERALA ---
    // Hotels
    { id: 'k1', name: 'Zuri Kumarakom', category: 'Hotels', state: 'Kerala', type: 'Resort', rating: 4.7, location: 'Kumarakom', price: '₹18,000/night', image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80', description: 'Luxury spa resort on Vembanad Lake.' },
    { id: 'k2', name: 'Munnar Tea Hills', category: 'Hotels', state: 'Kerala', type: 'Homestay', rating: 4.4, location: 'Munnar', price: '₹3,500/night', image: 'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&q=80', description: 'Cozy stay amidst rolling tea plantations.' },
    // Famous Places
    { id: 'k-p1', name: 'Alleppey Backwaters', category: 'Famous Places', state: 'Kerala', type: 'Nature', rating: 4.9, location: 'Alappuzha', image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&q=80', description: 'Cruise the tranquil backwaters in a houseboat.' },
    { id: 'k-p2', name: 'Tea Gardens', category: 'Famous Places', state: 'Kerala', type: 'Nature', rating: 4.8, location: 'Munnar', image: 'https://images.unsplash.com/photo-1596005554384-d293674c91d7?auto=format&fit=crop&q=80', description: 'Endless stretches of lush green tea plantations.' },

    // --- RAJASTHAN ---
    // Hotels
    { id: 'rj-h1', name: 'Rambagh Palace', category: 'Hotels', state: 'Rajasthan', type: 'Luxury', rating: 4.9, location: 'Jaipur', price: '₹45,000/night', image: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80', description: 'Live like royalty in this converted palace.' },
    { id: 'rj-h2', name: 'Zostel Jaipur', category: 'Hotels', state: 'Rajasthan', type: 'Budget', rating: 4.4, location: 'Jaipur', price: '₹800/night', image: 'https://images.unsplash.com/photo-1596178060671-7a80dc8059ea?auto=format&fit=crop&q=80', description: 'Colorful hostel in the heart of the Pink City.' },
    // Famous Places
    { id: 'rj-p1', name: 'Hawa Mahal', category: 'Famous Places', state: 'Rajasthan', type: 'Historical', rating: 4.6, location: 'Jaipur', image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&q=80', description: 'Palace of Winds, iconic pink sandstone architecture.' },
    { id: 'rj-p2', name: 'Amber Fort', category: 'Famous Places', state: 'Rajasthan', type: 'Historical', rating: 4.8, location: 'Amer', image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&q=80', description: 'Majestic fort located high on a hill.' },

    // --- KARNATAKA ---
    // Famous Places
    { id: 'ka-p1', name: 'Hampi Ruins', category: 'Famous Places', state: 'Karnataka', type: 'Historical', rating: 4.9, location: 'Hampi', image: 'https://images.unsplash.com/photo-1620766182966-c6eb3bed6067?auto=format&fit=crop&q=80', description: 'Ancient village dotted with ruined temple complexes.' },
    { id: 'ka-p2', name: 'Coorg Coffee Estates', category: 'Famous Places', state: 'Karnataka', type: 'Nature', rating: 4.7, location: 'Kodagu', image: 'https://images.unsplash.com/photo-1591535497230-f8f87ed01874?auto=format&fit=crop&q=80', description: 'Green hills and aromatic coffee plantations.' },
    // Weather
    { id: 'ka-w1', name: 'Spring in Bangalore', category: 'Weather', state: 'Karnataka', type: 'Spring', rating: 4.8, location: 'Bangalore', description: 'Witness the city turn pink with Tabebuia blooms.', image: 'https://images.unsplash.com/photo-1492571350019-22de08371fd3?auto=format&fit=crop&q=80' },

    // --- UTTAR PRADESH ---
    { id: 'up-p1', name: 'Taj Mahal', category: 'Famous Places', state: 'Uttar Pradesh', type: 'Historical', rating: 4.9, location: 'Agra', image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&q=80', description: 'Ivory-white marble mausoleum on the Yamuna bank.' },
    { id: 'up-p2', name: 'Ganga Aarti', category: 'Famous Places', state: 'Uttar Pradesh', type: 'Religious', rating: 4.9, location: 'Varanasi', image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&q=80', description: 'Spiritual ceremony performed every evening.' },

    // --- HIMACHAL PRADESH ---
    { id: 'hp-f2', name: 'Mountain View Cafe', category: 'Restaurants', state: 'Himachal Pradesh', type: 'Cafe', rating: 4.5, location: 'Manali', price: '₹800 for two', image: 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&q=80', description: 'Best coffee with snowy peak views.' },
    { id: 'hp-w1', name: 'Snowy Manali', category: 'Weather', state: 'Himachal Pradesh', type: 'Winter', rating: 4.8, location: 'Manali', description: 'Snow sports and winter wonderland.', image: 'https://images.unsplash.com/photo-1453060590797-2d5f419b54cb?auto=format&fit=crop&q=80' },

  ];

  // Mood Dialog State
  const [moodDialog, setMoodDialog] = useState<{ isOpen: boolean; mood: string | null }>({ isOpen: false, mood: null });

  const handleMoodClick = (moodLabel: string) => {
    setMoodDialog({ isOpen: true, mood: moodLabel });
  };

  const handleViewDetails = (placeName: string) => {
    window.open(`https://www.google.com/search?q=${encodeURIComponent(placeName + ' tourism')}`, '_blank');
  };

  const handleExploreClick = (categoryLabel: string) => {
    setExploreDialog({ isOpen: true, category: categoryLabel });
    setSelectedState('');
    setSelectedSubOption('');
  };

  const handleExploreSubmit = () => {
    // 1. Handle Local Rides (External Redirect)
    if (exploreDialog.category === 'Local Rides') {
      if (selectedSubOption === 'Ola') {
        window.open('https://book.olacabs.com/login', '_blank');
      } else if (selectedSubOption === 'Rapido') {
        window.open('https://www.rapido.bike/', '_blank');
      }
      setExploreDialog({ isOpen: false, category: null });
      return;
    }

    // 2. Handle In-Page Filtering
    if (exploreDialog.category && selectedState && selectedSubOption) {
      // Filter the data
      const results = EXPLORE_RESULTS_DATA.filter(item =>
        item.category === exploreDialog.category &&
        item.state === selectedState &&
        (item.type === selectedSubOption || selectedSubOption === 'All') // Allow 'All' if we add it later, or strict match
      );

      if (results.length === 0) {
        // Fallback to Google Search if no results found
        const searchQuery = `${selectedSubOption} ${exploreDialog.category} in ${selectedState}`;
        window.open(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`, '_blank');
        setExploreDialog({ isOpen: false, category: null });
        return;
      }

      setSearchResults(results);
      setShowResults(true);
      setExploreDialog({ isOpen: false, category: null });

      // Scroll to results
      setTimeout(() => {
        const resultsElement = document.getElementById('explore-results-section');
        if (resultsElement) resultsElement.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  // Fetch Next Trip for User Home
  useEffect(() => {
    if (!user) {
      setNextTrip(null);
      return;
    }

    const q = query(
      collection(db, 'trips'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tripsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Trip[];

      // Find the soonest upcoming trip
      const now = new Date();
      now.setHours(0, 0, 0, 0); // Compare dates only

      const upcoming = tripsData
        .filter(trip => new Date(trip.endDate) >= now)
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

      setNextTrip(upcoming[0] || null);
    });

    return () => unsubscribe();
  }, [user]);

  const heroImage = "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?ixlib=rb-4.0.3&auto=format&fit=crop&w=2021&q=80";

  const moods = [
    { icon: Sparkles, label: 'Adventure', color: 'text-orange-500' },
    { icon: MapPin, label: 'Exploration', color: 'text-blue-500' },
    { icon: Calendar, label: 'Relaxation', color: 'text-green-500' },
    { icon: Star, label: 'Luxury', color: 'text-purple-500' },
    { icon: Plane, label: 'Nature', color: 'text-teal-500' },
    { icon: Landmark, label: 'Cultural', color: 'text-red-500' },
  ];

  const features = [
    { icon: Sparkles, title: 'AI Planning', description: 'Get personalized itineraries tailored to your unique travel style.' },
    { icon: Calendar, title: 'Smart Scheduling', description: 'Optimize your time with intelligently spaced activities and stops.' },
    { icon: MapPin, title: 'Hidden Gems', description: 'Discover off-the-beaten-path locations loved by locals.' },
    { icon: DollarSign, title: 'Budget Control', description: 'Plan within your means with real-time cost estimation.' },
  ];

  // --- RENDER LOGIC ---

  if (user) {
    // --- USER HOME VIEW (Matches "Previous Home" Request) ---
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 pb-12">
          <div className="container mx-auto px-4">

            {/* Welcome Header */}
            <div className="mb-10 animate-fade-in-up">
              <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-3 flex items-center gap-2">
                {t('home.welcome')} {user.displayName?.split(' ')[0] || 'Traveler'} <span className="text-3xl">👋</span>
              </h1>
              <p className="text-muted-foreground text-lg">
                Personalized itineraries, hidden gems, and seamless planning powered by AI.
              </p>
            </div>

            {/* Search Section */}
            <div className="relative max-w-4xl mb-12 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Where do you want to go?"
                  className="pl-12 pr-14 h-14 rounded-full text-lg shadow-sm border-muted/40 bg-card hover:border-primary/50 transition-colors"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button
                  size="icon"
                  className="absolute right-2 top-2 rounded-full w-10 h-10 bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-gray-900 font-bold hover:opacity-90 transition-opacity"
                >
                  <ArrowRight className="w-5 h-5 text-white" />
                </Button>
              </div>
            </div>

            {/* Explore Nearby Categories */}
            <div className="mb-12 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center gap-2 mb-4 text-sm font-medium text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span>{t('home.exploreNearby')}</span>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                {[
                  { icon: Hotel, label: 'Hotels' },
                  { icon: Landmark, label: 'Famous Places' },
                  { icon: Utensils, label: 'Restaurants' },
                  { icon: CloudSun, label: 'Weather' },
                  { icon: Car, label: 'Travels/Rentals' },
                  { icon: Bike, label: 'Local Rides' },
                ].map((item, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    className="h-12 rounded-2xl gap-3 px-6 bg-card hover:bg-muted/50 border-muted/40 min-w-max"
                    onClick={() => handleExploreClick(item.label)}
                  >
                    <item.icon className="w-5 h-5 text-muted-foreground" />
                    <span>{t(CATEGORY_KEYS[item.label] || item.label)}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* In-Page Search Results Section */}
            {showResults && (
              <div id="explore-results-section" className="mb-16 animate-fade-in-up">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-primary" />
                    {t('explore.topRecs') || 'Top Recommendations'}: {searchResults.length > 0 ? `${searchResults[0].state} - ${searchResults[0].type}` : 'No matches'}
                  </h2>
                  <Button variant="ghost" onClick={() => setShowResults(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4 mr-2" /> Close
                  </Button>
                </div>

                {searchResults.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {searchResults.map((result) => (
                      <div key={result.id} className="group rounded-3xl bg-card border border-border overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                        <div className="relative h-48 overflow-hidden">
                          <img
                            src={result.image}
                            alt={result.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute top-3 right-3 bg-white/90 dark:bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            {result.rating}
                          </div>
                          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs">
                            {result.type}
                          </div>
                        </div>
                        <div className="p-5">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg leading-tight">{result.name}</h3>
                            {result.price && <span className="text-sm font-semibold text-primary">{result.price}</span>}
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-3">
                            <MapPin className="w-3.5 h-3.5" />
                            {result.location}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{result.description}</p>
                          <Button className="w-full rounded-xl font-bold" variant="outline" onClick={() => handleViewDetails(result.name)}>
                            {t('home.viewDetails') || 'View Details'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 rounded-3xl border border-dashed border-muted bg-muted/20">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
                    <h3 className="text-lg font-bold mb-2">{t('explore.noMatches') || 'No matches found'}</h3>
                    <p className="text-muted-foreground max-w-sm mx-auto">
                      {t('explore.cantFind') || "We couldn't find any listings matching your specific criteria. Try different filters."}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Explore Dialog */}
            <Dialog open={exploreDialog.isOpen} onOpenChange={(open) => setExploreDialog(prev => ({ ...prev, isOpen: open }))}>
              <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-xl border-border">
                <DialogHeader>
                  <DialogTitle className="text-xl font-display font-bold flex items-center gap-2">
                    {exploreDialog.category === 'Local Rides'
                      ? t('explore.findPerfect') + ' ' + t(CATEGORY_KEYS[exploreDialog.category])
                      : t('explore.findPerfect') + ' ' + t(CATEGORY_KEYS[exploreDialog.category || ''] || exploreDialog.category || '')}
                    <span className="text-primary animate-pulse">✨</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4">

                  {/* State Selection - Hide for Local Rides */}
                  {exploreDialog.category !== 'Local Rides' && (
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t('explore.selectState')}</Label>
                      <Select value={selectedState} onValueChange={setSelectedState}>
                        <SelectTrigger className="w-full bg-background border-input">
                          <SelectValue placeholder={t('home.searchPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                          {INDIAN_STATES.sort().map((state) => (
                            <SelectItem key={state} value={state}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Sub Preference Selection */}
                  <div className="space-y-3">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {exploreDialog.category === 'Local Rides' ? t('explore.selectService') : t('explore.selectInterest')}
                    </Label>
                    <div className="grid grid-cols-2 gap-3">
                      {exploreDialog.category && EXPLORE_CATEGORIES[exploreDialog.category]?.map((option) => (
                        <div
                          key={option}
                          onClick={() => setSelectedSubOption(option)}
                          className={`
                            cursor-pointer rounded-xl p-3 text-center border transition-all duration-200
                            ${selectedSubOption === option
                              ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                              : 'bg-background border-input hover:border-primary/50 text-muted-foreground hover:text-foreground'}
                          `}
                        >
                          {t(SUB_OPTION_KEYS[option] || option)}
                        </div>
                      ))}
                    </div>
                  </div>

                  <Button
                    className="w-full rounded-full font-bold h-12 text-base mt-2"
                    disabled={(!selectedState && exploreDialog.category !== 'Local Rides') || !selectedSubOption}
                    onClick={handleExploreSubmit}
                  >
                    {exploreDialog.category === 'Local Rides'
                      ? `${t('explore.goTo')} ${t(SUB_OPTION_KEYS[selectedSubOption] || selectedSubOption)}`
                      : t('explore.findPerfect') + ' ' + t(CATEGORY_KEYS[exploreDialog.category || ''] || exploreDialog.category || '')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Content Grid: Next Adventure & Insights */}
            <div className="grid lg:grid-cols-3 gap-8 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>

              {/* Left Col: Next Adventure */}
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    {t('home.nextAdventure')}
                  </h2>
                </div>

                {nextTrip ? (
                  <div className="glass-card p-8 rounded-3xl relative overflow-hidden group bg-card border border-border shadow-sm">
                    {/* Background decoration */}
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Plane className="w-32 h-32 text-primary" />
                    </div>

                    <div className="relative z-10">
                      <div className="inline-block px-3 py-1 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider mb-4">
                        UPCOMING PLANS
                      </div>

                      <h3 className="font-display text-4xl font-bold mb-2">{nextTrip.destination}</h3>
                      <div className="flex items-center gap-2 text-muted-foreground mb-8">
                        <MapPin className="w-4 h-4" />
                        From {nextTrip.source}
                      </div>

                      <div className="grid grid-cols-3 gap-8 mb-8 border-t border-border pt-8 max-w-lg">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">DATES</p>
                          <p className="font-medium">
                            {new Date(nextTrip.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">DURATION</p>
                          <p className="font-medium">
                            {Math.ceil((new Date(nextTrip.endDate).getTime() - new Date(nextTrip.startDate).getTime()) / (1000 * 60 * 60 * 24))} Days
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">BUDGET</p>
                          <p className="font-medium">₹{nextTrip.budgetMin.toLocaleString()}</p>
                        </div>
                      </div>

                      <Button onClick={() => navigate(`/trip/${nextTrip.id}`)} className="rounded-full px-8 bg-foreground text-background hover:bg-foreground/90 font-bold">
                        View Itinerary
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="glass-card p-10 rounded-3xl text-center border-dashed border-2 border-muted bg-card shadow-sm">
                    <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mx-auto mb-4">
                      <Plane className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-xl font-medium mb-2">No upcoming trips</h3>
                    <p className="text-muted-foreground mb-6">You don't have any trips planned yet. Start your next adventure today!</p>
                    <Link to="/plan">
                      <Button className="rounded-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-gray-900 font-bold hover:opacity-90 transition-opacity px-6">Plan a Trip</Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Right Col: Travel Insights */}
              <div>
                <h2 className="font-display text-xl font-bold flex items-center gap-2 mb-6">
                  <CloudSun className="w-5 h-5 text-primary" />
                  {t('home.travelInsights')}
                </h2>
                <div className="glass-card p-6 rounded-3xl h-full bg-card border border-border shadow-sm flex flex-col justify-between">

                  {/* Monsoon Alert */}
                  <div className="mb-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center shrink-0">
                        <Wind className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg leading-tight">{t('home.monsoonAlert')}</h4>
                        <p className="text-sm text-muted-foreground">{t('home.monsoonDesc')}</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed italic border-l-2 border-primary/30 pl-3">
                      {t('home.monsoonAdvice')}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="h-px bg-border/60 w-full mb-6"></div>

                  {/* Recommended */}
                  <div>
                    <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">{t('home.recommended')}</h5>
                    <div className="flex items-center gap-4 group cursor-pointer">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center shrink-0 group-hover:bg-emerald-200 dark:group-hover:bg-emerald-500/30 transition-colors">
                        <Mountain className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-bold text-base group-hover:text-primary transition-colors">Coorg, Karnataka</h4>
                        <p className="text-xs text-muted-foreground">{t('home.perfectForWeekend')}</p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>

            {/* Explore by Mood Section */}
            <div className="mt-16 mb-8 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <div className="text-center mb-10">
                <h2 className="font-display text-3xl font-bold mb-2">{t('home.moodTitle')}</h2>
                <p className="text-muted-foreground">{t('explore.subtitle')}</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {moods.map((mood) => {
                  const bgClass = mood.color.replace('text-', 'bg-') + '/10';
                  return (
                    <div
                      key={mood.label}
                      onClick={() => handleMoodClick(mood.label)}
                      className="p-6 rounded-3xl bg-card hover:bg-muted/50 border border-border/50 text-center cursor-pointer hover:scale-105 transition-all duration-300"
                    >
                      <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4 ${bgClass}`}>
                        <mood.icon className={`w-6 h-6 ${mood.color}`} />
                      </div>
                      <p className="font-medium">{t(MOOD_KEYS[mood.label] || mood.label)}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mood Suggestions Dialog */}
            <Dialog open={moodDialog.isOpen} onOpenChange={(open) => setMoodDialog(prev => ({ ...prev, isOpen: open }))}>
              <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-xl border-border">
                <DialogHeader>
                  <DialogTitle className="text-xl font-display font-bold flex items-center gap-2">
                    {moodDialog.mood && t(MOOD_KEYS[moodDialog.mood] || moodDialog.mood)} {t('explore.experiences')}
                    <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {moodDialog.mood && MOOD_SUGGESTIONS[moodDialog.mood]?.map((place, index) => (
                    <div key={index} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-background/50 hover:bg-muted/50 transition-colors gap-4">
                      <div>
                        <h4 className="font-bold text-base">{place.name}</h4>
                        <p className="text-sm text-muted-foreground">{place.description}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleViewDetails(place.name)}
                        className="shrink-0 font-semibold"
                      >
                        {t('home.viewDetails')}
                      </Button>
                    </div>
                  ))}
                  {!moodDialog.mood && <p className="text-center text-muted-foreground">Select a mood to see suggestions.</p>}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    );
  }

  // --- GUEST LANDING PAGE VIEW ---
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-white transition-colors duration-300">
      {/* Custom Landing Navbar - Matched height to App Navbar to prevent layout shift */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/70 dark:bg-slate-950/20 backdrop-blur-md border-b border-slate-200/50 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#3EAEFF] flex items-center justify-center shadow-[0_0_15px_rgba(62,174,255,0.4)]">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-medium text-xl text-slate-900 dark:text-white tracking-wide">
              TravelChain
            </span>
          </div>

          {/* Desktop Center Menu */}
          <div className="hidden md:flex items-center gap-1 bg-white/50 dark:bg-black/20 p-1 rounded-full border border-slate-200/50 dark:border-white/5 backdrop-blur-sm shadow-sm dark:shadow-none">
            <Button variant="ghost" className="rounded-full bg-[#FF9A9A] text-black hover:bg-[#FF8484] font-semibold text-sm px-6 h-9 transition-colors shadow-lg shadow-red-500/10">
              {t('nav.home')}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/explore')} className="rounded-full text-slate-600 dark:text-white/70 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 text-sm px-5 h-9">
              {t('nav.explore')}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/calendar')} className="rounded-full text-slate-600 dark:text-white/70 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 text-sm px-5 h-9 gap-2">
              <Calendar className="w-3.5 h-3.5" />
              {t('nav.calendar')}
            </Button>
          </div>

          {/* Desktop Right Menu */}
          <div className="hidden md:flex items-center gap-4">
            <ModeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full text-slate-600 dark:text-white/70 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 w-9 h-9">
                  <Languages className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200">
                <DropdownMenuItem onClick={() => setLanguage('en')} className="hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 cursor-pointer">English {language === 'en' && '✓'}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('te')} className="hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 cursor-pointer">Telugu {language === 'te' && '✓'}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage('hi')} className="hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 cursor-pointer">Hindi {language === 'hi' && '✓'}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="h-4 w-[1px] bg-slate-200 dark:bg-white/20 mx-1"></div>

            {user ? (
              <>
                <Link to="/dashboard">
                  <Button variant="ghost" className="text-slate-700 dark:text-white font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-full">
                    Dashboard
                  </Button>
                </Link>
                <Link to="/plan">
                  <Button className="rounded-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-gray-900 font-bold hover:opacity-90 transition-opacity px-6">
                    Plan Trip
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" className="text-slate-700 dark:text-white font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-full">
                    {t('nav.signin')}
                  </Button>
                </Link>
                <Link to="/auth?mode=signup">
                  <Button className="rounded-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-gray-900 font-bold hover:opacity-90 transition-opacity px-6">
                    {t('nav.getstarted')}
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-slate-900 dark:text-white"
            onClick={() => setIsLandingMenuOpen(!isLandingMenuOpen)}
          >
            {isLandingMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {/* Mobile Menu Dropdown */}
        {isLandingMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-white/10 p-4 flex flex-col gap-2">
            {user ? (
              <>
                <Link to="/dashboard"><Button variant="ghost" className="w-full justify-start text-slate-900 dark:text-white">Dashboard</Button></Link>
                <Link to="/plan"><Button className="w-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-black">Plan Trip</Button></Link>
              </>
            ) : (
              <>
                <Link to="/auth"><Button variant="ghost" className="w-full justify-start text-slate-900 dark:text-white">{t('nav.signin')}</Button></Link>
                <Link to="/auth?mode=signup"><Button className="w-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-black">{t('nav.getstarted')}</Button></Link>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative h-screen flex items-center overflow-hidden">
        {/* Background Image - Tropical */}
        <div className="absolute inset-0 z-0">
          <img
            src={heroImage}
            alt="Tropical Destination"
            className="w-full h-full object-cover"
          />
          {/* Main Gradient Overlay - Adaptive */}
          {/* Light Mode: White to Transparent (for text readability) | Dark Mode: Slate/Dark Blue to Transparent */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-50 via-slate-50/90 to-transparent dark:from-[#0F172A] dark:via-[#0F172A]/90 dark:to-transparent sm:w-[70%]" />

          {/* Bottom fade */}
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-slate-50 to-transparent dark:from-[#0F172A] dark:to-transparent" />
        </div>

        <div className="container mx-auto px-6 relative z-10 flex flex-col md:flex-row items-center justify-between mt-10">

          {/* Left Content */}
          <div className="max-w-4xl text-left">
            {/* AI Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 dark:bg-[#1E293B]/80 border border-slate-200 dark:border-white/10 backdrop-blur-md mb-8 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#3EAEFF]" />
              <span className="text-sm font-medium text-slate-800 dark:text-[#3EAEFF]">AI-Powered Travel Planning</span>
            </div>

            {/* Headline */}
            {/* Headline */}
            <h1 className="font-display font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-slate-900 dark:text-white mb-6 leading-[1.1] tracking-tight">
              {t('hero.title').split(' ').slice(0, 3).join(' ')}<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-500 dark:from-white dark:to-white/70">{t('hero.title').split(' ').slice(3).join(' ')}</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-10 max-w-lg leading-relaxed">
              {t('hero.subtitle')}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 items-center mb-16">
              <Link to="/auth?mode=signup">
                <Button className="h-14 px-8 rounded-full bg-gradient-to-r from-[#3EAEFF] to-[#FF8450] text-gray-950 text-lg font-bold hover:scale-105 transition-transform shadow-[0_4px_20px_rgba(62,174,255,0.3)]">
                  {t('hero.start')} <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button className="h-14 px-8 rounded-full border border-slate-200 dark:border-none bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-[#1E293B]/80 text-lg font-medium shadow-sm dark:shadow-none">
                  Sign In
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="flex gap-12 border-t border-slate-200 dark:border-white/10 pt-8">
              <div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">10K+</p>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Trips Planned</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">50+</p>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Countries</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1">4.9 <Star className="w-4 h-4 fill-amber-400 text-amber-400 dark:fill-white dark:text-white" /></p>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">User Rating</p>
              </div>
            </div>
          </div>

          {/* Right Floating Content - Matches image cards */}
          <div className="hidden md:flex flex-col gap-6 pt-20">
            {/* Bali Card */}
            <div className="w-72 p-4 rounded-3xl bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-xl border border-slate-200 dark:border-white/10 flex items-center gap-4 hover:scale-105 transition-transform duration-500 shadow-xl dark:shadow-2xl">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-[#10B981]/20 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-emerald-600 dark:text-[#10B981]" />
              </div>
              <div>
                <h4 className="text-slate-900 dark:text-white font-bold">Bali, Indonesia</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">7 days • Adventure</p>
              </div>
            </div>

            {/* Paris Card */}
            <div className="w-72 p-4 rounded-3xl bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-xl border border-slate-200 dark:border-white/10 flex items-center gap-4 hover:scale-105 transition-transform duration-500 shadow-xl dark:shadow-2xl ml-12">
              <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-[#F43F5E]/20 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-rose-500 dark:text-[#F43F5E]" />
              </div>
              <div>
                <h4 className="text-slate-900 dark:text-white font-bold">Paris, France</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">5 days • Romantic</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Moods Section (Adaptive) */}
      <section className="py-24 bg-white dark:bg-[#0F172A] relative z-10 transition-colors duration-300">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white mb-4">Explore by Mood</h2>
            <p className="text-slate-500 dark:text-slate-400">Select a vibe to start your personalized journey.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {moods.map((mood) => (
              <div key={mood.label} className="p-6 rounded-3xl bg-slate-50 dark:bg-[#1E293B]/50 hover:bg-slate-100 dark:hover:bg-[#1E293B] border border-slate-200 dark:border-white/5 transition-all text-center cursor-pointer group shadow-sm dark:shadow-none transition-colors">
                <div className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center mb-4 ${mood.color.replace('text-', 'bg-opacity-20 text-')}`}>
                  <mood.icon className="w-6 h-6" />
                </div>
                <p className="text-slate-600 dark:text-slate-300 font-medium group-hover:text-primary dark:group-hover:text-white transition-colors">{mood.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section (Adaptive) */}
      <section className="py-24 bg-slate-50 dark:bg-[#0B1120] relative z-10 border-t border-slate-200 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-4 text-center mb-10">
              <h2 className="text-3xl font-display font-bold text-slate-900 dark:text-white">Why TravelChain?</h2>
            </div>
            {features.map((feature, idx) => (
              <div key={idx} className="p-8 rounded-3xl bg-white dark:bg-[#1E293B]/30 border border-slate-200 dark:border-white/5 hover:border-primary/20 dark:hover:border-white/10 transition-colors shadow-sm dark:shadow-none">
                <feature.icon className="w-10 h-10 text-[#3EAEFF] mb-6" />
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{feature.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="py-12 bg-white dark:bg-[#0F172A] border-t border-slate-200 dark:border-white/5 text-center transition-colors duration-300">
        <p className="text-slate-500 text-sm">© 2026 TravelChain. Designed for Travelers.</p>
      </footer>
    </div>
  );
};

export default Index;
