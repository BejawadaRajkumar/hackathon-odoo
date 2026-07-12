import React, { useState, useEffect } from 'react';
import { LogOut, Home, Shield, Wrench, AlertTriangle, CheckCircle, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Sidebar from '../components/Sidebar';
import api from '../api';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#6366f1'];

const SafetyOfficerDashboard = ({ user, logout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [maintenance, setMaintenance] = useState([]);

  const menuItems = [
    { id: 'dashboard', label: 'Compliance Overview', icon: Home },
    { id: 'maintenance', label: 'Vehicle Maintenance', icon: Wrench },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  ];

  const fetchAll = async () => {
    try {
      const [usersRes, vehRes, maintRes] = await Promise.all([
        api.get('/users'),
        api.get('/vehicles'),
        api.get('/maintenance')
      ]);
      setDrivers(usersRes.data.filter(u => u.role === 'Driver'));
      setVehicles(vehRes.data);
      setMaintenance(maintRes.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchAll();
  }, [activeTab]);

  const handleLogMaintenance = async (vehicleId) => {
    const service = prompt("Enter service description:");
    const cost = prompt("Enter estimated cost (₹):");
    if (service && cost) {
      try {
        await api.post('/maintenance', { vehicle_id: vehicleId, service, cost: parseFloat(cost) });
        fetchAll();
        alert("Maintenance logged. Vehicle is now IN SHOP.");
      } catch (e) {
        alert(e.response?.data?.detail || "Error logging maintenance");
      }
    }
  };

  // Analytics computations
  const expiredDrivers = drivers.filter(d => {
    const p = d.driver_profile;
    return p && p.license_expiry_date && new Date(p.license_expiry_date) < new Date();
  });
  const lowSafetyDrivers = drivers.filter(d => d.driver_profile && d.driver_profile.safety_score < 70);
  const avgSafety = drivers.length > 0
    ? (drivers.reduce((a, d) => a + (d.driver_profile?.safety_score || 0), 0) / drivers.length).toFixed(1)
    : 0;

  // Driver status distribution for pie
  const statusDist = {};
  drivers.forEach(d => {
    const s = d.driver_profile?.operational_status || 'Unknown';
    statusDist[s] = (statusDist[s] || 0) + 1;
  });
  const statusPieData = Object.entries(statusDist).map(([name, value]) => ({ name, value }));

  // Safety score distribution for bar chart
  const scoreBuckets = [
    { range: '90-100', min: 90, max: 100 },
    { range: '80-89', min: 80, max: 89 },
    { range: '70-79', min: 70, max: 79 },
    { range: '60-69', min: 60, max: 69 },
    { range: '<60', min: 0, max: 59 },
  ];
  const safetyDistData = scoreBuckets.map(b => ({
    range: b.range,
    count: drivers.filter(d => {
      const s = d.driver_profile?.safety_score || 0;
      return s >= b.min && s <= b.max;
    }).length
  }));

  // Maintenance cost per vehicle for bar
  const maintCostByVeh = {};
  maintenance.forEach(m => {
    const v = vehicles.find(x => x.id === m.vehicle_id);
    const name = v ? v.registration_number : `Veh-${m.vehicle_id}`;
    maintCostByVeh[name] = (maintCostByVeh[name] || 0) + m.cost;
  });
  const maintCostData = Object.entries(maintCostByVeh)
    .map(([name, cost]) => ({ name, cost: Math.round(cost) }))
    .sort((a, b) => b.cost - a.cost);

  // Vehicle status counts
  const inShop = vehicles.filter(v => v.status === 'In Shop').length;
  const onTrip = vehicles.filter(v => v.status === 'On Trip').length;
  const available = vehicles.filter(v => v.status === 'Available').length;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar menuItems={menuItems} activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">
            {menuItems.find(m => m.id === activeTab)?.label}
          </h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{user?.full_name}</span>
            <button onClick={logout} className="text-gray-500 dark:text-gray-400 hover:text-red-500 transition">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">

          {/* ========== COMPLIANCE OVERVIEW ========== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Total Drivers</p>
                  <p className="text-2xl font-bold">{drivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-red-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Expired Licenses</p>
                  <p className="text-2xl font-bold text-red-600">{expiredDrivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-yellow-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Low Safety (&lt;70)</p>
                  <p className="text-2xl font-bold text-yellow-600">{lowSafetyDrivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Avg Safety Score</p>
                  <p className="text-2xl font-bold">{avgSafety}</p>
                </div>
              </div>

              {/* Driver Compliance Table */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold border-b pb-2 mb-4 flex items-center">
                  <Shield className="w-5 h-5 mr-2 text-[var(--color-primary)]" /> Driver Compliance
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Driver Name</th>
                        <th className="py-2">License Number</th>
                        <th className="py-2">Category</th>
                        <th className="py-2">Expiry Date</th>
                        <th className="py-2">Safety Score</th>
                        <th className="py-2">Op. Status</th>
                        <th className="py-2">Account</th>
                      </tr>
                    </thead>
                    <tbody>
                      {drivers.map(d => {
                        const profile = d.driver_profile || {};
                        const isExpired = profile.license_expiry_date && new Date(profile.license_expiry_date) < new Date();
                        return (
                          <tr key={d.id} className={`border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900 ${isExpired ? 'bg-red-50' : ''}`}>
                            <td className="py-3 font-medium text-gray-700 dark:text-gray-200">{d.full_name}</td>
                            <td className="py-3 font-mono text-xs">{profile.license_number || 'N/A'}</td>
                            <td className="py-3">{profile.license_category || '—'}</td>
                            <td className={`py-3 ${isExpired ? 'text-red-600 font-bold' : ''}`}>
                              {profile.license_expiry_date || 'N/A'} {isExpired && <AlertTriangle className="w-4 h-4 inline ml-1 text-red-500" />}
                            </td>
                            <td className={`py-3 font-bold ${(profile.safety_score || 0) < 70 ? 'text-red-500' : 'text-green-600'}`}>
                              {profile.safety_score || 0}/100
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                profile.operational_status === 'Available' ? 'bg-green-100 text-green-700' :
                                profile.operational_status === 'On Trip' ? 'bg-blue-100 text-blue-700' :
                                'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                              }`}>{profile.operational_status || 'Unknown'}</span>
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                d.status === 'Approved' ? 'bg-green-100 text-green-700' :
                                d.status === 'Suspended' ? 'bg-red-100 text-red-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>{d.status}</span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Legend */}
                <div className="mt-4 flex space-x-4 text-xs">
                  <span className="flex items-center"><span className="w-3 h-3 bg-green-500 rounded-full mr-1"></span> Available</span>
                  <span className="flex items-center"><span className="w-3 h-3 bg-blue-500 rounded-full mr-1"></span> On Trip</span>
                  <span className="flex items-center"><span className="w-3 h-3 bg-gray-400 rounded-full mr-1"></span> Off Duty</span>
                  <span className="flex items-center text-red-600 font-bold"><AlertTriangle className="w-3 h-3 mr-1" /> = Expired License</span>
                </div>
                <p className="text-xs text-orange-500 mt-2 italic">Only drivers with Account Status "Approved" can be dispatched. Expired licenses block dispatch.</p>
              </div>
            </div>
          )}

          {/* ========== VEHICLE MAINTENANCE ========== */}
          {activeTab === 'maintenance' && (
            <div className="space-y-6">
              {/* Vehicle Status Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Available</p>
                  <p className="text-2xl font-bold text-green-600">{available}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">On Trip</p>
                  <p className="text-2xl font-bold text-blue-600">{onTrip}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-red-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">In Shop</p>
                  <p className="text-2xl font-bold text-red-600">{inShop}</p>
                </div>
              </div>

              {/* Service Log */}
              {maintenance.length > 0 && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-lg font-bold border-b pb-2 mb-4">Service Records</h2>
                  <table className="w-full text-left border-collapse text-sm">
                    <thead><tr className="border-b text-gray-500 dark:text-gray-400"><th className="py-2">Log #</th><th className="py-2">Vehicle</th><th className="py-2">Service</th><th className="py-2">Cost</th><th className="py-2">Date</th><th className="py-2">Status</th></tr></thead>
                    <tbody>
                      {maintenance.map(m => {
                        const v = vehicles.find(x => x.id === m.vehicle_id);
                        return (
                          <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                            <td className="py-3 font-bold">#{m.id}</td>
                            <td className="py-3">{v ? v.registration_number : `Veh-${m.vehicle_id}`}</td>
                            <td className="py-3">{m.service}</td>
                            <td className="py-3 font-bold">₹{m.cost.toLocaleString()}</td>
                            <td className="py-3 text-gray-500 dark:text-gray-400">{m.date}</td>
                            <td className="py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${m.status === 'Active' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{m.status}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Vehicle Cards */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold border-b pb-2 mb-4 flex items-center">
                  <Wrench className="w-5 h-5 mr-2 text-[var(--color-primary)]" /> Fleet Maintenance Actions
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vehicles.map(v => (
                    <div key={v.id} className={`p-4 rounded-xl border-l-4 shadow-sm bg-gray-50 dark:bg-gray-900 ${v.status === 'In Shop' ? 'border-red-500' : v.status === 'On Trip' ? 'border-blue-500' : 'border-green-500'}`}>
                      <h3 className="font-bold text-gray-800 dark:text-gray-100">{v.registration_number}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{v.name_model} — {v.type}</p>
                      <p className="text-xs font-semibold mb-3 uppercase">Status: <span className={v.status === 'In Shop' ? 'text-red-600' : v.status === 'On Trip' ? 'text-blue-600' : 'text-green-600'}>{v.status}</span></p>
                      
                      {v.status !== 'In Shop' && v.status !== 'On Trip' && v.status !== 'Retired' && (
                        <button onClick={() => handleLogMaintenance(v.id)} className="w-full py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-semibold hover:bg-yellow-200">
                          Log Maintenance
                        </button>
                      )}
                      {v.status === 'In Shop' && (
                        <button className="w-full py-2 bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded text-sm font-semibold cursor-not-allowed">
                          Currently In Shop
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Lifecycle */}
                <div className="mt-6 flex items-center justify-center space-x-4 text-sm">
                  <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold">Available</span>
                  <span className="text-gray-400">→</span>
                  <span className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-bold">In Shop</span>
                  <span className="text-gray-400">→</span>
                  <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold">Available</span>
                </div>
                <p className="text-xs text-center text-orange-500 mt-2 italic">Help: In Shop means any normal fleet trip dispatcher post.</p>
              </div>
            </div>
          )}

          {/* ========== ANALYTICS ========== */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {/* KPI Summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Total Drivers</p>
                  <p className="text-2xl font-bold">{drivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-red-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Expired Licenses</p>
                  <p className="text-2xl font-bold text-red-600">{expiredDrivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-yellow-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Low Safety</p>
                  <p className="text-2xl font-bold text-yellow-600">{lowSafetyDrivers.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Avg Score</p>
                  <p className="text-2xl font-bold">{avgSafety}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-indigo-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Vehicles In Shop</p>
                  <p className="text-2xl font-bold text-red-600">{inShop}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Safety Score Distribution */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Safety Score Distribution</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={safetyDistData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="range" fontSize={12} />
                        <YAxis fontSize={12} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" name="Drivers" fill="#3b82f6">
                          {safetyDistData.map((entry, i) => (
                            <Cell key={i} fill={entry.range === '<60' ? '#ef4444' : entry.range === '60-69' ? '#f59e0b' : '#10b981'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Driver Status Pie */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Driver Operational Status</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name, value}) => `${name}: ${value}`}>
                          {statusPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Maintenance Cost by Vehicle */}
              {maintCostData.length > 0 && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Maintenance Cost by Vehicle</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={maintCostData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={10} angle={-15} textAnchor="end" />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                        <Bar dataKey="cost" fill="#ef4444" name="Maint. Cost" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Flagged Drivers Table */}
              {(expiredDrivers.length > 0 || lowSafetyDrivers.length > 0) && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-red-200">
                  <h2 className="text-lg font-bold text-red-700 border-b border-red-200 pb-2 mb-4 flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2" /> Flagged Drivers — Requires Attention
                  </h2>
                  <table className="w-full text-left border-collapse text-sm">
                    <thead><tr className="border-b text-gray-500 dark:text-gray-400"><th className="py-2">Driver</th><th className="py-2">Issue</th><th className="py-2">License Expiry</th><th className="py-2">Safety Score</th></tr></thead>
                    <tbody>
                      {[...new Map([...expiredDrivers, ...lowSafetyDrivers].map(d => [d.id, d])).values()].map(d => {
                        const p = d.driver_profile || {};
                        const isExpired = p.license_expiry_date && new Date(p.license_expiry_date) < new Date();
                        const isLow = (p.safety_score || 0) < 70;
                        return (
                          <tr key={d.id} className="border-b last:border-0 hover:bg-red-50">
                            <td className="py-3 font-bold text-gray-800 dark:text-gray-100">{d.full_name}</td>
                            <td className="py-3">
                              {isExpired && <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold mr-1">Expired License</span>}
                              {isLow && <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded text-xs font-bold">Low Safety</span>}
                            </td>
                            <td className="py-3 text-red-600 font-bold">{p.license_expiry_date || '—'}</td>
                            <td className={`py-3 font-bold ${isLow ? 'text-red-500' : 'text-green-600'}`}>{p.safety_score || 0}/100</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SafetyOfficerDashboard;
