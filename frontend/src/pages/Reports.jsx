import { useState, useEffect } from 'react';
import { reportsAPI } from '../services/api';
import './Reports.css';

function Reports() {
    const [activeTab, setActiveTab] = useState('stock');
    const [stockReport, setStockReport] = useState([]);
    const [salesReport, setSalesReport] = useState([]);
    const [topSuppliers, setTopSuppliers] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
    });

    useEffect(() => {
        loadStockReport();
        loadTopSuppliers();
        loadTopProducts();
    }, []);

    const loadStockReport = async () => {
        try {
            setLoading(true);
            const response = await reportsAPI.getStockReport();
            setStockReport(response.data);
        } catch (error) {
            console.error('Error loading stock report:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadSalesReport = async () => {
        try {
            setLoading(true);
            const response = await reportsAPI.getSalesReport(dateRange.startDate, dateRange.endDate);
            setSalesReport(response.data);
        } catch (error) {
            console.error('Error loading sales report:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadTopSuppliers = async () => {
        try {
            const response = await reportsAPI.getTopSuppliers();
            setTopSuppliers(response.data);
        } catch (error) {
            console.error('Error loading top suppliers:', error);
        }
    };

    const loadTopProducts = async () => {
        try {
            const response = await reportsAPI.getTopProducts();
            setTopProducts(response.data);
        } catch (error) {
            console.error('Error loading top products:', error);
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(value);
    };

    const handleDateChange = (e) => {
        const { name, value } = e.target;
        setDateRange((prev) => ({ ...prev, [name]: value }));
    };

    const handleLoadSalesReport = () => {
        loadSalesReport();
        setActiveTab('sales');
    };

    const handleExportStockPDF = async () => {
        try {
            const response = await reportsAPI.exportStockPDF();
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `relatorio_estoque_${new Date().toISOString().split('T')[0]}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Erro ao exportar PDF de estoque:', error);
            alert('Erro ao exportar PDF. Tente novamente.');
        }
    };

    const handleExportSalesPDF = async () => {
        try {
            const response = await reportsAPI.exportSalesPDF(dateRange.startDate, dateRange.endDate);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `relatorio_vendas_${dateRange.startDate}_${dateRange.endDate}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Erro ao exportar PDF de vendas:', error);
            alert('Erro ao exportar PDF. Verifique se há vendas no período selecionado.');
        }
    };

    const handleExportTopPDF = async () => {
        try {
            const response = await reportsAPI.exportTopPDF();
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `relatorio_top_${new Date().toISOString().split('T')[0]}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Erro ao exportar PDF de top:', error);
            alert('Erro ao exportar PDF. Tente novamente.');
        }
    };

    return (
        <div className="reports-page fade-in">
            <div className="page-header">
                <h1>Relatórios</h1>
                <p className="text-muted">Análises e estatísticas do sistema</p>
            </div>

            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'stock' ? 'active' : ''}`}
                    onClick={() => setActiveTab('stock')}
                >
                    📦 Estoque Atual
                </button>
                <button
                    className={`tab ${activeTab === 'sales' ? 'active' : ''}`}
                    onClick={() => setActiveTab('sales')}
                >
                    💰 Vendas por Período
                </button>
                <button
                    className={`tab ${activeTab === 'top' ? 'active' : ''}`}
                    onClick={() => setActiveTab('top')}
                >
                    🏆 Top Fornecedores e Produtos
                </button>
            </div>

            {loading && (
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
            )}

            {!loading && activeTab === 'stock' && (
                <div className="card">
                    <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 className="card-title">Relatório de Estoque Atual</h3>
                        <button 
                            className="btn btn-primary" 
                            onClick={handleExportStockPDF}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            📄 Exportar PDF
                        </button>
                    </div>
                    {stockReport.length > 0 ? (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Nome</th>
                                        <th>Categoria</th>
                                        <th>Quantidade</th>
                                        <th>Estoque Mínimo</th>
                                        <th>Preço Unit.</th>
                                        <th>Valor Total</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stockReport.map((item) => (
                                        <tr key={item.id} className={item.baixo_estoque ? 'low-stock-row' : ''}>
                                            <td>{item.codigo}</td>
                                            <td>{item.nome}</td>
                                            <td>{item.categoria || '-'}</td>
                                            <td>
                                                <strong>{item.quantidade_estoque}</strong>
                                            </td>
                                            <td>{item.estoque_minimo}</td>
                                            <td>{formatCurrency(item.preco)}</td>
                                            <td>{formatCurrency(item.preco * item.quantidade_estoque)}</td>
                                            <td>
                                                {item.baixo_estoque ? (
                                                    <span className="badge badge-warning">⚠️ Baixo Estoque</span>
                                                ) : (
                                                    <span className="badge badge-success">✓ OK</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p className="text-muted">Nenhum produto cadastrado.</p>
                        </div>
                    )}
                </div>
            )}

            {!loading && activeTab === 'sales' && (
                <div className="card">
                    <div className="card-header">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 className="card-title">Relatório de Vendas por Período</h3>
                            {salesReport.length > 0 && (
                                <button 
                                    className="btn btn-primary" 
                                    onClick={handleExportSalesPDF}
                                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                >
                                    📄 Exportar PDF
                                </button>
                            )}
                        </div>
                        <div className="date-filter flex gap-md items-center">
                            <div>
                                <label className="form-label">Data Inicial</label>
                                <input
                                    type="date"
                                    name="startDate"
                                    className="form-input"
                                    value={dateRange.startDate}
                                    onChange={handleDateChange}
                                />
                            </div>
                            <div>
                                <label className="form-label">Data Final</label>
                                <input
                                    type="date"
                                    name="endDate"
                                    className="form-input"
                                    value={dateRange.endDate}
                                    onChange={handleDateChange}
                                />
                            </div>
                            <button className="btn btn-primary" onClick={handleLoadSalesReport} style={{ marginTop: '1.5rem' }}>
                                Filtrar
                            </button>
                        </div>
                    </div>
                    {salesReport.length > 0 ? (
                        <>
                            <div className="sales-summary">
                                <div className="summary-card">
                                    <h4>Total de Vendas</h4>
                                    <p className="summary-value">
                                        {salesReport.reduce((sum, item) => sum + item.total_vendido, 0)} unidades
                                    </p>
                                </div>
                                <div className="summary-card">
                                    <h4>Valor Total</h4>
                                    <p className="summary-value">
                                        {formatCurrency(salesReport.reduce((sum, item) => sum + item.valor_total, 0))}
                                    </p>
                                </div>
                            </div>
                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Código</th>
                                            <th>Produto</th>
                                            <th>Quantidade Vendida</th>
                                            <th>Valor Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {salesReport.map((item, index) => (
                                            <tr key={index}>
                                                <td>{item.product_codigo}</td>
                                                <td>{item.product_nome}</td>
                                                <td>{item.total_vendido}</td>
                                                <td>{formatCurrency(item.valor_total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <div className="empty-state">
                            <p className="text-muted">Nenhuma venda registrada no período selecionado.</p>
                        </div>
                    )}
                </div>
            )}

            {!loading && activeTab === 'top' && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                        <button 
                            className="btn btn-primary" 
                            onClick={handleExportTopPDF}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            📄 Exportar PDF
                        </button>
                    </div>
                    <div className="grid grid-2">
                        <div className="card">
                            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3 className="card-title">🏭 Top Fornecedores</h3>
                            </div>
                            {topSuppliers.length > 0 ? (
                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Fornecedor</th>
                                            <th>Total de Entradas</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {topSuppliers.map((supplier, index) => (
                                            <tr key={supplier.supplier_id}>
                                                <td>
                                                    <span className="rank-badge">{index + 1}</span>
                                                </td>
                                                <td>{supplier.supplier_nome}</td>
                                                <td>
                                                    <strong>{supplier.total_entradas}</strong>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <p className="text-muted">Nenhuma entrada registrada.</p>
                            </div>
                        )}
                    </div>

                    <div className="card">
                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 className="card-title">👕 Produtos Mais Vendidos</h3>
                        </div>
                        {topProducts.length > 0 ? (
                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Produto</th>
                                            <th>Total Vendido</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {topProducts.map((product, index) => (
                                            <tr key={product.product_id}>
                                                <td>
                                                    <span className="rank-badge">{index + 1}</span>
                                                </td>
                                                <td>
                                                    {product.product_codigo} - {product.product_nome}
                                                </td>
                                                <td>
                                                    <strong>{product.total_saidas}</strong>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <p className="text-muted">Nenhuma venda registrada.</p>
                            </div>
                        )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Reports;
