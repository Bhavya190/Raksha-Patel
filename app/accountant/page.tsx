'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import AccountantNav from './components/AccountantNav';
import AccountantCards from './components/AccountantCards';
import { FiPlus, FiCalendar, FiLoader, FiCheckCircle } from 'react-icons/fi';

interface SaleData {
  id: string;
  quantity: number;
  total: number;
  createdAt: string;
  customer: { name: string };
  product: { name: string; price: number; sku: string };
  user: { name: string };
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
}

interface Customer {
  id: string;
  name: string;
}

export default function AccountantPage() {
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    customerId: '',
    productId: '',
    quantity: 1,
  });
  const [formError, setFormError] = useState('');

  // Fetch Sales list with date filters
  const { data: sales, isLoading: salesLoading } = useQuery<SaleData[]>({
    queryKey: ['sales', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      const res = await axios.get(`/api/sales?${params.toString()}`);
      return res.data;
    },
  });

  // Fetch Products for the recording form
  const { data: products } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await axios.get('/api/products');
      return res.data;
    },
  });

  // Fetch Customers for the recording form
  const { data: customers } = useQuery<Customer[]>({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await axios.get('/api/customers');
      return res.data;
    },
  });

  // Record Sale Mutation
  const recordSaleMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await axios.post('/api/sales', {
        ...data,
        quantity: Number(data.quantity),
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] }); // Refetch stock levels
      setIsModalOpen(false);
      setFormData({ customerId: '', productId: '', quantity: 1 });
      setFormError('');
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error || 'Failed to record sale');
    },
  });

  // Calculate stats based on fetched sales
  const salesCount = sales?.length ?? 0;
  const totalRevenue = sales?.reduce((acc, sale) => acc + sale.total, 0) ?? 0;
  const avgOrderValue = salesCount > 0 ? totalRevenue / salesCount : 0;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || !formData.productId || !formData.quantity) {
      setFormError('All fields are required');
      return;
    }
    
    // Check product stock locally first
    const selectedProd = products?.find((p) => p.id === formData.productId);
    if (selectedProd && selectedProd.stock < formData.quantity) {
      setFormError(`Insufficient stock. Only ${selectedProd.stock} units available.`);
      return;
    }

    recordSaleMutation.mutate(formData);
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
  };

  return (
    <DashboardShell sidebarNav={<AccountantNav />} title="Accounting Overview & Revenue">
      {/* Cards Stats */}
      <AccountantCards
        totalRevenue={totalRevenue}
        salesCount={salesCount}
        avgOrderValue={avgOrderValue}
        isLoading={salesLoading}
      />

      {/* Control bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <FiCalendar className="text-zinc-400 h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Date Range:</span>
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 border border-zinc-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-800"
          />
          <span className="text-zinc-400 text-sm">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 border border-zinc-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-800"
          />
          {(startDate || endDate) && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-950 underline pl-1"
            >
              Clear
            </button>
          )}
        </div>

        {/* Action Button */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors"
        >
          <FiPlus className="mr-2 h-4 w-4" />
          Record Sale
        </button>
      </div>

      {/* Sales Transactions Table */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-zinc-200 bg-zinc-50/50">
          <h3 className="text-base font-semibold text-zinc-950">Recent Transactions</h3>
          <p className="text-sm text-zinc-500 mt-1">Audit log of sales bookings and invoice records.</p>
        </div>

        {salesLoading ? (
          <div className="p-12 flex justify-center items-center">
            <FiLoader className="h-8 w-8 text-zinc-400 animate-spin" />
            <span className="ml-3 text-zinc-500 font-medium">Loading ledger entries...</span>
          </div>
        ) : sales?.length === 0 ? (
          <div className="p-12 text-center text-zinc-500">
            No sales recorded in the selected period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">Transaction Date</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Product Details</th>
                  <th className="px-6 py-4">Qty</th>
                  <th className="px-6 py-4">Unit Price</th>
                  <th className="px-6 py-4">Total Amount</th>
                  <th className="px-6 py-4">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white text-zinc-900">
                {sales?.map((sale) => (
                  <tr key={sale.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 text-zinc-500">
                      {new Date(sale.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-6 py-4 font-semibold text-zinc-950">{sale.customer?.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-zinc-900">{sale.product?.name}</span>
                        <span className="text-xs text-zinc-400">SKU: {sale.product?.sku}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-zinc-600">{sale.quantity}</td>
                    <td className="px-6 py-4 text-zinc-600">${sale.product?.price.toFixed(2)}</td>
                    <td className="px-6 py-4 font-bold text-emerald-600">${sale.total.toFixed(2)}</td>
                    <td className="px-6 py-4 text-zinc-500">{sale.user?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal - Record Sale */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <h4 className="text-base font-bold text-zinc-950">Record New Sale</h4>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-500 text-lg font-semibold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Select Customer
                </label>
                <select
                  name="customerId"
                  value={formData.customerId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  required
                >
                  <option value="">-- Choose Customer --</option>
                  {customers?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Select Product
                </label>
                <select
                  name="productId"
                  value={formData.productId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  required
                >
                  <option value="">-- Choose Product --</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.price.toFixed(2)}) - Stock: {p.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Quantity
                </label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  min={1}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  required
                />
              </div>

              {formData.productId && (
                <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">Estimated Order Total:</span>
                  <span className="text-zinc-900 font-bold text-sm">
                    $
                    {(
                      (products?.find((p) => p.id === formData.productId)?.price || 0) *
                      formData.quantity
                    ).toFixed(2)}
                  </span>
                </div>
              )}

              <div className="pt-4 flex space-x-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-zinc-300 hover:bg-zinc-50 text-zinc-700 text-sm font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordSaleMutation.isPending}
                  className="flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-400 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
                >
                  {recordSaleMutation.isPending && (
                    <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Confirm & Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
