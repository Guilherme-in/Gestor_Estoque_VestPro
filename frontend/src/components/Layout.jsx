import { Link, useLocation } from 'react-router-dom';
import './Layout.css';

function Layout({ children }) {
    const location = useLocation();

    const navItems = [
        { path: '/', label: 'Dashboard', icon: '📊' },
        { path: '/products', label: 'Produtos', icon: '👕' },
        { path: '/suppliers', label: 'Fornecedores', icon: '🏭' },
        { path: '/customers', label: 'Clientes', icon: '👥' },
        { path: '/sales', label: 'Vendas', icon: '💳' },
        { path: '/movements', label: 'Movimentação', icon: '📦' },
        { path: '/reports', label: 'Relatórios', icon: '📈' },
    ];

    return (
        <div className="layout">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <h2 className="sidebar-title">
                        <span className="logo-icon">🏪</span>
                        VestPro
                    </h2>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            <span className="nav-label">{item.label}</span>
                        </Link>
                    ))}
                </nav>
            </aside>
            <main className="main-content">
                <div className="container">
                    {children}
                </div>
            </main>
        </div>
    );
}

export default Layout;
