
export interface ExploreItem {
    id: string;
    name: string;
    image: string;
    rating: number;
    location: string;
    price?: string; // For hotels/restaurants
    description: string;
    tags: string[];
}

export interface StateData {
    name: string;
    items: ExploreItem[];
}

export type CategoryType = 'Hotels' | 'Famous Places' | 'Restaurants' | 'Weather' | 'Travels/Rentals' | 'Local Rides';

export const CATEGORIES = {
    Hotels: ['Luxury Stays', 'Budget Hotels', 'Resorts & Villas'],
    'Famous Places': ['Historical Places', 'Religious Sites', 'Hidden Gems'],
    Restaurants: ['Fine Dining', 'Street Food', 'Cafes & Bakeries'],
    Weather: ['Summer', 'Winter', 'Monsoon'],
    'Travels/Rentals': ['Cars', 'Bikes'],
    'Local Rides': ['Ola', 'Rapido']
};

export const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
    "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
    "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim",
    "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi"
];

// Helper to generate dummy data for states without specific manual entries
const generateDummyData = (state: string, category: string, type: string): ExploreItem[] => {
    return Array(3).fill(null).map((_, i) => ({
        id: `${state}-${category}-${type}-${i}`,
        name: `${type} ${category} in ${state}`,
        image: `https://source.unsplash.com/random/800x600/?${state},${category}`,
        rating: 4 + Math.random(),
        location: `${state} City Center`,
        price: category === 'Hotels' ? `₹${2000 + Math.floor(Math.random() * 5000)}/night` : category === 'Restaurants' ? `₹${500 + Math.floor(Math.random() * 1000)}/person` : undefined,
        description: `Experience the best ${type.toLowerCase()} in ${state}. Perfect for travelers seeking authentic experiences.`,
        tags: [type, category, state]
    }));
};

// Specific curated data for popular states
const CURATED_DATA: Record<string, Partial<Record<CategoryType, Record<string, ExploreItem[]>>>> = {
    Goa: {
        Hotels: {
            'Luxury Stays': [
                {
                    id: 'goa-lux-1',
                    name: 'The Leela Goa',
                    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                    rating: 4.9,
                    location: 'Cavelossim, Goa',
                    price: '₹25,000/night',
                    description: 'Luxury beachside resort with private lagoons and golf course.',
                    tags: ['Beach', 'Luxury', 'Spa']
                },
                {
                    id: 'goa-lux-2',
                    name: 'Taj Exotica',
                    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                    rating: 4.8,
                    location: 'Benaulim, Goa',
                    price: '₹22,000/night',
                    description: 'Mediterranean-style resort overlooking the Arabian Sea.',
                    tags: ['Sea View', 'Luxury', 'Family']
                }
            ],
            'Budget Hotels': [
                {
                    id: 'goa-bud-1',
                    name: 'Zostel Goa',
                    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                    rating: 4.5,
                    location: 'Calangute, Goa',
                    price: '₹1,200/night',
                    description: 'Vibrant backpacker hostel near the beach.',
                    tags: ['Hostel', 'Budget', 'Social']
                }
            ]
        },
        'Famous Places': {
            'Historical Places': [
                {
                    id: 'goa-hist-1',
                    name: 'Basilica of Bom Jesus',
                    image: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                    rating: 4.7,
                    location: 'Old Goa',
                    description: 'UNESCO World Heritage site containing the remains of St. Francis Xavier.',
                    tags: ['History', 'Church', 'UNESCO']
                }
            ]
        }
    },
    Kerala: {
        Hotels: {
            'Luxury Stays': [
                {
                    id: 'kerala-lux-1',
                    name: 'Kumarakom Lake Resort',
                    image: 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                    rating: 4.9,
                    location: 'Kumarakom, Kerala',
                    price: '₹20,000/night',
                    description: 'Heritage resort on the banks of Vembanad Lake.',
                    tags: ['Backwaters', 'Ayurveda', 'Luxury']
                }
            ]
        }
    }
};

export const getExploreData = (state: string, category: CategoryType, type: string): ExploreItem[] => {
    // Return curated data if available
    if (CURATED_DATA[state]?.[category]?.[type]) {
        return CURATED_DATA[state][category][type];
    }
    // Fallback to generated data
    return generateDummyData(state, category, type);
};

export const MOOD_DATA: Record<string, ExploreItem[]> = {
    Relaxation: [
        {
            id: 'mood-relax-1',
            name: 'Varkala Beach',
            image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Kerala',
            description: 'Quiet cliffs and pristine beaches perfect for unwinding and yoga.',
            tags: ['Beach', 'Yoga', 'Peace']
        },
        {
            id: 'mood-relax-2',
            name: 'Udaipur Lake Palace',
            image: 'https://images.unsplash.com/photo-1595260905663-149b80df4969?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Rajasthan',
            description: 'Royal serenity in the middle of Lake Pichola.',
            tags: ['Luxury', 'Lake', 'Silence']
        },
        {
            id: 'mood-relax-3',
            name: 'Gokarna',
            image: 'https://images.unsplash.com/photo-1596895111956-bf1cf0599ce5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.6,
            location: 'Karnataka',
            description: 'A laid-back alternative to Goa with cleaner beaches.',
            tags: ['Beach', 'Chill', 'Nature']
        }
    ],
    Spiritual: [
        {
            id: 'mood-spirit-1',
            name: 'Varanasi Ghats',
            image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Uttar Pradesh',
            description: 'The spiritual capital of India, offering profound Ganga Aarti experiences.',
            tags: ['Holy', 'Ganga', 'Ancient']
        },
        {
            id: 'mood-spirit-2',
            name: 'Rishikesh',
            image: 'https://images.unsplash.com/photo-1591383852378-5a2a22285b0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.7,
            location: 'Uttarakhand',
            description: 'Yoga capital of the world by the holy Ganges.',
            tags: ['Yoga', 'Meditation', 'River']
        },
        {
            id: 'mood-spirit-3',
            name: 'Golden Temple',
            image: 'https://images.unsplash.com/photo-1588414734732-660207328aaa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Punjab',
            description: 'A symbol of brotherhood and equality. Experience true peace.',
            tags: ['Sikhism', 'Peace', 'Service']
        }
    ],
    Adventure: [
        {
            id: 'mood-adv-1',
            name: 'Bir Billing',
            image: 'https://images.unsplash.com/photo-1473442240418-452f03b7db2c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Himachal Pradesh',
            description: 'Paragliding capital of India with breathtaking views.',
            tags: ['Paragliding', 'Mountains', 'Thrill']
        },
        {
            id: 'mood-adv-2',
            name: 'Rishikesh Rafting',
            image: 'https://images.unsplash.com/photo-1520556209594-dbfc42d64a03?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.7,
            location: 'Uttarakhand',
            description: 'White water rafting in the Ganges.',
            tags: ['Rafting', 'River', 'Action']
        },
        {
            id: 'mood-adv-3',
            name: 'Rohtang Pass',
            image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.6,
            location: 'Himachal Pradesh',
            description: 'Snow point offering skiing and snow scooter rides.',
            tags: ['Snow', 'Skiing', 'High Altitude']
        }
    ],
    Nature: [
        {
            id: 'mood-nat-1',
            name: 'Munnar Tea Gardens',
            image: 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Kerala',
            description: 'Rolling hills covered in tea plantations.',
            tags: ['Green', 'Hills', 'Tea']
        },
        {
            id: 'mood-nat-2',
            name: 'Valley of Flowers',
            image: 'https://images.unsplash.com/photo-1549416878-b9ca952554ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Uttarakhand',
            description: 'UNESCO World Heritage site known for its meadows of endemic alpine flowers.',
            tags: ['Flowers', 'Trekking', 'Unesco']
        },
        {
            id: 'mood-nat-3',
            name: 'Coorg',
            image: 'https://images.unsplash.com/photo-1621251996162-e92d770535e6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.7,
            location: 'Karnataka',
            description: 'The Scotland of India, famous for coffee plantations.',
            tags: ['Coffee', 'Mist', 'Forest']
        }
    ],
    Luxury: [
        {
            id: 'mood-lux-1',
            name: 'Umaid Bhawan Palace',
            image: 'https://images.unsplash.com/photo-1577382216668-21d3f9e99d82?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.95,
            location: 'Jodhpur, Rajasthan',
            description: 'One of the world\'s largest private residences turned luxury hotel.',
            tags: ['Royal', 'Heritage', 'Elite']
        },
        {
            id: 'mood-lux-2',
            name: 'Oberoi Udaivilas',
            image: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Udaipur, Rajasthan',
            description: 'Example of architectural magnificence and royal hospitality.',
            tags: ['Lakeside', 'Spa', 'Grand']
        },
        {
            id: 'mood-lux-3',
            name: 'Taj Mahal Palace',
            image: 'https://images.unsplash.com/photo-1562979314-bee7453e911c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Mumbai, Maharashtra',
            description: 'Iconic sea-facing landmark hotel.',
            tags: ['City', 'Iconic', 'Sea']
        }
    ],
    Exploration: [
        {
            id: 'mood-exp-1',
            name: 'Hampi Ruins',
            image: 'https://images.unsplash.com/photo-1623145465983-33230b05b40c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Karnataka',
            description: 'Explore the vast ruins of the Vijayanagara Empire.',
            tags: ['Ruins', 'History', 'Rock Climbing']
        },
        {
            id: 'mood-exp-2',
            name: 'Ajanta & Ellora Caves',
            image: 'https://images.unsplash.com/photo-1596401057633-5b8c9d4b46c6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Maharashtra',
            description: 'Ancient rock-cut caves featuring spectacular monk carvings.',
            tags: ['Caves', 'Art', 'History']
        },
        {
            id: 'mood-exp-3',
            name: 'Spiti Valley',
            image: 'https://images.unsplash.com/photo-1566838318109-114227187c3e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.7,
            location: 'Himachal Pradesh',
            description: 'Raw, rugged terrain for the ultimate road trip exploration.',
            tags: ['Road Trip', 'Desert', 'Mountains']
        }
    ],
    Romantic: [
        {
            id: 'mood-rom-1',
            name: 'Havelock Island',
            image: 'https://images.unsplash.com/photo-1544639537-c7526ae7eb00?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Andaman & Nicobar',
            description: 'Pristine white sands and turquoise waters for a perfect couple getaway.',
            tags: ['Beach', 'Island', 'Sunset']
        },
        {
            id: 'mood-rom-2',
            name: 'Srinagar Houseboats',
            image: 'https://images.unsplash.com/photo-1595846519845-68e298c2edd8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Jammu & Kashmir',
            description: 'Stay in a traditional houseboat on the romantic Dal Lake.',
            tags: ['Lake', 'Mountains', 'Honeymoon']
        },
        {
            id: 'mood-rom-3',
            name: 'Taj Lake Palace',
            image: 'https://images.unsplash.com/photo-1595260905663-149b80df4969?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Udaipur, Rajasthan',
            description: 'The most romantic hotel in the world, floating on Lake Pichola.',
            tags: ['Luxury', 'Heritage', 'Love']
        }
    ],
    Culture: [
        {
            id: 'mood-cul-1',
            name: 'Jaipur Pink City',
            image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.8,
            location: 'Rajasthan',
            description: 'Immerse yourself in royal history, forts, and vibrant bazars.',
            tags: ['Forts', 'Shopping', 'History']
        },
        {
            id: 'mood-cul-2',
            name: 'Kolkata',
            image: 'https://images.unsplash.com/photo-1558431382-27e303142255?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.7,
            location: 'West Bengal',
            description: 'The cultural capital of India, known for art, literature, and colonial architecture.',
            tags: ['Art', 'Literature', 'Food']
        },
        {
            id: 'mood-cul-3',
            name: 'Madurai Meenakshi',
            image: 'https://images.unsplash.com/photo-1582510003544-52d378b84964?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            rating: 4.9,
            location: 'Tamil Nadu',
            description: 'Experience the Dravidian architectural marvel and vibrant temple culture.',
            tags: ['Temple', 'Architecture', 'Tradition']
        }
    ]
};

export const getMoodData = (mood: string): ExploreItem[] => {
    return MOOD_DATA[mood] || [];
};
