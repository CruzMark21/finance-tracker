import { useState } from 'react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded bg-indigo-600 flex items-center justify-center text-white font-bold">
              F
            </span>
            <span className="font-bold text-xl text-gray-800 tracking-tight">FinanceTracker</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block">
              <button className="text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100">
                Dashboard
              </button>
              <button className="text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100">
                Transactions
              </button>
              <button className="text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100">
                Budgets
              </button>
              <button className="text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100">
                Goals
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <button
                className="text-gray-600 hover:text-gray-900"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Open menu"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {isOpen && (
          <div className="md:hidden mt-2 border-t border-gray-200">
            <div className="px-4 py-4 space-y-2">
              <button
                onClick={() => setIsOpen(false)}
                className="w-full text-left text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100"
              >
                Dashboard
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="w-full text-left text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100"
              >
                Transactions
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="w-full text-left text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100"
              >
                Budgets
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="w-full text-left text-indigo-600 hover:text-indigo-800 px-4 py-2 font-medium text-sm rounded hover:bg-gray-100"
              >
                Goals
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}