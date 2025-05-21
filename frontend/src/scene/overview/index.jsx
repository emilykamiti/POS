import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import DataTable from '../../components/DataTable';
import api from '../../state/api';
import useTableParams from '../../hooks/useTableParams';
import { AuthContext } from '../../utils/AuthContext';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, startOfDay, endOfDay, subDays } from 'date-fns';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

// Color palette (adjust as needed)
const chartColors = {
  gray: {
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827'
  },
  accent: '#4f46e5' // Indigo-600
};

const Overview = () => {
  const { token } = React.useContext(AuthContext);
  const navigate = useNavigate();
  const [data, setData] = useState({ sales: [], total: 0 });
  const [inventoryData, setInventoryData] = useState({ products: [], total: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState([subDays(new Date(), 7), new Date()]);
  const [startDate, endDate] = dateRange;

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    sort,
    search,
    searchInput,
    setSearchInput,
    handleSearch,
    handleSort,
  } = useTableParams();

  // Redirect if not authenticated
  useEffect(() => {
    if (!token) {
      setError('Authentication required. Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    }
  }, [token, navigate]);

  // Fetch data
  useEffect(() => {
    if (!token) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [salesRes, inventoryRes] = await Promise.all([
          api.getSales({
            page,
            pageSize,
            sort,
            search,
            ...(startDate && { startDate: format(startOfDay(startDate), 'yyyy-MM-dd') }),
            ...(endDate && { endDate: format(endOfDay(endDate), 'yyyy-MM-dd') })
          }, token),
          api.getProducts({ page: 0, pageSize: 1000 }, token)
        ]);

        setData({
          sales: salesRes.content || [],
          total: salesRes.totalElements || 0
        });
        setInventoryData({
          products: inventoryRes.content || [],
          total: inventoryRes.totalElements || 0
        });
      } catch (err) {
        setError(err.message || 'Failed to fetch data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [page, pageSize, sort, search, startDate, endDate, token]);

  // Metrics calculations
  const totalSales = data.sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
  const totalItemsSold = data.sales.reduce((sum, sale) => sum + sale.items.reduce((s, item) => s + item.quantity, 0), 0);
  const averageSale = data.sales.length > 0 ? totalSales / data.sales.length : 0;
  const totalStock = inventoryData.products.reduce((sum, product) => sum + (product.stock || 0), 0);
  const lowStockCount = inventoryData.products.filter(p => p.stock <= (p.lowStockThreshold || 10)).length;

  // Chart data generators
  const generateChartData = (data, groupByFn, valueFn) => {
    return data.reduce((acc, item) => {
      const key = groupByFn(item);
      acc[key] = (acc[key] || 0) + valueFn(item);
      return acc;
    }, {});
  };

  // Chart configurations
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: chartColors.gray[800],
          font: { size: 12 }
        }
      },
      tooltip: {
        backgroundColor: chartColors.gray[700],
        titleColor: chartColors.gray[100],
        bodyColor: chartColors.gray[200],
        borderColor: chartColors.gray[600],
        borderWidth: 1
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: chartColors.gray[200] },
        ticks: { color: chartColors.gray[600] }
      },
      x: {
        grid: { color: chartColors.gray[200] },
        ticks: { color: chartColors.gray[600] }
      }
    }
  };

  // Sales by Date (Bar Chart)
  const salesBarData = {
    labels: Object.keys(generateChartData(data.sales, s => s.saleDate.split(' ')[0], s => s.totalPrice)),
    datasets: [{
      label: 'Sales by Date (KES)',
      data: Object.values(generateChartData(data.sales, s => s.saleDate.split(' ')[0], s => s.totalPrice)),
      backgroundColor: chartColors.gray[700],
      borderColor: chartColors.gray[500],
      borderWidth: 1
    }]
  };

  // Sales by Payment Method (Pie Chart)
  const salesPieData = {
    labels: Object.keys(generateChartData(data.sales, s => s.paymentMethod, s => s.totalPrice)),
    datasets: [{
      data: Object.values(generateChartData(data.sales, s => s.paymentMethod, s => s.totalPrice)),
      backgroundColor: [
        chartColors.gray[700],
        chartColors.gray[500],
        chartColors.gray[300],
        chartColors.accent
      ],
      borderColor: chartColors.gray[100],
      borderWidth: 2
    }]
  };

  // Top 5 Customers (Bar Chart)
  const customerBarData = {
    labels: Object.entries(generateChartData(data.sales, s => s.customer?.name || 'Unknown', s => s.totalPrice))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name),
    datasets: [{
      label: 'Top Customers (KES)',
      data: Object.entries(generateChartData(data.sales, s => s.customer?.name || 'Unknown', s => s.totalPrice))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([, amount]) => amount),
      backgroundColor: chartColors.gray[700],
      borderColor: chartColors.gray[500],
      borderWidth: 1
    }]
  };

  // Stock by Category (Bar Chart)
  const stockBarData = {
    labels: Object.keys(generateChartData(inventoryData.products, p => p.categoryName || 'Uncategorized', p => p.stock || 0)),
    datasets: [{
      label: 'Stock by Category (Units)',
      data: Object.values(generateChartData(inventoryData.products, p => p.categoryName || 'Uncategorized', p => p.stock || 0)),
      backgroundColor: chartColors.gray[700],
      borderColor: chartColors.gray[500],
      borderWidth: 1
    }]
  };

  // Stock Status (Pie Chart)
  const stockPieData = {
    labels: ['Low Stock', 'Normal Stock'],
    datasets: [{
      data: [lowStockCount, inventoryData.products.length - lowStockCount],
      backgroundColor: [chartColors.gray[700], chartColors.gray[300]],
      borderColor: chartColors.gray[100],
      borderWidth: 2
    }]
  };

  return (
    <div className="max-w-7xl mx-auto px-4  sm:px-6 lg:px-8 py-6">
        <div className = "gap-4 mb-8">
      <Header
         title="Sales & Inventory Overview"/>
        </div>
      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-100 border border-red-400 text-red-700">
          {error}
        </div>
      )}

      {/* Date Range Picker */}
      <div className="mb-8 bg-gray-200 p-4 rounded-lg shadow">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Date Range
        </label>
        <DatePicker
          selectsRange
          startDate={startDate}
          endDate={endDate}
          onChange={setDateRange}
          className="w-full p-2 border border-gray-300 rounded-md shadow-sm"
          placeholderText="Select date range"
        />
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { title: 'Total Sales', value: `${totalSales.toFixed(2)} KES` },
          { title: 'Total Items Sold', value: totalItemsSold },
          { title: 'Average Sale', value: `${averageSale.toFixed(2)} KES` },
          { title: 'Total Stock', value: `${totalStock} units` },
          { title: 'Low Stock', value: lowStockCount }
        ].map((metric, idx) => (
          <div key={idx} className="bg-gray-300 p-6 rounded-lg shadow-xlg hover:shadow-md transition-shadow">
            <h3 className="text-md font-medium text-gray-700">{metric.title}</h3>
            <p className="mt-2 text-2xl font-semibold text-gray-900">{metric.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Sales by Date */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Sales by Date</h3>
          <div className="h-80">
            <Bar data={salesBarData} options={chartOptions} />
          </div>
        </div>

        {/* Sales by Payment Method */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Sales by Payment Method</h3>
          <div className="h-80">
            <Pie
              data={salesPieData}
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  legend: { position: 'right' }
                }
              }}
            />
          </div>
        </div>

        {/* Top Customers */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top 5 Customers</h3>
          <div className="h-80">
            <Bar data={customerBarData} options={chartOptions} />
          </div>
        </div>

        {/* Stock by Category */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Stock by Category</h3>
          <div className="h-80">
            <Bar data={stockBarData} options={chartOptions} />
          </div>
        </div>

        {/* Stock Status */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Stock Status</h3>
          <div className="h-80">
            <Pie
              data={stockPieData}
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  legend: { position: 'right' }
                }
              }}
            />
          </div>
        </div>
      </div>



    </div>
  );
};

export default Overview;