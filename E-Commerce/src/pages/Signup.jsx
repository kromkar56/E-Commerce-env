import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [otp, setOtp] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submitSignup = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not create account.');
      setAwaitingOtp(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not create account.');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, otp, purpose: 'signup' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not verify code.');
      localStorage.setItem('authToken', result.token);
      navigate('/home');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not verify code.');
    } finally {
      setBusy(false);
    }
  };

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  return (
    <div className="col-md-5 mx-auto">
      <h2>{awaitingOtp ? 'Verify your email' : 'Create an account'}</h2>
      {awaitingOtp ? (
        <form onSubmit={verifyOtp}>
          <p>Enter the six-digit code sent to {form.email}.</p>
          <input
            type="text"
            className="form-control mb-2"
            aria-label="Verification code"
            placeholder="Six-digit code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            required
            value={otp}
            onChange={(event) => setOtp(event.target.value)}
          />
          <button type="submit" className="btn btn-primary w-100" disabled={busy}>
            {busy ? 'Verifying...' : 'Verify and sign up'}
          </button>
        </form>
      ) : (
        <form onSubmit={submitSignup}>
          <input
            name="name"
            type="text"
            className="form-control mb-2"
            placeholder="Full Name"
            autoComplete="name"
            maxLength={100}
            required
            value={form.name}
            onChange={updateForm}
          />
          <input
            name="email"
            type="email"
            className="form-control mb-2"
            placeholder="Email"
            autoComplete="email"
            required
            value={form.email}
            onChange={updateForm}
          />
          <input
            name="password"
            type="password"
            className="form-control mb-2"
            placeholder="Password (at least 8 characters)"
            autoComplete="new-password"
            minLength={8}
            required
            value={form.password}
            onChange={updateForm}
          />
          <button type="submit" className="btn btn-primary w-100 mb-2" disabled={busy}>
            {busy ? 'Sending code...' : 'Sign up'}
          </button>
        </form>
      )}
      {error && <p className="text-danger mt-2" role="alert">{error}</p>}
      <Link to="/login">Already have an account? Log in</Link>
    </div>
  );
}

export default Signup;
