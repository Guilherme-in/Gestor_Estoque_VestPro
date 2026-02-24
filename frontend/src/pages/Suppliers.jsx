import { useState, useEffect } from 'react';
import { suppliersAPI } from '../services/api';

function Suppliers() {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState(null);
    const [formData, setFormData] = useState({
        nome: '',
        cnpj: '',
        telefone: '',
        email: '',
        endereco: '',
    });
    const [message, setMessage] = useState(null);

    useEffect(() => {
        loadSuppliers();
    }, []);

    const loadSuppliers = async () => {
        try {
            setLoading(true);
            const response = await suppliersAPI.getAll();
            setSuppliers(response.data);
        } catch (error) {
            showMessage('Erro ao carregar fornecedores', 'danger');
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
            if (editingSupplier) {
                await suppliersAPI.update(editingSupplier.id, formData);
                showMessage('Fornecedor atualizado com sucesso!');
            } else {
                await suppliersAPI.create(formData);
                showMessage('Fornecedor criado com sucesso!');
            }
            resetForm();
            loadSuppliers();
        } catch (error) {
            showMessage(error.response?.data?.detail || 'Erro ao salvar fornecedor', 'danger');
        }
    };

    const handleEdit = (supplier) => {
        setEditingSupplier(supplier);
        setFormData({
            nome: supplier.nome,
            cnpj: supplier.cnpj,
            telefone: supplier.telefone || '',
            email: supplier.email || '',
            endereco: supplier.endereco || '',
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Tem certeza que deseja excluir este fornecedor?')) return;
        try {
            await suppliersAPI.delete(id);
            showMessage('Fornecedor excluído com sucesso!');
            loadSuppliers();
        } catch (error) {
            showMessage('Erro ao excluir fornecedor', 'danger');
        }
    };

    const resetForm = () => {
        setFormData({ nome: '', cnpj: '', telefone: '', email: '', endereco: '' });
        setEditingSupplier(null);
        setShowForm(false);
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
                    <h1>Fornecedores</h1>
                    <p className="text-muted">Gerenciar fornecedores</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Cancelar' : '+ Novo Fornecedor'}
                </button>
            </div>

            {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {showForm && (
                <div className="card mb-xl">
                    <div className="card-header">
                        <h3 className="card-title">
                            {editingSupplier ? 'Editar Fornecedor' : 'Novo Fornecedor'}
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
                                <label className="form-label">CNPJ *</label>
                                <input
                                    type="text"
                                    name="cnpj"
                                    className="form-input"
                                    value={formData.cnpj}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="00.000.000/0000-00"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Telefone</label>
                                <input
                                    type="text"
                                    name="telefone"
                                    className="form-input"
                                    value={formData.telefone}
                                    onChange={handleInputChange}
                                    placeholder="(00) 00000-0000"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                                <label className="form-label">Endereço</label>
                                <textarea
                                    name="endereco"
                                    className="form-textarea"
                                    value={formData.endereco}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>
                        <div className="flex gap-md mt-lg">
                            <button type="submit" className="btn btn-success">
                                {editingSupplier ? 'Atualizar' : 'Criar'} Fornecedor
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
                    <h3 className="card-title">Lista de Fornecedores ({suppliers.length})</h3>
                </div>
                {suppliers.length > 0 ? (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Nome</th>
                                    <th>CNPJ</th>
                                    <th>Telefone</th>
                                    <th>Email</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suppliers.map((supplier) => (
                                    <tr key={supplier.id}>
                                        <td>{supplier.nome}</td>
                                        <td>{supplier.cnpj}</td>
                                        <td>{supplier.telefone || '-'}</td>
                                        <td>{supplier.email || '-'}</td>
                                        <td>
                                            <div className="flex gap-sm">
                                                <button
                                                    className="btn btn-sm btn-primary"
                                                    onClick={() => handleEdit(supplier)}
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => handleDelete(supplier.id)}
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
                        <p className="text-muted">Nenhum fornecedor cadastrado ainda.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Suppliers;
