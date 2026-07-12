import React, { useState, useEffect } from 'react';
import { LogOut, Home, Users, CheckCircle, XCircle, PauseCircle, Car, Route, PlusCircle, Trash2, Settings, Check, Minus, MapPin } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../api';

const FleetManagerDashboard = ({ logout, user }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [kpis, setKpis] = useState(null);
  const [users, setUsers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);
  const [vFilterStatus, setVFilterStatus] = useState('All');
  const [vFilterType, setVFilterType] = useState('All');

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: Home },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'vehicles', label: 'Vehicle Registry', icon: Car },
    { id: 'trips', label: 'Trip History', icon: MapPin },
    { id: 'settings', label: 'Settings & RBAC', icon: Settings },
  ];

  const fetchData = async () => {
    try {
      const [kpiRes, usersRes, vehiclesRes, tripsRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/users'),
        api.get('/vehicles'),
        api.get('/trips')
      ]);
      setKpis(kpiRes.data);
      setUsers(usersRes.data.filter(u => u.role !== 'Fleet Manager'));
      setVehicles(vehiclesRes.data);
      setTrips(tripsRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleUpdateStatus = async (userId, newStatus) => {
    try {
      await api.put(`/users/${userId}/status`, { status: newStatus });
      fetchData(); 
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const vehicleData = Object.fromEntries(formData.entries());
    vehicleData.max_load_capacity = parseFloat(vehicleData.max_load_capacity);
    vehicleData.odometer = parseFloat(vehicleData.odometer);
    vehicleData.acquisition_cost = parseFloat(vehicleData.acquisition_cost);
    vehicleData.status = 'Available';

    try {
      await api.post('/vehicles', vehicleData);
      e.target.reset();
      fetchData();
      alert("Vehicle added successfully!");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to add vehicle");
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) return;
    try {
      await api.delete(`/vehicles/${vehicleId}`);
      fetchData();
    } catch (err) {
      alert("Cannot delete vehicle (might have related trips or logs).");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await api.delete(`/users/${userId}`);
      fetchData();
    } catch(err) { alert("Error deleting user"); }
  };

  const handleCSVExport = () => {
    let csv = "Reg Number,Model,Type,Capacity,Odometer,Status,Cost\n";
    vehicles.forEach(v => csv += `${v.registration_number},${v.name_model},${v.type},${v.max_load_capacity},${v.odometer},${v.status},${v.acquisition_cost}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vehicles.csv';
    a.click();
  };

  const pendingUsers = users.filter(u => u.status === 'Pending');
  const activeUsers = users.filter(u => u.status === 'Approved' || u.status === 'Suspended');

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
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-[var(--color-status-blue)] flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Active Vehicles</p>
                    <p className="text-3xl font-bold text-gray-800">{kpis?.active_vehicles || 0}</p>
                  </div>
                  <Car className="w-8 h-8 text-blue-200" />
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-[var(--color-status-green)] flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Available Vehicles</p>
                    <p className="text-3xl font-bold text-gray-800">{kpis?.available_vehicles || 0}</p>
                  </div>
                  <Car className="w-8 h-8 text-green-200" />
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-[var(--color-status-yellow)] flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Drivers On Duty</p>
                    <p className="text-3xl font-bold text-gray-800">{kpis?.drivers_on_duty || 0}</p>
                  </div>
                  <Users className="w-8 h-8 text-yellow-200" />
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-[var(--color-primary)] flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Active Trips</p>
                    <p className="text-3xl font-bold text-gray-800">{kpis?.active_trips || 0}</p>
                  </div>
                  <Route className="w-8 h-8 text-blue-200" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-lg font-bold mb-4 border-b pb-2">Pending Approvals ({pendingUsers.length})</h2>
                {pendingUsers.length === 0 ? (
                  <p className="text-gray-500 italic text-sm">No pending registrations.</p>
                ) : (
                  <ul className="space-y-3">
                    {pendingUsers.map(u => (
                      <li key={u.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div>
                          <p className="font-medium text-gray-800">{u.full_name}</p>
                          <p className="text-xs text-[var(--color-primary)] font-semibold uppercase">{u.role}</p>
                        </div>
                        <div className="flex space-x-2">
                          <button onClick={() => handleUpdateStatus(u.id, 'Approved')} className="text-green-600 hover:bg-green-50 p-1.5 rounded" title="Approve">
                            <CheckCircle className="w-5 h-5" />
                          </button>
                          <button onClick={() => handleUpdateStatus(u.id, 'Rejected')} className="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Reject">
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-lg font-bold mb-4 border-b pb-2">Manage Active Users</h2>
                {activeUsers.length === 0 ? (
                  <p className="text-gray-500 italic text-sm">No active users found.</p>
                ) : (
                  <div className="overflow-auto max-h-96">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b text-sm text-gray-500">
                          <th className="py-2 font-medium">Name</th>
                          <th className="py-2 font-medium">Role</th>
                          <th className="py-2 font-medium">Status</th>
                          <th className="py-2 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {activeUsers.map(u => (
                          <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                            <td className="py-3 font-medium text-gray-700">{u.full_name}</td>
                            <td className="py-3 text-gray-600">{u.role}</td>
                            <td className="py-3">
                              <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                                u.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                              }`}>
                                {u.status}
                              </span>
                            </td>
                            <td className="py-3">
                              {u.status === 'Approved' ? (
                                <button onClick={() => handleUpdateStatus(u.id, 'Suspended')} className="flex items-center text-red-600 hover:text-red-800 text-xs font-semibold" title="Suspend User">
                                  <PauseCircle className="w-4 h-4 mr-1" /> Suspend
                                </button>
                              ) : (
                                <button onClick={() => handleUpdateStatus(u.id, 'Approved')} className="flex items-center text-green-600 hover:text-green-800 text-xs font-semibold mr-3" title="Reactivate User">
                                  <CheckCircle className="w-4 h-4 mr-1" /> Reactivate
                                </button>
                              )}
                              <button onClick={() => handleDeleteUser(u.id)} className="flex items-center text-gray-500 hover:text-red-700 text-xs font-semibold" title="Delete User">
                                <Trash2 className="w-4 h-4 mr-1" /> Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'vehicles' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-lg font-bold mb-4 border-b pb-2 flex items-center">
                  <PlusCircle className="w-5 h-5 mr-2 text-[var(--color-primary)]"/> Add New Vehicle
                </h2>
                <form onSubmit={handleAddVehicle} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input required name="registration_number" placeholder="Registration No. (e.g. VAN-05)" className="border p-2 rounded" />
                  <input required name="name_model" placeholder="Model (e.g. Ford Transit)" className="border p-2 rounded" />
                  <input required name="type" placeholder="Type (e.g. Van, Truck)" className="border p-2 rounded" />
                  <input required name="max_load_capacity" type="number" step="0.1" placeholder="Max Load (kg)" className="border p-2 rounded" />
                  <input required name="odometer" type="number" step="1" placeholder="Current Odometer (km)" className="border p-2 rounded" />
                  <input required name="acquisition_cost" type="number" step="0.01" placeholder="Acquisition Cost ($)" className="border p-2 rounded" />
                  <button type="submit" className="md:col-span-3 bg-[var(--color-primary)] text-white py-2 rounded font-bold hover:opacity-90">
                    Register Vehicle
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                  <h2 className="text-lg font-bold">Vehicle Registry</h2>
                  <div className="flex space-x-2">
                    <select onChange={e => setVFilterType(e.target.value)} className="border p-1 text-sm rounded">
                      <option value="All">All Types</option>
                      <option value="Van">Van</option>
                      <option value="Truck">Truck</option>
                      <option value="Mini">Mini</option>
                    </select>
                    <select onChange={e => setVFilterStatus(e.target.value)} className="border p-1 text-sm rounded">
                      <option value="All">All Statuses</option>
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="In Shop">In Shop</option>
                    </select>
                    <button onClick={handleCSVExport} className="bg-gray-800 text-white px-3 py-1 rounded text-sm font-bold">Export CSV</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b text-sm text-gray-500">
                        <th className="py-2">Reg. Number</th>
                        <th className="py-2">Model</th>
                        <th className="py-2">Capacity</th>
                        <th className="py-2">Odometer</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {vehicles
                        .filter(v => vFilterType === 'All' || v.type === vFilterType)
                        .filter(v => vFilterStatus === 'All' || v.status === vFilterStatus)
                        .map(v => (
                        <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-3 font-bold text-gray-800">{v.registration_number}</td>
                          <td className="py-3">{v.name_model}</td>
                          <td className="py-3">{v.max_load_capacity} kg</td>
                          <td className="py-3">{v.odometer} km</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                              v.status === 'Available' ? 'bg-green-100 text-green-700' : 
                              v.status === 'In Shop' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {v.status}
                            </span>
                          </td>
                          <td className="py-3">
                            <button onClick={() => handleDeleteVehicle(v.id)} className="text-red-500 hover:text-red-700">
                              <Trash2 className="w-4 h-4"/>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'trips' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-lg font-bold border-b pb-2 mb-4">All Trip History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b text-gray-500">
                      <th className="py-2">ID</th>
                      <th className="py-2">Route</th>
                      <th className="py-2">Vehicle</th>
                      <th className="py-2">Cargo</th>
                      <th className="py-2">Distance</th>
                      <th className="py-2">Fuel Used</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trips.map(t => (
                      <tr key={t.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="py-3 font-bold">#{t.id}</td>
                        <td className="py-3">{t.source} → {t.destination}</td>
                        <td className="py-3">Veh-{t.vehicle_id}</td>
                        <td className="py-3">{t.cargo_weight} kg</td>
                        <td className="py-3">{t.actual_distance ? `${t.actual_distance} km` : `${t.planned_distance} km (planned)`}</td>
                        <td className="py-3">{t.fuel_consumed_liters ? `${t.fuel_consumed_liters} L` : '—'}</td>
                        <td className="py-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            t.status === 'Completed' ? 'bg-green-100 text-green-700' :
                            t.status === 'Dispatched' ? 'bg-blue-100 text-blue-700' :
                            t.status === 'Draft' ? 'bg-gray-100 text-gray-700' :
                            'bg-red-100 text-red-700'
                          }`}>{t.status}</span>
                        </td>
                        <td className="py-3 text-gray-500">{new Date(t.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 col-span-1 h-fit">
                <h2 className="text-sm font-bold text-gray-700 uppercase mb-4 tracking-wider">General Settings</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Depot Name</label>
                    <input type="text" defaultValue="Gandhinagar Depot, GJ24" className="w-full border p-2 rounded text-sm text-gray-800" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Currency</label>
                    <input type="text" defaultValue="INR (Rs)" className="w-full border p-2 rounded text-sm text-gray-800" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Distance Unit</label>
                    <input type="text" defaultValue="Kilometers" className="w-full border p-2 rounded text-sm text-gray-800" />
                  </div>
                  <button className="bg-[var(--color-primary)] text-white px-4 py-2 rounded text-sm font-bold mt-4 shadow-sm hover:opacity-90">
                    Save changes
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 col-span-1 lg:col-span-2">
                <h2 className="text-sm font-bold text-gray-700 uppercase mb-4 tracking-wider">Role-Based Access (RBAC)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-400">
                        <th className="py-2 font-bold uppercase">Role</th>
                        <th className="py-2 font-bold uppercase text-center">Fleet</th>
                        <th className="py-2 font-bold uppercase text-center">Drivers</th>
                        <th className="py-2 font-bold uppercase text-center">Trips</th>
                        <th className="py-2 font-bold uppercase text-center">Fuel/Exp.</th>
                        <th className="py-2 font-bold uppercase text-center">Analytics</th>
                      </tr>
                    </thead>
                    <tbody className="text-gray-700">
                      <tr className="border-b hover:bg-gray-50">
                        <td className="py-4 font-bold text-[var(--color-primary)]">Fleet Manager</td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                      </tr>
                      <tr className="border-b hover:bg-gray-50">
                        <td className="py-4 font-bold">Driver / Dispatcher</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500">View</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500">Log</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                      </tr>
                      <tr className="border-b hover:bg-gray-50">
                        <td className="py-4 font-bold">Safety Officer</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500">Maint.</td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500">View</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                      </tr>
                      <tr className="border-b hover:bg-gray-50">
                        <td className="py-4 font-bold">Financial Analyst</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500">View</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-orange-500 mt-4 italic font-medium bg-orange-50 p-2 rounded">
                  Note: The RBAC matrix visualizes the active backend security permissions. Altering permissions dynamically is locked.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default FleetManagerDashboard;
