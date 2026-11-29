import React, { useState, useRef } from 'react';
import './Auth.css';

import {
  Link,
  useNavigate,
  useLocation
} from 'react-router-dom';

import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Film,
  Globe,
  Phone,
  ArrowLeft
} from 'lucide-react';

import {
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier
} from 'firebase/auth';

import {
  firebaseAuth,
  googleProvider
} from '../firebase';

import { auth } from '../api';
import { useAuth } from '../context/AuthContext';


/* ================= FIREBASE AUTH METHODS ================= */

function FirebaseOptions() {

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');

  const [showPhone, setShowPhone] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const confirmationRef = useRef(null);
  const verifierRef = useRef(null);

  const from = location.state?.from || '/';


  // GOOGLE LOGIN

  const handleGoogleLogin = async () => {

    setError('');
    setLoading(true);

    try {

      const result = await signInWithPopup(
        firebaseAuth,
        googleProvider
      );

      const idToken = await result.user.getIdToken();

      const data = await auth.firebaseLogin({
        idToken
      });

      login(data.user, data.token);

      navigate(from, { replace: true });

    } catch (err) {

      console.error(err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Google sign-in failed.'
      );

    }

    setLoading(false);
  };


  // SEND PHONE OTP

  const handleSendOTP = async (e) => {

    e.preventDefault();

    setError('');

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }

    if (!/^\+[1-9]\d{7,14}$/.test(phone.trim())) {
      setError('Enter a valid number with country code, e.g. +919876543210.');
      return;
    }

    setLoading(true);

    try {

      if (!verifierRef.current) {

        verifierRef.current = new RecaptchaVerifier(
          firebaseAuth,
          'recaptcha-container',
          {
            size: 'invisible'
          }
        );

      }

      const confirmation = await signInWithPhoneNumber(
        firebaseAuth,
        phone.trim(),
        verifierRef.current
      );

      confirmationRef.current = confirmation;

      setOtpSent(true);
      setError('');

    } catch (err) {

      console.error(err);

      setError(
        err.message || 'Unable to send OTP. Please try again.'
      );

      if (verifierRef.current) {
        verifierRef.current.clear();
        verifierRef.current = null;
      }

    }

    setLoading(false);
  };


  // VERIFY OTP

  const handleVerifyOTP = async (e) => {

    e.preventDefault();

    setError('');

    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {

      const result = await confirmationRef.current.confirm(otp);

      const idToken = await result.user.getIdToken();

      const data = await auth.firebaseLogin({
        idToken,
        name
      });

      login(data.user, data.token);

      navigate(from, { replace: true });

    } catch (err) {

      console.error(err);

      setError(
        err.response?.data?.message ||
        'Invalid OTP or authentication failed.'
      );

    }

    setLoading(false);
  };


  return (

    <div className="firebase-auth-options">

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="firebase-auth-btn"
      >

        <Globe size={19} />

        Continue with Google

      </button>


      <div className="auth-divider">
        <span>OR</span>
      </div>


      {!showPhone ? (

        <button
          type="button"
          className="firebase-auth-btn"
          onClick={() => setShowPhone(true)}
        >

          <Phone size={19} />

          Continue with Phone

        </button>

      ) : (

        <div className="phone-auth-box">

          <button
            type="button"
            className="phone-back-btn"
            onClick={() => {
              setShowPhone(false);
              setOtpSent(false);
              setOtp('');
              setError('');
            }}
          >

            <ArrowLeft size={15} />
            Back

          </button>


          {!otpSent ? (

            <form onSubmit={handleSendOTP}>

              <h3>Phone Verification</h3>

              <p>Enter your details to receive an OTP.</p>


              <div className="auth-field">

                <label>Full Name</label>

                <div className="auth-input-wrap">

                  <User size={15} className="auth-input-icon" />

                  <input
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />

                </div>

              </div>


              <div className="auth-field">

                <label>Phone Number</label>

                <div className="auth-input-wrap">

                  <Phone size={15} className="auth-input-icon" />

                  <input
                    type="tel"
                    placeholder="+919876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />

                </div>

              </div>


              {error && (
                <div className="auth-error">{error}</div>
              )}


              <button
                type="submit"
                className="btn btn-primary auth-submit-btn"
                disabled={loading}
              >

                {loading ? 'Sending OTP...' : 'Send OTP'}

              </button>

            </form>

          ) : (

            <form onSubmit={handleVerifyOTP}>

              <h3>Verify OTP</h3>

              <p>Enter the 6-digit code sent to {phone}.</p>


              <div className="auth-field">

                <label>One-Time Password</label>

                <div className="auth-input-wrap">

                  <Lock size={15} className="auth-input-icon" />

                  <input
                    type="text"
                    placeholder="Enter OTP"
                    value={otp}
                    maxLength={6}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, ''))
                    }
                    required
                  />

                </div>

              </div>


              {error && (
                <div className="auth-error">{error}</div>
              )}


              <button
                type="submit"
                className="btn btn-primary auth-submit-btn"
                disabled={loading}
              >

                {loading ? 'Verifying...' : 'Verify & Continue'}

              </button>


              <button
                type="button"
                className="phone-back-btn"
                onClick={() => {
                  setOtpSent(false);
                  setOtp('');
                  setError('');
                }}
              >

                Change phone number

              </button>

            </form>

          )}

        </div>

      )}


      <div id="recaptcha-container"></div>

    </div>

  );

}


/* ================= LOGIN ================= */

export function Login() {

  const navigate = useNavigate();
  const location = useLocation();

  const { login } = useAuth();

  const from = location.state?.from || '/';

  const [form, setForm] = useState({
    email: '',
    password: ''
  });

  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');


  const handleChange = e => {

    setForm(p => ({
      ...p,
      [e.target.name]: e.target.value
    }));

  };


  const handleSubmit = async (e) => {

    e.preventDefault();

    setError('');
    setLoading(true);

    try {

      const data = await auth.login(form);

      login(data.user, data.token);

      navigate(from, { replace: true });

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Login failed. Please try again.'
      );

    }

    setLoading(false);

  };


  return (

    <div className="auth-page">

      <div className="auth-card scale-in">

        <div className="auth-logo">

          <Film size={28} color="var(--accent)" />

          <span>
            <span className="logo-cine">Cine</span>
            <span className="logo-book">Book</span>
          </span>

        </div>


        <h1 className="auth-title">Welcome back</h1>

        <p className="auth-subtitle">
          Sign in to book your next movie experience
        </p>


        {location.state?.message && (

          <div className="auth-info-box">
            {location.state.message}
          </div>

        )}


        <form className="auth-form" onSubmit={handleSubmit}>

          <div className="auth-field">

            <label>Email address</label>

            <div className="auth-input-wrap">

              <Mail size={15} className="auth-input-icon" />

              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />

            </div>

          </div>


          <div className="auth-field">

            <label>Password</label>

            <div className="auth-input-wrap">

              <Lock size={15} className="auth-input-icon" />

              <input
                type={showPass ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="auth-toggle-pass"
                onClick={() => setShowPass(p => !p)}
              >

                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}

              </button>

            </div>

          </div>


          {error && (
            <div className="auth-error">{error}</div>
          )}


          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >

            {loading ? 'Signing in...' : 'Sign In'}

          </button>

        </form>


        <FirebaseOptions />


        <p className="auth-switch">

          Don't have an account?{' '}

          <Link to="/signup">Create one</Link>

        </p>

      </div>

    </div>

  );

}


/* ================= SIGNUP ================= */

export function Signup() {

  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');


  const handleChange = e => {

    setForm(p => ({
      ...p,
      [e.target.name]: e.target.value
    }));

  };


  const handleSubmit = async (e) => {

    e.preventDefault();

    setError('');

    if (form.password.length < 6) {

      setError('Password must be at least 6 characters.');

      return;

    }

    setLoading(true);

    try {

      const data = await auth.signup(form);

      login(data.user, data.token);

      navigate('/');

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Signup failed. Please try again.'
      );

    }

    setLoading(false);

  };


  return (

    <div className="auth-page">

      <div className="auth-card scale-in">

        <div className="auth-logo">

          <Film size={28} color="var(--accent)" />

          <span>
            <span className="logo-cine">Cine</span>
            <span className="logo-book">Book</span>
          </span>

        </div>


        <h1 className="auth-title">Create account</h1>

        <p className="auth-subtitle">
          Join CineBook and start booking movie tickets
        </p>


        <form className="auth-form" onSubmit={handleSubmit}>

          <div className="auth-field">

            <label>Full name</label>

            <div className="auth-input-wrap">

              <User size={15} className="auth-input-icon" />

              <input
                type="text"
                name="name"
                placeholder="Your name"
                value={form.name}
                onChange={handleChange}
                required
              />

            </div>

          </div>


          <div className="auth-field">

            <label>Email address</label>

            <div className="auth-input-wrap">

              <Mail size={15} className="auth-input-icon" />

              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />

            </div>

          </div>


          <div className="auth-field">

            <label>Password</label>

            <div className="auth-input-wrap">

              <Lock size={15} className="auth-input-icon" />

              <input
                type={showPass ? 'text' : 'password'}
                name="password"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="auth-toggle-pass"
                onClick={() => setShowPass(p => !p)}
              >

                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}

              </button>

            </div>

          </div>


          {error && (
            <div className="auth-error">{error}</div>
          )}


          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >

            {loading ? 'Creating account...' : 'Create Account'}

          </button>

        </form>


        <FirebaseOptions />


        <p className="auth-switch">

          Already have an account?{' '}

          <Link to="/login">Sign in</Link>

        </p>

      </div>

    </div>

  );

}