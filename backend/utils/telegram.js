const axios = require('axios');

const sendTelegramAlert = async (complaint, teamLead) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const teamLeadChatId = process.env.TELEGRAM_CHAT_ID_TEAMLEAD || process.env.TELEGRAM_CHAT_ID;
    const volunteerChatId = process.env.TELEGRAM_CHAT_ID_VOLUNTEER;

    console.log(`Telegram Config: Lead=${teamLeadChatId}, Volunteer=${volunteerChatId}`);

    if (!botToken) {
        console.log('Telegram credentials not fully configured. Skipping alert.');
        return;
    }

    let leadMention = '⚠️ No specific Team Lead assigned to this zone yet. Any available Admin, please triage!';
    if (teamLead) {
        leadMention = `👮‍♂️ **Assigned Team Lead:** ${teamLead.name}\n⚠️ *${teamLead.name}* - Please review your dashboard and dispatch a volunteer immediately!`;
    }

    const baseMessage = `🚨 *NEW EMERGENCY DISPATCH* 🚨

📍 *Location:* ${complaint.location}
🩺 *Condition:* ${complaint.condition}
📝 *Details:* ${complaint.description}
`;

    const leadMessage = `${baseMessage}

${leadMention}


`;

    const volunteerMessage = `${baseMessage}

🤝 *Volunteers - A new mission is near you!*  
If you are available, please open your dashboard and check for unassigned tasks.


`;

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    const sendToChat = async (chatId, text) => {
        if (!chatId || chatId.includes('your_') || chatId === '@your_channel_username_here') {
            console.log(`Telegram: Skipping invalid/default chatId: ${chatId}`);
            return;
        }
        console.log(`Telegram: Attempting to send message to ${chatId}...`);
        try {
            await axios.post(url, {
                chat_id: chatId,
                text,
                parse_mode: 'Markdown'
            });
            console.log(`Telegram: Alert sent successfully to ${chatId}!`);
        } catch (error) {
            console.error(`Telegram: Failed to send alert to ${chatId}:`, error.response?.data || error.message);
        }
    };

    // Send to both channels
    await Promise.all([
        sendToChat(teamLeadChatId, leadMessage),
        sendToChat(volunteerChatId, volunteerMessage)
    ]);
};

module.exports = { sendTelegramAlert };
