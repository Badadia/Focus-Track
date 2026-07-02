import React from 'react';

export default function History() {
    const historyData = [
        { id: 1, subject: 'Sistemas Embarcados', date: 'Hoje', duration: '120 min', focusScore: 85, color: 'blue' },
        { id: 2, subject: 'Cálculo 2', date: 'Ontem', duration: '90 min', focusScore: 92, color: 'purple' },
        { id: 3, subject: 'Física 3', date: '12 Jun', duration: '45 min', focusScore: 78, color: 'green' }
    ];

    return (
        <div className="animate-fade-in">
            <div className="crud-header">
                <div>
                    <h1>Histórico de Sessões</h1>
                    <p>Suas sessões de estudo passadas registradas pelo sistema.</p>
                </div>
            </div>
            <div className="glass-card">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Data</th>
                            <th>Disciplina</th>
                            <th>Duração</th>
                            <th>Score de Foco</th>
                        </tr>
                    </thead>
                    <tbody>
                        {historyData.map(h => (
                            <tr key={h.id}>
                                <td>{h.date}</td>
                                <td><span className={`badge badge-${h.color}`}>{h.subject}</span></td>
                                <td>{h.duration}</td>
                                <td>{h.focusScore}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
