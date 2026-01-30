import React, { useEffect, useState, useRef } from 'react';
import { generateAIResponse } from '@/lib/gemini';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from 'sonner';
import {
  MapPin,
  Calendar,
  DollarSign,
  Send,
  Bot,
  User,
  Sparkles,
  Plane,
  Hotel,
  Camera,
  Coffee,
  ArrowLeft,
  Clock,
  Sun,
  Cloud,
  Loader2,
  Train,
  Car,
  Edit,
  Download,
  Save,
  X,
  Trash2,
  CheckCircle,
  MessageSquarePlus,
  StickyNote,
  Plus,
  Pencil,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface Trip {
  id: string;
  source: string;
  destination: string;
  startDate: string;
  endDate: string;
  budgetMin: number;
  budgetMax: number;
  travelType: string;
  transportMode?: string;
  travelMood: string[];
  status: string;
  itinerary: any;
  notes?: { id: string; content: string }[];
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const TripDetails: React.FC = () => {
  const { tripId } = useParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [trip, setTrip] = useState<Trip | null>(location.state as Trip || null);
  const [loading, setLoading] = useState(!location.state);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState<Partial<Trip>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Trip Notes State
  const [notes, setNotes] = useState<{ id: string; content: string }[]>([]);
  const [newNote, setNewNote] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState('');

  // Sync notes when trip loads
  useEffect(() => {
    if (trip?.notes) {
      setNotes(trip.notes);
    }
  }, [trip]);

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    const note = {
      id: Date.now().toString(),
      content: newNote.trim(),
    };
    setNotes([...notes, note]);
    setNewNote('');
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter(note => note.id !== id));
  };

  const startEditingNote = (note: { id: string; content: string }) => {
    setEditingNoteId(note.id);
    setEditingNoteContent(note.content);
  };

  const saveEditedNote = () => {
    if (!editingNoteId || !editingNoteContent.trim()) return;
    setNotes(notes.map(note => note.id === editingNoteId ? { ...note, content: editingNoteContent } : note));
    setEditingNoteId(null);
    setEditingNoteContent('');
  };

  const handleSaveNotes = async () => {
    if (!tripId) return;
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        notes: notes
      });
      // Update local trip state
      setTrip(prev => prev ? { ...prev, notes } : null);
      toast.success(t('trip.notes.saved'));
    } catch (error) {
      console.error('Error saving notes:', error);
      toast.error('Failed to save notes');
    }
  };

  useEffect(() => {
    if (!tripId) return;

    const unsubscribe = onSnapshot(doc(db, 'trips', tripId), (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        setTrip(prev => ({ ...prev, id: docSnapshot.id, ...data } as Trip));
        if (!isEditing) {
          setEditData({ id: docSnapshot.id, ...data } as Trip);
        }


        setLoading(false);
      } else {
        // Only stop loading if we don't have local state (meaning it's a true 404)
        // If we have local state, we're likely in the optimistic update phase or offline
        if (!location.state) {
          console.log("Trip not found in DB and no local state");
          setLoading(false);
        } else {
          console.log("Trip not found in DB yet, keeping local optimistic state");
        }
      }
    }, (error) => {
      console.error("Error fetching trip:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [tripId]);

  // Messages Listener
  // Init Chat with Welcome Message
  useEffect(() => {
    if (trip && messages.length === 0) {
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: t('trip.chat.welcome').replace('{dest}', trip.destination),
        timestamp: new Date()
      }]);
    }
  }, [trip]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getDaysBetween = (start: string, end: string) => {
    return Math.ceil(
      (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;
  };

  const handleSendMessage = async (textOverride?: string) => {
    const text = textOverride || inputMessage;
    if (!text.trim() || sending || !tripId) return;

    setInputMessage('');
    setSending(true);

    try {
      // 1. Add User Message Locally
      const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: text,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, userMsg]);

      // 2. Get AI Response
      // Convert existing messages to chat history format
      const history = messages.map(m => ({
        role: m.role,
        content: m.content
      })) as any[];

      const responseContent = await generateAIResponse(text, {
        type: 'trip-assistant',
        tripDetails: trip,
        history: history
      });

      // 3. Add Assistant Message Locally
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMsg]);

    } catch (e) {
      console.error(e);
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = async () => {
    if (!trip) return;

    if (!window.confirm("Start a new chat? This will clear the current conversation.")) return;

    setMessages([{
      id: Date.now().toString(),
      role: 'assistant',
      content: t('trip.chat.welcome').replace('{dest}', trip.destination),
      timestamp: new Date()
    }]);

    toast.success("New chat started");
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

  // Generate sample itinerary based on trip data
  const generateSampleItinerary = () => {
    if (!trip) return [];

    const days = getDaysBetween(trip.startDate, trip.endDate);
    const itinerary = [];

    for (let i = 0; i < days; i++) {
      const date = new Date(trip.startDate);
      date.setDate(date.getDate() + i);

      itinerary.push({
        day: i + 1,
        date: date.toISOString().split('T')[0],
        activities: [
          {
            time: '08:00',
            title: i === 0 ? t('itinerary.arrival') : t('itinerary.breakfast'),
            type: i === 0 ? 'transport' : 'food',
            icon: i === 0 ? Plane : Coffee,
          },
          {
            time: '10:00',
            title: `${t('itinerary.explore')} ${trip.destination} ${i === 0 ? t('itinerary.cityCenter') : t('itinerary.attractions')}`,
            type: 'activity',
            icon: Camera,
          },
          {
            time: '14:00',
            title: t('itinerary.lunch'),
            type: 'food',
            icon: Coffee,
          },
          {
            time: '16:00',
            title: trip.travelMood.includes('adventure')
              ? t('itinerary.adventure')
              : trip.travelMood.includes('relaxation')
                ? t('itinerary.spa')
                : t('itinerary.culture'),
            type: 'activity',
            icon: Camera,
          },
          {
            time: '19:00',
            title: t('itinerary.dinner'),
            type: 'food',
            icon: Coffee,
          },
        ],
      });
    }

    return itinerary;
  };

  const handleCompleteTrip = async () => {
    if (!tripId || !user) return;

    if (!window.confirm("Mark this trip as completed?")) return;

    try {
      await updateDoc(doc(db, 'trips', tripId), {
        status: 'completed'
      });

      setTrip(prev => prev ? ({ ...prev, status: 'completed' }) : null);
      toast.success("Trip marked as completed!");

      // Email Notification
      // Email Notification
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const prefs = userDoc.data().preferences;
          if (prefs?.emailCompleted && user.email) {
            toast.info('Sending completion email...');

            const emailHtml = `
              <div style="font-family: sans-serif; padding: 20px; color: #333;">
                <h1 style="color: #16a34a;">Welcome Back!</h1>
                <p>We hope you enjoyed your trip to <strong>${trip?.destination}</strong>.</p>
                <p>Your trip has been marked as completed.</p>
                <div style="margin-top: 20px;">
                  <a href="${window.location.origin}/trip/${tripId}" style="background-color: #16a34a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Trip Memories</a>
                </div>
                <p style="margin-top: 20px;">We'd love to hear about your experience!</p>
              </div>
            `;

            // Use EmailJS logic
            try {
              const { sendEmail } = await import('@/lib/mail-service');
              const result = await sendEmail(
                user.email,
                user.displayName || 'Traveler',
                `Trip Completed: ${trip?.destination}`,
                emailHtml
              );

              if (result.success) {
                toast.success('Completion email sent successfully!');
              } else {
                console.error('EmailJS Error:', result.error);
                toast.error('Failed to send email. Check console.');
              }
            } catch (err) {
              console.error('EmailJS Import Error:', err);
            }

          }
        }
      } catch (emailError) {
        console.error("Error sending completion email", emailError);
        toast.error("Failed to send completion email");
      }

    } catch (error) {
      console.error("Error completing trip:", error);
      toast.error("Failed to update trip status");
    }
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('trip-details-content');
    if (!element) return;

    const toastId = toast.loading('Generating PDF...');

    try {
      const canvas = await html2canvas(element, {
        scale: 1, // Reduced for speed
        logging: false,
        useCORS: true,
        windowHeight: element.scrollHeight,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.8);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      // First page
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      // Subsequent pages if content overflows
      while (heightLeft >= 0) {
        position = position - 295;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      pdf.save(`${trip?.destination || 'Trip'}_Itinerary.pdf`);

      toast.dismiss(toastId);
      toast.success('PDF downloaded successfully!');

    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.dismiss(toastId);
      toast.error('Failed to generate PDF');
    }
  };

  const handleSaveChanges = async () => {
    if (!tripId || !editData) return;

    // Quick validation
    if (!editData.destination || !editData.source || !editData.startDate || !editData.endDate) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'trips', tripId), {
        destination: editData.destination,
        source: editData.source,
        startDate: editData.startDate,
        endDate: editData.endDate,
        budgetMin: Number(editData.budgetMin),
        budgetMax: Number(editData.budgetMax),
        transportMode: editData.transportMode,
      });
      setIsEditing(false);
      toast.success('Trip updated successfully!');
    } catch (error) {
      console.error('Error updating trip:', error);
      toast.error('Failed to update trip');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">{t('trip.loading')}</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">{t('trip.notFound')}</h1>
          <Button onClick={() => navigate('/dashboard')}>{t('trip.back')}</Button>
        </div>
      </div>
    );
  }

  const itinerary = generateSampleItinerary();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <div className="flex justify-between items-center mb-6">
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t('trip.back')}
            </Button>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setIsEditing(false);
                      setEditData(trip || {});
                    }}
                  >
                    <X className="w-4 h-4 mr-2" />
                    {t('trip.cancel')}
                  </Button>
                  <Button
                    onClick={handleSaveChanges}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {t('trip.save')}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditData(trip || {});
                    setIsEditing(true);
                    toast.info('Edit mode enabled');
                  }}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  {t('trip.edit')}
                </Button>
              )}

              {/* Trip Notes Dialog */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <StickyNote className="w-4 h-4 mr-2" />
                    {t('trip.notes.title')}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px] bg-background text-foreground border-border">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <StickyNote className="w-5 h-5" />
                      {t('trip.notes.title')}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    {/* Add New Note */}
                    <div className="flex gap-2">
                      <Input
                        placeholder={t('trip.notes.placeholder')}
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                        className="bg-muted/50"
                      />
                      <Button onClick={handleAddNote} size="icon" disabled={!newNote.trim()}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Notes List */}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {notes.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-xl">
                          <p className="text-sm">{t('trip.notes.emptyTitle')}</p>
                          <p className="text-xs">{t('trip.notes.emptyDesc')}</p>
                        </div>
                      )}
                      {notes.map((note, index) => (
                        <div key={note.id} className="flex gap-2 items-start p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors group border border-border/50">
                          <span className="text-sm font-bold text-muted-foreground mt-2 min-w-[1.5rem]">{index + 1}.</span>
                          <div className="flex-1">
                            {editingNoteId === note.id ? (
                              <div className="flex gap-2 py-1">
                                <Textarea
                                  value={editingNoteContent}
                                  onChange={(e) => setEditingNoteContent(e.target.value)}
                                  className="min-h-[2.5rem] text-sm bg-background resize-none"
                                  autoFocus
                                />
                                <div className="flex flex-col gap-1">
                                  <Button size="icon" className="h-7 w-7 bg-green-600 hover:bg-green-700 text-white" onClick={saveEditedNote}>
                                    <CheckCircle className="w-3 h-3" />
                                  </Button>
                                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingNoteId(null)}>
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm leading-relaxed whitespace-pre-wrap py-1.5 text-foreground">{note.content}</p>
                            )}
                          </div>
                          {editingNoteId !== note.id && (
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity self-start mt-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 hover:bg-primary/10 hover:text-primary"
                                onClick={() => startEditingNote(note)}
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30"
                                onClick={() => handleDeleteNote(note.id)}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Save Button */}
                    <div className="pt-2 border-t mt-2">
                      <Button className="w-full" onClick={handleSaveNotes}>
                        <Save className="w-4 h-4 mr-2" />
                        {t('trip.notes.save')}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              {!isEditing && trip.status !== 'completed' && (
                <Button
                  variant="outline"
                  className="border-green-600 text-green-600 hover:bg-green-50"
                  onClick={handleCompleteTrip}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {t('trip.complete')}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={handleDownloadPDF}
              >
                <Download className="w-4 h-4 mr-2" />
                {t('trip.download')}
              </Button>
              <Button
                variant="hero"
                onClick={async () => {
                  if (!tripId) return;
                  try {
                    await updateDoc(doc(db, 'trips', tripId), {
                      status: 'saved'
                    });
                    toast.success('Trip saved successfully to your history!');
                  } catch (error) {
                    console.error('Error saving trip:', error);
                    toast.error('Failed to save trip');
                  }
                }}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {t('trip.saveTrip')}
              </Button>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6" id="trip-details-content">
              {/* Trip Header */}
              <div className="glass-card p-8 rounded-3xl">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                  <div>
                    {isEditing ? (
                      <div className="space-y-3 mb-2">
                        <div>
                          <label className="text-xs text-muted-foreground ml-1">{t('trip.destination')}</label>
                          <Input
                            value={editData.destination || ''}
                            onChange={e => setEditData({ ...editData, destination: e.target.value })}
                            className="text-lg font-bold bg-background/80 backdrop-blur-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground ml-1">{t('trip.source')}</label>
                          <Input
                            value={editData.source || ''}
                            onChange={e => setEditData({ ...editData, source: e.target.value })}
                            className="bg-background/80 backdrop-blur-sm"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
                          {trip.destination}
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {t('trip.from')} {trip.source}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {trip.travelMood.map((mood) => (
                      <span
                        key={mood}
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getMoodColor(mood)}`}
                      >
                        {mood.charAt(0).toUpperCase() + mood.slice(1)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="p-4 rounded-2xl bg-muted/50">
                    <Calendar className="w-5 h-5 text-primary mb-2" />
                    <p className="text-xs text-muted-foreground">{t('trip.dates')}</p>
                    {isEditing ? (
                      <div className="flex flex-col gap-1 mt-1">
                        <Input
                          type="date"
                          className="h-8 text-xs px-2 bg-background/80 backdrop-blur-sm"
                          value={editData.startDate || ''}
                          onChange={e => setEditData({ ...editData, startDate: e.target.value })}
                        />
                        <Input
                          type="date"
                          className="h-8 text-xs px-2 bg-background/80 backdrop-blur-sm"
                          value={editData.endDate || ''}
                          onChange={e => setEditData({ ...editData, endDate: e.target.value })}
                        />
                      </div>
                    ) : (
                      <p className="font-semibold text-foreground">
                        {getDaysBetween(trip.startDate, trip.endDate)} days
                      </p>
                    )}
                  </div>
                  <div className="p-4 rounded-2xl bg-muted/50">
                    <DollarSign className="w-5 h-5 text-forest mb-2" />
                    <p className="text-xs text-muted-foreground">{t('trip.budget')}</p>
                    {isEditing ? (
                      <div className="flex flex-col gap-1 mt-1">
                        <Input
                          type="number"
                          className="h-8 text-xs px-2 bg-background/80 backdrop-blur-sm"
                          placeholder="Min"
                          value={editData.budgetMin || ''}
                          onChange={e => setEditData({ ...editData, budgetMin: Number(e.target.value) })}
                        />
                        <Input
                          type="number"
                          className="h-8 text-xs px-2 bg-background/80 backdrop-blur-sm"
                          placeholder="Max"
                          value={editData.budgetMax || ''}
                          onChange={e => setEditData({ ...editData, budgetMax: Number(e.target.value) })}
                        />
                      </div>
                    ) : (
                      <p className="font-semibold text-foreground">
                        ₹{trip.budgetMin} - ₹{trip.budgetMax}
                      </p>
                    )}
                  </div>
                  <div className="p-4 rounded-2xl bg-muted/50">
                    <Sun className="w-5 h-5 text-sunset mb-2" />
                    <p className="text-xs text-muted-foreground">{t('trip.weather')}</p>
                    <p className="font-semibold text-foreground">25°C Sunny</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-muted/50">
                    <Clock className="w-5 h-5 text-coral mb-2" />
                    <p className="text-xs text-muted-foreground">{t('trip.starts')}</p>
                    <p className="font-semibold text-foreground">
                      {new Date(trip.startDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-muted/50">
                    {trip.transportMode === 'train' ? (
                      <Train className="w-5 h-5 text-blue-500 mb-2" />
                    ) : trip.transportMode === 'road' ? (
                      <Car className="w-5 h-5 text-orange-500 mb-2" />
                    ) : (
                      <Plane className="w-5 h-5 text-sky-500 mb-2" />
                    )}
                    <p className="text-xs text-muted-foreground">{t('trip.transport')}</p>
                    {isEditing ? (
                      <div className="mt-1">
                        <Select
                          value={editData.transportMode || 'flight'}
                          onValueChange={(value) => setEditData({ ...editData, transportMode: value })}
                        >
                          <SelectTrigger className="h-8 text-xs bg-background/80 backdrop-blur-sm">
                            <SelectValue placeholder="Select transport" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="flight">{t('plan.mode.flight')}</SelectItem>
                            <SelectItem value="train">{t('plan.mode.train')}</SelectItem>
                            <SelectItem value="road">{t('plan.mode.road')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <p className="font-semibold text-foreground">
                        {trip.transportMode === 'train'
                          ? t('plan.mode.train')
                          : trip.transportMode === 'road'
                            ? t('plan.mode.road')
                            : t('plan.mode.flight')}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Itinerary Timeline */}
              <div className="glass-card p-8 rounded-3xl">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-foreground">
                      {t('trip.itinerary')}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {t('trip.itineraryDesc')}
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  {itinerary.map((day, dayIndex) => (
                    <div
                      key={day.day}
                      className="animate-fade-in"
                      style={{ animationDelay: `${dayIndex * 0.1}s` }}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                          {day.day}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">
                            {t('trip.day')} {day.day}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(day.date)}
                          </p>
                        </div>
                      </div>

                      <div className="ml-4 pl-4 border-l-2 border-border space-y-4">
                        {day.activities.map((activity, actIndex) => (
                          <div
                            key={actIndex}
                            className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                              <activity.icon className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground mb-1">
                                {activity.time}
                              </p>
                              <p className="font-medium text-foreground">
                                {activity.title}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat Sidebar */}
            <div className="lg:col-span-1">
              <div className="glass-card rounded-3xl overflow-hidden sticky top-24 flex flex-col h-[calc(100vh-8rem)] z-10">
                {/* Chat Header */}
                <div className="p-4 border-b border-border bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center">
                      <Bot className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{t('trip.assistant')}</p>
                      <p className="text-xs text-muted-foreground">
                        {t('trip.assistantDesc')}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-auto text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full"
                      onClick={handleNewChat}
                      title="New Chat"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                    </Button>

                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''
                        }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'hero-gradient text-primary-foreground'
                          }`}
                      >
                        {message.role === 'user' ? (
                          <User className="w-4 h-4" />
                        ) : (
                          <Bot className="w-4 h-4" />
                        )}
                      </div>
                      <div
                        className={`max-w-[80%] p-3 rounded-2xl ${message.role === 'user'
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-muted text-foreground rounded-bl-md'
                          }`}
                      >
                        <p className="text-sm">{message.content}</p>
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full hero-gradient flex items-center justify-center">
                        <Bot className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div className="bg-muted p-3 rounded-2xl rounded-bl-md">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse" />
                          <div className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse delay-100" />
                          <div className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse delay-200" />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-border">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex gap-2"
                  >
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder={t('trip.typeMessage')}
                      className="flex-1"
                      disabled={sending}
                    />
                    <Button
                      type="submit"
                      variant="hero"
                      size="icon"
                      disabled={!inputMessage.trim() || sending}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {['More relaxing', 'Add food spots', 'Reduce budget'].map(
                      (suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => handleSendMessage(suggestion)}
                          className="text-xs px-3 py-1.5 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {suggestion}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div >
  );
};

export default TripDetails;
