import React, { useState } from 'react';
import { generateAIResponse } from '@/lib/gemini';
import Navbar from '@/components/Navbar';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
    User, Mail, Settings, LogOut, Edit2, MapPin,
    CreditCard, Bell, Shield, Train, Plane, Bus,
    Ticket, ChevronRight, Phone, Globe, Loader2, Camera,
    LifeBuoy, HelpCircle, Send, Bot, MessageCircle, AlertCircle, Trash2
} from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from '@/components/ui/button';

import { db, auth } from '@/lib/firebase';
import { reauthenticateWithCredential, EmailAuthProvider, updatePassword } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, addDoc, onSnapshot, query, orderBy, Timestamp, getDocs, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/components/ui/use-toast';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Profile: React.FC = () => {
    const { user, logout } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Profile Data State
    const [profileData, setProfileData] = useState({
        name: '',
        phone: '',
        bio: '',
        location: '',
        photoURL: '',
        gender: '',
        age: ''
    });

    // Support Chat State
    const [supportMessages, setSupportMessages] = useState<any[]>([]);
    const [supportInput, setSupportInput] = useState('');
    const supportScrollRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (supportScrollRef.current) {
            supportScrollRef.current.scrollTop = supportScrollRef.current.scrollHeight;
        }
    }, [supportMessages]);

    // Initialize Support Chat
    React.useEffect(() => {
        if (supportMessages.length === 0) {
            setSupportMessages([
                { id: 'welcome', role: 'assistant', content: t('support.welcome'), timestamp: new Date() }
            ]);
        }
    }, []);

    const handleSupportSendMessage = async () => {
        if (!supportInput.trim()) return;

        const text = supportInput;
        setSupportInput('');

        try {
            // 1. Add User Message Locally
            const userMsg = {
                id: Date.now().toString(),
                role: 'user',
                content: text,
                timestamp: new Date()
            };
            setSupportMessages(prev => [...prev, userMsg]);

            // 2. Get AI Response
            const history = supportMessages.map(m => ({
                role: m.role,
                content: m.content
            })) as any[];

            const replyText = await generateAIResponse(text, {
                type: 'support',
                userProfile: profileData,
                history: history
            });

            // 3. Add Assistant Message Locally
            const aiMsg = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: replyText,
                timestamp: new Date()
            };
            setSupportMessages(prev => [...prev, aiMsg]);

        } catch (error) {
            console.error("Support Chat Error:", error);
            toast({
                title: "Error",
                description: "Failed to send message.",
                variant: "destructive"
            });
        }
    };

    const handleClearSupportChat = async () => {
        const confirmClear = window.confirm("Start a new chat? This will clear the current conversation.");
        if (!confirmClear) return;

        setSupportMessages([
            { id: Date.now().toString(), role: 'assistant', content: t('support.welcome'), timestamp: new Date() }
        ]);

        toast({
            title: t('support.newChatTitle'),
            description: t('support.newChatDesc'),
        });
    };

    // Preferences State
    const [preferences, setPreferences] = useState({
        notifications: true,
        newsletter: false,
        emailCreated: false,
        emailCompleted: false,
        publicProfile: true,
        travelStyle: [] as string[],
        dietary: ''
    });

    // Password Update State
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [passLoading, setPassLoading] = useState(false);

    // Fetch data from Firestore
    React.useEffect(() => {
        const fetchUserData = async () => {
            if (!user) return;
            try {
                const docRef = doc(db, 'users', user.uid);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setProfileData({
                        name: data.profile?.name || user.displayName || 'Traveler',
                        phone: data.profile?.phone || '',
                        bio: data.profile?.bio || 'Passionate explorer falling in love with the world, one trip at a time.',
                        location: data.profile?.location || '',
                        photoURL: data.profile?.photoURL || user.photoURL || '',
                        gender: data.profile?.gender || '',
                        age: data.profile?.age || ''
                    });
                    setPreferences({
                        notifications: data.preferences?.notifications ?? true,
                        newsletter: data.preferences?.newsletter ?? false,
                        emailCreated: data.preferences?.emailCreated ?? false,
                        emailCompleted: data.preferences?.emailCompleted ?? false,
                        publicProfile: data.preferences?.publicProfile ?? true,
                        travelStyle: data.preferences?.travelStyle || ['Adventure', 'Nature'],
                        dietary: data.preferences?.dietary || 'Vegetarian'
                    });
                } else {
                    // Initialize with defaults if no doc exists
                    setProfileData(prev => ({ ...prev, name: user.displayName || 'Traveler' }));
                }
            } catch (error) {
                console.error("Error fetching user data:", error);
                toast({
                    title: "Error",
                    description: "Failed to load profile data.",
                    variant: "destructive"
                });
            }
        };

        fetchUserData();
    }, [user, toast]);


    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    const handleSaveProfile = async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                profile: profileData
            }, { merge: true });

            setIsEditing(false);
            toast({
                title: "Profile Updated",
                description: "Your profile information has been saved successfully.",
            });
        } catch (error) {
            console.error("Error updating profile:", error);
            toast({
                title: "Error",
                description: "Failed to update profile.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSavePreferences = async () => {
        if (!user) return;
        try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                preferences: preferences
            }, { merge: true });

            toast({
                title: "Preferences Saved",
                description: "Your travel preferences have been updated.",
            });
        } catch (error) {
            console.error("Error updating preferences:", error);
            toast({
                title: "Error",
                description: "Failed to update preferences.",
                variant: "destructive"
            });
        }
    };

    const togglePreference = async (key: keyof typeof preferences, value: boolean) => {
        const newPreferences = { ...preferences, [key]: value };
        setPreferences(newPreferences);
        // Auto-save for toggles
        if (!user) return;
        try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                preferences: newPreferences
            }, { merge: true });
        } catch (error) {
            console.error("Error auto-saving preference:", error);
        }
    };

    const handleUpdatePassword = async () => {
        if (!user || !user.email) return;
        if (newPassword.length < 6) {
            toast({
                title: "Invalid Password",
                description: "New password must be at least 6 characters long.",
                variant: "destructive"
            });
            return;
        }

        setPassLoading(true);
        try {
            // 1. Re-authenticate
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);

            // 2. Update password
            await updatePassword(user, newPassword);

            toast({
                title: "Success",
                description: "Password updated successfully!",
            });
            setCurrentPassword('');
            setNewPassword('');
        } catch (error: any) {
            console.error("Error updating password:", error);
            let msg = "Failed to update password.";
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
                msg = "Current password is incorrect.";
            } else if (error.code === 'auth/requires-recent-login') {
                msg = "Please log out and log in again before changing your password.";
            }
            toast({
                title: "Error",
                description: msg,
                variant: "destructive"
            });
        } finally {
            setPassLoading(false);
        }
    };

    const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        // Basic size check (limit to 1MB for Firestore base64 storage)
        if (file.size > 1024 * 1024) {
            toast({
                title: "File too large",
                description: "vibes checks failed: Image must be smaller than 1MB",
                variant: "destructive"
            });
            return;
        }

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64String = reader.result as string;

            try {
                // Update local state
                setProfileData(prev => ({ ...prev, photoURL: base64String }));

                // Update Firestore
                const userRef = doc(db, 'users', user.uid);
                await setDoc(userRef, {
                    profile: { ...profileData, photoURL: base64String } // Merge with existing profile data happens via setDoc options if properly structured, but here we need to be careful. 
                    // Actually, we should just merge the specific field.
                    // The setDoc logic in handleSaveProfile uses { merge: true } but sends the whole profileData object.
                    // Let's do a tailored update here. 
                }, { merge: true });

                // Also update 'handleSaveProfile' to include photoURL if it uses profileData state, 
                // but since we update state above, it should be fine. 
                // However, let's just do a specific update here for immediate feedback.
                await setDoc(userRef, {
                    profile: { photoURL: base64String }
                }, { merge: true });

                setIsPhotoDialogOpen(false);
                toast({
                    title: "Photo Updated",
                    description: "Your profile photo has been changed.",
                });
            } catch (error) {
                console.error("Error updating photo:", error);
                toast({
                    title: "Error",
                    description: "Failed to update photo.",
                    variant: "destructive"
                });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleRemovePhoto = async () => {
        if (!user) return;
        try {
            setProfileData(prev => ({ ...prev, photoURL: '' }));
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                profile: { photoURL: '' }
            }, { merge: true });
            setIsPhotoDialogOpen(false);
            toast({
                title: "Photo Removed",
                description: "Your profile photo has been removed.",
            });
        } catch (error) {
            console.error("Error removing photo:", error);
        }
    };


    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="pt-24 pb-12">
                <div className="container mx-auto px-4 max-w-4xl">

                    {/* Profile Header */}
                    <div className="glass-card p-6 md:p-8 rounded-3xl mb-8 animate-fade-in relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-primary/10 to-primary/5 z-0" />
                        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-end gap-6 pt-4">
                            <div className="w-32 h-32 rounded-full border-4 border-white shadow-xl bg-white p-1 relative group cursor-pointer" onClick={() => setIsPhotoDialogOpen(true)}>
                                <Avatar className="w-full h-full">
                                    <AvatarImage src={profileData.photoURL || user?.photoURL || ''} className="object-cover" />
                                    <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                                        {profileData.name.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Camera className="w-8 h-8 text-white" />
                                </div>
                            </div>

                            <Dialog open={isPhotoDialogOpen} onOpenChange={setIsPhotoDialogOpen}>
                                <DialogContent className="sm:max-w-md text-center">
                                    <DialogHeader>
                                        <DialogTitle className="text-center text-xl">Change Profile Photo</DialogTitle>
                                    </DialogHeader>
                                    <div className="flex flex-col gap-3 py-4">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            className="hidden"
                                            accept="image/*"
                                            onChange={handlePhotoUpload}
                                        />
                                        <Button
                                            variant="ghost"
                                            className="text-blue-600 font-semibold hover:text-blue-700 hover:bg-blue-50 w-full"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            Upload Photo
                                        </Button>
                                        <div className="h-px bg-border w-full" />
                                        <Button
                                            variant="ghost"
                                            className="text-red-600 font-semibold hover:text-red-700 hover:bg-red-50 w-full"
                                            onClick={handleRemovePhoto}
                                        >
                                            Remove Current Photo
                                        </Button>
                                    </div>
                                    <DialogFooter className="sm:justify-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => setIsPhotoDialogOpen(false)}
                                            className="w-full"
                                        >
                                            Cancel
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                            <div className="flex-1 text-center md:text-left mb-2">
                                <h1 className="font-display text-3xl font-bold text-foreground mb-1 capitalize">
                                    {profileData.name}
                                    {profileData.age && `, ${profileData.age}`}
                                    {profileData.gender && `, ${profileData.gender}`}
                                </h1>
                                <p className="text-muted-foreground flex items-center justify-center md:justify-start gap-2 mb-3">
                                    <Mail className="w-4 h-4" /> {user?.email}
                                </p>
                                <p className="text-sm text-foreground/80 max-w-md mx-auto md:mx-0">
                                    {profileData.bio}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Dialog open={isEditing} onOpenChange={setIsEditing}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" className="gap-2">
                                            <Edit2 className="w-4 h-4" /> {t('profile.edit')}
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[425px]">
                                        <DialogHeader>
                                            <DialogTitle>{t('profile.edit')}</DialogTitle>
                                            <DialogDescription>
                                                Make changes to your profile here. Click save when you're done.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="grid gap-4 py-4">
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="name" className="text-right">
                                                    {t('profile.name')}
                                                </Label>
                                                <Input
                                                    id="name"
                                                    value={profileData.name}
                                                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                                    className="col-span-3"
                                                />
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="phone" className="text-right">
                                                    {t('profile.phone')}
                                                </Label>
                                                <Input
                                                    id="phone"
                                                    value={profileData.phone}
                                                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                                                    className="col-span-3"
                                                />
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="location" className="text-right">
                                                    {t('profile.location')}
                                                </Label>
                                                <Input
                                                    id="location"
                                                    value={profileData.location}
                                                    onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                                                    className="col-span-3"
                                                />
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="age" className="text-right">
                                                    {t('profile.age')}
                                                </Label>
                                                <Input
                                                    id="age"
                                                    type="number"
                                                    value={profileData.age}
                                                    onChange={(e) => setProfileData({ ...profileData, age: e.target.value })}
                                                    className="col-span-3"
                                                />
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="gender" className="text-right">
                                                    {t('profile.gender')}
                                                </Label>
                                                <div className="col-span-3">
                                                    <Select
                                                        value={profileData.gender}
                                                        onValueChange={(value) => setProfileData({ ...profileData, gender: value })}
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t('profile.gender')} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="Male">{t('profile.gender.male')}</SelectItem>
                                                            <SelectItem value="Female">{t('profile.gender.female')}</SelectItem>
                                                            <SelectItem value="Others">{t('profile.gender.others')}</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="bio" className="text-right">
                                                    {t('profile.bio')}
                                                </Label>
                                                <Textarea
                                                    id="bio"
                                                    value={profileData.bio}
                                                    onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                                                    className="col-span-3"
                                                />
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button type="submit" onClick={handleSaveProfile} disabled={isLoading}>
                                                {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : t('profile.save')}
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Sidebar Menu */}
                        <div className="md:col-span-1 space-y-6">
                            <div className="glass-card p-4 rounded-3xl">
                                <h3 className="font-semibold px-4 mb-2 text-sm text-muted-foreground uppercase tracking-wider">{t('profile.settings')}</h3>
                                <div className="space-y-1">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="ghost" className="w-full justify-start gap-3 text-foreground hover:bg-primary/5 hover:text-primary">
                                                <Settings className="w-4 h-4" />
                                                {t('profile.account')}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>{t('profile.account')}</DialogTitle>
                                                <DialogDescription>Manage your account security and notifications.</DialogDescription>
                                            </DialogHeader>
                                            <div className="space-y-6 py-4">
                                                <div className="flex items-center justify-between">
                                                    <div className="space-y-0.5">
                                                        <Label>{t('profile.settings.push')}</Label>
                                                        <div className="text-xs text-muted-foreground">{t('profile.settings.pushDesc')}</div>
                                                    </div>
                                                    <Switch
                                                        checked={preferences.notifications}
                                                        onCheckedChange={(c) => togglePreference('notifications', c)}
                                                    />
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <div className="space-y-0.5">
                                                        <Label>{t('profile.settings.email')}</Label>
                                                        <div className="text-xs text-muted-foreground">{t('profile.settings.emailDesc')}</div>
                                                    </div>
                                                    <Switch
                                                        checked={preferences.newsletter}
                                                        onCheckedChange={(c) => togglePreference('newsletter', c)}
                                                    />
                                                </div>
                                                <div className="pt-4 border-t">
                                                    <Label className="mb-4 block font-semibold">Email Notifications</Label>
                                                    <div className="flex items-center justify-between mb-4">
                                                        <div className="space-y-0.5">
                                                            <Label>Trip Created</Label>
                                                            <div className="text-xs text-muted-foreground">
                                                                Receive an email at <span className="font-medium text-foreground">{user?.email}</span> when you create a new trip
                                                            </div>
                                                        </div>
                                                        <Switch
                                                            checked={preferences.emailCreated}
                                                            onCheckedChange={(c) => togglePreference('emailCreated', c)}
                                                        />
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <div className="space-y-0.5">
                                                            <Label>Trip Completed</Label>
                                                            <div className="text-xs text-muted-foreground">
                                                                Receive an email at <span className="font-medium text-foreground">{user?.email}</span> when a trip is marked as completed
                                                            </div>
                                                        </div>
                                                        <Switch
                                                            checked={preferences.emailCompleted}
                                                            onCheckedChange={(c) => togglePreference('emailCompleted', c)}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <div className="space-y-0.5">
                                                        <Label>{t('profile.settings.public')}</Label>
                                                        <div className="text-xs text-muted-foreground">{t('profile.settings.publicDesc')}</div>
                                                    </div>
                                                    <Switch
                                                        checked={preferences.publicProfile}
                                                        onCheckedChange={(c) => togglePreference('publicProfile', c)}
                                                    />
                                                </div>
                                                <div className="pt-4 border-t">
                                                    <Label className="mb-2 block">{t('profile.settings.changePass')}</Label>
                                                    <div className="grid gap-2">
                                                        <Input
                                                            type="password"
                                                            placeholder={t('profile.settings.currPass')}
                                                            value={currentPassword}
                                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                                        />
                                                        <Input
                                                            type="password"
                                                            placeholder={t('profile.settings.newPass')}
                                                            value={newPassword}
                                                            onChange={(e) => setNewPassword(e.target.value)}
                                                        />
                                                    </div>
                                                    <Button
                                                        className="mt-2 w-full"
                                                        variant="outline"
                                                        onClick={handleUpdatePassword}
                                                        disabled={passLoading || !currentPassword || !newPassword}
                                                    >
                                                        {passLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                                        {t('profile.settings.updatePass')}
                                                    </Button>
                                                </div>
                                            </div>
                                        </DialogContent>
                                    </Dialog>

                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="ghost" className="w-full justify-start gap-3 text-foreground hover:bg-primary/5 hover:text-primary">
                                                <Globe className="w-4 h-4" />
                                                {t('profile.travelPref')}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>{t('profile.travelPref')}</DialogTitle>
                                                <DialogDescription>Customize how AI plans your trips.</DialogDescription>
                                            </DialogHeader>
                                            <div className="space-y-4 py-4">
                                                <div>
                                                    <Label className="mb-2 block">{t('profile.pref.style')}</Label>
                                                    <div className="flex flex-wrap gap-2">
                                                        {['Adventure', 'Relaxation', 'Cultural', 'Nature', 'Luxury', 'Budget'].map(style => {
                                                            const label = {
                                                                'Adventure': t('mood.adventure'),
                                                                'Relaxation': t('mood.relaxation'),
                                                                'Cultural': t('mood.culture'),
                                                                'Nature': t('mood.nature'),
                                                                'Luxury': t('style.luxury'),
                                                                'Budget': t('style.budget'),
                                                            }[style] || style;
                                                            return (
                                                                <Badge
                                                                    key={style}
                                                                    variant={preferences.travelStyle.includes(style) ? "default" : "outline"}
                                                                    className="cursor-pointer"
                                                                    onClick={() => {
                                                                        const newStyles = preferences.travelStyle.includes(style)
                                                                            ? preferences.travelStyle.filter(s => s !== style)
                                                                            : [...preferences.travelStyle, style];
                                                                        setPreferences({ ...preferences, travelStyle: newStyles });
                                                                    }}
                                                                >
                                                                    {label}
                                                                </Badge>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                                <div>
                                                    <Label className="mb-2 block">{t('profile.pref.dietary')}</Label>
                                                    <Input
                                                        value={preferences.dietary}
                                                        onChange={(e) => setPreferences({ ...preferences, dietary: e.target.value })}
                                                        placeholder={t('profile.pref.dietaryPlaceholder')}
                                                    />
                                                </div>
                                            </div>
                                            <DialogFooter>
                                                <Button onClick={handleSavePreferences}>{t('profile.pref.save')}</Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>

                            {/* Help Center Section */}
                            <div className="glass-card p-4 rounded-3xl mt-6">
                                <h3 className="font-semibold px-4 mb-2 text-sm text-muted-foreground uppercase tracking-wider">{t('profile.support')}</h3>
                                <div className="space-y-1">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="ghost" className="w-full justify-start gap-3 text-foreground hover:bg-primary/5 hover:text-primary">
                                                <LifeBuoy className="w-4 h-4" />
                                                {t('profile.helpCenter')}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[450px] p-0 gap-0 overflow-hidden rounded-2xl">
                                            <div className="bg-primary/10 p-4 border-b flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-inner">
                                                    <Bot className="w-6 h-6 text-white" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-lg">{t('profile.helpCenter')}</h3>
                                                    <p className="text-xs text-muted-foreground">{t('profile.support')}</p>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="ml-auto text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                                                    onClick={handleClearSupportChat}
                                                    title="Clear History"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>

                                            <div className="h-[400px] flex flex-col bg-background">
                                                <ScrollArea ref={supportScrollRef} className="flex-1 p-4">
                                                    <div className="space-y-4">
                                                        {supportMessages.map((msg) => (
                                                            <div
                                                                key={msg.id}
                                                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                                            >
                                                                <div
                                                                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === 'user'
                                                                        ? 'bg-primary text-primary-foreground rounded-br-none'
                                                                        : 'bg-muted shadow-sm border-transparent rounded-bl-none text-foreground'
                                                                        }`}
                                                                >
                                                                    {msg.content}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </ScrollArea>

                                                <div className="p-4 bg-background border-t">
                                                    <form
                                                        onSubmit={(e) => { e.preventDefault(); handleSupportSendMessage(); }}
                                                        className="flex gap-2"
                                                    >
                                                        <Input
                                                            value={supportInput}
                                                            onChange={(e) => setSupportInput(e.target.value)}
                                                            placeholder={t('support.placeholder')}
                                                            className="flex-1 rounded-full bg-muted/50"
                                                        />
                                                        <Button type="submit" size="icon" className="rounded-full shrink-0">
                                                            <Send className="w-4 h-4" />
                                                        </Button>
                                                    </form>
                                                </div>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>


                            <div className="glass-card p-4 rounded-3xl">
                                <Button
                                    variant="ghost"
                                    className="w-full justify-start gap-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={handleLogout}
                                >
                                    <LogOut className="w-4 h-4" />
                                    {t('nav.signout')}
                                </Button>
                            </div>
                        </div>

                        {/* Main Content Area - Bookings */}
                        <div className="md:col-span-2">
                            <Card className="border-none shadow-none bg-transparent">
                                <CardHeader className="px-0 pt-0">
                                    <CardTitle className="text-2xl flex items-center gap-2">
                                        <Ticket className="w-6 h-6 text-primary" />
                                        {t('profile.bookings')}
                                    </CardTitle>
                                    <CardDescription>
                                        {t('profile.manageBookings')}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="px-0">
                                    <Accordion type="single" collapsible className="w-full space-y-4">

                                        {/* Flight Bookings Option */}
                                        <AccordionItem value="flights" className="border rounded-2xl bg-white/50 px-4">
                                            <AccordionTrigger className="hover:no-underline py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center">
                                                        <Plane className="w-5 h-5 text-sky-600" />
                                                    </div>
                                                    <div className="text-left">
                                                        <h4 className="font-semibold">{t('profile.flights')}</h4>
                                                        <p className="text-xs text-muted-foreground">Manage air travel tickets</p>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="pb-4 pt-2">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-sky-500 hover:text-sky-500 hover:bg-sky-50"
                                                        onClick={() => window.open('https://www.ixigo.com/airlines/fly_air-f2', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">ixigo</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on ixigo
                                                        </div>
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-sky-500 hover:text-sky-500 hover:bg-sky-50"
                                                        onClick={() => window.open('https://www.goindigo.in/', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">IndiGo</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on IndiGo
                                                        </div>
                                                    </Button>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>

                                        {/* Bus Bookings Option */}
                                        <AccordionItem value="bus" className="border rounded-2xl bg-white/50 px-4">
                                            <AccordionTrigger className="hover:no-underline py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                                        <Bus className="w-5 h-5 text-orange-600" />
                                                    </div>
                                                    <div className="text-left">
                                                        <h4 className="font-semibold">{t('profile.buses')}</h4>
                                                        <p className="text-xs text-muted-foreground">Intercity bus reservations</p>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="pb-4 pt-2">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-orange-500 hover:text-orange-500 hover:bg-orange-50"
                                                        onClick={() => window.open('https://www.redbus.in/', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">redBus</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on redBus
                                                        </div>
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-orange-500 hover:text-orange-500 hover:bg-orange-50"
                                                        onClick={() => window.open('https://www.abhibus.com/', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">AbhiBus</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on AbhiBus
                                                        </div>
                                                    </Button>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>

                                        {/* Railway Bookings Option */}
                                        <AccordionItem value="railway" className="border rounded-2xl bg-white/50 px-4">
                                            <AccordionTrigger className="hover:no-underline py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                                        <Train className="w-5 h-5 text-blue-600" />
                                                    </div>
                                                    <div className="text-left">
                                                        <h4 className="font-semibold">{t('profile.trains')}</h4>
                                                        <p className="text-xs text-muted-foreground">Train PNR and status</p>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="pb-4 pt-2">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-blue-500 hover:text-blue-500 hover:bg-blue-50"
                                                        onClick={() => window.open('https://railone.co.in/', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">RailOne</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on RailOne
                                                        </div>
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 flex flex-col items-center gap-2 hover:border-blue-500 hover:text-blue-500 hover:bg-blue-50"
                                                        onClick={() => window.open('https://www.irctc.co.in/', '_blank')}
                                                    >
                                                        <div className="font-bold text-lg">IRCTC</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            Book on IRCTC
                                                        </div>
                                                    </Button>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>

                                    </Accordion>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Profile;
