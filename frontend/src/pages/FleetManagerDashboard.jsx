import React, { useState, useEffect } from 'react';
import { LogOut, Home, Users, CheckCircle, XCircle, PauseCircle, Car, Route, PlusCircle, Trash2, Settings, Check, Minus, MapPin, Wrench, DollarSign, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import Sidebar from '../components/Sidebar';
import api from '../api';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#ec4899'];

const FleetManagerDashboard = ({ logout, user }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [kpis, setKpis] = useState(null);
  const [users, setUsers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [vFilterStatus, setVFilterStatus] = useState('All');
  const [vFilterType, setVFilterType] = useState('All');

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'vehicles', label: 'Fleet', icon: Car },
    { id: 'users', label: 'Drivers', icon: Users },
    { id: 'trips', label: 'Trips', icon: MapPin },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench },
    { id: 'fuel_expenses', label: 'Fuel & Expenses', icon: DollarSign },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const fetchData = async () => {
    try {
      const [kpiRes, usersRes, vehiclesRes, tripsRes, expRes, maintRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/users'),
        api.get('/vehicles'),
        api.get('/trips'),
        api.get('/expenses'),
        api.get('/maintenance')
      ]);
      setKpis(kpiRes.data);
      setUsers(usersRes.data.filter(u => u.role !== 'Fleet Manager'));
      setVehicles(vehiclesRes.data);
      setTrips(tripsRes.data);
      setExpenses(expRes.data);
      setMaintenance(maintRes.data);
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

  // Dynamic KPIs
  const totalCost = expenses.reduce((a, e) => a + e.cost, 0);
  const fuelExpenses = expenses.filter(e => e.type === 'Fuel');
  const maintExpenses = expenses.filter(e => e.type === 'Maintenance');
  const tollExpenses = expenses.filter(e => e.type === 'Toll');
  const completedTrips = trips.filter(t => t.status === 'Completed');
  const totalDistance = completedTrips.reduce((a, t) => a + (t.actual_distance || 0), 0);
  const totalFuel = completedTrips.reduce((a, t) => a + (t.fuel_consumed_liters || 0), 0);
  const fuelEfficiency = totalFuel > 0 ? (totalDistance / totalFuel).toFixed(2) : 0;

  // Vehicle Status for Pie
  const statusCounts = {};
  vehicles.forEach(v => { statusCounts[v.status] = (statusCounts[v.status] || 0) + 1; });
  const vehicleStatusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // Monthly cost data
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul'];
  const monthlyData = months.map((m, idx) => {
    const me = expenses.filter(e => e.date && new Date(e.date).getMonth() === idx);
    return { name: m, fuel: Math.round(me.filter(e=>e.type==='Fuel').reduce((a,c)=>a+c.cost,0)), maint: Math.round(me.filter(e=>e.type==='Maintenance').reduce((a,c)=>a+c.cost,0)), toll: Math.round(me.filter(e=>e.type==='Toll').reduce((a,c)=>a+c.cost,0)) };
  }).filter(d => d.fuel > 0 || d.maint > 0 || d.toll > 0);

  // Vehicle costliest
  const vehicleCosts = {};
  expenses.forEach(e => { if(e.vehicle_id) vehicleCosts[e.vehicle_id] = (vehicleCosts[e.vehicle_id]||0) + e.cost; });
  const topCostliest = Object.entries(vehicleCosts).map(([vid, cost]) => {
    const v = vehicles.find(x => x.id === parseInt(vid));
    return { name: v ? v.registration_number : `Veh-${vid}`, cost: Math.round(cost) };
  }).sort((a,b)=>b.cost-a.cost).slice(0,5);

  // Trip stats for dashboard
  const recentTrips = [...trips].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);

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
              {/* KPI Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {[
                  { label: 'Active Vehicles', val: kpis?.active_vehicles || 0, color: 'border-blue-500' },
                  { label: 'Available', val: kpis?.available_vehicles || 0, color: 'border-green-500' },
                  { label: 'In Maintenance', val: kpis?.in_maintenance || 0, color: 'border-red-500' },
                  { label: 'Active Trips', val: kpis?.active_trips || 0, color: 'border-indigo-500' },
                  { label: 'Pending Trips', val: kpis?.pending_trips || 0, color: 'border-yellow-500' },
                  { label: 'Pending Users', val: kpis?.pending_users || 0, color: 'border-orange-500' },
                  { label: 'Utilization', val: `${kpis?.fleet_utilization || 0}%`, color: 'border-teal-500' },
                ].map((k, i) => (
                  <div key={i} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 ${k.color}`}>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase">{k.label}</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">{k.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Trips */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-3">Recent Trips</h2>
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b text-gray-400"><th className="py-2">Route</th><th className="py-2">Vehicle</th><th className="py-2">Status</th></tr></thead>
                    <tbody>
                      {recentTrips.map(t => (
                        <tr key={t.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                          <td className="py-2 font-medium">{t.source} → {t.destination}</td>
                          <td className="py-2">Veh-{t.vehicle_id}</td>
                          <td className="py-2"><span className={`px-2 py-0.5 rounded text-xs font-bold ${t.status==='Completed'?'bg-green-100 text-green-700':t.status==='Dispatched'?'bg-blue-100 text-blue-700':t.status==='Draft'?'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200':'bg-red-100 text-red-700'}`}>{t.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Vehicle Status Pie */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-3">Vehicle Status</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={vehicleStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name, value}) => `${name}: ${value}`}>
                          {vehicleStatusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== FLEET / VEHICLES ========== */}
          {activeTab === 'vehicles' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold mb-4 border-b pb-2 flex items-center">
                  <PlusCircle className="w-5 h-5 mr-2 text-[var(--color-primary)]"/> Add New Vehicle
                </h2>
                <form onSubmit={handleAddVehicle} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input required name="registration_number" placeholder="Registration No." className="border p-2 rounded" />
                  <input required name="name_model" placeholder="Model (e.g. Ford Transit)" className="border p-2 rounded" />
                  <input required name="type" placeholder="Type (Van, Truck, Mini)" className="border p-2 rounded" />
                  <input required name="max_load_capacity" type="number" step="0.1" placeholder="Max Load (kg)" className="border p-2 rounded" />
                  <input required name="odometer" type="number" step="1" placeholder="Odometer (km)" className="border p-2 rounded" />
                  <input required name="acquisition_cost" type="number" step="0.01" placeholder="Acquisition Cost (₹)" className="border p-2 rounded" />
                  <button type="submit" className="md:col-span-3 bg-[var(--color-primary)] text-white py-2 rounded font-bold hover:opacity-90">
                    Register Vehicle
                  </button>
                </form>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                  <h2 className="text-lg font-bold">Vehicle Registry</h2>
                  <div className="flex space-x-2">
                    <select onChange={e => setVFilterType(e.target.value)} className="border p-1 text-sm rounded">
                      <option value="All">All Types</option><option value="Van">Van</option><option value="Truck">Truck</option><option value="Mini">Mini</option>
                    </select>
                    <select onChange={e => setVFilterStatus(e.target.value)} className="border p-1 text-sm rounded">
                      <option value="All">All Statuses</option><option value="Available">Available</option><option value="On Trip">On Trip</option><option value="In Shop">In Shop</option><option value="Retired">Retired</option>
                    </select>
                    <button onClick={handleCSVExport} className="bg-gray-800 text-white px-3 py-1 rounded text-sm font-bold">Export CSV</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Reg. No.</th><th className="py-2">Model</th><th className="py-2">Type</th><th className="py-2">Capacity</th><th className="py-2">Odometer</th><th className="py-2">Acq. Cost</th><th className="py-2">Status</th><th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vehicles
                        .filter(v => vFilterType === 'All' || v.type === vFilterType)
                        .filter(v => vFilterStatus === 'All' || v.status === vFilterStatus)
                        .map(v => (
                        <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                          <td className="py-3 font-bold text-gray-800 dark:text-gray-100">{v.registration_number}</td>
                          <td className="py-3">{v.name_model}</td>
                          <td className="py-3">{v.type}</td>
                          <td className="py-3">{v.max_load_capacity} kg</td>
                          <td className="py-3">{v.odometer.toLocaleString()} km</td>
                          <td className="py-3">₹{v.acquisition_cost.toLocaleString()}</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                              v.status === 'Available' ? 'bg-green-100 text-green-700' : 
                              v.status === 'In Shop' ? 'bg-red-100 text-red-700' : 
                              v.status === 'Retired' ? 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300' : 'bg-blue-100 text-blue-700'
                            }`}>{v.status}</span>
                          </td>
                          <td className="py-3">
                            <button onClick={() => handleDeleteVehicle(v.id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4"/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-orange-600 mt-3 italic">Only Registration No. and Status are editable. Refresh to see vehicle status after Trip Dispatcher.</p>
              </div>
            </div>
          )}

          {/* ========== DRIVERS ========== */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* Pending */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold mb-4 border-b pb-2">Pending Approvals ({pendingUsers.length})</h2>
                {pendingUsers.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 italic text-sm">No pending registrations.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {pendingUsers.map(u => (
                      <div key={u.id} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-100">{u.full_name}</p>
                          <p className="text-xs text-[var(--color-primary)] font-semibold uppercase">{u.role}</p>
                        </div>
                        <div className="flex space-x-2">
                          <button onClick={() => handleUpdateStatus(u.id, 'Approved')} className="text-green-600 hover:bg-green-50 p-1.5 rounded" title="Approve"><CheckCircle className="w-5 h-5" /></button>
                          <button onClick={() => handleUpdateStatus(u.id, 'Rejected')} className="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Reject"><XCircle className="w-5 h-5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Driver Table */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold mb-4 border-b pb-2">Drivers & Safety Profiles</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Driver</th><th className="py-2">License No.</th><th className="py-2">Category</th><th className="py-2">Expiry</th><th className="py-2">Contact</th><th className="py-2">Safety</th><th className="py-2">Op. Status</th><th className="py-2">Account</th><th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.filter(u => u.role === 'Driver').map(u => {
                        const p = u.driver_profile || {};
                        const isExpired = p.license_expiry_date && new Date(p.license_expiry_date) < new Date();
                        return (
                          <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                            <td className="py-3 font-medium text-gray-800 dark:text-gray-100">{u.full_name}</td>
                            <td className="py-3 font-mono text-xs">{p.license_number || 'N/A'}</td>
                            <td className="py-3">{p.license_category || '—'}</td>
                            <td className={`py-3 ${isExpired ? 'text-red-600 font-bold' : ''}`}>{p.license_expiry_date || '—'} {isExpired && '⚠️'}</td>
                            <td className="py-3 text-xs">{p.contact_number || '—'}</td>
                            <td className={`py-3 font-bold ${(p.safety_score||0) < 70 ? 'text-red-500' : 'text-green-600'}`}>{p.safety_score || 0}/100</td>
                            <td className="py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${p.operational_status==='Available'?'bg-green-100 text-green-700':p.operational_status==='On Trip'?'bg-blue-100 text-blue-700':'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>{p.operational_status || '—'}</span></td>
                            <td className="py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${u.status==='Approved'?'bg-green-100 text-green-700':u.status==='Suspended'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'}`}>{u.status}</span></td>
                            <td className="py-3 flex space-x-1">
                              {u.status === 'Approved' ? (
                                <button onClick={() => handleUpdateStatus(u.id, 'Suspended')} className="text-red-500 hover:text-red-700 text-xs font-bold"><PauseCircle className="w-4 h-4" /></button>
                              ) : u.status === 'Suspended' ? (
                                <button onClick={() => handleUpdateStatus(u.id, 'Approved')} className="text-green-500 hover:text-green-700 text-xs font-bold"><CheckCircle className="w-4 h-4" /></button>
                              ) : null}
                              <button onClick={() => handleDeleteUser(u.id)} className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========== TRIP DISPATCHER (Screen 4 inspired) ========== */}
          {activeTab === 'trips' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Trip Creation Form */}
              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold uppercase text-gray-600 dark:text-gray-300 mb-4">Trip Dispatcher</h2>
                  <p className="text-xs text-gray-400 mb-4">Create trips, dispatch to drivers, and manage logistics.</p>

                  <div className="bg-blue-50 p-3 rounded-lg mb-4">
                    <p className="text-xs font-bold text-blue-700 uppercase">Tip</p>
                    <p className="text-xs text-blue-600">To Dispatch: schedule a Trip → assign a vehicle → Dispatch. Vehicle & Driver availability is validated.</p>
                  </div>

                  {/* Recent trips list */}
                  <h3 className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mt-4 mb-2">All Trips</h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {trips.map(t => (
                      <div key={t.id} className={`p-3 rounded-lg border-l-4 bg-gray-50 dark:bg-gray-900 ${
                        t.status==='Completed'?'border-green-500':t.status==='Dispatched'?'border-blue-500':t.status==='Draft'?'border-yellow-500':'border-red-400'
                      }`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-sm">{t.source} → {t.destination}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Veh-{t.vehicle_id} | {t.cargo_weight} kg | {t.actual_distance || t.planned_distance} km</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            t.status==='Completed'?'bg-green-100 text-green-700':t.status==='Dispatched'?'bg-blue-100 text-blue-700':t.status==='Draft'?'bg-yellow-100 text-yellow-700':'bg-red-100 text-red-700'
                          }`}>{t.status}</span>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1">{new Date(t.created_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Live Board */}
              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold uppercase text-gray-600 dark:text-gray-300 mb-4">Live Board</h2>

                  {/* Dispatched Active */}
                  <h3 className="text-xs font-bold text-blue-700 uppercase mb-2">🚛 Active / Dispatched ({trips.filter(t=>t.status==='Dispatched').length})</h3>
                  <div className="space-y-2 mb-4">
                    {trips.filter(t=>t.status==='Dispatched').map(t => (
                      <div key={t.id} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="font-bold text-sm text-blue-900">{t.source} → {t.destination}</p>
                        <p className="text-xs text-blue-600">Vehicle #{t.vehicle_id} | {t.planned_distance} km | {t.cargo_weight} kg</p>
                      </div>
                    ))}
                    {trips.filter(t=>t.status==='Dispatched').length === 0 && <p className="text-xs text-gray-400 italic">No active dispatches.</p>}
                  </div>

                  {/* Drafts waiting */}
                  <h3 className="text-xs font-bold text-yellow-700 uppercase mb-2">📋 Drafts Awaiting Dispatch ({trips.filter(t=>t.status==='Draft').length})</h3>
                  <div className="space-y-2 mb-4">
                    {trips.filter(t=>t.status==='Draft').map(t => (
                      <div key={t.id} className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <p className="font-bold text-sm text-yellow-900">{t.source} → {t.destination}</p>
                        <p className="text-xs text-yellow-600">Vehicle #{t.vehicle_id} | {t.planned_distance} km</p>
                      </div>
                    ))}
                    {trips.filter(t=>t.status==='Draft').length === 0 && <p className="text-xs text-gray-400 italic">No drafts.</p>}
                  </div>

                  {/* Completed summary */}
                  <h3 className="text-xs font-bold text-green-700 uppercase mb-2">✅ Completed ({completedTrips.length})</h3>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200 mb-4">
                    <p className="text-sm font-bold text-green-800">{completedTrips.length} trips | {totalDistance.toLocaleString()} km total | {totalFuel.toFixed(1)} L consumed</p>
                  </div>

                  <h3 className="text-xs font-bold text-red-700 uppercase mb-2">❌ Cancelled ({trips.filter(t=>t.status==='Cancelled').length})</h3>
                  <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                    <p className="text-sm font-medium text-red-800">{trips.filter(t=>t.status==='Cancelled').length} trips cancelled</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== MAINTENANCE ========== */}
          {activeTab === 'maintenance' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-lg font-bold">Maintenance & Service Records</h2>
                  <span className="text-xs text-gray-400 uppercase font-bold">Total Records: {maintenance.length}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Log #</th><th className="py-2">Vehicle ID</th><th className="py-2">Service Description</th><th className="py-2">Cost</th><th className="py-2">Date</th><th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenance.map(m => (
                        <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                          <td className="py-3 font-bold">#{m.id}</td>
                          <td className="py-3">{(() => { const v = vehicles.find(x=>x.id===m.vehicle_id); return v ? v.registration_number : `Veh-${m.vehicle_id}`; })()}</td>
                          <td className="py-3">{m.service}</td>
                          <td className="py-3 font-bold">₹{m.cost.toLocaleString()}</td>
                          <td className="py-3 text-gray-500 dark:text-gray-400">{m.date}</td>
                          <td className="py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${m.status==='Active'?'bg-red-100 text-red-700':'bg-green-100 text-green-700'}`}>{m.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Maintenance Status Flow */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Vehicle Lifecycle</h2>
                <div className="flex items-center justify-center space-x-4 text-sm">
                  <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold">Available</span>
                  <span className="text-gray-400">→</span>
                  <span className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-bold">In Shop</span>
                  <span className="text-gray-400">→</span>
                  <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold">Available</span>
                </div>
                <p className="text-xs text-center text-orange-500 mt-3 italic">Safety Officer logs maintenance → Vehicle goes to "In Shop". After service, the vehicle returns to the fleet.</p>
              </div>

              {/* Maintenance Cost Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Maintenance Cost by Vehicle</h2>
                <div className="h-64">
                  {(() => {
                    const maintCostByVeh = {};
                    maintenance.forEach(m => { 
                      const v = vehicles.find(x=>x.id===m.vehicle_id);
                      const name = v ? v.registration_number : `Veh-${m.vehicle_id}`;
                      maintCostByVeh[name] = (maintCostByVeh[name]||0) + m.cost; 
                    });
                    const data = Object.entries(maintCostByVeh).map(([name, cost]) => ({ name, cost: Math.round(cost) })).sort((a,b)=>b.cost-a.cost);
                    return data.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" fontSize={10} angle={-20} textAnchor="end" />
                          <YAxis fontSize={12} />
                          <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                          <Bar dataKey="cost" fill="#ef4444" name="Maintenance Cost" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <p className="text-gray-400 text-center mt-16">No maintenance data.</p>;
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* ========== FUEL & EXPENSES ========== */}
          {activeTab === 'fuel_expenses' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Fuel Costs</p>
                  <p className="text-2xl font-bold">₹{fuelExpenses.reduce((a,e)=>a+e.cost,0).toLocaleString()}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-red-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Maintenance Costs</p>
                  <p className="text-2xl font-bold">₹{maintExpenses.reduce((a,e)=>a+e.cost,0).toLocaleString()}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-yellow-500">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Toll Costs</p>
                  <p className="text-2xl font-bold">₹{tollExpenses.reduce((a,e)=>a+e.cost,0).toLocaleString()}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-gray-800">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold">Total Operational</p>
                  <p className="text-2xl font-bold">₹{totalCost.toLocaleString()}</p>
                </div>
              </div>

              {/* Fuel Logs Table */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold border-b pb-2 mb-4">Fuel Logs</h2>
                <table className="w-full text-left border-collapse text-sm">
                  <thead><tr className="border-b text-gray-500 dark:text-gray-400"><th className="py-2">Vehicle</th><th className="py-2">Date</th><th className="py-2">Litres</th><th className="py-2 text-right">Cost</th></tr></thead>
                  <tbody>
                    {fuelExpenses.map(e => (
                      <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-3">{(() => { const v = vehicles.find(x=>x.id===e.vehicle_id); return v ? v.registration_number : `Veh-${e.vehicle_id}`; })()}</td>
                        <td className="py-3 text-gray-500 dark:text-gray-400">{e.date}</td>
                        <td className="py-3">{e.fuel_liters ? `${e.fuel_liters} L` : '—'}</td>
                        <td className="py-3 text-right font-bold">₹{e.cost.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Other Expenses Table */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-lg font-bold border-b pb-2 mb-4">Other Expenses (Toll / Maintenance)</h2>
                <table className="w-full text-left border-collapse text-sm">
                  <thead><tr className="border-b text-gray-500 dark:text-gray-400"><th className="py-2">Vehicle</th><th className="py-2">Type</th><th className="py-2">Date</th><th className="py-2 text-right">Cost</th></tr></thead>
                  <tbody>
                    {expenses.filter(e => e.type !== 'Fuel').map(e => (
                      <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-3">{(() => { const v = vehicles.find(x=>x.id===e.vehicle_id); return v ? v.registration_number : `Veh-${e.vehicle_id}`; })()}</td>
                        <td className="py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${e.type==='Maintenance'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'}`}>{e.type}</span></td>
                        <td className="py-3 text-gray-500 dark:text-gray-400">{e.date}</td>
                        <td className="py-3 text-right font-bold">₹{e.cost.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========== ANALYTICS ========== */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 border border-blue-300 rounded-xl shadow-sm">
                  <p className="text-xs text-blue-600 font-bold uppercase mb-1">Fuel Efficiency</p>
                  <p className="text-2xl font-bold">{fuelEfficiency} <span className="text-sm text-gray-400">km/l</span></p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-green-300 rounded-xl shadow-sm">
                  <p className="text-xs text-green-600 font-bold uppercase mb-1">Fleet Utilization</p>
                  <p className="text-2xl font-bold">{kpis?.fleet_utilization || 0}%</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-gray-300 rounded-xl shadow-sm">
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">Operational Cost</p>
                  <p className="text-2xl font-bold">₹{totalCost.toLocaleString()}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-yellow-300 rounded-xl shadow-sm">
                  <p className="text-xs text-yellow-600 font-bold uppercase mb-1">Total Distance</p>
                  <p className="text-2xl font-bold">{totalDistance.toLocaleString()} km</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Monthly Cost Breakdown */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Monthly Cost Breakdown</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                        <Bar dataKey="fuel" fill="#3b82f6" name="Fuel" stackId="a" />
                        <Bar dataKey="maint" fill="#ef4444" name="Maintenance" stackId="a" />
                        <Bar dataKey="toll" fill="#f59e0b" name="Toll" stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Top Costliest Vehicles */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Top Costliest Vehicles</h2>
                  <div className="h-64">
                    {topCostliest.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={topCostliest} margin={{ left: 30 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" fontSize={12} />
                          <YAxis dataKey="name" type="category" fontSize={10} width={80} />
                          <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                          <Bar dataKey="cost" fill="#f59e0b" name="Total Cost" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <p className="text-gray-400 text-center mt-16">No data</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== SETTINGS ========== */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 col-span-1 h-fit">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4 tracking-wider">General Settings</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Depot Name</label>
                    <input type="text" defaultValue="Gandhinagar Depot, GJ24" className="w-full border p-2 rounded text-sm text-gray-800 dark:text-gray-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Currency</label>
                    <input type="text" defaultValue="INR (₹)" className="w-full border p-2 rounded text-sm text-gray-800 dark:text-gray-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Distance Unit</label>
                    <input type="text" defaultValue="Kilometers" className="w-full border p-2 rounded text-sm text-gray-800 dark:text-gray-100" />
                  </div>
                  <button className="bg-[var(--color-primary)] text-white px-4 py-2 rounded text-sm font-bold mt-4 shadow-sm hover:opacity-90">
                    Save changes
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 col-span-1 lg:col-span-2">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4 tracking-wider">Role-Based Access (RBAC)</h2>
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
                    <tbody className="text-gray-700 dark:text-gray-200">
                      <tr className="border-b hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-4 font-bold text-[var(--color-primary)]">Fleet Manager</td>
                        {[1,2,3,4,5].map(i => <td key={i} className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>)}
                      </tr>
                      <tr className="border-b hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-4 font-bold">Driver / Dispatcher</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">View</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">Log</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                      </tr>
                      <tr className="border-b hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-4 font-bold">Safety Officer</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">Maint.</td>
                        <td className="py-4 text-center"><Check className="w-4 h-4 mx-auto text-green-500" /></td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">View</td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                        <td className="py-4 text-center"><Minus className="w-4 h-4 mx-auto text-gray-300" /></td>
                      </tr>
                      <tr className="border-b hover:bg-gray-50 dark:bg-gray-900">
                        <td className="py-4 font-bold">Financial Analyst</td>
                        <td className="py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">View</td>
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
