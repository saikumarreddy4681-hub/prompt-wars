require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { connectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seedData');
const { ensureEnvAdmin } = require('./scripts/createAdmin');
const { apiLimiter } = require('./middleware/rateLimit');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const lostRoutes = require('./routes/lostRoutes');
const foundRoutes = require('./routes/foundRoutes');
const aiRoutes = require('./routes/aiRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const recoveryRoutes = require('./routes/recoveryRoutes');
const adminRoutes = require('./routes/adminRoutes');
const publicRoutes = require('./routes/publicRoutes');

const createApp = () => {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [
    process.env.CLIENT_URL,
    process.env.RENDER_EXTERNAL_URL,
    'http://localhost:5173',
  ].filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded images & demo SVG assets safely
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.use('/api', apiLimiter);
  app.use('/api', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/lost', lostRoutes);
  app.use('/api/found', foundRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/recovery', recoveryRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, message: 'API route not found.' });
  });

  // Serve built React frontend in full-stack / Render production mode
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  if (fs.existsSync(path.join(frontendDist, 'index.html'))) {
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ success: false, message: 'API route not found.' });
    });
  }

  app.use(errorHandler);
  return app;
};

const startServer = async () => {
  await connectDB();
  if (process.env.SEED_DEMO_DATA !== 'false') {
    await seedDatabase();
  }
  const adminRes = await ensureEnvAdmin();
  if (adminRes?.user?.email) {
    console.log(`Administrator ready for /admin/login: ${adminRes.user.email}`);
  }
  const app = createApp();
  const PORT = Number(process.env.PORT) || 5000;
  app.listen(PORT, () => {
    console.log(`The Lost & Found Detective running on http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
