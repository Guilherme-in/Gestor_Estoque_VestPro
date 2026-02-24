import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI, reportsAPI } from '../services/api';
import './Dashboard.css';

function Dashboard() {
    const [stats, setStats] = useState({
        totalProducts: 0,
        lowStockCount: 0,
        totalValue: 0,
    });
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            const [productsRes, stockReportRes] = await Promise.all([
                productsAPI.getAll(),
                reportsAPI.getStockReport(),
            ]);

            const products = productsRes.data;
            const stockReport = stockReportRes.data;

            const totalValue = products.reduce(
                (sum, p) => sum + p.preco * p.quantidade_estoque,
                0
            );

            const lowStock = stockReport.filter((p) => p.baixo_estoque);

            setStats({
                totalProducts: products.length,
                lowStockCount: lowStock.length,
                totalValue: totalValue,
            });

            setLowStockProducts(lowStock.slice(0, 5));
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(value);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="dashboard fade-in">
            <div className="page-header">
                <h1>Dashboard</h1>
                <p className="text-muted">Visão geral do sistema</p>
            </div>

            <div className="stats-grid grid grid-3">
                <div className="stat-card card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}>
                        👕
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Total de Produtos</p>
                        <h2 className="stat-value">{stats.totalProducts}</h2>
                    </div>
                </div>

                <div className="stat-card card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                        ⚠️
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Estoque Baixo</p>
                        <h2 className="stat-value">{stats.lowStockCount}</h2>
                    </div>
                </div>

                <div className="stat-card card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                        💰
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Valor Total em Estoque</p>
                        <h2 className="stat-value">{formatCurrency(stats.totalValue)}</h2>
                    </div>
                </div>
            </div>

            <div className="dashboard-content mt-xl">
                <div className="card">
                    <div className="card-header flex justify-between items-center">
                        <h3 className="card-title">Produtos com Estoque Baixo</h3>
                        <Link to="/reports" className="btn btn-sm btn-primary">
                            Ver Todos os Relatórios
                        </Link>
                    </div>
                    {lowStockProducts.length > 0 ? (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Nome</th>
                                        <th>Categoria</th>
                                        <th>Estoque Atual</th>
                                        <th>Estoque Mínimo</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lowStockProducts.map((product) => (
                                        <tr key={product.id}>
                                            <td>{product.codigo}</td>
                                            <td>{product.nome}</td>
                                            <td>{product.categoria || '-'}</td>
                                            <td>{product.quantidade_estoque}</td>
                                            <td>{product.estoque_minimo}</td>
                                            <td>
                                                <span className="badge badge-warning">Baixo Estoque</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p className="text-muted">✅ Todos os produtos estão com estoque adequado!</p>
                        </div>
                    )}
                </div>

                <div className="quick-actions mt-xl">
                    <h3 className="mb-lg">Ações Rápidas</h3>
                    <div className="grid grid-2">
                        <Link to="/products" className="action-card card">
                            <div className="action-icon">👕</div>
                            <h4>Gerenciar Produtos</h4>
                            <p className="text-muted">Adicionar, editar ou remover produtos</p>
                        </Link>
                        <Link to="/movements" className="action-card card">
                            <div className="action-icon">📦</div>
                            <h4>Movimentar Estoque</h4>
                            <p className="text-muted">Registrar entradas e saídas</p>
                        </Link>
                        <Link to="/suppliers" className="action-card card">
                            <div className="action-icon">🏭</div>
                            <h4>Fornecedores</h4>
                            <p className="text-muted">Gerenciar fornecedores</p>
                        </Link>
                        <Link to="/customers" className="action-card card">
                            <div className="action-icon">👥</div>
                            <h4>Clientes</h4>
                            <p className="text-muted">Gerenciar clientes</p>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
