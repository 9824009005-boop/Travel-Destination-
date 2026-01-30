import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the API client
const apiKey = "AIzaSyDdyi-th-_0Pb5ZJAL_mfV8fEk9585vHRc";
const genAI = new GoogleGenerativeAI(apiKey);

export interface ChatMessage {
    role: 'user' | 'assistant' | 'model'; // 'model' is used by Gemini types
    content: string;
}

interface AIContext {
    type: 'trip-assistant' | 'support' | 'general';
    tripDetails?: any;
    userProfile?: any;
    history?: ChatMessage[];
}

// Fallback Mock Logic (Updated)
const generateMockResponse = (prompt: string, context: AIContext): string => {
    const p = prompt.toLowerCase();

    if (context.type === 'trip-assistant') {
        const dest = context.tripDetails?.destination || "your destination";
        if (p.includes('food') || p.includes('restaurant') || (p.includes('eat') && !p.includes('weather') && !p.includes('wheather'))) {
            return `For ${dest}, I recommend checking out the local markets for authentic street food. If you prefer a sit-down meal, the city center has excellent options ranging from budget-friendly to fine dining.`;
        }
        if (p.includes('visit') || p.includes('places') || p.includes('sight')) {
            return `In ${dest}, you definitely shouldn't miss the main historical landmarks. I can also suggest some hidden gems if you prefer off-the-beaten-path locations!`;
        }
        if (p.includes('relax') || p.includes('chill') || p.includes('spa')) {
            return `To relax in ${dest}, consider visiting the local parks or taking a scenic walk. There are also great spas nearby.`;
        }
        if (p.includes('weather') || p.includes('rain') || p.includes('sun') || p.includes('forecast') || p.includes('wheather')) {
            return `The typical weather in ${dest} for this time of year is pleasant. However, I recommend checking a real-time forecast before you pack!`;
        }
        return `I can help you plan your activities in ${dest}. I can give recommendations for food, sights, weather, or hidden gems. How can I help?`;
    }

    if (context.type === 'support') {
        if (p.includes('refund')) {
            return "Refund requests can be initiated from your Bookings page. Navigate to the specific booking and select 'Request Refund'. Processing typically takes 5-7 business days.";
        }
        if (p.includes('cancel')) {
            return "You can cancel upcoming trips directly from your Dashboard. Please check the cancellation policy for your specific booking.";
        }
        if (p.includes('edit') || p.includes('update') || p.includes('profile') || p.includes('change')) {
            return "To edit your profile details, close this chat and click on the 'Edit Profile' button in the main Profile section. You can update your photo, bio, and contact info there.";
        }
        if (p.includes('work') || p.includes('hour') || p.includes('time') || p.includes('agent') || p.includes('support')) {
            return "Our digital platform is available 24/7. Human support agents are available Mon-Fri, 9:00 AM - 6:00 PM EST.";
        }
        return "I'm here to help with your TravelChain experience. I can assist with bookings, account settings/profile edits, refunds, or technical issues. What do you need help with today?";
    }

    return "I am your TravelChain assistant. How can I help you plan your next adventure?";
};

export const generateAIResponse = async (prompt: string, context: AIContext): Promise<string> => {
    // Try Real AI First
    try {
        // Initialize model ensuring browser usage is allowed
        // Passing requestOptions as second argument (standard for recent SDKs)
        const model = genAI.getGenerativeModel(
            { model: "gemini-1.5-flash" },
            { dangerouslyAllowBrowser: true } as any
        );

        let systemInstruction = "";
        if (context.type === 'trip-assistant') {
            // Sanitize trip details to avoid circular references and reduce token usage
            const safeTripDetails = context.tripDetails ? {
                destination: context.tripDetails.destination,
                startDate: context.tripDetails.startDate,
                endDate: context.tripDetails.endDate,
                travelMood: context.tripDetails.travelMood,
                budgetMin: context.tripDetails.budgetMin,
                budgetMax: context.tripDetails.budgetMax,
                travelType: context.tripDetails.travelType,
            } : {};

            console.log("Generating AI response with context:", safeTripDetails);

            systemInstruction = `You are a helpful travel assistant for a trip to ${context.tripDetails?.destination || 'a destination'}. 
            Current trip details: ${JSON.stringify(safeTripDetails)}. 
            IMPORTANT: Always check and provide brief weather updates/forecasts for the destination if relevant to the user's query or if it's a general 'how is X' question.
            Keep responses concise, friendly, and helpful. Focus on travel advice.`;
        } else if (context.type === 'support') {
            systemInstruction = `You are a customer support agent for TravelChain. Be polite and helpful. 
            User Profile: ${JSON.stringify(context.userProfile)}.
            Working Conditions: We are a digital-first platform available 24/7 for bookings. 
            Human support agents are available Mon-Fri, 9:00 AM - 6:00 PM EST.
            Common topics: Refunds (in Bookings page), Cancellations (Dashboard), Contact (support@travelchain.com), Edit Profile (explain how to do it in UI).`;
        } else {
            systemInstruction = "You are a helpful AI travel planner assistant for TravelChain.";
        }

        // Convert history to Gemini format if present
        let chatHistory: any[] = [];
        if (context.history && context.history.length > 0) {
            chatHistory = context.history.map(msg => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            }));

            // GEMINI CONSTRAINT FIX: History must start with 'user'.
            // Remove any leading 'model' messages (like welcome messages)
            while (chatHistory.length > 0 && chatHistory[0].role === 'model') {
                chatHistory.shift();
            }
        }

        const chat = model.startChat({
            history: chatHistory,
            // safetySettings...
        });

        // Combine system instruction with the prompt if it's the start of a conversation
        let finalPrompt = prompt;
        // Prepend system instruction as pseudo-context for better adherence
        if (chatHistory.length === 0) {
            finalPrompt = `${systemInstruction}\n\nUser Question: ${prompt}`;
        } else {
            finalPrompt = `[System Context: ${systemInstruction}]\n\nUser Query: ${prompt}`;
        }

        const result = await chat.sendMessage(finalPrompt);
        const response = await result.response;
        return response.text();

    } catch (error) {
        console.error("Gemini API Error (Falling back to Mock):", error);
        // Fallback to local mock logic if API fails (e.g. Quota exceeded, 404, Offline)
        return generateMockResponse(prompt, context);
    }
};
