/**
 * Mail Service Client
 * Connects to local Node.js server to send emails via SMTP
 */

const API_URL = 'http://localhost:3001/api/send-email';

export const sendEmail = async (
    to_email: string,
    to_name: string,
    subject: string,
    message_html: string
) => {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to: to_email,
                subject: subject,
                html: message_html
            }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('SUCCESS!', data);
            return { success: true };
        } else {
            console.error('FAILED...', data);
            return { success: false, error: data.message || 'Unknown error' };
        }
    } catch (error) {
        console.error('Network Error:', error);
        return { success: false, error: 'Network error - is the server running on port 3001?' };
    }
};
