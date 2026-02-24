import { useState, useEffect } from 'react';
import { customersAPI } from '../services/api';

function Customers() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [formData, setFormData] = useState({
        nome: '',
        cpf: '',
        telefone: '',
        email: '',
        endereco: '',
    });
    const [message, setMessage] = useState(null);

    useEffect(() => {
        loadCustomers();
    }, []);

    const loadCustomers = async () => {
        try {
            setLoading(true);
            const response = await customersAPI.getAll();
            setCustomers(response.data);
        } catch (error) {
            showMessage('Erro ao carregar clientes', 'danger');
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
            if (editingCustomer) {
                await customersAPI.update(editingCustomer.id, formData);
                showMessage('Cliente atualizado com sucesso!');
            } else {
                await customersAPI.create(formData);
                showMessage('Cliente criado com sucesso!');
            }
            resetForm();
            loadCustomers();
        } catch (error) {
            showMessage(error.response?.data?.detail || 'Erro ao salvar cliente', 'danger');
        }
    };

    const handleEdit = (customer) => {
        setEditingCustomer(customer);
        setFormData({
            nome: customer.nome,
            cpf: customer.cpf || '',
            telefone: customer.telefone || '',
            email: customer.email || '',
            endereco: customer.endereco || '',
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Tem certeza que deseja excluir este cliente?')) return;
        try {
            await customersAPI.delete(id);
            showMessage('Cliente excluído com sucesso!');
            loadCustomers();
        } catch (error) {
            showMessage('Erro ao excluir cliente', 'danger');
        }
    };

    const resetForm = () => {
        setFormData({ nome: '', cpf: '', telefone: '', email: '', endereco: '' });
        setEditingCustomer(null);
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
                    <h1>Clientes</h1>
                    <p className="text-muted">Gerenciar clientes</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Cancelar' : '+ Novo Cliente'}
                </button>
            </div>

            {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {showForm && (
                <div className="card mb-xl">
                    <div className="card-header">
                        <h3 className="card-title">
                            {editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}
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
                                <label className="form-label">CPF</label>
                                <input
                                    type="text"
                                    name="cpf"
                                    className="form-input"
                                    value={formData.cpf}
                                    onChange={handleInputChange}
                                    placeholder="000.000.000-00"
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
                                {editingCustomer ? 'Atualizar' : 'Criar'} Cliente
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
                    <h3 className="card-title">Lista de Clientes ({customers.length})</h3>
                </div>
                {customers.length > 0 ? (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Nome</th>
                                    <th>CPF</th>
                                    <th>Telefone</th>
                                    <th>Email</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>{customer.nome}</td>
                                        <td>{customer.cpf || '-'}</td>
                                        <td>{customer.telefone || '-'}</td>
                                        <td>{customer.email || '-'}</td>
                                        <td>
                                            <div className="flex gap-sm">
                                                <button
                                                    className="btn btn-sm btn-primary"
                                                    onClick={() => handleEdit(customer)}
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => handleDelete(customer.id)}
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
                        <p className="text-muted">Nenhum cliente cadastrado ainda.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Customers;
