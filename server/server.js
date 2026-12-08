
const express = require('express');
const cors = require('cors');

const apiRoutes = require('./routes/apiRoutes');

const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Test backend
app.get('/', (req, res) => {
    res.send('CHRISHILL ACADEMY Backend is running!');
});

// API welcome message
app.get('/api', (req, res) => {
    res.json({
        message: 'Welcome to CHRISHILL ACADEMY API'
    });
});

// Connect API routes
app.use('/api', apiRoutes);

app.use('/api/auth', authRoutes);

// Start server
const PORT = 5000;

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log('Backend is now listening for requests.');
});

server.on('close', () => {
    console.log('Backend server has closed.');
});

server.on('error', (error) => {
    console.error('Server error:', error);
});