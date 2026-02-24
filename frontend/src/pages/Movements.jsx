import { useState, useEffect } from 'react';
import { movementsAPI, productsAPI, customersAPI, suppliersAPI } from '../services/api';

function Movements() {
    const [movements, setMovements] = useState([]);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        product_id: '',
        tipo: 'ENTRADA',
        quantidade: '',
        motivo: '',
        observacao: '',
        customer_id: '',
        supplier_id: '',
    });
    const [message, setMessage] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [movementsRes, productsRes, customersRes, suppliersRes] = await Promise.all([
                movementsAPI.getAll(),
                productsAPI.getAll(),
                customersAPI.getAll(),
                suppliersAPI.getAll(),
            ]);
            setMovements(movementsRes.data);
            setProducts(productsRes.data);
            setCustomers(customersRes.data);
            setSuppliers(suppliersRes.data);
        } catch (error) {
            showMessage('Erro ao carregar dados', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (text, type = 'success') => {
        setMessage({ text, type });
        setTimeout(() => setMessage(null), 3000);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = {
                product_id: parseInt(formData.product_id),
                tipo: formData.tipo,
                quantidade: parseInt(formData.quantidade),
                motivo: formData.motivo,
                observacao: formData.observacao,
                customer_id: formData.customer_id ? parseInt(formData.customer_id) : null,
                supplier_id: formData.supplier_id ? parseInt(formData.supplier_id) : null,
            };

            await movementsAPI.create(data);
            showMessage('Movimentação registrada com sucesso!');
            resetForm();
            loadData();
        } catch (error) {
            showMessage(error.response?.data?.detail || 'Erro ao registrar movimentação', 'danger');
        }
    };

    const resetForm = () => {
        setFormData({
            product_id: '',
            tipo: 'ENTRADA',
            quantidade: '',
            motivo: '',
            observacao: '',
            customer_id: '',
            supplier_id: '',
        });
        setShowForm(false);
    };

    const getProductName = (productId) => {
        const product = products.find((p) => p.id === productId);
        return product ? `${product.codigo} - ${product.nome}` : 'N/A';
    };

    const getCustomerName = (customerId) => {
        if (!customerId) return '-';
        const customer = customers.find((c) => c.id === customerId);
        return customer ? customer.nome : 'N/A';
    };

    const getSupplierName = (supplierId) => {
        if (!supplierId) return '-';
        const supplier = suppliers.find((s) => s.id === supplierId);
        return supplier ? supplier.nome : 'N/A';
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('pt-BR');
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="page-header flex justify-between items-center">
                <div>
                    <h1>Movimentação de Estoque</h1>
                    <p className="text-muted">Registrar entradas e saídas de produtos</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Cancelar' : '+ Nova Movimentação'}
                </button>
            </div>

            {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {showForm && (
                <div className="card mb-xl">
                    <div className="card-header">
                        <h3 className="card-title">Nova Movimentação</h3>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-2">
                            <div className="form-group">
                                <label className="form-label">Tipo *</label>
                                <select
                                    name="tipo"
                                    className="form-select"
                                    value={formData.tipo}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="ENTRADA">Entrada</option>
                                    <option value="SAIDA">Saída</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Produto *</label>
                                <select
                                    name="product_id"
                                    className="form-select"
                                    value={formData.product_id}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="">Selecione um produto</option>
                                    {products.map((product) => (
                                        <option key={product.id} value={product.id}>
                                            {product.codigo} - {product.nome} (Estoque: {product.quantidade_estoque})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Quantidade *</label>
                                <input
                                    type="number"
                                    name="quantidade"
                                    className="form-input"
                                    value={formData.quantidade}
                                    onChange={handleInputChange}
                                    min="1"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Motivo</label>
                                <input
                                    type="text"
                                    name="motivo"
                                    className="form-input"
                                    value={formData.motivo}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Venda, Compra, Devolução"
                                />
                            </div>
                            {formData.tipo === 'SAIDA' && (
                                <div className="form-group">
                                    <label className="form-label">Cliente</label>
                                    <select
                                        name="customer_id"
                                        className="form-select"
                                        value={formData.customer_id}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Selecione um cliente (opcional)</option>
                                        {customers.map((customer) => (
                                            <option key={customer.id} value={customer.id}>
                                                {customer.nome}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            {formData.tipo === 'ENTRADA' && (
                                <div className="form-group">
                                    <label className="form-label">Fornecedor</label>
                                    <select
                                        name="supplier_id"
                                        className="form-select"
                                        value={formData.supplier_id}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Selecione um fornecedor (opcional)</option>
                                        {suppliers.map((supplier) => (
                                            <option key={supplier.id} value={supplier.id}>
                                                {supplier.nome}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                                <label className="form-label">Observação</label>
                                <textarea
                                    name="observacao"
                                    className="form-textarea"
                                    value={formData.observacao}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>
                        <div className="flex gap-md mt-lg">
                            <button type="submit" className="btn btn-success">
                                Registrar Movimentação
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={resetForm}>
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Histórico de Movimentações ({movements.length})</h3>
                </div>
                {movements.length > 0 ? (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Data/Hora</th>
                                    <th>Tipo</th>
                                    <th>Produto</th>
                                    <th>Quantidade</th>
                                    <th>Motivo</th>
                                    <th>Cliente/Fornecedor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {movements.map((movement) => (
                                    <tr key={movement.id}>
                                        <td>{formatDate(movement.created_at)}</td>
                                        <td>
                                            {movement.tipo === 'ENTRADA' ? (
                                                <span className="badge badge-success">Entrada</span>
                                            ) : (
                                                <span className="badge badge-danger">Saída</span>
                                            )}
                                        </td>
                                        <td>{getProductName(movement.product_id)}</td>
                                        <td>{movement.quantidade}</td>
                                        <td>{movement.motivo || '-'}</td>
                                        <td>
                                            {movement.tipo === 'ENTRADA'
                                                ? getSupplierName(movement.supplier_id)
                                                : getCustomerName(movement.customer_id)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty-state">
                        <p className="text-muted">Nenhuma movimentação registrada ainda.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Movements;
