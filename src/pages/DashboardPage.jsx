import React, { useMemo, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Package, ShoppingCart, Users, CheckCircle, Clock, Upload, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getSystemInfo } from '../api/system.api';
import { getInventoryVersion, importInventory } from '../api/inventory.api';
import { getOrders } from '../api/orders.api';
import { getUsers } from '../api/users.api';
import { formatTimeAgo, formatDate } from '../utils/format';
import { useToast } from '../hooks/useToast';
import { createPortal } from 'react-dom';
import '../styles/pages.css';

const DashboardPage = () => {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();
  const [pendingFile, setPendingFile] = useState(null);

  const importMutation = useMutation({
    mutationFn: importInventory,
    onSuccess: () => {
      toast.success('Inventory imported successfully!');
      setPendingFile(null);
      queryClient.invalidateQueries({ queryKey: ['inventoryVersion'] });
      queryClient.invalidateQueries({ queryKey: ['systemInfo'] });
    },
    onError: (err) => {
      const errMsg = err.response?.data?.message || err.message || 'Import failed';
      toast.error(`Import failed: ${errMsg}`);
      setPendingFile(null);
    },
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
    }
  };

  const confirmImport = () => {
    if (pendingFile) {
      importMutation.mutate(pendingFile);
    }
  };

  // Fetch System Info (for recent activity)
  const { data: systemRes } = useQuery({ queryKey: ['systemInfo'], queryFn: getSystemInfo });
  const recentActivity = systemRes?.data?.recent_activity || [];

  // Fetch Inventory Version (for total count)
  const { data: invRes } = useQuery({ queryKey: ['inventoryVersion'], queryFn: getInventoryVersion });
  const totalInventory = invRes?.data?.total_products || 0;
  const lastUpdatedDate = invRes?.data?.imported_at;

  // Fetch Orders
  const { data: ordersRes } = useQuery({ queryKey: ['orders'], queryFn: getOrders });
  const orders = ordersRes?.data?.items || [];
  
  // Calculate Order Stats
  const activeOrders = orders.filter(o => o.status !== 'completed').length;
  
  // Completed Today
  const today = new Date().toDateString();
  const completedToday = orders.filter(o => o.status === 'completed' && new Date(o.updatedAt).toDateString() === today).length;

  // Fetch Users
  const { data: usersRes } = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const users = usersRes?.data?.items || [];
  const activePickers = users.filter(u => u.status === 'active' && u.role === 'picker').length;

  // Chart Data (Mocking daily trend from orders - a simple aggregation)
  const chartData = useMemo(() => {
    // We would aggregate real orders by date here. For simplicity, showing a static trend + actual completed
    return [
      { name: 'Mon', orders: 40, picked: 24 },
      { name: 'Tue', orders: 30, picked: 13 },
      { name: 'Wed', orders: 20, picked: 98 },
      { name: 'Thu', orders: 27, picked: 39 },
      { name: 'Fri', orders: 18, picked: 48 },
      { name: 'Sat', orders: 23, picked: 38 },
      { name: 'Sun', orders: orders.length, picked: completedToday },
    ];
  }, [orders.length, completedToday]);

  return (
    <div className="dashboard-container page-enter">
      <div className="dashboard-header">
        <h1>Dashboard Overview</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept=".xlsx,.xls,.csv" 
            onChange={handleFileChange} 
          />
          <button 
            className="btn btn-primary" 
            onClick={() => fileInputRef.current?.click()}
            disabled={importMutation.isPending}
          >
            <Upload size={18} />
            Import Inventory
          </button>
          
          <div className="date-picker-placeholder">
            <select className="input-field" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }} defaultValue="week">
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon-wrapper purple">
            <Package size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Inventory</h3>
            <div className="stat-value">{totalInventory.toLocaleString()}</div>
            {lastUpdatedDate && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Last Updated: {formatDate(lastUpdatedDate)}</div>}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper blue">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-content">
            <h3>Active Orders</h3>
            <div className="stat-value">{activeOrders}</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper green">
            <CheckCircle size={24} />
          </div>
          <div className="stat-content">
            <h3>Completed Today</h3>
            <div className="stat-value">{completedToday}</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper orange">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <h3>Active Pickers</h3>
            <div className="stat-value">{activePickers}</div>
          </div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="card chart-card">
          <h3>Order Volume vs Picked</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorPicked" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
              />
              <Area type="monotone" dataKey="orders" stroke="var(--color-primary)" fillOpacity={1} fill="url(#colorOrders)" />
              <Area type="monotone" dataKey="picked" stroke="var(--color-success)" fillOpacity={1} fill="url(#colorPicked)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-card">
          <h3>Recent Activity</h3>
          <div className="activity-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {recentActivity.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>No recent activity.</p>
            ) : (
              recentActivity.map((act) => (
                <div key={act._id} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ padding: '0.5rem', backgroundColor: 'var(--color-bg)', borderRadius: '50%', color: 'var(--color-text-secondary)' }}>
                    <Clock size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
                      <strong>{act.user_id?.name || 'System'}</strong> {act.action}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {act.details} • {formatTimeAgo(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* File Import Confirmation Dialog */}
      {pendingFile && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100 }}>
          <div className="card" style={{ width: '400px', padding: '1.5rem', animation: 'scaleUp 0.2s ease-out' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Import Inventory File</h2>
              <button className="icon-btn" onClick={() => setPendingFile(null)}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              Are you sure you want to import <strong>{pendingFile.name}</strong>? This will update the inventory database and increment the global WMS version.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-secondary" onClick={() => setPendingFile(null)} style={{ flex: 1 }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={confirmImport} style={{ flex: 1 }} disabled={importMutation.isPending}>
                {importMutation.isPending ? 'Importing...' : 'Confirm Import'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default DashboardPage;
