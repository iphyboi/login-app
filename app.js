const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');
const User = require('./models/User');
const flash = require('connect-flash');
require('dotenv').config();
const app = express();
const PORT = 3000;



app.use(express.urlencoded({ extended: true }));
app.use(express.static('view'));
function isLoggedIn(req, res, next) {
    if (req.session.user) {
        return next();
    }
    res.redirect('/login');
}

function isAdmin(req, res, next) {
    if (req.session.user && req.session.user.role === 'admin') {
        return next();
    }
    res.send('Access denied. Admins only.');
}

app.use(session({
    secret: 'secretkey',
    resave: false,
saveUninitialized: false
}));


mongoose.connect(process.env.MONGO_URI, { useNewUrlparser: true, useUnifiedTopology: true })
.then(() => console.log('MongoDB connected'))
.catch(err => console.log('MongoDB connected error:', err));


app.get('/register', (req, res) => {
    console.log('Register route hit');
    res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.post('/register', async (req, res) => {
        const { username, password } = req.body;
        try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            password: hashedPassword,
            role: 'user'
        });
        await newUser.save();
        
        res.send(`
            <h1>Registration successful<h1>
            <p><a href="/login">Click here to login</a></p>
            `);
        } catch (err) {
            console.log(err);
            res.send('Registration error');
        }
    });

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views/login.html'));
});

app.post('/login', async (req, res) => {
        const { username, password } = req.body;

        try {
        const user = await User.findOne({ username });
        if (!user) {
         return res.send('User not founf');
        }
        
        const ismatch = await bcrypt.compare(password, user.password);
        if (!ismatch) {
         return res.send('Incorrect password');
        }

        res.session.userId = user._id;
        req.session.username = user.username;

        res.redirect('/dashboard');
    } catch (err) {
            console.log(err);
            res.redirect('Login error')
        }
});

app.get('/admin', isLoggedIn, isAdmin, (req, res) => {
    res.send(`
     <h1>Admin Dashboard<h1>
     <p>Only admins can see this page.</p>
     <a href="/dashboard">Back to user dashboard</a>   
        `)
});

app.get('/dashboard', isLoggedIn, (req, res, next) => {
    res.send(`<h1>Welcome ${req.session.user.username} to your dashboard<h1>
        <a href="/logout">Logout</a>`);
});

app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.log(err);
            return res.send('Logout error');
        }
    res.redirect('/login');
    });
});



app.listen(PORT, () => console.log('server running on htpp://localhost:${PORT}'));
