const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');

const { updateActivityStatuses } = require('./utils/statusUpdater');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const groupRoutes = require('./routes/groupRoutes');
const operationRoutes = require('./routes/operationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const companyRoutes = require('./routes/companyRoutes');
const agencyRoutes = require('./routes/agencyRoutes');
const activityRoutes = require('./routes/activityRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const routesManagement = require('./routes/routesManagement');
const vehicleTypes = require('./routes/vehicleTypes');
const responsibleRoutes = require('./routes/responsibleRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');

// Initialize app
const app = express();

// Middleware
// Flexible CORS: support multiple origins via CORS_ORIGINS (comma-separated) or single CORS_ORIGIN
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:3000,https://manarv2.devhafawa.com')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

console.log('🔒 CORS Allowed Origins:', allowedOrigins);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (no origin header)
    if (!origin) {
      return callback(null, true);
    }
    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) {
      console.log('✅ CORS allowed for:', origin);
      return callback(null, true);
    }
    console.log('❌ CORS blocked for:', origin);
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/operations', operationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/agencies', agencyRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/routes', routesManagement);
app.use('/api/vehicle-types', vehicleTypes);
app.use('/api/responsible', responsibleRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Al Manar API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
const port = process.env.PORT || 3010;
app.listen(port, () => {
  console.log(`Al Manar Server running on port ${port}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  
  // Run status updater immediately on startup
  updateActivityStatuses().catch(err => 
    console.error('Initial status update failed:', err)
  );
  
  // Run status updater every 5 minutes
  setInterval(() => {
    updateActivityStatuses().catch(err => 
      console.error('Scheduled status update failed:', err)
    );
  }, 5 * 60 * 1000); // 5 minutes in milliseconds
  
  console.log('Auto-status updater enabled (runs every 5 minutes)');
});
