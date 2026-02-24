import { useState, useEffect } from 'react';
import { productsAPI } from '../services/api';
import './Products.css';

function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        nome: '',
        codigo: '',
        tamanho: '',
        cor: '',
        categoria: '',
        preco: '',
        quantidade_estoque: 0,
        estoque_minimo: 5,
    });
    const [message, setMessage] = useState(null);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            setLoading(true);
            const response = await productsAPI.getAll();
            setProducts(response.data);
        } catch (error) {
            showMessage('Erro ao carregar produtos', 'danger');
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
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = {
                ...formData,
                preco: parseFloat(formData.preco),
                quantidade_estoque: parseInt(formData.quantidade_estoque),
                estoque_minimo: parseInt(formData.estoque_minimo),
            };

            if (editingProduct) {
                await productsAPI.update(editingProduct.id, data);
                showMessage('Produto atualizado com sucesso!');
            } else {
                await productsAPI.create(data);
                showMessage('Produto criado com sucesso!');
            }

            resetForm();
            loadProducts();
        } catch (error) {
            showMessage(error.response?.data?.detail || 'Erro ao salvar produto', 'danger');
        }
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setFormData({
            nome: product.nome,
            codigo: product.codigo,
            tamanho: product.tamanho || '',
            cor: product.cor || '',
            categoria: product.categoria || '',
            preco: product.preco,
            quantidade_estoque: product.quantidade_estoque,
            estoque_minimo: product.estoque_minimo,
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;

        try {
            await productsAPI.delete(id);
            showMessage('Produto excluído com sucesso!');
            loadProducts();
        } catch (error) {
            const errorMessage = error.response?.data?.detail || 'Erro ao excluir produto';
            showMessage(errorMessage, 'danger');
        }
    };

    const resetForm = () => {
        setFormData({
            nome: '',
            codigo: '',
            tamanho: '',
            cor: '',
            categoria: '',
            preco: '',
            quantidade_estoque: 0,
            estoque_minimo: 5,
        });
        setEditingProduct(null);
        setShowForm(false);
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
        <div className="products-page fade-in">
            <div className="page-header flex justify-between items-center">
                <div>
                    <h1>Produtos</h1>
                    <p className="text-muted">Gerenciar produtos do estoque</p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => setShowForm(!showForm)}
                >
                    {showForm ? '✕ Cancelar' : '+ Novo Produto'}
                </button>
            </div>

            {message && (
                <div className={`alert alert-${message.type}`}>
                    {message.text}
                </div>
            )}

            {showForm && (
                <div className="card mb-xl">
                    <div className="card-header">
                        <h3 className="card-title">
                            {editingProduct ? 'Editar Produto' : 'Novo Produto'}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-2">
                            <div className="form-group">
                                <label className="form-label">Nome *</label>
                                <input
                                    type="text"
                                    name="nome"
                                    className="form-input"
                                    value={formData.nome}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Código *</label>
                                <input
                                    type="text"
                                    name="codigo"
                                    className="form-input"
                                    value={formData.codigo}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Tamanho</label>
                                <input
                                    type="text"
                                    name="tamanho"
                                    className="form-input"
                                    value={formData.tamanho}
                                    onChange={handleInputChange}
                                    placeholder="P, M, G, GG, etc."
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Cor</label>
                                <input
                                    type="text"
                                    name="cor"
                                    className="form-input"
                                    value={formData.cor}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Categoria</label>
                                <input
                                    type="text"
                                    name="categoria"
                                    className="form-input"
                                    value={formData.categoria}
                                    onChange={handleInputChange}
                                    placeholder="Camiseta, Calça, etc."
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Preço (R$) *</label>
                                <input
                                    type="number"
                                    name="preco"
                                    className="form-input"
                                    value={formData.preco}
                                    onChange={handleInputChange}
                                    step="0.01"
                                    min="0"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Quantidade em Estoque</label>
                                <input
                                    type="number"
                                    name="quantidade_estoque"
                                    className="form-input"
                                    value={formData.quantidade_estoque}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Estoque Mínimo</label>
                                <input
                                    type="number"
                                    name="estoque_minimo"
                                    className="form-input"
                                    value={formData.estoque_minimo}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </div>
                        </div>
                        <div className="flex gap-md mt-lg">
                            <button type="submit" className="btn btn-success">
                                {editingProduct ? 'Atualizar' : 'Criar'} Produto
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                            >
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Lista de Produtos ({products.length})</h3>
                </div>
                {products.length > 0 ? (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Nome</th>
                                    <th>Tamanho</th>
                                    <th>Cor</th>
                                    <th>Categoria</th>
                                    <th>Preço</th>
                                    <th>Estoque</th>
                                    <th>Status</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product.id}>
                                        <td>{product.codigo}</td>
                                        <td>{product.nome}</td>
                                        <td>{product.tamanho || '-'}</td>
                                        <td>{product.cor || '-'}</td>
                                        <td>{product.categoria || '-'}</td>
                                        <td>{formatCurrency(product.preco)}</td>
                                        <td>{product.quantidade_estoque}</td>
                                        <td>
                                            {product.quantidade_estoque <= product.estoque_minimo ? (
                                                <span className="badge badge-warning">Baixo</span>
                                            ) : (
                                                <span className="badge badge-success">OK</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="flex gap-sm">
                                                <button
                                                    className="btn btn-sm btn-primary"
                                                    onClick={() => handleEdit(product)}
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => handleDelete(product.id)}
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty-state">
                        <p className="text-muted">Nenhum produto cadastrado ainda.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Products;
