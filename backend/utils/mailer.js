const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const sendOtpEmail = async (toEmail, otp, name) => {
    const mailOptions = {
        from: `"RoverCare Network" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: 'Your RoverCare Verification Code',
        html: `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Rover Care Protocol</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #F8FAF8; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: none;">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F8FAF8; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <!-- Main Container -->
                        <table border="0" cellpadding="0" cellspacing="0" width="100%" max-width="600" style="max-width: 500px; background-color: #ffffff; border: 1px solid #C8DCC8; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(27, 61, 27, 0.05);">
                            
                            <!-- Header -->
                            <tr>
                                <td align="center" style="background-color: #1B3D1B; padding: 40px 20px;">
                                    <p style="color: #82B882; font-size: 14px; font-weight: 700; margin: 0; text-transform: uppercase; letter-spacing: 4px;">ROVER CARE</p>
                                </td>
                            </tr>
                            
                            <!-- Body -->
                            <tr>
                                <td align="center" style="padding: 40px 30px;">
                                    <p style="color: #1B3D1B; font-size: 18px; font-weight: 600; margin: 0 0 15px; text-align: left;">Hello <span style="color: #2D6B2D;">${name}</span>,</p>
                                    <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 35px; text-align: left;">A security request was initiated for your Rover Care operation dashboard. Use the authorization code below to proceed.</p>
                                    
                                    <!-- OTP Box -->
                                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 300px; background-color: #F5F8F5; border: 2px dashed #82B882; border-radius: 12px;">
                                        <tr>
                                            <td align="center" style="padding: 25px 20px;">
                                                <p style="color: #2D6B2D; font-size: 11px; font-weight: 700; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 2px;">Authorization Code</p>
                                                <p style="color: #1B3D1B; font-size: 42px; font-weight: 900; margin: 0; letter-spacing: 8px; font-family: monospace;">${otp}</p>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <!-- Warning -->
                                    <p style="color: #ef4444; font-size: 13px; font-weight: 600; margin: 35px 0 5px;">⏱ This code expires in precisely 3 minutes.</p>
                                    <p style="color: #64748b; font-size: 12px; margin: 0;">Do not forward this email or share this code.</p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td align="center" style="background-color: #F5F8F5; padding: 25px 20px; border-top: 1px solid #E2E8F0;">
                                    <p style="color: #82B882; font-size: 10px; font-weight: 700; margin: 0; text-transform: uppercase; letter-spacing: 1.5px;">RoverCare Network • Secure Volunteer Gateway</p>
                                    <p style="color: #A0BCA0; font-size: 9px; margin: 8px 0 0;">System Generated Message. Do Not Reply.</p>
                                </td>
                            </tr>
                            
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        `,
    };

    await transporter.sendMail(mailOptions);
};

const sendChatReminderEmail = async (toEmail, name, senderName, roomName) => {
    const mailOptions = {
        from: `"RoverCare Alerts" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: '💬 Unread Message in RoverCare Squad Chat',
        html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 500px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #2D6B2D; padding: 20px; text-align: center;">
                <h2 style="color: #ffffff; margin: 0; font-size: 20px;">Chat Notification</h2>
            </div>
            <div style="padding: 30px;">
                <p style="font-size: 16px; color: #1e293b;">Hi <strong>${name}</strong>,</p>
                <p style="font-size: 15px; color: #475569; line-height: 1.6;">
                    You have an unread message from <strong>${senderName}</strong> in the <strong>${roomName}</strong> chat that has been waiting for over 4 hours.
                </p>
                <div style="margin-top: 30px; text-align: center;">
                    <a href="http://localhost:5173/login" style="background: #2D6B2D; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Open Dashboard</a>
                </div>
            </div>
            <div style="background: #f8fafc; padding: 15px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="font-size: 12px; color: #94a3b8; margin: 0;">This is an automated reminder from RoverCare Network.</p>
            </div>
        </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Reminder email sent to ${toEmail}`);
    } catch (error) {
        console.error(`Failed to send reminder email to ${toEmail}:`, error.message);
    }
};

module.exports = { sendOtpEmail, sendChatReminderEmail };
