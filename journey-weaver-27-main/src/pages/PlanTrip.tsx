import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { collection, doc, setDoc, serverTimestamp, getDoc, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Plane,
  MapPin,
  Calendar,
  DollarSign,
  Users,
  Heart,
  Sunrise,
  Mountain,
  Palmtree,
  Star,
  Compass,
  PartyPopper,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
  Train,
  Car,
} from 'lucide-react';

const transportModes = [
  { id: 'flight', label: 'Airways', icon: Plane, description: 'Travel by flight' },
  { id: 'train', label: 'Railways', icon: Train, description: 'Travel by train' },
  { id: 'road', label: 'Roadways', icon: Car, description: 'Travel by bus or car' },
];

const travelTypes = [
  { id: 'solo', label: 'Solo', icon: Users, description: 'Just me' },
  { id: 'couple', label: 'Couple', icon: Heart, description: 'Romantic getaway' },
  { id: 'family', label: 'Family', icon: Users, description: 'With kids' },
  { id: 'friends', label: 'Friends', icon: PartyPopper, description: 'Group trip' },
];

const travelMoods = [
  { id: 'relaxation', label: 'Relaxation', icon: Heart, color: 'bg-coral-light text-coral border-coral/30' },
  { id: 'spiritual', label: 'Spiritual', icon: Sunrise, color: 'bg-sunset/20 text-sunset border-sunset/30' },
  { id: 'adventure', label: 'Adventure', icon: Mountain, color: 'bg-forest-light text-forest border-forest/30' },
  { id: 'nature', label: 'Nature', icon: Palmtree, color: 'bg-ocean-light text-ocean border-ocean/30' },
  { id: 'luxury', label: 'Luxury', icon: Star, color: 'bg-accent/20 text-accent border-accent/30' },
  { id: 'exploration', label: 'Exploration', icon: Compass, color: 'bg-primary/10 text-primary border-primary/30' },
];

const PlanTrip: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [tripData, setTripData] = useState({
    source: '',
    destination: searchParams.get('destination') || '',
    startDate: '',
    endDate: '',
    budgetMin: '',
    budgetMax: '',
    travelType: '',
    transportMode: '',
    travelMood: [] as string[],
  });

  const handleChange = (field: string, value: string) => {
    setTripData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMoodToggle = (moodId: string) => {
    setTripData((prev) => ({
      ...prev,
      travelMood: prev.travelMood.includes(moodId)
        ? prev.travelMood.filter((m) => m !== moodId)
        : [...prev.travelMood, moodId],
    }));
  };

  const validateStep = () => {
    if (step === 1) {
      if (!tripData.source || !tripData.destination) {
        toast.error('Please enter source and destination');
        return false;
      }
    }
    if (step === 2) {
      if (!tripData.startDate || !tripData.endDate) {
        toast.error('Please select travel dates');
        return false;
      }
      if (new Date(tripData.startDate) >= new Date(tripData.endDate)) {
        toast.error('End date must be after start date');
        return false;
      }
    }
    if (step === 3) {
      if (!tripData.budgetMin || !tripData.budgetMax) {
        toast.error('Please enter your budget range');
        return false;
      }
    }
    if (step === 4) {
      if (!tripData.travelType) {
        toast.error('Please select a travel type');
        return false;
      }
    }
    if (step === 5) {
      if (!tripData.transportMode) {
        toast.error('Please select a mode of transport');
        return false;
      }
    }
    if (step === 6) {
      if (tripData.travelMood.length === 0) {
        toast.error('Please select at least one travel mood');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    if (!user) {
      toast.error('You must be logged in to save a trip');
      return;
    }

    setLoading(true);
    try {
      // Create a reference with a generated ID synchronously
      const tripRef = doc(collection(db, 'trips'));

      const newTripData = {
        userId: user?.uid,
        ...tripData,
        budgetMin: Number(tripData.budgetMin),
        budgetMax: Number(tripData.budgetMax),
        status: 'planning',
        createdAt: serverTimestamp(),
        itinerary: null,
      };

      // Create the save promise but don't await strictly forever
      const savePromise = setDoc(tripRef, newTripData);

      // Race: If save takes > 2s, we navigate anyway (Optimistic UI)
      // This prevents the "stuck spinner" feeling if network is slow
      await Promise.race([
        savePromise,
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);

      // Check for email notification preference
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          // Debug logs
          console.log('Checking email prefs:', {
            pref: userData.preferences?.emailCreated,
            email: user.email
          });

          if (userData.preferences?.emailCreated && user.email) {
            toast.info('Sending trip confirmation email...');

            const emailHtml = `
              <div style="font-family: sans-serif; padding: 20px; color: #333;">
                <h1 style="color: #2563eb;">Your Trip to ${newTripData.destination} is Ready!</h1>
                <p>Get ready for your adventure from <strong>${newTripData.source}</strong> to <strong>${newTripData.destination}</strong>.</p>
                <p><strong>Dates:</strong> ${newTripData.startDate} to ${newTripData.endDate}</p>
                <p><strong>Budget:</strong> ₹${newTripData.budgetMin} - ₹${newTripData.budgetMax}</p>
                <div style="margin-top: 20px;">
                  <a href="${window.location.origin}/trip/${tripRef.id}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Full Itinerary</a>
                </div>
                <p style="margin-top: 20px; font-size: 12px; color: #666;">Or copy this link: ${window.location.origin}/trip/${tripRef.id}</p>
              </div>
            `;

            // Use EmailJS logic
            try {
              // Dynamic import to avoid issues if file not yet ready
              const { sendEmail } = await import('@/lib/mail-service');
              const result = await sendEmail(
                user.email,
                user.displayName || 'Traveler',
                `Trip Created: ${newTripData.destination}`,
                emailHtml
              );

              if (result.success) {
                toast.success('Confirmation email sent successfully!');
              } else {
                console.error('EmailJS Error:', result.error);
                toast.error('Failed to send email. Check console.');
              }
            } catch (err) {
              console.error('EmailJS Import Error:', err);
            }
          } else {
            console.log('Email notifications disabled or email missing');
          }
        }
      } catch (emailError) {
        console.error("Failed to trigger email notification:", emailError);
        toast.error('Failed to send confirmation email');
      }

      toast.success('Trip created! AI is generating your itinerary...');

      // Navigate after successful save (or timeout)
      navigate(`/trip/${tripRef.id}`, {
        state: {
          id: tripRef.id,
          ...newTripData,
          // Use current time for display as serverTimestamp is not immediately readable
          createdAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error creating trip:', error);
      toast.error('Failed to create trip. Please try again.');
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step1.title')}
              </h2>
              <p className="text-muted-foreground">
                {t('plan.step1.subtitle')}
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="source">{t('plan.from')}</Label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="source"
                    placeholder={t('plan.cityPlaceholder')}
                    value={tripData.source}
                    onChange={(e) => handleChange('source', e.target.value)}
                    className="pl-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destination">{t('plan.to')}</Label>
                <div className="relative">
                  <Plane className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="destination"
                    placeholder={t('plan.destPlaceholder')}
                    value={tripData.destination}
                    onChange={(e) => handleChange('destination', e.target.value)}
                    className="pl-11"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step2.title')}
              </h2>
              <p className="text-muted-foreground">{t('plan.step2.subtitle')}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">{t('plan.startDate')}</Label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="startDate"
                    type="date"
                    value={tripData.startDate}
                    onChange={(e) => handleChange('startDate', e.target.value)}
                    className="pl-11"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">{t('plan.endDate')}</Label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="endDate"
                    type="date"
                    value={tripData.endDate}
                    onChange={(e) => handleChange('endDate', e.target.value)}
                    className="pl-11"
                    min={tripData.startDate || new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step3.title')}
              </h2>
              <p className="text-muted-foreground">
                {t('plan.step3.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="budgetMin">{t('plan.minBudget')}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="budgetMin"
                    type="number"
                    placeholder="500"
                    value={tripData.budgetMin}
                    onChange={(e) => handleChange('budgetMin', e.target.value)}
                    className="pl-11"
                    min={0}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="budgetMax">{t('plan.maxBudget')}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="budgetMax"
                    type="number"
                    placeholder="2000"
                    value={tripData.budgetMax}
                    onChange={(e) => handleChange('budgetMax', e.target.value)}
                    className="pl-11"
                    min={tripData.budgetMin || 0}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step4.title')}
              </h2>
              <p className="text-muted-foreground">{t('plan.step4.subtitle')}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {travelTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => handleChange('travelType', type.id)}
                  className={`p-6 rounded-2xl border-2 transition-all duration-300 text-left ${tripData.travelType === type.id
                    ? 'border-primary bg-primary/5 shadow-travel-md'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50'
                    }`}
                >
                  <type.icon
                    className={`w-8 h-8 mb-3 ${tripData.travelType === type.id
                      ? 'text-primary'
                      : 'text-muted-foreground'
                      }`}
                  />
                  <p className="font-semibold text-foreground">{t(`plan.type.${type.id}`)}</p>
                  <p className="text-sm text-muted-foreground">
                    {/* Descriptions kept static or add keys later */}
                    {type.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step5.title')}
              </h2>
              <p className="text-muted-foreground">{t('plan.step5.subtitle')}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {transportModes.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => handleChange('transportMode', mode.id)}
                  className={`p-6 rounded-2xl border-2 transition-all duration-300 text-center ${tripData.transportMode === mode.id
                    ? 'border-primary bg-primary/5 shadow-travel-md'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50'
                    }`}
                >
                  <mode.icon
                    className={`w-10 h-10 mx-auto mb-3 ${tripData.transportMode === mode.id
                      ? 'text-primary'
                      : 'text-muted-foreground'
                      }`}
                  />
                  <p className="font-semibold text-foreground">{t(`plan.mode.${mode.id}`)}</p>
                  <p className="text-sm text-muted-foreground">{mode.description}</p>
                </button>
              ))}
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('plan.step6.title')}
              </h2>
              <p className="text-muted-foreground">
                {t('plan.step6.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {travelMoods.map((mood) => (
                <button
                  key={mood.id}
                  onClick={() => handleMoodToggle(mood.id)}
                  className={`p-6 rounded-2xl border-2 transition-all duration-300 text-center relative ${tripData.travelMood.includes(mood.id)
                    ? `${mood.color} border-current shadow-travel-md`
                    : 'border-border hover:border-primary/30'
                    }`}
                >
                  {tripData.travelMood.includes(mood.id) && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-current flex items-center justify-center">
                      <Check className="w-4 h-4 text-card" />
                    </div>
                  )}
                  <mood.icon className="w-10 h-10 mx-auto mb-3" />
                  <p className="font-semibold">{t(`mood.${mood.id}`) || mood.label}</p>
                </button>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              {[1, 2, 3, 4, 5, 6].map((s) => (
                <div
                  key={s}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${s < step
                    ? 'bg-primary text-primary-foreground'
                    : s === step
                      ? 'hero-gradient text-primary-foreground shadow-travel-md'
                      : 'bg-muted text-muted-foreground'
                    }`}
                >
                  {s < step ? <Check className="w-5 h-5" /> : s}
                </div>
              ))}
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full hero-gradient transition-all duration-500"
                style={{ width: `${((step - 1) / 5) * 100}%` }}
              />
            </div>
          </div>

          {/* Step Content */}
          <div className="glass-card p-8 rounded-3xl mb-8">{renderStep()}</div>

          {/* Navigation */}
          <div className="flex justify-between">
            {step > 1 ? (
              <Button variant="outline" size="lg" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t('plan.back')}
              </Button>
            ) : (
              <div />
            )}

            {step < 6 ? (
              <Button variant="hero" size="lg" onClick={handleNext}>
                {t('plan.next')}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                variant="hero"
                size="lg"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {t('plan.generate')}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlanTrip;
