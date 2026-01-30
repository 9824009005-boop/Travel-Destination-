
import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import { Calendar } from '@/components/ui/calendar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from '@/contexts/LanguageContext';

const holidays = [
    { name: "hol.republic", date: "26 January", type: "cal.type.national" },
    { name: "hol.baisakhi", date: "13 / 14 April", type: "cal.type.festival" },
    { name: "hol.ambedkar", date: "14 April", type: "cal.type.observance" },
    { name: "hol.labour", date: "1 May", type: "cal.type.observance" },
    { name: "hol.independence", date: "15 August", type: "cal.type.national" },
    { name: "hol.gandhi", date: "2 October", type: "cal.type.national" },
    { name: "hol.christmas", date: "25 December", type: "cal.type.religious" },

    // Variable Dates
    { name: "hol.makar", date: "January", type: "cal.type.festival" },
    { name: "hol.shivaratri", date: "February / March", type: "cal.type.religious" },
    { name: "hol.holi", date: "March", type: "cal.type.festival" },
    { name: "hol.goodfriday", date: "March / April", type: "cal.type.religious" },
    { name: "hol.easter", date: "March / April", type: "cal.type.religious" },
    { name: "hol.ugadi", date: "March / April", type: "cal.type.regional" },
    { name: "hol.ramnavami", date: "March / April", type: "cal.type.religious" },
    { name: "hol.puthandu", date: "April", type: "cal.type.regional" },
    { name: "hol.bihu", date: "April", type: "cal.type.regional" },
    { name: "hol.eidfitr", date: "cal.moon", type: "cal.type.religious" },
    { name: "hol.bakrid", date: "cal.moon", type: "cal.type.religious" },
    { name: "hol.raksha", date: "August", type: "cal.type.festival" },
    { name: "hol.janmashtami", date: "August", type: "cal.type.religious" },
    { name: "hol.onam", date: "August / September", type: "cal.type.regional" },
    { name: "hol.ganesh", date: "August / September", type: "cal.type.religious" },
    { name: "hol.milad", date: "cal.moon", type: "cal.type.religious" },
    { name: "hol.navratri", date: "September / October", type: "cal.type.festival" },
    { name: "hol.dussehra", date: "October", type: "cal.type.festival" },
    { name: "hol.karva", date: "October", type: "cal.type.festival" },
    { name: "hol.diwali", date: "October / November", type: "cal.type.festival" },
    { name: "hol.gurunanak", date: "November", type: "cal.type.religious" },
    { name: "hol.chhath", date: "October / November", type: "cal.type.regional" },
];

const HolidayCalendar: React.FC = () => {
    const [date, setDate] = useState<Date | undefined>(new Date());
    const { t, language } = useLanguage();

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="pt-24 pb-12 bg-gradient-to-b from-primary/5 to-background">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-10">
                        <h1 className="font-display text-4xl font-bold text-foreground mb-4">{t('cal.title')}</h1>
                        <p className="text-muted-foreground">{t('cal.subtitle')}</p>
                    </div>

                    <Tabs defaultValue="calendar" className="w-full max-w-4xl mx-auto">
                        <TabsList className="grid w-full grid-cols-2 mb-8 h-auto p-1 bg-muted/50 backdrop-blur-sm rounded-xl">
                            <TabsTrigger value="calendar" className="py-3 text-lg rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all text-foreground data-[state=active]:text-foreground">
                                📅 {t('cal.tab.calendar')}
                            </TabsTrigger>
                            <TabsTrigger value="holidays" className="py-3 text-lg rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all text-foreground data-[state=active]:text-foreground">
                                🎉 {t('cal.tab.holidays')}
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="calendar" className="animate-fade-in">
                            <Card className="border-none shadow-xl bg-card/80 backdrop-blur">
                                <CardContent className="p-8 flex flex-col md:flex-row items-center justify-center gap-8">
                                    <div className="p-4 bg-background rounded-2xl shadow-inner inline-block">
                                        <Calendar
                                            mode="single"
                                            selected={date}
                                            onSelect={setDate}
                                            className="rounded-md border p-4 pointer-events-auto bg-card text-card-foreground"
                                        />
                                    </div>
                                    <div className="hidden md:block max-w-xs text-left">
                                        <h3 className="text-xl font-bold mb-2 text-foreground">{t('cal.selectedDate')}</h3>
                                        <p className="text-xl sm:text-3xl text-primary font-display mb-4">
                                            {date ? date.toLocaleDateString(language === 'en' ? 'en-US' : language === 'hi' ? 'hi-IN' : 'te-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : t('cal.noDate')}
                                        </p>
                                        <p className="text-muted-foreground text-sm">
                                            {t('cal.date hint')}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="holidays" className="animate-fade-in">
                            <Card className="border-none shadow-xl bg-card/80 backdrop-blur">
                                <CardHeader>
                                    <CardTitle>{t('cal.listTitle')}</CardTitle>
                                    <CardDescription>{t('cal.listDesc')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ScrollArea className="h-[600px] pr-4">
                                        <div className="grid gap-4">
                                            {holidays.map((holiday, index) => {
                                                const isMoon = holiday.date === 'cal.moon';

                                                // Type colors mapping
                                                let typeColorClass = 'bg-blue-100 text-blue-600';
                                                if (holiday.type.includes('national')) typeColorClass = 'bg-orange-100 text-orange-600';
                                                else if (holiday.type.includes('religious')) typeColorClass = 'bg-purple-100 text-purple-600';
                                                else if (holiday.type.includes('festival')) typeColorClass = 'bg-pink-100 text-pink-600';

                                                return (
                                                    <div
                                                        key={index}
                                                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-card hover:bg-muted/50 hover:shadow-md transition-all duration-300"
                                                    >
                                                        <div className="flex gap-4 items-center mb-2 sm:mb-0">
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${typeColorClass}`}>
                                                                {t(holiday.name).charAt(0)}
                                                            </div>
                                                            <div>
                                                                <h3 className="font-semibold text-foreground">{t(holiday.name)}</h3>
                                                                <p className="text-xs text-muted-foreground">{t(holiday.type)}</p>
                                                            </div>
                                                        </div>
                                                        <Badge variant="secondary" className="w-fit text-sm font-medium px-4 py-1">
                                                            {isMoon ? t('cal.moon') : holiday.date}
                                                        </Badge>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </ScrollArea>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
};

export default HolidayCalendar;
