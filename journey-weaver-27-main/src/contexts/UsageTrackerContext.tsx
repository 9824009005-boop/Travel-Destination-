
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNotification } from './NotificationContext';

export interface DailyUsage {
    date: string; // YYYY-MM-DD
    totalSeconds: number;
    hourlyUsage: number[]; // Array of 24 integers, seconds per hour
}

interface UsageTrackerContextType {
    weeklyData: DailyUsage[];
    todayUsage: DailyUsage | null;
    getWeeklyReport: () => { totalTime: string; avgTime: string; peakHour: string };
}

const UsageTrackerContext = createContext<UsageTrackerContextType | undefined>(undefined);

export const UsageTrackerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [usageData, setUsageData] = useState<Record<string, DailyUsage>>({});
    const { addNotification } = useNotification();
    const lastActiveTime = useRef<number>(Date.now());
    const saveInterval = useRef<NodeJS.Timeout | null>(null);

    // Load from local storage on mount
    useEffect(() => {
        const saved = localStorage.getItem('usage_tracker_data');
        if (saved) {
            setUsageData(JSON.parse(saved));
        }
    }, []);

    // Save to local storage whenever data changes
    useEffect(() => {
        if (Object.keys(usageData).length > 0) {
            localStorage.setItem('usage_tracker_data', JSON.stringify(usageData));
        }
    }, [usageData]);

    // Track active time
    useEffect(() => {
        const updateUsage = () => {
            const now = new Date();
            const dateKey = now.toISOString().split('T')[0];
            const currentHour = now.getHours();
            const timeDiff = (Date.now() - lastActiveTime.current) / 1000; // seconds

            // Only count if the time diff is reasonable (e.g. < 5 minutes) to avoid sleep/suspend issues
            // But since this runs every second, it should be small.
            // However, if the tab was inactive, we shouldn't count it?
            // For now, let's assume if the user is on the page, they are "using" it.
            // But we should use visibilitychange to stop counting when hidden.

            if (document.visibilityState === 'visible' && timeDiff < 60) {
                setUsageData(prev => {
                    const dayData = prev[dateKey] || { date: dateKey, totalSeconds: 0, hourlyUsage: Array(24).fill(0) };
                    const newHourly = [...dayData.hourlyUsage];
                    newHourly[currentHour] = (newHourly[currentHour] || 0) + timeDiff;

                    return {
                        ...prev,
                        [dateKey]: {
                            ...dayData,
                            totalSeconds: dayData.totalSeconds + timeDiff,
                            hourlyUsage: newHourly
                        }
                    };
                });
            }
            lastActiveTime.current = Date.now();
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                lastActiveTime.current = Date.now();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        saveInterval.current = setInterval(updateUsage, 5000); // Update every 5 seconds for performance

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (saveInterval.current) clearInterval(saveInterval.current);
        };
    }, []);

    // Weekly Notification Logic
    useEffect(() => {
        const checkWeeklyReport = () => {
            const now = new Date();
            // If it's Sunday (0) and we haven't notified for this week yet
            const isSunday = now.getDay() === 0;
            const weekKey = `week_${now.getFullYear()}_${Math.floor(now.getDate() / 7)}`;
            const hasNotified = localStorage.getItem(weekKey);

            if (isSunday && !hasNotified) {
                addNotification({
                    title: "Weekly Report Ready",
                    description: "Your weekly screen time report is now available. Check it out!",
                    type: "info"
                });
                localStorage.setItem(weekKey, 'true');
            }
        };

        // Check once on mount
        checkWeeklyReport();
    }, [addNotification]);

    const getWeeklyReport = () => {
        // Calculate stats for the last 7 days
        // This is a placeholder for helper logic
        return { totalTime: "0h", avgTime: "0h", peakHour: "00:00" };
    };

    // Convert map to array for easier consumption, filtered to last 7 days maybe?
    // For now just return all values sorted by date
    const weeklyData = Object.values(usageData).sort((a, b) => a.date.localeCompare(b.date));
    const todayKey = new Date().toISOString().split('T')[0];
    const todayUsage = usageData[todayKey] || null;

    return (
        <UsageTrackerContext.Provider value={{ weeklyData, todayUsage, getWeeklyReport }}>
            {children}
        </UsageTrackerContext.Provider>
    );
};

export const useUsageTracker = () => {
    const context = useContext(UsageTrackerContext);
    if (context === undefined) {
        throw new Error('useUsageTracker must be used within a UsageTrackerProvider');
    }
    return context;
};
