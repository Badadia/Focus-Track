import React from 'react';
import { 
    Clock, Target, HeartPulse, Activity,
    TrendingUp, Heart, Move3d
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard({ hardwareData }) {
    const chartData = [
        { name: 'Seg', hours: 2 },
        { name: 'Ter', hours: 3.5 },
        { name: 'Qua', hours: 4 },
        { name: 'Qui', hours: 3 },
        { name: 'Sex', hours: 5 },
        { name: 'Sáb', hours: 2.5 },
        { name: 'Dom', hours: 6 },
    ];

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1>Visão Geral</h1>
                <p>Acompanhe seu desempenho e as métricas do sistema embarcado.</p>
            </div>

            <div className="dashboard-grid">
                {/* Stats */}
                <div className="glass-card stat-card">
                    <div className="stat-header">
                        <span>Tempo de Foco (Hoje)</span>
                        <div className="stat-icon icon-purple"><Clock size={20} /></div>
                    </div>
                    <div className="stat-value">3h 45m</div>
                    <div className="stat-trend trend-up"><TrendingUp size={14} /> +12% que ontem</div>
                </div>
                
                <div className="glass-card stat-card">
                    <div className="stat-header">
                        <span>Qualidade do Foco</span>
                        <div className="stat-icon icon-blue"><Target size={20} /></div>
                    </div>
                    <div className="stat-value">88%</div>
                    <div className="stat-trend trend-up"><TrendingUp size={14} /> +5% que ontem</div>
                </div>

                <div className="glass-card stat-card">
                    <div className="stat-header">
                        <span>Média Cardíaca</span>
                        <div className="stat-icon icon-orange"><HeartPulse size={20} /></div>
                    </div>
                    <div className="stat-value">{hardwareData.heartRate} bpm</div>
                    <div className="stat-trend">Ritmo ideal detectado</div>
                </div>

                <div className="glass-card stat-card">
                    <div className="stat-header">
                        <span>Status da Postura</span>
                        <div className="stat-icon icon-green"><Activity size={20} /></div>
                    </div>
                    <div className="stat-value" style={{ 
                        color: hardwareData.posture === 'Ruim' ? 'var(--status-danger)' : 
                               hardwareData.posture === 'Alerta' ? 'var(--status-warning)' : 'inherit'
                    }}>
                        {hardwareData.posture}
                    </div>
                    <div className="stat-trend">Giroscópio ativo</div>
                </div>

                {/* Chart */}
                <div className="glass-card chart-card">
                    <h3 style={{ marginBottom: '1rem' }}>Desempenho Semanal</h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <LineChart data={chartData}>
                            <XAxis dataKey="name" stroke="#94A3B8" axisLine={false} tickLine={false} />
                            <YAxis stroke="#94A3B8" axisLine={false} tickLine={false} />
                            <Tooltip 
                                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}
                                itemStyle={{ color: 'var(--accent-primary)' }}
                            />
                            <Line type="monotone" dataKey="hours" stroke="#8B5CF6" strokeWidth={3} dot={{ r: 4, fill: '#8B5CF6' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Hardware Sensors */}
                <div className="glass-card hardware-card">
                    <h3 style={{ marginBottom: '1rem' }}>Sensores Embarcados</h3>
                    <div className="sensor-item">
                        <div className="sensor-info">
                            <Heart size={24} className="heart-beat" />
                            <div>
                                <div>Batimentos Cardíacos</div>
                                <small style={{ color: 'var(--text-secondary)' }}>Sensor Pulso</small>
                            </div>
                        </div>
                        <div className="sensor-value" style={{ color: 'var(--status-danger)' }}>Ativo</div>
                    </div>
                    <div className="sensor-item">
                        <div className="sensor-info">
                            <Move3d size={24} style={{ color: 'var(--text-secondary)' }} />
                            <div>
                                <div>Giroscópio / Acelerômetro</div>
                                <small style={{ color: 'var(--text-secondary)' }}>Sensor Postura</small>
                            </div>
                        </div>
                        <div className="sensor-value" style={{ color: 'var(--status-success)' }}>Ativo</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
