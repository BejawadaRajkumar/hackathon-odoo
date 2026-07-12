import React, { useState, useEffect } from 'react';
import { LogOut, DollarSign, BarChart2, PlusCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Sidebar from '../components/Sidebar';
import api from '../api';

const FinancialAnalystDashboard = ({ user, logout }) => {
  const [activeTab, setActiveTab] = useState('fuel_expenses');
  const [expenses, setExpenses] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);

  const menuItems = [
    { id: 'fuel_expenses', label: 'Fuel & Expenses', icon: DollarSign },
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart2 },
  ];

  const fetchData = async () => {
    try {
      const [expRes, vehRes, tripRes] = await Promise.all([
        api.get('/expenses'),
        api.get('/vehicles'),
        api.get('/trips')
      ]);
      setExpenses(expRes.data);
      setVehicles(vehRes.data);
      setTrips(tripRes.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fuelExpenses = expenses.filter(e => e.type === 'Fuel');
  const otherExpenses = expenses.filter(e => e.type !== 'Fuel');
  const totalCost = expenses.reduce((acc, curr) => acc + curr.cost, 0);

  // Analytics logic
  const totalVehicles = vehicles.length;
  const inShopVehicles = vehicles.filter(v => v.status === 'In Shop').length;
  const fleetUtilization = totalVehicles > 0 ? (((totalVehicles - vehicles.filter(v => v.status === 'Available').length) / totalVehicles) * 100).toFixed(1) : 0;
  
  // Dynamic KPIs
  const completedTrips = trips.filter(t => t.status === 'Completed' && t.actual_distance > 0 && t.fuel_consumed_liters > 0);
  const totalDistance = completedTrips.reduce((acc, t) => acc + t.actual_distance, 0);
  const totalFuelLiters = completedTrips.reduce((acc, t) => acc + t.fuel_consumed_liters, 0);
  const fuelEfficiency = totalFuelLiters > 0 ? (totalDistance / totalFuelLiters).toFixed(2) : 0;

  const totalAcquisitionCost = vehicles.reduce((acc, v) => acc + v.acquisition_cost, 0);
  // Revenue calculation (₹80 per km — avg Indian logistics rate)
  const totalRevenue = totalDistance * 80;
  const vehicleROI = totalAcquisitionCost > 0 ? (((totalRevenue - totalCost) / totalAcquisitionCost) * 100).toFixed(2) : 0;
  
  // Costliest Vehicles data
  const vehicleCosts = {};
  expenses.forEach(e => {
    if (e.vehicle_id) {
      vehicleCosts[e.vehicle_id] = (vehicleCosts[e.vehicle_id] || 0) + e.cost;
    }
  });

  const handleCSVExport = () => {
    let csv = "Expense ID,Vehicle ID,Trip ID,Type,Cost,Fuel Liters\n";
    expenses.forEach(e => csv += `${e.id},${e.vehicle_id},${e.trip_id || ''},${e.type},${e.cost},${e.fuel_liters || ''}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expenses.csv';
    a.click();
  };
  const topCostliest = Object.keys(vehicleCosts)
    .map(vid => { const v = vehicles.find(x => x.id === parseInt(vid)); return { name: v ? v.registration_number : `Veh-${vid}`, cost: vehicleCosts[vid] }; })
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 5);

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
          {activeTab === 'fuel_expenses' && (
            <div className="space-y-6">
              
              <div className="flex justify-end">
                <button onClick={handleCSVExport} className="bg-gray-800 text-white px-3 py-1 rounded text-sm font-bold shadow hover:bg-gray-700">Export All to CSV</button>
              </div>

              {/* FUEL LOGS TABLE */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-lg font-bold">Fuel Logs</h2>
                  <button className="bg-yellow-400 text-yellow-900 px-4 py-1 rounded text-sm font-bold flex items-center shadow-sm hover:opacity-90">
                    <PlusCircle className="w-4 h-4 mr-1" /> Log Fuel
                  </button>
                </div>
                {fuelExpenses.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 italic text-sm">No fuel logs recorded yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Vehicle ID</th>
                        <th className="py-2">Trip ID</th>
                        <th className="py-2">Liters</th>
                        <th className="py-2 text-right">Fuel Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fuelExpenses.map(e => (
                        <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                          <td className="py-3 font-medium">Veh-{e.vehicle_id}</td>
                          <td className="py-3">Trip-{e.trip_id || 'N/A'}</td>
                          <td className="py-3">{e.fuel_liters} L</td>
                          <td className="py-3 font-bold text-right">₹{e.cost.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* OTHER EXPENSES TABLE */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-lg font-bold">Other Expenses (Toll / Maint)</h2>
                  <button className="bg-yellow-400 text-yellow-900 px-4 py-1 rounded text-sm font-bold flex items-center shadow-sm hover:opacity-90">
                    <PlusCircle className="w-4 h-4 mr-1" /> Add Expense
                  </button>
                </div>
                {otherExpenses.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 italic text-sm">No other expenses logged yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-gray-500 dark:text-gray-400">
                        <th className="py-2">Vehicle ID</th>
                        <th className="py-2">Expense Type</th>
                        <th className="py-2 text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {otherExpenses.map(e => (
                        <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50 dark:bg-gray-900">
                          <td className="py-3 font-medium">Veh-{e.vehicle_id}</td>
                          <td className="py-3">{e.type}</td>
                          <td className="py-3 font-bold text-right">₹{e.cost.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* FOOTER */}
              <div className="bg-white dark:bg-gray-800 p-4 border-t-4 border-[var(--color-primary)] rounded shadow text-right">
                <span className="text-gray-600 dark:text-gray-300 font-bold mr-4 uppercase text-sm">Total Operational Cost (Auto) = Fuel + Maintenance</span>
                <span className="text-2xl font-black text-gray-900 dark:text-gray-50">₹{totalCost.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
              </div>

            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 border border-[var(--color-primary)] rounded shadow-sm">
                  <p className="text-xs text-[var(--color-primary)] font-bold uppercase mb-1">Fuel Efficiency</p>
                  <p className="text-2xl font-bold">{fuelEfficiency} <span className="text-sm font-medium text-gray-500 dark:text-gray-400">km/l</span></p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-[var(--color-status-green)] rounded shadow-sm">
                  <p className="text-xs text-[var(--color-status-green)] font-bold uppercase mb-1">Fleet Utilization</p>
                  <p className="text-2xl font-bold">{fleetUtilization}%</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-gray-300 rounded shadow-sm">
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">Operational Cost</p>
                  <p className="text-2xl font-bold">₹{totalCost.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 border border-[var(--color-status-yellow)] rounded shadow-sm">
                  <p className="text-xs text-[var(--color-status-yellow)] font-bold uppercase mb-1">Vehicle ROI</p>
                  <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{vehicleROI}%</p>
                  <p className="text-[10px] text-gray-400 mt-1 italic">ROI = (Rev - Cost) / Acq Cost</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Monthly Cost Breakdown</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(() => {
                        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul'];
                        const monthlyData = months.map((m, idx) => {
                          const monthExpenses = expenses.filter(e => {
                            if (!e.date) return false;
                            const d = new Date(e.date);
                            return d.getMonth() === idx;
                          });
                          const fuelCost = monthExpenses.filter(e => e.type === 'Fuel').reduce((a, c) => a + c.cost, 0);
                          const maintCost = monthExpenses.filter(e => e.type === 'Maintenance').reduce((a, c) => a + c.cost, 0);
                          const tollCost = monthExpenses.filter(e => e.type === 'Toll').reduce((a, c) => a + c.cost, 0);
                          return { name: m, fuel: Math.round(fuelCost), maint: Math.round(maintCost), toll: Math.round(tollCost) };
                        });
                        return monthlyData.filter(d => d.fuel > 0 || d.maint > 0 || d.toll > 0);
                      })()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                        <Bar dataKey="fuel" fill="#3b82f6" name="Fuel" stackId="a" />
                        <Bar dataKey="maint" fill="#ef4444" name="Maintenance" stackId="a" />
                        <Bar dataKey="toll" fill="#f59e0b" name="Toll" stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase mb-4">Top Costliest Vehicles</h2>
                  <div className="h-64">
                    {topCostliest.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={topCostliest} margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" fontSize={12} />
                          <YAxis dataKey="name" type="category" fontSize={10} width={80} />
                          <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                          <Bar dataKey="cost" fill="#f59e0b" name="Total Cost" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-400">No data available</div>
                    )}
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

export default FinancialAnalystDashboard;
