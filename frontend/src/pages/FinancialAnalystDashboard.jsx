import React, { useState, useEffect } from 'react';
import { LogOut, Home, DollarSign, TrendingUp } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../api';

const FinancialAnalystDashboard = ({ user, logout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  
  const menuItems = [
    { id: 'dashboard', label: 'Financial Overview', icon: Home },
    { id: 'expenses', label: 'Expense Logs', icon: DollarSign },
  ];

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab === 'dashboard' || activeTab === 'expenses') {
      fetchExpenses();
    }
  }, [activeTab]);

  const totalExpenses = expenses.reduce((acc, curr) => acc + curr.cost, 0);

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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-green-500 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Operational Cost</p>
                    <p className="text-3xl font-bold text-gray-800">${totalExpenses.toLocaleString()}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-green-200" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold border-b pb-2 mb-4">Detailed Expense Logs</h2>
              {expenses.length === 0 ? (
                <p className="text-gray-500 italic">No expenses logged yet.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b text-sm text-gray-500">
                      <th className="py-2">Date</th>
                      <th className="py-2">Type</th>
                      <th className="py-2">Vehicle ID</th>
                      <th className="py-2">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {expenses.map(e => (
                      <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="py-3">{e.date}</td>
                        <td className="py-3 font-medium text-[var(--color-primary)]">{e.type}</td>
                        <td className="py-3">{e.vehicle_id}</td>
                        <td className="py-3 font-bold text-gray-700">${e.cost.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default FinancialAnalystDashboard;
