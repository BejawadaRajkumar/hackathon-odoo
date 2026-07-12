import React, { useState, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { useNavigate } from 'react-router-dom';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Driver');
  const [error, setError] = useState('');

  // Extra Driver fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseCategory, setLicenseCategory] = useState('LMV');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        await login(username, password);
      } else {
        const payload = {
          username,
          full_name: fullName,
          password,
          role,
        };
        if (role === 'Driver') {
          payload.license_number = licenseNumber;
          payload.license_category = licenseCategory;
          payload.license_expiry_date = licenseExpiry || null;
          payload.contact_number = contactNumber;
        }
        // Note: register in AuthContext must be updated to accept payload object or all arguments. 
        // We will update AuthContext right after this.
        await register(payload);
      }
      navigate('/'); 
    } catch (err) {
      setError(err.response?.data?.detail || "Authentication failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-app-bg)] py-12 px-4">
      <div className="bg-[var(--color-card-bg)] p-8 rounded-xl shadow-lg w-full max-w-lg">
        <h2 className="text-2xl font-bold text-center text-[var(--color-primary)] mb-6">
          TransitOps
        </h2>
        <h3 className="text-xl font-semibold mb-4 text-center">
          {isLogin ? "Sign in to your account" : "Create an account"}
        </h3>
        
        {error && <div className="bg-[var(--color-status-red)] text-white p-3 rounded mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-1">Select Role</label>
              <div className="grid grid-cols-3 gap-2">
                {['Driver', 'Safety Officer', 'Financial Analyst'].map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2 px-3 text-sm rounded border ${role === r ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300'}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input 
                type="text" 
                required 
                className="w-full border rounded px-3 py-2 outline-none focus:border-[var(--color-primary)]"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium mb-1">Username / Mobile</label>
            <input 
              type="text" 
              required 
              className="w-full border rounded px-3 py-2 outline-none focus:border-[var(--color-primary)]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              required 
              className="w-full border rounded px-3 py-2 outline-none focus:border-[var(--color-primary)]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isLogin && role === 'Driver' && (
            <div className="space-y-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-900">
              <h4 className="font-semibold text-sm text-gray-700 dark:text-gray-200">Driver Information</h4>
              <div>
                <label className="block text-xs font-medium mb-1">License Number</label>
                <input type="text" required className="w-full border rounded px-2 py-1 outline-none" value={licenseNumber} onChange={e => setLicenseNumber(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">License Category</label>
                  <select className="w-full border rounded px-2 py-1 outline-none" value={licenseCategory} onChange={e => setLicenseCategory(e.target.value)}>
                    <option value="LMV">LMV (Light Motor Vehicle)</option>
                    <option value="HMV">HMV (Heavy Motor Vehicle)</option>
                    <option value="MCWG">MCWG (Motor Cycle with Gear)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Expiry Date</label>
                  <input type="date" required className="w-full border rounded px-2 py-1 outline-none" value={licenseExpiry} onChange={e => setLicenseExpiry(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Contact Number</label>
                <input type="text" required className="w-full border rounded px-2 py-1 outline-none" value={contactNumber} onChange={e => setContactNumber(e.target.value)} />
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-[var(--color-primary)] text-white py-2 rounded hover:opacity-90 font-medium transition-colors mt-4"
          >
            {isLogin ? "Sign In" : "Register"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            type="button" 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[var(--color-primary)] font-medium hover:underline"
          >
            {isLogin ? "Register" : "Sign In"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthPage;
