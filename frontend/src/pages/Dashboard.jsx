import React, { useState, useEffect } from 'react';

const formatPeso = (amount) => `₱${Number(amount || 0).toLocaleString('en-PH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState('expense');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    amount: '',
    categoryId: '',
    categoryName: '',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    note: '',
  });

  async function loadData() {
    const [dRes, tRes, cRes] = await Promise.all([
      fetch('http://localhost:8000/api/dashboard'),
      fetch('http://localhost:8000/api/transactions'),
      fetch('http://localhost:8000/api/categories'),
    ]);
    const [d, t, c] = await Promise.all([dRes.json(), tRes.json(), cRes.json()]);
    setStats(d);
    setTransactions(t);
    setCategories(c);
  }

  useEffect(() => {
    async function load() {
      try {
        await loadData();
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
        setCategoriesLoading(false);
      }
    }
    load();
  }, []);

  if (loading || categoriesLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64 text-gray-400">
          Loading…
        </div>
      </div>
    );
  }

  const totalIncome = stats?.total_income ?? 0;
  const totalExpense = stats?.total_expense ?? 0;
  const balance = stats?.balance ?? 0;

  const recent = stats?.recent_transactions ?? [];
  const monthly = stats?.monthly_summary ?? [];

  async function submitTransaction(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    try {
      let categoryId = form.categoryId;

      if (!categoryId) {
        const categoryName = form.categoryName.trim();
        if (!categoryName) {
          throw new Error('Enter a category name.');
        }

        const categoryRes = await fetch('http://localhost:8000/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: categoryName,
            type: formType,
            color: formType === 'income' ? '#10b981' : '#ef4444',
          }),
        });
        if (!categoryRes.ok) throw new Error('Could not create the category.');
        const category = await categoryRes.json();
        categoryId = String(category.id);
      }

      const transactionRes = await fetch('http://localhost:8000/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(form.amount),
          type: formType,
          category_id: Number(categoryId),
          date: form.date,
          description: form.description.trim(),
          note: form.note.trim(),
        }),
      });
      if (!transactionRes.ok) {
        const error = await transactionRes.json();
        throw new Error(error.detail?.[0]?.msg || 'Could not save the transaction.');
      }

      await loadData();
      setFormOpen(false);
      setForm({
        amount: '',
        categoryId: '',
        categoryName: '',
        date: new Date().toISOString().slice(0, 10),
        description: '',
        note: '',
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTransaction(transactionId, description) {
    if (!window.confirm(`Delete "${description}"?`)) return;

    try {
      const response = await fetch(`http://localhost:8000/api/transactions/${transactionId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Could not delete the transaction.');
      await loadData();
    } catch (error) {
      alert(error.message);
    }
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Overview of your finances</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setFormType('income');
              setFormOpen(true);
            }}
            className="bg-white px-4 py-2 rounded-lg shadow border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition"
          >
            Add Income
          </button>
          <button
            onClick={() => {
              setFormType('expense');
              setFormOpen(true);
            }}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg shadow hover:bg-indigo-700 transition"
          >
            Add Expense
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Income</h3>
          <p className="text-2xl font-bold text-green-600 mt-1">{formatPeso(totalIncome)}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Expense</h3>
          <p className="text-2xl font-bold text-red-600 mt-1">{formatPeso(totalExpense)}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Balance</h3>
          <p className={`text-2xl font-bold mt-1 ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatPeso(balance)}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Transactions</h3>
          <p className="text-2xl font-bold text-gray-800 mt-1">{transactions.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Monthly chart placeholder */}
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">Monthly Activity</h3>
          <div className="h-48 flex items-end gap-2 px-2 border-b border-gray-200 mb-4 relative">
            {monthly.slice().reverse().map((m, i) => {
              const maxIncome = Math.max(...monthly.map((x) => x.income || 0)) || 1;
              const maxExpense = Math.max(...monthly.map((x) => x.expense || 0)) || 1;
              const incomeHeight = Math.max(10, ((m.income || 0) / maxIncome) * 180);
              const expenseHeight = Math.max(10, ((m.expense || 0) / maxExpense) * 180);
              return (
                <div key={i} className="flex flex-col items-center gap-1 w-full">
                  <div className="flex gap-1 h-full">
                    <div className={`w-full bg-green-200 rounded-t`} style={{ height: `${incomeHeight}px` }} title={`Income: ₱${(m.income || 0).toFixed(0)}`} />
                    <div className={`w-full bg-red-200 rounded-t`} style={{ height: `${expenseHeight}px` }} title={`Expense: ₱${(m.expense || 0).toFixed(0)}`} />
                  </div>
                  <span className="text-xs text-gray-500">{new Date(m.month + '-01').toLocaleDateString(undefined, { month: 'short' })}</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 rounded-full" /> Income</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 rounded-full" /> Expense</span>
          </div>
        </div>

        {/* Categories */}
        <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">Categories</h3>
          <div className="space-y-2">
            {categories.map((cat) => (
              <div key={cat.id} className="flex justify-between items-center p-2 rounded border border-gray-100 bg-gray-50">
                <span className="text-sm text-gray-700">{cat.name}</span>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                  cat.type === 'income' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {cat.type.charAt(0).toUpperCase() + cat.type.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Recent Transactions</h3>
          <a href="#" className="text-indigo-600 text-sm font-medium hover:text-indigo-800">View all</a>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {recent.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {new Date(tx.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{tx.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      tx.type === 'income'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-right text-gray-700">
                    {formatPeso(tx.amount.toFixed(2))}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => deleteTransaction(tx.id, tx.description)}
                      className="text-red-600 hover:text-red-800 transition"
                      title="Delete transaction"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction form modal */}
      {formOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="absolute inset-0 bg-black opacity-30" aria-hidden="true" />
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full z-10">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">{formType === 'income' ? 'Add Income' : 'Add Expense'}</h2>
            </div>
            <form onSubmit={submitTransaction} className="p-6 space-y-4">
              {formError && <div className="text-red-500 text-sm">{formError}</div>}
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                  Amount
                </label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  value={form.amount}
                  onChange={handleFormChange}
                  required
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700">
                  Category
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  value={form.categoryId}
                  onChange={handleFormChange}
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">Select a category</option>
                  {categories
                    .filter((cat) => cat.type === formType)
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label htmlFor="categoryName" className="block text-sm font-medium text-gray-700">
                  Or, create a new category
                </label>
                <input
                  type="text"
                  id="categoryName"
                  name="categoryName"
                  value={form.categoryName}
                  onChange={handleFormChange}
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Category name"
                />
              </div>
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                  Date
                </label>
                <input
                  type="date"
                  id="date"
                  name="date"
                  value={form.date}
                  onChange={handleFormChange}
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <input
                  type="text"
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Transaction description"
                />
              </div>
              <div>
                <label htmlFor="note" className="block text-sm font-medium text-gray-700">
                  Note (optional)
                </label>
                <textarea
                  id="note"
                  name="note"
                  value={form.note}
                  onChange={handleFormChange}
                  className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  rows="3"
                  placeholder="Additional notes"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setFormOpen(false)}
                  className="bg-gray-200 px-4 py-2 rounded-lg shadow text-gray-700 font-medium hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg shadow hover:bg-indigo-700 transition"
                >
                  {saving ? 'Saving...' : 'Save Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}