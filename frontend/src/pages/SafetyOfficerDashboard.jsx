import React, { useState, useEffect } from 'react';
import { LogOut, Home, Shield, Wrench, AlertTriangle, CheckCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../api';

const SafetyOfficerDashboard = ({ user, logout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const menuItems = [
    { id: 'dashboard', label: 'Compliance Overview', icon: Home },
    { id: 'maintenance', label: 'Vehicle Maintenance', icon: Wrench },
  ];

  const fetchDrivers = async () => {
    try {
      // Need a specific endpoint or just use /users and filter. We'll use /users since Safety can access it or we can add a driver endpoint. 
      // For now, let's assume we can fetch drivers via /drivers (if added) or just use /users
      const res = await api.get('/users');
      setDrivers(res.data.filter(u => u.role === 'Driver'));
    } catch (e) { console.error(e); }
  };

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/vehicles');
      setVehicles(res.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab === 'dashboard') fetchDrivers();
    if (activeTab === 'maintenance') fetchVehicles();
  }, [activeTab]);

  const handleLogMaintenance = async (vehicleId) => {
    const service = prompt("Enter service description:");
    const cost = prompt("Enter estimated cost:");
    if (service && cost) {
      try {
        await api.post('/maintenance', { vehicle_id: vehicleId, service, cost: parseFloat(cost) });
        fetchVehicles();
        alert("Maintenance logged. Vehicle is now IN SHOP.");
      } catch (e) {
        alert(e.response?.data?.detail || "Error logging maintenance");
      }
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar menuItems={menuItems} activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">
            {menuItems.find(m => m.id === activeTab)?.label}
          </h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-600">{user?.full_name}</span>
            <button onClick={logout} className="text-gray-500 hover:text-red-500 transition">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold border-b pb-2 mb-4 flex items-center">
                <Shield className="w-5 h-5 mr-2 text-[var(--color-primary)]" /> Driver Compliance
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b text-sm text-gray-500">
                      <th className="py-2">Driver Name</th>
                      <th className="py-2">License Number</th>
                      <th className="py-2">Expiry Date</th>
                      <th className="py-2">Safety Score</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {drivers.map(d => {
                      const profile = d.driver_profile || {};
                      const isExpired = new Date(profile.license_expiry_date) < new Date();
                      return (
                        <tr key={d.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-3 font-medium text-gray-700">{d.full_name}</td>
                          <td className="py-3">{profile.license_number || 'N/A'}</td>
                          <td className={`py-3 ${isExpired ? 'text-red-600 font-bold flex items-center' : ''}`}>
                            {profile.license_expiry_date || 'N/A'} {isExpired && <AlertTriangle className="w-4 h-4 ml-1" />}
                          </td>
                          <td className={`py-3 font-bold ${profile.safety_score < 70 ? 'text-red-500' : 'text-green-600'}`}>
                            {profile.safety_score || 0}/100
                          </td>
                          <td className="py-3">{profile.operational_status || 'Unknown'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'maintenance' && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold border-b pb-2 mb-4 flex items-center">
                <Wrench className="w-5 h-5 mr-2 text-[var(--color-primary)]" /> Fleet Maintenance
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vehicles.map(v => (
                  <div key={v.id} className={`p-4 rounded-xl border-l-4 shadow-sm bg-gray-50 ${v.status === 'In Shop' ? 'border-red-500' : 'border-green-500'}`}>
                    <h3 className="font-bold text-gray-800">{v.registration_number}</h3>
                    <p className="text-sm text-gray-500 mb-3">{v.name_model} - {v.type}</p>
                    <p className="text-xs font-semibold mb-3 uppercase">Status: <span className={v.status === 'In Shop' ? 'text-red-600' : 'text-green-600'}>{v.status}</span></p>
                    
                    {v.status !== 'In Shop' && v.status !== 'On Trip' && (
                      <button onClick={() => handleLogMaintenance(v.id)} className="w-full py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-semibold hover:bg-yellow-200">
                        Log Maintenance
                      </button>
                    )}
                    {v.status === 'In Shop' && (
                      <button className="w-full py-2 bg-gray-200 text-gray-500 rounded text-sm font-semibold cursor-not-allowed">
                        Currently In Shop
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SafetyOfficerDashboard;
