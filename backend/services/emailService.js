const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Initialize Nodemailer transporter
 */
const getTransporter = async () => {
  if (transporter) return transporter;

  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT, 10) || 587,
      secure: parseInt(process.env.EMAIL_PORT, 10) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    console.log('[Email Service] Configured with production SMTP.');
  } else {
    // Fallback to Ethereal Email test account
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
      console.log(`[Email Service] Ethereal test account initialized: ${testAccount.user}`);
    } catch (err) {
      console.error('[Email Service] Failed to create test email account:', err.message);
    }
  }

  return transporter;
};

/**
 * Send welcome email to new student
 */
const sendWelcomeEmail = async ({ name, email, tempPassword }) => {
  try {
    const mailTransporter = await getTransporter();
    if (!mailTransporter) return false;

    const from = process.env.EMAIL_FROM || 'QuizForge <no-reply@quizforge.com>';
    const loginUrl = `http://localhost:${process.env.PORT || 5000}/student/login.html`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Welcome to QuizForge!</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Your QuizForge student account has been successfully created. You can now log in and take assigned quizzes.</p>
        
        <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; border-left: 4px solid #4f46e5; margin: 20px 0;">
          <p style="margin: 0 0 8px 0;"><strong>Account Email:</strong> ${email}</p>
          <p style="margin: 0;"><strong>Temporary Password:</strong> <span style="font-family: monospace; background: #e0e7ff; padding: 2px 8px; border-radius: 4px; color: #3730a3;">${tempPassword}</span></p>
        </div>

        <p style="color: #e11d48; font-size: 0.9em;"><em>Note: You will be required to change this password on your first login.</em></p>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${loginUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Log In to QuizForge</a>
        </div>
      </div>
    `;

    const info = await mailTransporter.sendMail({
      from,
      to: email,
      subject: 'Welcome to QuizForge - Student Account Credentials',
      html: htmlContent,
    });

    console.log(`[Email Sent] Welcome email sent to ${email} (MessageID: ${info.messageId})`);
    if (nodemailer.getTestMessageUrl(info)) {
      console.log(`[Ethereal Preview URL] ${nodemailer.getTestMessageUrl(info)}`);
    }
    return true;
  } catch (error) {
    console.error('[Email Error] Failed to send welcome email:', error.message);
    return false;
  }
};

/**
 * Send quiz invitation email
 */
const sendInvitationEmail = async ({ name, email, quizTitle, duration, description }) => {
  try {
    const mailTransporter = await getTransporter();
    if (!mailTransporter) return false;

    const from = process.env.EMAIL_FROM || 'QuizForge <no-reply@quizforge.com>';
    const loginUrl = `http://localhost:${process.env.PORT || 5000}/student/login.html`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">New Quiz Invitation</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>You have been assigned a new assessment on <strong>QuizForge</strong>.</p>
        
        <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; border-left: 4px solid #10b981; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #1e293b;">${quizTitle}</h3>
          <p style="margin: 0 0 6px 0; color: #64748b;">${description || 'No additional instructions provided.'}</p>
          <p style="margin: 0; color: #047857;"><strong>Duration:</strong> ${duration} Minutes</p>
        </div>

        <p>Please log in to your dashboard to complete the quiz before the deadline.</p>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${loginUrl}" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Go to Student Portal</a>
        </div>
      </div>
    `;

    const info = await mailTransporter.sendMail({
      from,
      to: email,
      subject: `Quiz Invitation: ${quizTitle}`,
      html: htmlContent,
    });

    console.log(`[Email Sent] Quiz invitation sent to ${email} for quiz "${quizTitle}"`);
    if (nodemailer.getTestMessageUrl(info)) {
      console.log(`[Ethereal Preview URL] ${nodemailer.getTestMessageUrl(info)}`);
    }
    return true;
  } catch (error) {
    console.error('[Email Error] Failed to send invitation email:', error.message);
    return false;
  }
};

module.exports = {
  sendWelcomeEmail,
  sendInvitationEmail,
};
