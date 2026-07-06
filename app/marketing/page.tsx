'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DashboardShell from '@/components/DashboardShell';
import MarketingNav from './components/MarketingNav';
import MarketingCards from './components/MarketingCards';
import { FiPlus, FiLoader, FiMail, FiLayers, FiSend } from 'react-icons/fi';

interface CustomerData {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}

export default function MarketingPage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Fetch Customers list
  const { data: customers, isLoading: customersLoading } = useQuery<CustomerData[]>({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await axios.get('/api/customers');
      return res.data;
    },
  });

  // Create Customer Mutation
  const createCustomerMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await axios.post('/api/customers', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setFormData({ name: '', email: '', phone: '', address: '' });
      setFormError('');
      setFormSuccess('Lead created successfully!');
      setTimeout(() => setFormSuccess(''), 3000);
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error || 'Failed to create lead');
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone) {
      setFormError('Name, email, and phone number are required');
      return;
    }
    createCustomerMutation.mutate(formData);
  };

  const campaigns = [
    {
      name: 'Summer Outreach 2026',
      status: 'Active',
      channel: 'Email Newsletter',
      reach: '10,000 contacts',
      conversion: '2.4%',
      bg: 'border-emerald-200 bg-emerald-50/20',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    {
      name: 'Enterprise Webinar Promo',
      status: 'Active',
      channel: 'Direct Mail / LinkedIn',
      reach: '2,500 target profiles',
      conversion: '4.8%',
      bg: 'border-blue-200 bg-blue-50/20',
      badge: 'bg-blue-100 text-blue-800',
    },
    {
      name: 'Q3 Product Launch Promo',
      status: 'Scheduled',
      channel: 'Multi-channel Ads',
      reach: '15,000 estimated',
      conversion: 'N/A',
      bg: 'border-zinc-200 bg-zinc-50/20',
      badge: 'bg-zinc-100 text-zinc-800',
    },
  ];

  return (
    <DashboardShell sidebarNav={<MarketingNav />} title="Marketing Portal & Leads">
      {/* Cards Stats */}
      <MarketingCards customerCount={customers?.length ?? 0} isLoading={customersLoading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Leads List */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-zinc-200 bg-zinc-50/50">
            <h3 className="text-base font-semibold text-zinc-950">Lead Directory</h3>
            <p className="text-sm text-zinc-500 mt-1">Directory of acquired leads and enterprise prospects.</p>
          </div>

          {customersLoading ? (
            <div className="p-12 flex justify-center items-center">
              <FiLoader className="h-8 w-8 text-zinc-400 animate-spin" />
              <span className="ml-3 text-zinc-500 font-medium">Loading leads...</span>
            </div>
          ) : customers?.length === 0 ? (
            <div className="p-12 text-center text-zinc-500">
              No leads currently registered in the database.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
                <thead className="bg-zinc-50 text-zinc-500 font-medium uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Contact Details</th>
                    <th className="px-6 py-4">Location / Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white text-zinc-900">
                  {customers?.map((cust) => (
                    <tr key={cust.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-zinc-950">{cust.name}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col text-xs text-zinc-500 space-y-0.5">
                          <span className="font-medium text-zinc-900 text-sm">{cust.email}</span>
                          <span>Phone: {cust.phone}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-zinc-500 text-xs">
                        {cust.address || <span className="text-zinc-300">No address recorded</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Col: Quick Create Form */}
        <div className="space-y-8">
          {/* Quick Create Form */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-950 mb-1">Quick-Create Lead</h3>
            <p className="text-xs text-zinc-500 mb-4">Book a new prospect instantly into the system.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs font-semibold border border-red-200">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-xs font-semibold border border-emerald-200 flex items-center">
                  <FiCheckCircle className="mr-1.5 h-4 w-4" />
                  {formSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Lead / Company Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Initech LLC"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="e.g. contact@initech.com"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="e.g. 555-0199"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Physical Address
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="e.g. 100 Main St, Austin, TX"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                />
              </div>

              <button
                type="submit"
                disabled={createCustomerMutation.isPending}
                className="w-full flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 rounded-lg shadow-sm transition-colors pt-2.5 pb-2.5"
              >
                {createCustomerMutation.isPending ? (
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FiSend className="mr-2 h-4 w-4" />
                )}
                Submit Lead
              </button>
            </form>
          </div>

          {/* Marketing Campaigns */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-semibold text-zinc-950">Outreach Campaigns</h3>
              <p className="text-xs text-zinc-500 mt-1">Status of scheduled outreach tracks.</p>
            </div>
            <div className="space-y-3">
              {campaigns.map((camp) => (
                <div
                  key={camp.name}
                  className={`p-4 border rounded-xl space-y-2 flex flex-col justify-between ${camp.bg}`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-sm text-zinc-900">{camp.name}</span>
                    <span className={`px-2 py-0.5 text-2xs font-bold uppercase tracking-wider rounded ${camp.badge}`}>
                      {camp.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-2xs text-zinc-500 font-medium">
                    <span className="flex items-center">
                      <FiLayers className="mr-1" /> {camp.channel}
                    </span>
                    <span>{camp.reach}</span>
                  </div>
                  {camp.conversion !== 'N/A' && (
                    <div className="flex justify-between items-center text-2xs text-zinc-500 font-bold border-t border-zinc-200/50 pt-1.5 mt-0.5">
                      <span>Conv. Rate:</span>
                      <span className="text-zinc-900">{camp.conversion}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
