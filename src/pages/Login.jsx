
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api/auth`;

function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('student');

  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [staffId, setStaffId] = useState('');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // ======================================
  // LOGIN
  // ======================================

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(
        `${API_URL}/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Login failed. Check your details.');
        return;
      }

      if (!data.token) {
        setMessage('Login response did not contain a token.');
        return;
      }

      // Save login details for this browser tab session
      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('user', JSON.stringify(data.user));

      // Remove old permanent login details
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // All users go to the Home page after login
      navigate('/', { replace: true });

    } catch (error) {
      setMessage('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // ACTIVATE ACCOUNT
  // ======================================

  const handleActivate = async (e) => {
    e.preventDefault();

    setMessage('');

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Your passwords do not match.');
      return;
    }

    setLoading(true);

    const activationDetails = {
      fullname,
      email,
      password,
      role,
      ...(role === 'student'
        ? { admission_number: admissionNumber }
        : { staff_id: staffId })
    };

    try {
      const response = await fetch(
        `${API_URL}/activate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(activationDetails)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Account activation failed.');
        return;
      }

      setMessage(
        'Account activated successfully! You can now log in using your email and password.'
      );

      setFullname('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setAdmissionNumber('');
      setStaffId('');

      setMode('login');

    } catch (error) {
      setMessage('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // PAGE DISPLAY
  // ======================================

  return (
    <div className="catlogin">
      <div className="catloginbox">

        <h1>CHRISHILL ACADEMY</h1>

        <h2>
          {mode === 'login'
            ? 'Login to Your Account'
            : 'Activate Your Account'}
        </h2>

        <p>
          {mode === 'login'
            ? 'Sign in to access your school portal.'
            : 'Use the details already recorded by your school to activate your account.'}
        </p>

        <div className="catloginoptions">

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setMessage('');
            }}
            disabled={loading}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('activate');
              setMessage('');
            }}
            disabled={loading}
          >
            Activate Account
          </button>

        </div>

        {mode === 'login' && (

          <form onSubmit={handleLogin}>

            <label>Email Address</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            {message && (
              <div className="catloginmessage">
                {message}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>

          </form>

        )}

        {mode === 'activate' && (

          <form onSubmit={handleActivate}>

            <label>Activate As</label>

            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setMessage('');
              }}
              required
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>

            <label>Full Name</label>

            <input
              type="text"
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              placeholder="Enter your registered full name"
              required
            />

            <label>Email Address</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
            />

            {role === 'student' && (
              <>
                <label>Admission Number</label>

                <input
                  type="text"
                  value={admissionNumber}
                  onChange={(e) => setAdmissionNumber(e.target.value)}
                  placeholder="Enter your admission number"
                  required
                />
              </>
            )}

            {role === 'teacher' && (
              <>
                <label>Staff ID</label>

                <input
                  type="text"
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  placeholder="Enter your staff ID"
                  required
                />
              </>
            )}

            <label>Create Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password (minimum 8 characters)"
              minLength="8"
              required
            />

            <label>Confirm Password</label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter your password again"
              minLength="8"
              required
            />

            {message && (
              <div className="catloginmessage">
                {message}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Activating Account...' : 'Activate Account'}
            </button>

          </form>

        )}

      </div>
    </div>
  );
}

export default Login;
