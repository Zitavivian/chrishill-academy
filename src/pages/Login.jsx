
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api/auth`;

const SCHOOL_CLASSES = [
  'JSS 1',
  'JSS 2',
  'JSS 3',
  'SS 1',
  'SS 2',
  'SS 3'
];

function EyeIcon({ visible }) {
  return visible ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A11.2 11.2 0 0121 12a11.6 11.6 0 01-4.1 4.8M6.2 6.2A12 12 0 003 12a11.5 11.5 0 009 6 10.8 10.8 0 004-.8" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('student');

  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [studentclass, setStudentclass] = useState('');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [subject, setSubject] = useState('');
  const [phone, setPhone] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState('');
  const [generatedId, setGeneratedId] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setFullname('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setStudentclass('');
    setDepartment('');
    setPosition('');
    setSubject('');
    setPhone('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Login failed. Check your details.');
        return;
      }

      if (!data.token || !data.user) {
        setMessage('Invalid login response from the server.');
        return;
      }

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('user', JSON.stringify(data.user));

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const dashboardRoutes = {
        admin: '/',
        student: '/student-dashboard',
        teacher: '/teacher-dashboard',
        staff: '/staff-dashboard'
      };

      navigate(dashboardRoutes[data.user.role] || '/', {
        replace: true
      });
    } catch (error) {
      setMessage('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    setMessage('');
    setGeneratedId('');

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Your passwords do not match.');
      return;
    }

    if (role === 'student' && !SCHOOL_CLASSES.includes(studentclass)) {
      setMessage('Please select your school class.');
      return;
    }

    if (role === 'teacher' && !subject.trim()) {
      setMessage('Please enter at least one teaching subject.');
      return;
    }

    if (role === 'staff' && !position.trim()) {
      setMessage('Please enter your staff position.');
      return;
    }

    setLoading(true);

    const registrationDetails = {
      fullname: fullname.trim(),
      email: email.trim(),
      password,
      role,
      ...(role === 'student' && { studentclass }),
      ...(role === 'teacher' && {
        subject: subject.trim(),
        phone: phone.trim()
      }),
      ...(role === 'staff' && {
        department: department.trim(),
        position: position.trim(),
        phone: phone.trim()
      })
    };

    try {
      const response = await fetch(`${API_URL}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationDetails)
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Registration failed.');
        return;
      }

      setGeneratedId(data.generated_id || '');
      resetForm();

      setMessage(
        data.message ||
        'Registration successful. Your account is awaiting administrator approval.'
      );
    } catch (error) {
      setMessage('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const passwordField = (
    value,
    setter,
    visible,
    toggle,
    placeholder,
    autocomplete
  ) => (
    <div className="catpasswordfield">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => setter(e.target.value)}
        placeholder={placeholder}
        autoComplete={autocomplete}
        minLength="8"
        required
      />

      <button
        type="button"
        className="catpasswordtoggle"
        onClick={toggle}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        <EyeIcon visible={visible} />
      </button>
    </div>
  );

  return (
    <div className="catlogin">
      <div className="catloginbox">
        <h1>CHRISHILL ACADEMY</h1>

        <h2>
          {mode === 'login'
            ? 'Login to Your Account'
            : 'Create Your School Account'}
        </h2>

        <p>
          {mode === 'login'
            ? 'Sign in to access your school portal.'
            : 'Register using the appropriate account category.'}
        </p>

        <div className="catloginoptions">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setMessage('');
              setGeneratedId('');
            }}
            disabled={loading}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setMessage('');
              setGeneratedId('');
            }}
            disabled={loading}
          >
            Register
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
              autoComplete="email"
              required
            />

            <label>Password</label>
            {passwordField(
              password,
              setPassword,
              showPassword,
              () => setShowPassword(!showPassword),
              'Enter your password',
              'current-password'
            )}

            {message && (
              <div className="catloginmessage" role="alert">
                {message}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister}>
            <label>Register As</label>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setMessage('');
                setGeneratedId('');
                setStudentclass('');
              }}
              required
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="staff">Non-Teaching Staff</option>
            </select>

            <label>Full Name</label>
            <input
              type="text"
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
            />

            {role === 'student' && (
              <div className="catclassfield">
                <label htmlFor="studentclass">Select Your Class</label>

                <select
                  id="studentclass"
                  value={studentclass}
                  onChange={(e) => setStudentclass(e.target.value)}
                  required
                >
                  <option value="">Choose your class</option>
                  {SCHOOL_CLASSES.map(item => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <small className="catregistrationnotice">
                  Select the class you are currently enrolled in.
                  Your selection will be reviewed by the school administrator.
                </small>
              </div>
            )}

            {role === 'teacher' && (
              <>
                <label>Teaching Subjects</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Mathematics, Physics, Chemistry"
                  required
                />

                <small className="catregistrationnotice">
                  Enter all subjects you teach, separated by commas.
                </small>

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                />
              </>
            )}

            {role === 'staff' && (
              <>
                <label>Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Enter your department"
                />

                <label>Position</label>
                <input
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="Enter your position"
                  required
                />

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                />
              </>
            )}

            <label>Create Password</label>
            {passwordField(
              password,
              setPassword,
              showPassword,
              () => setShowPassword(!showPassword),
              'Create password (minimum 8 characters)',
              'new-password'
            )}

            <label>Confirm Password</label>
            {passwordField(
              confirmPassword,
              setConfirmPassword,
              showConfirmPassword,
              () => setShowConfirmPassword(!showConfirmPassword),
              'Confirm your password',
              'new-password'
            )}

            {message && (
              <div className="catloginmessage" role="alert">
                {message}
              </div>
            )}

            {generatedId && (
              <div className="catgeneratedid">
                <strong>Your generated school ID:</strong>
                <h3>{generatedId}</h3>
                <p>Please keep this ID for your records.</p>
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Submitting...' : 'Create Account'}
            </button>

            <p className="catregistrationnotice">
              Your registration will be reviewed by the school administrator.
              You can log in after your account has been approved.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default Login;
