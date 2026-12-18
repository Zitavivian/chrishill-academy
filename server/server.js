
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const apiRoutes = require('./routes/apiRoutes');
const authRoutes = require('./routes/authRoutes');
const portalRoutes = require('./routes/portalRoutes');
const teacherRoutes = require('./routes/teacherRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// ======================================
// PUBLIC ROUTES
// ======================================

app.get('/', (req, res) => {
    res.send('CHRISHILL ACADEMY Backend is running!');
});

app.get('/api', (req, res) => {
    res.json({
        message: 'Welcome to CHRISHILL ACADEMY API'
    });
});

// ======================================
// AUTHENTICATION ROUTES
// ======================================

app.use('/api/auth', authRoutes);

// ======================================
// STUDENT, TEACHER AND STAFF PORTALS
// ======================================

app.use('/api/portal', portalRoutes);

// ======================================
// TEACHER MANAGEMENT ROUTES
// ======================================

app.use('/api/teacher', teacherRoutes);

// ======================================
// ADMIN SCHOOL MANAGEMENT ROUTES
// ======================================

app.use('/api', apiRoutes);

// ======================================
// START SERVER
// ======================================

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
    console.log('Backend is now listening for requests.');
});

server.on('close', () => {
    console.log('Backend server has closed.');
});

server.on('error', (error) => {
    console.error('Server error:', error);
});
