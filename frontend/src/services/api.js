import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Products
export const productsAPI = {
    getAll: () => api.get('/products/'),
    getById: (id) => api.get(`/products/${id}`),
    create: (data) => api.post('/products/', data),
    update: (id, data) => api.put(`/products/${id}`, data),
    delete: (id) => api.delete(`/products/${id}`),
};

// Suppliers
export const suppliersAPI = {
    getAll: () => api.get('/suppliers/'),
    getById: (id) => api.get(`/suppliers/${id}`),
    create: (data) => api.post('/suppliers/', data),
    update: (id, data) => api.put(`/suppliers/${id}`, data),
    delete: (id) => api.delete(`/suppliers/${id}`),
};

// Customers
export const customersAPI = {
    getAll: () => api.get('/customers/'),
    getById: (id) => api.get(`/customers/${id}`),
    create: (data) => api.post('/customers/', data),
    update: (id, data) => api.put(`/customers/${id}`, data),
    delete: (id) => api.delete(`/customers/${id}`),
};

// Stock Movements
export const movementsAPI = {
    getAll: (params) => api.get('/movements/', { params }),
    getById: (id) => api.get(`/movements/${id}`),
    create: (data) => api.post('/movements/', data),
};

// Sales
export const salesAPI = {
    getAll: (params) => api.get('/sales/', { params }),
    getById: (id) => api.get(`/sales/${id}`),
    create: (data) => api.post('/sales/', data),
    delete: (id) => api.delete(`/sales/${id}`),
};

// Reports
export const reportsAPI = {
    getStockReport: () => api.get('/reports/stock'),
    getSalesReport: (startDate, endDate) =>
        api.get('/reports/sales', { params: { start_date: startDate, end_date: endDate } }),
    getTopSuppliers: () => api.get('/reports/top-suppliers'),
    getTopProducts: () => api.get('/reports/top-products'),
    exportStockPDF: () => api.get('/reports/stock/pdf', { responseType: 'blob' }),
    exportSalesPDF: (startDate, endDate) =>
        api.get('/reports/sales/pdf', { 
            params: { start_date: startDate, end_date: endDate },
            responseType: 'blob'
        }),
    exportTopPDF: () => api.get('/reports/top/pdf', { responseType: 'blob' }),
};

export default api;
