import React, { useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';

export default function Subjects() {
    const [subjects, setSubjects] = useState([
        { id: 1, name: 'Cálculo 2', goalHours: 6, completedHours: 4.5, color: 'purple' },
        { id: 2, name: 'Sistemas Embarcados', goalHours: 8, completedHours: 6, color: 'blue' },
        { id: 3, name: 'Física 3', goalHours: 5, completedHours: 2, color: 'green' }
    ]);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSubject, setEditingSubject] = useState(null);
    const [formData, setFormData] = useState({ name: '', goalHours: '', color: 'purple' });

    const openModal = (subject = null) => {
        if (subject) {
            setEditingSubject(subject);
            setFormData({ name: subject.name, goalHours: subject.goalHours, color: subject.color });
        } else {
            setEditingSubject(null);
            setFormData({ name: '', goalHours: '', color: 'purple' });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => setIsModalOpen(false);

    const handleSave = () => {
        if (!formData.name || !formData.goalHours) return alert("Preencha todos os campos.");
        
        if (editingSubject) {
            setSubjects(subjects.map(s => 
                s.id === editingSubject.id 
                ? { ...s, name: formData.name, goalHours: Number(formData.goalHours), color: formData.color }
                : s
            ));
        } else {
            setSubjects([...subjects, {
                id: Date.now(),
                name: formData.name,
                goalHours: Number(formData.goalHours),
                completedHours: 0,
                color: formData.color
            }]);
        }
        closeModal();
    };

    const handleDelete = (id) => {
        if (window.confirm("Deseja realmente excluir esta disciplina?")) {
            setSubjects(subjects.filter(s => s.id !== id));
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="crud-header">
                <div>
                    <h1>Disciplinas & Metas</h1>
                    <p>Gerencie o que você precisa estudar.</p>
                </div>
                <button className="btn-primary" onClick={() => openModal()}>
                    <Plus size={18} /> Nova Disciplina
                </button>
            </div>
            
            <div className="glass-card">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Disciplina</th>
                            <th>Meta Semanal</th>
                            <th>Concluído</th>
                            <th>Progresso</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        {subjects.map(s => {
                            const progress = Math.min(100, Math.round((s.completedHours / s.goalHours) * 100));
                            return (
                                <tr key={s.id}>
                                    <td><span className={`badge badge-${s.color}`}>{s.name}</span></td>
                                    <td>{s.goalHours}h</td>
                                    <td>{s.completedHours}h</td>
                                    <td>
                                        <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden', marginTop: '5px' }}>
                                            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent-primary)' }}></div>
                                        </div>
                                        <small style={{ color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>{progress}%</small>
                                    </td>
                                    <td>
                                        <div className="action-btns">
                                            <button className="btn-icon edit" onClick={() => openModal(s)}><Edit2 size={16} /></button>
                                            <button className="btn-icon delete" onClick={() => handleDelete(s.id)}><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            <div className={`modal-overlay ${isModalOpen ? 'active' : ''}`}>
                <div className="glass-card modal-content">
                    <h2 style={{ marginBottom: '1.5rem' }}>{editingSubject ? 'Editar' : 'Nova'} Disciplina</h2>
                    <div className="form-group">
                        <label>Nome da Disciplina</label>
                        <input 
                            type="text" 
                            value={formData.name} 
                            onChange={e => setFormData({...formData, name: e.target.value})} 
                            placeholder="Ex: Sistemas Embarcados" 
                        />
                    </div>
                    <div className="form-group">
                        <label>Meta Semanal (Horas)</label>
                        <input 
                            type="number" 
                            value={formData.goalHours} 
                            onChange={e => setFormData({...formData, goalHours: e.target.value})} 
                            placeholder="Ex: 8" 
                        />
                    </div>
                    <div className="form-group">
                        <label>Cor</label>
                        <select 
                            value={formData.color} 
                            onChange={e => setFormData({...formData, color: e.target.value})}
                        >
                            <option value="purple">Roxo</option>
                            <option value="blue">Azul</option>
                            <option value="green">Verde</option>
                        </select>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                        <button className="btn-danger" style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)' }} onClick={closeModal}>Cancelar</button>
                        <button className="btn-primary" onClick={handleSave}>Salvar</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
