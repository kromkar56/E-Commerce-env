import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not log in.');
      setAwaitingOtp(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not log in.');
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
        body: JSON.stringify({ email, otp, purpose: 'login' }),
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

  return (
    <div className="col-md-5 mx-auto">
      <h2>{awaitingOtp ? 'Verify your login' : 'Login'}</h2>
      {awaitingOtp ? (
        <form onSubmit={verifyOtp}>
          <p>Enter the six-digit code sent to {email}.</p>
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
          <button type="submit" className="btn btn-success w-100" disabled={busy}>
            {busy ? 'Verifying...' : 'Verify and log in'}
          </button>
        </form>
      ) : (
        <form onSubmit={requestOtp}>
          <input
            type="email"
            className="form-control mb-2"
            placeholder="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <input
            type="password"
            className="form-control mb-2"
            placeholder="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button type="submit" className="btn btn-success w-100 mb-2" disabled={busy}>
            {busy ? 'Checking...' : 'Continue with email verification'}
          </button>
        </form>
      )}
      {error && <p className="text-danger mt-2" role="alert">{error}</p>}
      <Link to="/signup">Create an account</Link>
    </div>
  );
}

export default Login;
