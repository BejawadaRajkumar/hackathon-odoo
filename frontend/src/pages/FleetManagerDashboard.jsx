import React, { useState, useEffect } from 'react';
import { LogOut, Home, Users, CheckCircle, XCircle, PauseCircle, Car, Route } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../api';

const FleetManagerDashboard = ({ logout, user }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [kpis, setKpis] = useState(null);
  const [users, setUsers] = useState([]);

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: Home },
    { id: 'users', label: 'User Management', icon: Users },
  ];

  const fetchData = async () => {
    try {
      const [kpiRes, usersRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/users')
      ]);
      setKpis(kpiRes.data);
      setUsers(usersRes.data.filter(u => u.role !== 'Fleet Manager'));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'dashboard' || activeTab === 'users') {
      fetchData();
    }
  }, [activeTab]);

  const handleUpdateStatus = async (userId, newStatus) => {
    try {
      await api.put(`/users/${userId}/status`, { status: newStatus });
      fetchData(); 
    } catch (err) {
      alert("Failed to update status");
    }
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
                                <button onClick={() => handleUpdateStatus(u.id, 'Approved')} className="flex items-center text-green-600 hover:text-green-800 text-xs font-semibold" title="Reactivate User">
                                  <CheckCircle className="w-4 h-4 mr-1" /> Reactivate
                                </button>
                              )}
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
        </main>
      </div>
    </div>
  );
};

export default FleetManagerDashboard;
