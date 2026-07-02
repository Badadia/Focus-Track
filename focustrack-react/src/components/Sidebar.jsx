import React from 'react';
import { LayoutDashboard, Timer, BookOpen, History, BrainCircuit } from 'lucide-react';

export default function Sidebar({ currentView, setCurrentView, hardwareConnected }) {
    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'focus', label: 'Modo Foco', icon: Timer },
        { id: 'subjects', label: 'Disciplinas', icon: BookOpen },
        { id: 'history', label: 'Histórico', icon: History },
    ];

    return (
        <nav className="sidebar">
            <div className="logo">
                <BrainCircuit size={28} />
                <span>FocusTrack</span>
            </div>
            
            <ul className="nav-links">
                {navItems.map(item => (
                    <li 
                        key={item.id}
                        className={currentView === item.id ? 'active' : ''}
                        onClick={() => setCurrentView(item.id)}
                    >
                        <item.icon size={20} />
                        <span>{item.label}</span>
                    </li>
                ))}
            </ul>

            <div className="user-profile">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User Avatar" />
                <div className="user-info">
                    <span className="user-name">João Estudante</span>
                    <span className="user-status">
                        <span className={`status-dot ${hardwareConnected ? 'online' : ''}`}></span>
                        {hardwareConnected ? 'Hardware ON' : 'Desconectado'}
                    </span>
                </div>
            </div>
        </nav>
    );
}
