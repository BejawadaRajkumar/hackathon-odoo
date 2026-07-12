import React from 'react';
import { LogOut } from 'lucide-react';

const VerificationPending = ({ logout }) => (
  <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
    <div className="bg-[var(--color-card-bg)] p-8 rounded-xl shadow-lg max-w-md w-full">
      <h2 className="text-2xl font-bold text-[var(--color-status-yellow)] mb-4">Verification Pending</h2>
      <p className="text-gray-600 dark:text-gray-300 mb-6">
        Your account details are under review by the Fleet Manager. You will be able to access your dashboard once approved.
      </p>
      <button onClick={logout} className="flex items-center justify-center w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded hover:bg-gray-300">
        <LogOut className="w-4 h-4 mr-2" /> Sign Out
      </button>
    </div>
  </div>
);

export default VerificationPending;
