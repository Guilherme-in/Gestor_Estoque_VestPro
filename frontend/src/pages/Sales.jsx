import { useState, useEffect } from 'react';
import { salesAPI, productsAPI, customersAPI } from '../services/api';
import './Sales.css';

function Sales() {
    const [sales, setSales] = useState([]);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [cartItems, setCartItems] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [desconto, setDesconto] = useState(0);
    const [observacao, setObservacao] = useState('');
    const [message, setMessage] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [salesRes, productsRes, customersRes] = await Promise.all([
                salesAPI.getAll(),
                productsAPI.getAll(),
                customersAPI.getAll(),
            ]);
            setSales(salesRes.data);
            setProducts(productsRes.data);
            setCustomers(customersRes.data);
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

    const addToCart = (product) => {
        if (product.quantidade_estoque <= 0) {
            showMessage('Produto sem estoque disponível', 'danger');
            return;
        }

        const existingItem = cartItems.find(item => item.product_id === product.id);
        if (existingItem) {
            if (existingItem.quantidade >= product.quantidade_estoque) {
                showMessage('Quantidade máxima em estoque atingida', 'danger');
                return;
            }
            setCartItems(cartItems.map(item =>
                item.product_id === product.id
                    ? { ...item, quantidade: item.quantidade + 1 }
                    : item
            ));
        } else {
            setCartItems([...cartItems, {
                product_id: product.id,
                quantidade: 1,
                preco_unitario: product.preco,
                product_nome: product.nome,
                product_codigo: product.codigo,
                estoque_disponivel: product.quantidade_estoque
            }]);
        }
    };

    const removeFromCart = (productId) => {
        setCartItems(cartItems.filter(item => item.product_id !== productId));
    };

    const updateCartItem = (productId, field, value) => {
        setCartItems(cartItems.map(item => {
            if (item.product_id === productId) {
                const updated = { ...item, [field]: value };
                if (field === 'quantidade') {
                    const qty = parseInt(value) || 1;
                    if (qty > item.estoque_disponivel) {
                        showMessage(`Quantidade máxima: ${item.estoque_disponivel}`, 'danger');
                        return item;
                    }
                    updated.quantidade = qty;
                } else if (field === 'preco_unitario') {
                    updated.preco_unitario = parseFloat(value) || 0;
                }
                return updated;
            }
            return item;
        }));
    };

    const calculateSubtotal = (item) => {
        return item.quantidade * item.preco_unitario;
    };

    const calculateTotal = () => {
        const subtotal = cartItems.reduce((sum, item) => sum + calculateSubtotal(item), 0);
        return subtotal - (desconto || 0);
    };

    const handleFinalizeSale = async () => {
        if (cartItems.length === 0) {
            showMessage('Adicione pelo menos um produto à venda', 'danger');
            return;
        }

        if (!window.confirm('Confirmar venda?')) return;

        try {
            const saleData = {
                customer_id: selectedCustomer || null,
                items: cartItems.map(item => ({
                    product_id: item.product_id,
                    quantidade: item.quantidade,
                    preco_unitario: item.preco_unitario
                })),
                desconto: parseFloat(desconto) || 0,
                observacao: observacao || null
            };

            await salesAPI.create(saleData);
            showMessage('Venda realizada com sucesso!');
            resetForm();
            loadData();
        } catch (error) {
            showMessage(error.response?.data?.detail || 'Erro ao realizar venda', 'danger');
        }
    };

    const resetForm = () => {
        setCartItems([]);
        setSelectedCustomer(null);
        setDesconto(0);
        setObservacao('');
        setShowForm(false);
    };

    const handleDeleteSale = async (id) => {
        if (!window.confirm('Tem certeza que deseja cancelar esta venda? O estoque será restaurado.')) return;

        try {
            await salesAPI.delete(id);
            showMessage('Venda cancelada com sucesso!');
            loadData();
        } catch (error) {
            showMessage('Erro ao cancelar venda', 'danger');
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(value);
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
        <div className="sales-page fade-in">
            <div className="page-header">
                <h1>💳 Vendas</h1>
                <p className="text-muted">Gerenciar vendas e pedidos</p>
            </div>

            {message && (
                <div className={`alert alert-${message.type}`}>
                    {message.text}
                </div>
            )}

            <div className="sales-actions mb-lg">
                <button
                    className="btn btn-primary"
                    onClick={() => setShowForm(!showForm)}
                >
                    {showForm ? '✖️ Cancelar' : '+ Nova Venda'}
                </button>
            </div>

            {showForm && (
                <div className="card mb-xl">
                    <div className="card-header">
                        <h3 className="card-title">Nova Venda</h3>
                    </div>
                    <div className="card-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Cliente (Opcional)</label>
                                <select
                                    className="form-control"
                                    value={selectedCustomer || ''}
                                    onChange={(e) => setSelectedCustomer(e.target.value ? parseInt(e.target.value) : null)}
                                >
                                    <option value="">Selecione um cliente...</option>
                                    {customers.map(customer => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.nome} {customer.cpf ? `(${customer.cpf})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Desconto (R$)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    value={desconto}
                                    onChange={(e) => setDesconto(e.target.value)}
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Observação</label>
                            <textarea
                                className="form-control"
                                value={observacao}
                                onChange={(e) => setObservacao(e.target.value)}
                                rows="2"
                            />
                        </div>

                        <div className="products-selector mt-lg">
                            <h4 className="mb-md">Adicionar Produtos</h4>
                            <div className="products-grid">
                                {products.filter(p => p.quantidade_estoque > 0).map(product => (
                                    <div key={product.id} className="product-card">
                                        <div className="product-info">
                                            <strong>{product.nome}</strong>
                                            <small>{product.codigo}</small>
                                            <div className="product-price">
                                                {formatCurrency(product.preco)}
                                            </div>
                                            <div className="product-stock">
                                                Estoque: {product.quantidade_estoque}
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-sm btn-primary"
                                            onClick={() => addToCart(product)}
                                        >
                                            + Adicionar
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {cartItems.length > 0 && (
                            <div className="cart-section mt-xl">
                                <h4 className="mb-md">Itens da Venda</h4>
                                <div className="table-container">
                                    <table className="table">
                                        <thead>
                                            <tr>
                                                <th>Produto</th>
                                                <th>Qtd</th>
                                                <th>Preço Unit.</th>
                                                <th>Subtotal</th>
                                                <th>Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {cartItems.map(item => (
                                                <tr key={item.product_id}>
                                                    <td>
                                                        <div>
                                                            <strong>{item.product_nome}</strong>
                                                            <br />
                                                            <small>{item.product_codigo}</small>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <input
                                                            type="number"
                                                            className="form-control form-control-sm"
                                                            value={item.quantidade}
                                                            onChange={(e) => updateCartItem(item.product_id, 'quantidade', e.target.value)}
                                                            min="1"
                                                            max={item.estoque_disponivel}
                                                            style={{ width: '80px' }}
                                                        />
                                                    </td>
                                                    <td>
                                                        <input
                                                            type="number"
                                                            className="form-control form-control-sm"
                                                            value={item.preco_unitario}
                                                            onChange={(e) => updateCartItem(item.product_id, 'preco_unitario', e.target.value)}
                                                            min="0"
                                                            step="0.01"
                                                            style={{ width: '120px' }}
                                                        />
                                                    </td>
                                                    <td>{formatCurrency(calculateSubtotal(item))}</td>
                                                    <td>
                                                        <button
                                                            className="btn btn-sm btn-danger"
                                                            onClick={() => removeFromCart(item.product_id)}
                                                        >
                                                            Remover
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="sale-summary mt-lg">
                                    <div className="summary-row">
                                        <span>Subtotal:</span>
                                        <strong>{formatCurrency(cartItems.reduce((sum, item) => sum + calculateSubtotal(item), 0))}</strong>
                                    </div>
                                    {desconto > 0 && (
                                        <div className="summary-row">
                                            <span>Desconto:</span>
                                            <strong className="text-danger">- {formatCurrency(desconto)}</strong>
                                        </div>
                                    )}
                                    <div className="summary-row summary-total">
                                        <span>Total:</span>
                                        <strong className="text-primary">{formatCurrency(calculateTotal())}</strong>
                                    </div>
                                </div>

                                <div className="form-actions mt-lg">
                                    <button
                                        className="btn btn-success btn-lg"
                                        onClick={handleFinalizeSale}
                                    >
                                        ✅ Finalizar Venda
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={resetForm}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Histórico de Vendas</h3>
                </div>
                {sales.length > 0 ? (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Data</th>
                                    <th>Cliente</th>
                                    <th>Itens</th>
                                    <th>Total</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sales.map(sale => (
                                    <tr key={sale.id}>
                                        <td>#{sale.id}</td>
                                        <td>{formatDate(sale.created_at)}</td>
                                        <td>
                                            {sale.customer_id
                                                ? customers.find(c => c.id === sale.customer_id)?.nome || 'Cliente removido'
                                                : 'Cliente não informado'}
                                        </td>
                                        <td>{sale.items?.length || 0} item(s)</td>
                                        <td>
                                            <strong>{formatCurrency(sale.total)}</strong>
                                        </td>
                                        <td>
                                            <button
                                                className="btn btn-sm btn-danger"
                                                onClick={() => handleDeleteSale(sale.id)}
                                            >
                                                Cancelar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty-state">
                        <p className="text-muted">Nenhuma venda registrada ainda.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Sales;

