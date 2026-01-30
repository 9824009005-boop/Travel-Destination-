import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load server/.env using an absolute path to avoid cwd-relative issues
dotenv.config({ path: path.resolve(process.cwd(), 'server', '.env') });

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Transporter Configuration
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
console.log('Credentials loaded:', { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS ? '*****' : 'MISSING' });
console.log('SERP_API_KEY present:', process.env.SERP_API_KEY ? 'YES' : 'NO');

// Verify connection configuration
transporter.verify(function (error, success) {
    if (error) {
        console.log("❌ Server Error: Connection failed", error);
    } else {
        console.log("✅ Server is ready to take our messages");
    }
});

// API Endpoint
app.post('/api/send-email', async (req, res) => {
    console.log('📨 Incoming email request:', req.body);
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
        return res.status(400).send({ message: 'Missing required fields' });
    }

    // Use the specific From address to avoid spoofing checks
    const mailOptions = {
        from: `Journey Weaver <${process.env.EMAIL_USER}>`,
        to: to,
        subject: subject,
        html: html
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: ' + info.response);
        res.status(200).send({ success: true, message: 'Email sent successfully', info });
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).send({ success: false, message: 'Failed to send email', error });
    }
});

// SerpAPI Search Endpoint
app.get('/api/search-places', async (req, res) => {
    const { q, type } = req.query;

    if (!q) {
        return res.status(400).send({ message: 'Missing query parameter' });
    }

    const apiKey = process.env.SERP_API_KEY;
    console.log(`🔍 Searching for: ${q} [${type || 'general'}]`);

    if (!apiKey) {
        console.error('❌ Missing SERP_API_KEY');
        // Return mock data for demo purposes if key is missing
        return res.status(200).send({
            success: true,
            results: [
                { id: 'mock-1', name: 'Demo Result 1', description: 'Please add SERP_API_KEY to server/.env', image: 'https://via.placeholder.com/150' },
                { id: 'mock-2', name: 'Demo Result 2', description: 'Real-time data requires API key', image: 'https://via.placeholder.com/150' }
            ]
        });
    }

    try {
        let serpUrl = `https://serpapi.com/search.json?api_key=${apiKey}&q=${encodeURIComponent(q)}`;
        let results = [];

        if (type === 'weather') {
            serpUrl += `&engine=google`;
            const response = await fetch(serpUrl);
            const data = await response.json();

            if (data.answer_box) {
                // Handle different weather box formats
                results.push({
                    id: 'weather-main',
                    name: 'Current Weather',
                    description: data.answer_box.temperature ? `${data.answer_box.temperature}°F | ${data.answer_box.weather}` : 'Check local forecast',
                    image: data.answer_box.thumbnail || 'https://images.unsplash.com/photo-1592210454132-3935ac7fd2da?auto=format&fit=crop&q=80',
                    extra: data.answer_box
                });
            } else if (data.weather) {
                // Sometimes SerpAPI returns a 'weather' object directly
                results.push({
                    id: 'weather-main',
                    name: data.weather.location || q,
                    description: `${data.weather.temperature || ''} ${data.weather.status || ''}`,
                    image: data.weather.image || 'https://images.unsplash.com/photo-1592210454132-3935ac7fd2da?auto=format&fit=crop&q=80',
                    extra: data.weather
                });
            }
            // Search organic results for more content
            if (data.organic_results) {
                const weatherSites = data.organic_results.slice(0, 3).map((site, index) => ({
                    id: `weather-site-${index}`,
                    name: site.title,
                    description: site.snippet,
                    image: 'https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&q=80', // Generic weather image
                    link: site.link
                }));
                results = [...results, ...weatherSites];
            }

        } else {
            // Default to google_local for places, hotels, rides
            serpUrl += `&engine=google_local`;
            const response = await fetch(serpUrl);
            const data = await response.json();

            if (data.error) {
                console.warn(`SerpAPI warning for query "${q}":`, data.error);
                // Don't crash on "no results", just return empty
                results = [];
            } else {
                // Choose fallback image based on type
                let fallbackImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80'; // Default hotel/luxury
                if (type === 'restaurants') fallbackImage = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80';
                else if (type === 'famous places') fallbackImage = 'https://images.unsplash.com/photo-1620023696775-47000d072f4e?auto=format&fit=crop&q=80';
                else if (type === 'local rides' || type === 'travels') fallbackImage = 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80';

                results = data.local_results?.map((place, index) => ({
                    id: `serp-${index}`,
                    name: place.title,
                    image: place.thumbnail || fallbackImage,
                    description: place.type || place.address || 'Amazing place',
                    rating: place.rating,
                    reviews: place.reviews,
                    price: place.price,
                    address: place.address,
                    phone: place.phone,
                    gps: place.gps_coordinates
                })) || [];
            }
        }

        res.status(200).send({ success: true, results });
    } catch (error) {
        console.error('Error fetching from SerpAPI:', error);
        // Return structured error properly so frontend can just show empty
        res.status(200).send({ success: false, message: 'Failed to fetch search results', error: error.message, results: [] });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Email Server running on port ${PORT}`);
});
