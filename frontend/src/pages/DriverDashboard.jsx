import React, { useState, useEffect } from 'react';
import { LogOut, Home, Route, Car, Play, CheckCircle, XCircle, Clock, MapPin } from 'lucide-react';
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
    { id: 'trips', label: 'Trip Dispatcher', icon: Route },
    { id: 'history', label: 'Trip History', icon: Clock },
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
    fetchData();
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
      setNewTrip({ source: '', destination: '', vehicle_id: '', cargo_weight: '', planned_distance: '' });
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
    const fuelCost = prompt("Enter total fuel cost (₹):");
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

  // Stats
  const completedTrips = trips.filter(t => t.status === 'Completed');
  const activeTrips = trips.filter(t => t.status === 'Dispatched');
  const draftTrips = trips.filter(t => t.status === 'Draft');
  const cancelledTrips = trips.filter(t => t.status === 'Cancelled');
  const totalDistance = completedTrips.reduce((a, t) => a + (t.actual_distance || t.planned_distance || 0), 0);
  const totalFuel = completedTrips.reduce((a, t) => a + (t.fuel_consumed_liters || 0), 0);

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

          {/* ========== DASHBOARD ========== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">Welcome back, {user?.full_name}</h2>
                {user?.driver_profile ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-xs text-blue-600 uppercase font-bold">Status</p>
                      <p className={`text-xl font-bold ${user.driver_profile.operational_status === 'On Trip' ? 'text-blue-600' : user.driver_profile.operational_status === 'Available' ? 'text-green-600' : 'text-gray-600 dark:text-gray-300'}`}>
                        {user.driver_profile.operational_status}
                      </p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <p className="text-xs text-green-600 uppercase font-bold">Safety Score</p>
                      <p className="text-xl font-bold text-gray-800 dark:text-gray-100">{user.driver_profile.safety_score} / 100</p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">License</p>
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-100 font-mono">{user.driver_profile.license_number || 'N/A'}</p>
                      <p className="text-xs text-gray-400">Expires: {user.driver_profile.license_expiry_date || '—'}</p>
                    </div>
                    <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-xs text-yellow-600 uppercase font-bold">Contact</p>
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{user.driver_profile.contact_number || '—'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-red-500">Driver profile not found. Please contact Fleet Manager.</p>
                )}
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-yellow-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Draft Trips</p>
                  <p className="text-2xl font-bold">{draftTrips.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Active Trips</p>
                  <p className="text-2xl font-bold">{activeTrips.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Completed</p>
                  <p className="text-2xl font-bold">{completedTrips.length}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-gray-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Total Distance</p>
                  <p className="text-2xl font-bold">{totalDistance.toLocaleString()} km</p>
                </div>
              </div>
            </div>
          )}

          {/* ========== TRIP DISPATCHER ========== */}
          {activeTab === 'trips' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Trip Board</h2>
                <button 
                  onClick={() => setShowForm(!showForm)}
                  className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-lg shadow-sm hover:opacity-90"
                >
                  {showForm ? 'Cancel' : '+ New Trip'}
                </button>
              </div>

              {showForm && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-bold text-lg mb-4">Create Trip</h3>
                  {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">{error}</div>}
                  <form onSubmit={handleCreateTrip} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Source</label>
                        <input required type="text" className="w-full border rounded p-2" value={newTrip.source} onChange={e => setNewTrip({...newTrip, source: e.target.value})} placeholder="e.g. Mumbai" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Destination</label>
                        <input required type="text" className="w-full border rounded p-2" value={newTrip.destination} onChange={e => setNewTrip({...newTrip, destination: e.target.value})} placeholder="e.g. Pune" />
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

                    {/* Capacity Validation Display */}
                    {newTrip.vehicle_id && newTrip.cargo_weight && (() => {
                      const selectedV = vehicles.find(v => v.id === parseInt(newTrip.vehicle_id));
                      if (!selectedV) return null;
                      const overload = parseFloat(newTrip.cargo_weight) > selectedV.max_load_capacity;
                      return (
                        <div className={`p-3 rounded-lg text-sm ${overload ? 'bg-red-100 text-red-700 border border-red-300' : 'bg-green-100 text-green-700 border border-green-300'}`}>
                          <p className="font-bold">Vehicle Capacity: {selectedV.max_load_capacity} kg</p>
                          {overload ? <p>⚠️ Cargo exceeds capacity by {(parseFloat(newTrip.cargo_weight) - selectedV.max_load_capacity).toFixed(1)} kg — Dispatch Blocked</p> : <p>✅ Cargo within capacity</p>}
                        </div>
                      );
                    })()}

                    <div className="flex space-x-3">
                      <button type="submit" className="bg-yellow-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-yellow-600">Save Draft</button>
                      <button type="button" onClick={() => setShowForm(false)} className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 px-6 py-2 rounded-lg font-medium hover:bg-gray-300">Cancel</button>
                    </div>
                  </form>
                </div>
              )}

              {/* Kanban Board */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Drafts */}
                <div className="bg-yellow-50 rounded-xl p-4 min-h-[300px] border border-yellow-200">
                  <h3 className="font-bold text-yellow-800 mb-3 border-b border-yellow-200 pb-2 uppercase text-xs tracking-wider">📋 Draft ({draftTrips.length})</h3>
                  <div className="space-y-3">
                    {draftTrips.map(t => (
                      <div key={t.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border-l-4 border-yellow-400">
                        <p className="font-bold text-sm">{t.source} → {t.destination}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Cargo: {t.cargo_weight}kg | {t.planned_distance}km</p>
                        <div className="flex space-x-3 mt-2">
                          <button onClick={() => handleDispatch(t.id)} className="flex items-center text-xs text-blue-600 font-bold hover:text-blue-800">
                            <Play className="w-3 h-3 mr-1" /> Dispatch
                          </button>
                          <button onClick={() => handleCancel(t.id)} className="flex items-center text-xs text-red-600 font-bold hover:text-red-800">
                            <XCircle className="w-3 h-3 mr-1" /> Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dispatched */}
                <div className="bg-blue-50 rounded-xl p-4 min-h-[300px] border border-blue-200">
                  <h3 className="font-bold text-blue-800 mb-3 border-b border-blue-200 pb-2 uppercase text-xs tracking-wider">🚛 On Trip ({activeTrips.length})</h3>
                  <div className="space-y-3">
                    {activeTrips.map(t => (
                      <div key={t.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border-l-4 border-blue-500">
                        <p className="font-bold text-sm">{t.source} → {t.destination}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t.planned_distance}km | {t.cargo_weight}kg</p>
                        <div className="flex space-x-3 mt-2">
                          <button onClick={() => handleComplete(t.id)} className="flex items-center text-xs text-green-600 font-bold hover:text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" /> Complete
                          </button>
                          <button onClick={() => handleCancel(t.id)} className="flex items-center text-xs text-red-600 font-bold hover:text-red-800">
                            <XCircle className="w-3 h-3 mr-1" /> Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Completed */}
                <div className="bg-green-50 rounded-xl p-4 min-h-[300px] border border-green-200">
                  <h3 className="font-bold text-green-800 mb-3 border-b border-green-200 pb-2 uppercase text-xs tracking-wider">✅ Completed ({completedTrips.length})</h3>
                  <div className="space-y-3">
                    {completedTrips.slice(0, 8).map(t => (
                      <div key={t.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border-l-4 border-green-500">
                        <p className="font-bold text-sm">{t.source} → {t.destination}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {t.actual_distance || t.planned_distance} km | {t.fuel_consumed_liters ? `${t.fuel_consumed_liters} L` : '—'}
                        </p>
                        <p className="text-[10px] text-gray-400">{new Date(t.created_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cancelled */}
                <div className="bg-red-50 rounded-xl p-4 min-h-[300px] border border-red-200">
                  <h3 className="font-bold text-red-800 mb-3 border-b border-red-200 pb-2 uppercase text-xs tracking-wider">❌ Cancelled ({cancelledTrips.length})</h3>
                  <div className="space-y-3">
                    {cancelledTrips.map(t => (
                      <div key={t.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border-l-4 border-red-400 opacity-75">
                        <p className="font-bold text-sm">{t.source} → {t.destination}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t.cargo_weight} kg | {t.planned_distance} km</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== TRIP HISTORY TABLE ========== */}
          {activeTab === 'history' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
              <h2 className="text-lg font-bold border-b pb-2 mb-4">My Trip History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b text-gray-500 dark:text-gray-400">
                      <th className="py-2">#</th>
                      <th className="py-2">Route</th>
                      <th className="py-2">Vehicle</th>
                      <th className="py-2">Cargo</th>
                      <th className="py-2">Planned Dist.</th>
                      <th className="py-2">Actual Dist.</th>
                      <th className="py-2">Fuel Used</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trips.map(t => (
                      <tr key={t.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-3 font-bold">#{t.id}</td>
                        <td className="py-3 font-medium">{t.source} → {t.destination}</td>
                        <td className="py-3">Veh-{t.vehicle_id}</td>
                        <td className="py-3">{t.cargo_weight} kg</td>
                        <td className="py-3">{t.planned_distance} km</td>
                        <td className="py-3">{t.actual_distance ? `${t.actual_distance} km` : '—'}</td>
                        <td className="py-3">{t.fuel_consumed_liters ? `${t.fuel_consumed_liters} L` : '—'}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            t.status === 'Completed' ? 'bg-green-100 text-green-700' :
                            t.status === 'Dispatched' ? 'bg-blue-100 text-blue-700' :
                            t.status === 'Draft' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>{t.status}</span>
                        </td>
                        <td className="py-3 text-gray-500 dark:text-gray-400 text-xs">{new Date(t.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {trips.length === 0 && <p className="text-gray-400 italic text-center py-8">No trips found. Create your first trip from Trip Dispatcher.</p>}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DriverDashboard;
