const crypto = require('node:crypto');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const User = require('./models/User');
const OtpChallenge = require('./models/OtpChallenge');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET
  || (process.env.NODE_ENV === 'production' ? undefined : crypto.randomBytes(32).toString('hex'));
const OTP_LIFETIME_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const cart = new Map();

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 characters.');
}
if (!process.env.JWT_SECRET) {
  console.warn('Using a temporary development JWT secret. Set JWT_SECRET in Backend/.env for stable sessions.');
}

app.use(cors());
app.use(express.json({ limit: '10kb' }));

function hashOtp(email, purpose, otp) {
  return crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${email}:${purpose}:${otp}`)
    .digest('hex');
}

function safeCompare(left, right) {
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

async function deliverOtp(email, otp) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS && SMTP_FROM) {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({
      from: SMTP_FROM,
      to: email,
      subject: 'Your verification code',
      text: `Your verification code is ${otp}. It expires in 10 minutes.`,
    });
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Email delivery is not configured.');
  }
  console.info(`Development OTP for ${email}: ${otp}`);
}

async function createOtpChallenge(email, purpose, signupData) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  await OtpChallenge.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      otpHash: hashOtp(email, purpose, otp),
      signupData,
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_LIFETIME_MS),
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await deliverOtp(email, otp);
}

function createToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
}

function getCartResponse() {
  const items = Array.from(cart, ([productId, quantity]) => ({ productId, quantity }));
  const count = items.reduce((total, item) => total + item.quantity, 0);
  return { count, items };
}

app.get('/', (req, res) => {
  res.send('E-Commerce API is running');
});

app.post('/api/auth/signup', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid name and email address.' });
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Password must be between 8 and 72 characters.' });
  }

  try {
    if (await User.exists({ email })) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await createOtpChallenge(email, 'signup', { name, passwordHash });
    res.json({ message: 'Verification code sent. Check your email.' });
  } catch (error) {
    console.error('Signup failed:', error);
    res.status(500).json({ error: 'Could not start signup. Check email configuration and try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    await createOtpChallenge(email, 'login');
    res.json({ message: 'Verification code sent. Check your email.' });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Could not start login. Check email configuration and try again.' });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const enteredOtp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';
  const purpose = req.body.purpose;
  if (!email || !/^\d{6}$/.test(enteredOtp) || !['signup', 'login'].includes(purpose)) {
    return res.status(400).json({ error: 'Enter your email, six-digit code, and verification type.' });
  }

  try {
    const challenge = await OtpChallenge.findOne({ email, purpose }).select('+otpHash +signupData.passwordHash');
    if (!challenge || challenge.expiresAt <= new Date()) {
      return res.status(400).json({ error: 'Code expired or not found. Request a new code.' });
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ error: 'Too many incorrect attempts. Request a new code.' });
    }
    if (!safeCompare(hashOtp(email, purpose, enteredOtp), challenge.otpHash)) {
      challenge.attempts += 1;
      await challenge.save();
      return res.status(400).json({ error: 'Incorrect verification code.' });
    }

    let user;
    if (purpose === 'signup') {
      if (!challenge.signupData?.name || !challenge.signupData?.passwordHash) {
        return res.status(400).json({ error: 'Signup request expired. Please sign up again.' });
      }
      user = await User.create({
        name: challenge.signupData.name,
        email,
        passwordHash: challenge.signupData.passwordHash,
        emailVerified: true,
      });
    } else {
      user = await User.findOne({ email });
      if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    }

    await OtpChallenge.deleteOne({ _id: challenge._id });
    res.json({ message: 'Email verified successfully.', token: createToken(user), user: { name: user.name, email: user.email } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    console.error('OTP verification failed:', error);
    res.status(500).json({ error: 'Could not verify the code. Please try again.' });
  }
});

app.get('/api/cart', (req, res) => {
  res.json(getCartResponse());
});

app.post('/api/cart', (req, res) => {
  const { productId } = req.body;
  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ error: 'productId must be a positive integer' });
  }
  const quantity = (cart.get(productId) || 0) + 1;
  cart.set(productId, quantity);
  res.status(201).json({ ...getCartResponse(), item: { productId, quantity } });
});

app.patch('/api/cart/:productId', (req, res) => {
  const productId = Number(req.params.productId);
  const { change } = req.body;
  if (!Number.isInteger(productId) || productId < 1 || ![-1, 1].includes(change)) {
    return res.status(400).json({ error: 'A valid product ID and change of 1 or -1 are required.' });
  }
  const quantity = (cart.get(productId) || 0) + change;
  if (quantity <= 0) cart.delete(productId);
  else cart.set(productId, quantity);
  res.json(getCartResponse());
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce');
  console.log('Connected to MongoDB');
  app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
}

start().catch((error) => {
  console.error('Could not start server:', error);
  process.exitCode = 1;
});
