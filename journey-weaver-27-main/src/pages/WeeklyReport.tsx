
import React, { useMemo } from 'react';
import { useUsageTracker, DailyUsage } from '@/contexts/UsageTrackerContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowLeft, Share2, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const WeeklyReport: React.FC = () => {
    const { weeklyData } = useUsageTracker();
    const navigate = useNavigate();

    // ensure we have data for the last 7 days including today
    const chartData = useMemo(() => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 6);

        const data = [];
        let totalSeconds = 0;

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            const usage = weeklyData.find(u => u.date === dateStr);
            const seconds = usage ? usage.totalSeconds : 0;
            totalSeconds += seconds;

            data.push({
                day: days[d.getDay()],
                date: dateStr,
                seconds: seconds,
                hours: (seconds / 3600).toFixed(1),
                rawUsage: usage // keep reference for heatmap
            });
        }

        return { data, totalSeconds, averageSeconds: totalSeconds / 7 };
    }, [weeklyData]);

    const formatTime = (totalSeconds: number) => {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        return `${hours}hr ${minutes > 0 ? `${minutes}m` : ''}`;
    };

    // Helper for heatmap colors
    const getIntensityColor = (seconds: number) => {
        if (seconds === 0) return 'bg-muted'; // No data/usage
        if (seconds < 600) return 'bg-blue-200 dark:bg-blue-900'; // < 10 mins
        if (seconds < 1800) return 'bg-blue-400 dark:bg-blue-700'; // < 30 mins
        if (seconds < 3600) return 'bg-blue-600 dark:bg-blue-600'; // < 1 hour
        return 'bg-blue-800 dark:bg-blue-500'; // > 1 hour (intense)
    };

    return (
        <div className="min-h-screen bg-background text-foreground p-4 pb-20 pt-20">
            <div className="max-w-md mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="hover:bg-muted">
                        <ArrowLeft className="w-6 h-6" />
                    </Button>
                    <h1 className="text-xl font-bold">Weekly report</h1>
                    <Button variant="ghost" size="icon" className="hover:bg-muted">
                        <Share2 className="w-5 h-5" />
                    </Button>
                </div>

                <div className="text-sm text-muted-foreground mb-4 px-2">
                    {chartData.data[0].date} - {chartData.data[chartData.data.length - 1].date}
                </div>

                {/* Main Card - Daily Average */}
                <Card className="overflow-hidden">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-4xl font-bold">
                            {formatTime(chartData.averageSeconds).split(' ')[0]}
                            <span className="text-lg font-normal text-muted-foreground ml-2">
                                {formatTime(chartData.averageSeconds).split(' ')[1] || ''}
                            </span>
                        </CardTitle>
                        <CardDescription>Daily average screen time</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[200px] w-full mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData.data}>
                                    <XAxis
                                        dataKey="day"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                                        dy={10}
                                    />
                                    {/* Dashed Average Line Simulation */}
                                    <Tooltip
                                        cursor={{ fill: 'hsl(var(--muted))', opacity: 0.2 }}
                                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                                        itemStyle={{ color: 'hsl(var(--primary))' }}
                                        formatter={(value: any) => [`${value}h`, 'Screen Time']}
                                    />
                                    <Bar dataKey="hours" radius={[4, 4, 4, 4]} barSize={20}>
                                        {chartData.data.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill="hsl(var(--primary))" />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Insight Card */}
                <Card>
                    <CardContent className="pt-6">
                        <p className="text-sm text-muted-foreground mb-6">
                            Your daily average is {formatTime(chartData.averageSeconds)}.
                            {chartData.averageSeconds < 3600 * 5
                                ? " Great job keeping your screen time balanced!"
                                : " You've been quite active this week."}
                        </p>
                        <div className="flex gap-1 h-3 rounded-full overflow-hidden bg-muted">
                            <div className="bg-primary w-[40%]" />
                            <div className="bg-muted-foreground/30 w-[60%]" />
                        </div>
                        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                            <span>Screen on: {formatTime(chartData.totalSeconds)}</span>
                            <span>Screen off: Many hours</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Peak Usage Heatmap */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-medium">Peak usage times</CardTitle>
                        <div className="flex justify-between items-end">
                            <div className="text-3xl font-bold mt-2">
                                {formatTime(chartData.totalSeconds)}
                            </div>
                            <div className="text-xs text-muted-foreground mb-1">Total screen time</div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {/* Legend */}
                        <div className="flex gap-4 text-[10px] text-muted-foreground mb-4 justify-start">
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-muted"></div> 0-15m</div>
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-200 dark:bg-blue-900"></div> 15-30m</div>
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-400 dark:bg-blue-700"></div> 30-45m</div>
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-500"></div> 45-60m</div>
                        </div>

                        {/* Grid */}
                        <div className="grid grid-cols-[auto_1fr] gap-2">
                            {/* Y Axis Labels (Days) */}
                            <div className="flex flex-col justify-between text-xs text-muted-foreground py-1">
                                {chartData.data.map(d => <span key={d.day}>{d.day.charAt(0)}</span>)}
                            </div>

                            {/* Heatmap Columns */}
                            <div className="grid grid-rows-[repeat(7,minmax(0,1fr))] gap-1">
                                {chartData.data.map((dayData, i) => (
                                    <div key={i} className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-[1px] h-4">
                                        {Array.from({ length: 24 }).map((_, hour) => {
                                            const hourlySeconds = dayData.rawUsage?.hourlyUsage[hour] || 0;
                                            return (
                                                <div
                                                    key={hour}
                                                    className={`rounded-[1px] ${getIntensityColor(hourlySeconds)}`}
                                                    title={`${dayData.day} ${hour}:00 - ${Math.floor(hourlySeconds / 60)}m`}
                                                />
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* X Axis Labels (Hours) */}
                        <div className="flex justify-between text-xs text-muted-foreground mt-2 pl-6">
                            <span>0</span>
                            <span>6</span>
                            <span>12</span>
                            <span>18</span>
                            <span>24 h</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default WeeklyReport;
