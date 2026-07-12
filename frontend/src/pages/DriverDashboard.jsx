import React, { useState, useEffect } from 'react';
import { LogOut, Home, Route, Car, Play, CheckCircle, XCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../api';

const DriverDashboard = ({ user, logout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  
  // Trip Form State
  const [showForm, setShowForm] = useState(false);
  const [newTrip, setNewTrip] = useState({
    source: '',
    destination: '',
    vehicle_id: '',
    cargo_weight: '',
    planned_distance: ''
  });
  const [error, setError] = useState('');

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: Home },
    { id: 'trips', label: 'My Trips', icon: Route },
  ];

  const fetchTrips = async () => {
    try {
      const res = await api.get('/trips');
      setTrips(res.data);
    } catch (e) { console.error(e); }
  };

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/vehicles/available');
      setVehicles(res.data);
    } catch (e) { console.error(e); }
  };

  const fetchData = () => {
    fetchTrips();
    fetchVehicles();
  };

  useEffect(() => {
    if (activeTab === 'trips') {
      fetchData();
    }
  }, [activeTab]);

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/trips', {
        ...newTrip,
        vehicle_id: parseInt(newTrip.vehicle_id),
        cargo_weight: parseFloat(newTrip.cargo_weight),
        planned_distance: parseFloat(newTrip.planned_distance)
      });
      setShowForm(false);
      fetchData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map(d => `${d.loc.join('.')}: ${d.msg}`).join(', '));
      } else {
        setError(detail || "Failed to create trip");
      }
    }
  };

  const handleDispatch = async (tripId) => {
    try {
      await api.put(`/trips/${tripId}/dispatch`);
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Error dispatching"); }
  };

  const handleCancel = async (tripId) => {
    if (!window.confirm("Cancel this trip?")) return;
    try {
      await api.put(`/trips/${tripId}/cancel`);
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Error cancelling"); }
  };

  const handleComplete = async (tripId) => {
    const finalOdometer = prompt("Enter final odometer reading:");
    if (!finalOdometer) return;
    const fuelLiters = prompt("Enter fuel consumed (liters):");
    if (!fuelLiters) return;
    const fuelCost = prompt("Enter total cost of fuel:");
    if (!fuelCost) return;

    try {
      await api.put(`/trips/${tripId}/complete`, {
        final_odometer: parseFloat(finalOdometer),
        fuel_consumed_liters: parseFloat(fuelLiters),
        fuel_cost: parseFloat(fuelCost)
      });
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Error completing"); }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar menuItems={menuItems} activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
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

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Welcome back, {user?.full_name}</h2>
                {user?.driver_profile ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 bg-gray-50 rounded-lg border">
                      <p className="text-sm text-gray-500 uppercase font-semibold">Status</p>
                      <p className={`text-xl font-bold ${user.driver_profile.operational_status === 'On Trip' ? 'text-blue-600' : 'text-green-600'}`}>
                        {user.driver_profile.operational_status}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg border">
                      <p className="text-sm text-gray-500 uppercase font-semibold">Safety Score</p>
                      <p className="text-xl font-bold text-gray-800">{user.driver_profile.safety_score} / 100</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-red-500">Profile missing.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'trips' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Trip Board</h2>
                <button 
                  onClick={() => setShowForm(!showForm)}
                  className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-lg shadow-sm hover:opacity-90"
                >
                  {showForm ? 'Cancel' : '+ New Trip'}
                </button>
              </div>

              {showForm && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h3 className="font-bold text-lg mb-4">Create Draft Trip</h3>
                  {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">{error}</div>}
                  <form onSubmit={handleCreateTrip} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Source</label>
                        <input required type="text" className="w-full border rounded p-2" value={newTrip.source} onChange={e => setNewTrip({...newTrip, source: e.target.value})} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Destination</label>
                        <input required type="text" className="w-full border rounded p-2" value={newTrip.destination} onChange={e => setNewTrip({...newTrip, destination: e.target.value})} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Select Available Vehicle</label>
                      <select required className="w-full border rounded p-2" value={newTrip.vehicle_id} onChange={e => setNewTrip({...newTrip, vehicle_id: e.target.value})}>
                        <option value="">-- Choose a Vehicle --</option>
                        {vehicles.map(v => (
                          <option key={v.id} value={v.id}>{v.registration_number} - {v.name_model} (Max: {v.max_load_capacity}kg)</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Cargo Weight (kg)</label>
                        <input required type="number" step="0.1" className="w-full border rounded p-2" value={newTrip.cargo_weight} onChange={e => setNewTrip({...newTrip, cargo_weight: e.target.value})} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Planned Distance (km)</label>
                        <input required type="number" step="0.1" className="w-full border rounded p-2" value={newTrip.planned_distance} onChange={e => setNewTrip({...newTrip, planned_distance: e.target.value})} />
                      </div>
                    </div>
                    <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700">Save Draft</button>
                  </form>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Drafts */}
                <div className="bg-gray-100 rounded-xl p-4 min-h-[300px]">
                  <h3 className="font-bold text-gray-700 mb-4 border-b pb-2 uppercase text-sm">Draft</h3>
                  <div className="space-y-3">
                    {trips.filter(t => t.status === 'Draft').map(t => (
                      <div key={t.id} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-gray-400">
                        <p className="font-bold">{t.source} &rarr; {t.destination}</p>
                        <p className="text-xs text-gray-500 mt-1">Cargo: {t.cargo_weight}kg | Dist: {t.planned_distance}km</p>
                        <div className="flex space-x-4">
                          <button onClick={() => handleDispatch(t.id)} className="mt-3 flex items-center text-sm text-blue-600 font-semibold hover:text-blue-800">
                            <Play className="w-4 h-4 mr-1" /> Dispatch
                          </button>
                          <button onClick={() => handleCancel(t.id)} className="mt-3 flex items-center text-sm text-red-600 font-semibold hover:text-red-800">
                            <XCircle className="w-4 h-4 mr-1" /> Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dispatched */}
                <div className="bg-blue-50 rounded-xl p-4 min-h-[300px]">
                  <h3 className="font-bold text-blue-800 mb-4 border-b border-blue-200 pb-2 uppercase text-sm">On Trip</h3>
                  <div className="space-y-3">
                    {trips.filter(t => t.status === 'Dispatched').map(t => (
                      <div key={t.id} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-500">
                        <p className="font-bold">{t.source} &rarr; {t.destination}</p>
                        <div className="flex space-x-4">
                          <button onClick={() => handleComplete(t.id)} className="mt-3 flex items-center text-sm text-green-600 font-semibold hover:text-green-800">
                            <CheckCircle className="w-4 h-4 mr-1" /> Complete
                          </button>
                          <button onClick={() => handleCancel(t.id)} className="mt-3 flex items-center text-sm text-red-600 font-semibold hover:text-red-800">
                            <XCircle className="w-4 h-4 mr-1" /> Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Completed */}
                <div className="bg-green-50 rounded-xl p-4 min-h-[300px]">
                  <h3 className="font-bold text-green-800 mb-4 border-b border-green-200 pb-2 uppercase text-sm">Completed</h3>
                  <div className="space-y-3">
                    {trips.filter(t => t.status === 'Completed').map(t => (
                      <div key={t.id} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-green-500">
                        <p className="font-bold">{t.source} &rarr; {t.destination}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Distance: {t.actual_distance || t.planned_distance} km | Fuel: {t.fuel_consumed_liters ? `${t.fuel_consumed_liters} L` : '—'} | Cargo: {t.cargo_weight} kg
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1">{new Date(t.created_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cancelled */}
                <div className="bg-red-50 rounded-xl p-4 min-h-[200px]">
                  <h3 className="font-bold text-red-800 mb-4 border-b border-red-200 pb-2 uppercase text-sm">Cancelled</h3>
                  <div className="space-y-3">
                    {trips.filter(t => t.status === 'Cancelled').map(t => (
                      <div key={t.id} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-red-400 opacity-75">
                        <p className="font-bold">{t.source} &rarr; {t.destination}</p>
                        <p className="text-xs text-gray-500 mt-1">Cargo: {t.cargo_weight} kg | Planned: {t.planned_distance} km</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DriverDashboard;
