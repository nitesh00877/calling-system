const nodemailer = require('nodemailer');

// Initialize Transporter
let transporter;

const getTransporter = async () => {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST || process.env.MAIL_HOST;
  const port = parseInt(process.env.SMTP_PORT || process.env.MAIL_PORT) || 587;
  const user = process.env.SMTP_USER || process.env.MAIL_USER || process.env.MAIL_USERNAME;
  const pass = process.env.SMTP_PASS || process.env.MAIL_PASS || process.env.MAIL_PASSWORD;

  if (host && user && pass) {
    console.log('📬 [MailService] SMTP configured from environment variables.');
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  } else {
    console.log('📬 [MailService] No SMTP credentials. Generating Ethereal test account...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log('📬 [MailService] Ethereal test account created successfully.');
    } catch (err) {
      console.error('📬 [MailService] Failed to create Ethereal account, falling back to console logging.', err);
      // Fallback dummy transporter that logs to console
      transporter = {
        sendMail: async (options) => {
          console.log('\n================ DUMMY EMAIL LOG ================');
          console.log(`TO:      ${options.to}`);
          console.log(`SUBJECT: ${options.subject}`);
          console.log(`BODY:\n${options.text || options.html}`);
          console.log('==================================================\n');
          return { messageId: 'dummy-id-' + Date.now() };
        }
      };
    }
  }

  return transporter;
};

exports.sendVerificationEmail = async (email, name, token) => {
  try {
    const client = await getTransporter();
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verifyUrl = `${frontendUrl}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;
    const fromAddress = process.env.SMTP_FROM || process.env.MAIL_FROM || process.env.MAIL_FROM_ADDRESS || '"TeleCRM" <no-reply@telecrm.com>';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify your TeleCRM Account</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: #030712;
            color: #f3f4f6;
            margin: 0;
            padding: 0;
          }
          .container {
            max-width: 500px;
            margin: 40px auto;
            background: #0b0f19;
            border: 1px border #1f2937;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
          }
          .header {
            background-color: #6366f1;
            padding: 30px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            color: #ffffff;
            font-size: 24px;
            font-weight: 700;
            letter-spacing: -0.025em;
          }
          .content {
            padding: 40px 30px;
            line-height: 1.6;
          }
          .welcome {
            font-size: 18px;
            font-weight: 600;
            margin-top: 0;
            margin-bottom: 16px;
            color: #ffffff;
          }
          .text {
            color: #9ca3af;
            font-size: 14px;
            margin-bottom: 24px;
          }
          .btn-container {
            text-align: center;
            margin: 32px 0;
          }
          .btn {
            background-color: #6366f1;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 28px;
            font-size: 14px;
            font-weight: 600;
            border-radius: 8px;
            display: inline-block;
            box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.3);
            transition: all 0.2s ease;
          }
          .btn:hover {
            background-color: #4f46e5;
            box-shadow: 0 4px 12px -1px rgba(99, 102, 241, 0.5);
          }
          .footer {
            padding: 24px 30px;
            background: #070a13;
            border-top: 1px solid #1f2937;
            text-align: center;
            font-size: 12px;
            color: #4b5563;
          }
          .link-fallback {
            word-break: break-all;
            color: #6366f1;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📞 TeleCRM</h1>
          </div>
          <div class="content">
            <p class="welcome">Hello ${name},</p>
            <p class="text">Welcome to TeleCRM! To complete your setup and verify your email address, please click the button below:</p>
            <div class="btn-container">
              <a href="${verifyUrl}" class="btn" target="_blank">Verify Email & Activate</a>
            </div>
            <p class="text" style="font-size: 12px; margin-top: 30px;">If the button above does not work, copy and paste the following link into your browser:</p>
            <p class="link-fallback">${verifyUrl}</p>
          </div>
          <div class="footer">
            &copy; 2026 TeleCRM Platform. All rights reserved.<br>
            This is an automated verification email. Please do not reply.
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: fromAddress,
      to: email,
      subject: 'Verify your TeleCRM Account',
      text: `Hello ${name},\n\nWelcome to TeleCRM! To complete your setup and verify your email address, please visit the following link:\n\n${verifyUrl}\n\nThank you,\nTeleCRM Team`,
      html: htmlContent,
    };

    const info = await client.sendMail(mailOptions);
    console.log(`📬 [MailService] Email sent successfully: ${info.messageId}`);
    
    // Log Ethereal URL if using test account
    if (nodemailer.getTestMessageUrl && info.messageId && !info.messageId.includes('dummy')) {
      const url = nodemailer.getTestMessageUrl(info);
      console.log(`📬 [MailService] Test inbox link: ${url}`);
    }

    return info;
  } catch (err) {
    console.error('📬 [MailService] Error sending verification email:', err);
    throw err;
  }
};
