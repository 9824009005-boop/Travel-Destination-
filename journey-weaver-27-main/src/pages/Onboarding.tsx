import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { ArrowRight, ArrowLeft, Check, Plane, Users, Brain, Wallet, Heart } from 'lucide-react';
import { cn } from '@/lib/utils'; // Assuming this exists or I'll use template literals

const STEPS = [
  {
    id: 'demographics',
    title: 'Who is traveling?',
    description: 'Tell us about your travel group to help us fit your logistics.',
    icon: Users
  },
  {
    id: 'psychographics',
    title: 'What drives you?',
    description: 'Understanding your motivation helps us find meaningful spots.',
    icon: Brain
  },
  {
    id: 'constraints',
    title: 'Logistics & Budget',
    description: 'Let us know your limits so we can maximize your experience.',
    icon: Wallet
  },
  {
    id: 'interests',
    title: 'Interests & Vibe',
    description: 'Pinpoint what you love to do and see.',
    icon: Heart
  }
];

const QUESTIONS = {
  demographics: [
    {
      id: 'companion',
      question: 'Who are you traveling with?',
      options: ['Solo', 'Partner', 'Family with young kids', 'Group of friends', 'Business']
    },
    {
      id: 'ageRange',
      question: 'What is the age range of the travelers?',
      options: ['Gen Z', 'Millennials', 'Gen X', 'Boomers', 'Mixed Ages']
    },
    {
      id: 'accessibility',
      question: 'Are there any specific accessibility needs?',
      options: ['None', 'Pet-friendly', 'Wheelchair accessible', 'Stroller-friendly']
    }
  ],
  psychographics: [
    {
      id: 'tripGoal',
      question: 'What is the primary goal of this trip?',
      options: ['To disconnect and rest', 'To learn something new', 'To push my physical limits', 'To celebrate a milestone']
    },
    {
      id: 'vibe',
      question: 'Which "Vibe" resonates with you most right now?',
      options: ['Bohemian & Artsy', 'Sleek & Modern', 'Rustic & Untouched', 'Historic & Grand']
    },
    {
      id: 'structure',
      question: 'How much "Structure" do you prefer?',
      options: ['Hour-by-hour itinerary', 'General ideas only', 'Total spontaneity']
    }
  ],
  constraints: [
    {
      id: 'budget',
      question: 'What is your "All-In" budget per person?',
      options: ['Value-conscious', 'Mid-range', 'Luxury', '"Sky is the limit"']
    },
    {
      id: 'duration',
      question: 'How long is your window of time?',
      options: ['Quick weekend', '5–7 days', '2+ weeks']
    },
    {
      id: 'distance',
      question: 'How far are you willing to travel to get there?',
      options: ['Within driving distance', 'Short flight', "I don't mind a long-haul journey"]
    }
  ],
  interests: [
    {
      id: 'landscape',
      question: 'Pick your preferred landscape:',
      options: ['Snowy Peaks', 'Turquoise Waters', 'Dense Forest', 'Urban Jungle']
    },
    {
      id: 'pace',
      question: 'What is your preferred pace of travel?',
      options: ['Slow & Deep: 1 city in 10 days', 'Fast & Wide: 3 cities in 10 days']
    },
    {
      id: 'crowds',
      question: 'How do you feel about crowds?',
      options: ['The more the merrier', 'Off-the-beaten-path only', "I don't mind popular spots"]
    },
    // Handling Ranking separately in UI
    {
      id: 'interestRank',
      question: 'Rank these in order of importance (Top 1):',
      options: ['Food & Dining', 'Nightlife', 'History & Museums', 'Outdoor Adventure', 'Shopping']
    }
  ]
};

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const handleOptionSelect = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const calculateProgress = () => {
    return ((currentStep + 1) / STEPS.length) * 100;
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error("You must be logged in to save preferences.");
      return;
    }
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        onboardingCompleted: true,
        travelPreferences: answers
      });
      toast.success("Preferences saved! Let's get started.");
      navigate('/dashboard');
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error("Failed to save preferences. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const currentStepData = STEPS[currentStep];
  const currentQuestions = QUESTIONS[currentStepData.id as keyof typeof QUESTIONS];

  // Helper to check if current step is fully answered
  const isStepComplete = () => {
    return currentQuestions.every(q => answers[q.id]);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/5 rounded-full blur-[100px]" />
        </div>

      <div className="w-full max-w-2xl"> 
        <div className="mb-8 text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary mb-4">
                <currentStepData.icon className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-display font-bold">{currentStepData.title}</h1>
            <p className="text-muted-foreground">{currentStepData.description}</p>
        </div>

        <Card className="border-border/50 shadow-xl backdrop-blur-sm bg-card/95">
          <CardHeader>
            <div className="space-y-2">
                 <div className="flex justify-between text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <span>Step {currentStep + 1} of {STEPS.length}</span>
                    <span>{Math.round(calculateProgress())}% Completed</span>
                </div>
                <Progress value={calculateProgress()} className="h-1" />
            </div>
          </CardHeader>
          <CardContent className="space-y-8 pt-6">
            {currentQuestions.map((q) => (
              <div key={q.id} className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <Label className="text-base font-semibold text-foreground">{q.question}</Label>
                <RadioGroup 
                    onValueChange={(val) => handleOptionSelect(q.id, val)} 
                    value={answers[q.id]}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
                >
                  {q.options.map((option) => (
                    <div key={option}>
                      <RadioGroupItem value={option} id={`${q.id}-${option}`} className="peer sr-only" />
                      <Label
                        htmlFor={`${q.id}-${option}`}
                        className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                      >
                        <span className="text-sm font-medium text-center">{option}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ))}
          </CardContent>
          <CardFooter className="flex justify-between pt-6 border-t border-border/50">
            <Button 
                variant="outline" 
                onClick={handleBack} 
                disabled={currentStep === 0}
                className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            <Button 
                onClick={handleNext} 
                disabled={!isStepComplete() || loading}
                className="gap-2 min-w-[120px]"
            >
              {loading ? (
                  "Saving..." 
              ) : currentStep === STEPS.length - 1 ? (
                  <>Finish <Check className="w-4 h-4" /></>
              ) : (
                  <>Next <ArrowRight className="w-4 h-4" /></>
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
