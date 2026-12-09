const nodemailer = require('nodemailer');
const Notification = require('../../models/Notification');
const User = require('../../models/User');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

const sendNotification = async ({
  userId,
  title,
  message,
  type = 'SYSTEM',
  relatedMatchId = null,
  relatedRecoveryId = null,
  sendEmail = false,
}) => {
  if (!userId) return null;

  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    relatedMatchId,
    relatedRecoveryId,
    isRead: false,
  });

  if (sendEmail) {
    try {
      const mailer = getTransporter();
      if (mailer) {
        const user = await User.findById(userId).select('email name contactInfo');
        if (user && user.email && user.contactInfo?.preferredContact !== 'in-app') {
          await mailer.sendMail({
            from: process.env.SMTP_FROM || 'Lost & Found Detective <noreply@lostfounddetective.edu>',
            to: user.email,
            subject: `[Lost & Found Detective] ${title}`,
            text: `Hello ${user.name},\n\n${message}\n\nLog in to The Lost & Found Detective to review details.\n\n— AI Detective System`,
          });
        }
      }
    } catch (err) {
      console.warn('Optional email notification skipped:', err.message);
    }
  }

  return notification;
};

const notifyAdmins = async ({ title, message, type = 'ADMIN_REVIEW', relatedMatchId = null, relatedRecoveryId = null }) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  const results = [];
  for (const admin of admins) {
    const n = await sendNotification({
      userId: admin._id,
      title,
      message,
      type,
      relatedMatchId,
      relatedRecoveryId,
    });
    results.push(n);
  }
  return results;
};

module.exports = {
  sendNotification,
  notifyAdmins,
};
