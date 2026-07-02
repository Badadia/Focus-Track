import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, HeartPulse, Activity } from 'lucide-react';

export default function FocusMode({ hardwareData }) {
    const [isActive, setIsActive] = useState(false);
    const [timeRemaining, setTimeRemaining] = useState(25 * 60);

    useEffect(() => {
        let interval = null;
        if (isActive && timeRemaining > 0) {
            interval = setInterval(() => {
                setTimeRemaining(time => time - 1);
            }, 1000);
        } else if (timeRemaining === 0) {
            setIsActive(false);
            alert("Pomodoro concluído! Hora de descansar.");
        }
        return () => clearInterval(interval);
    }, [isActive, timeRemaining]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const toggleTimer = () => setIsActive(!isActive);
    const resetTimer = () => {
        setIsActive(false);
        setTimeRemaining(25 * 60);
    };

    return (
        <div className="animate-zoom-in">
            <div className="page-header">
                <h1>Modo Foco</h1>
                <p>Concentre-se enquanto o hardware monitora sua biometria.</p>
            </div>
            
            <div className="focus-container">
                <div className="timer-circle">
                    <div className="time-display">{formatTime(timeRemaining)}</div>
                    <div className="timer-label">Pomodoro</div>
                </div>
                
                <div className="focus-controls">
                    <button 
                        className="btn-circle" 
                        onClick={toggleTimer}
                        style={{ 
                            background: isActive ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                            borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-glass)'
                        }}
                    >
                        {isActive ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                    </button>
                    <button className="btn-circle" onClick={resetTimer}>
                        <Square fill="currentColor" />
                    </button>
                </div>

                <div className="live-sensors">
                    <div className="live-sensor-badge">
                        <HeartPulse color="var(--status-danger)" />
                        <span>{hardwareData.heartRate} bpm</span>
                    </div>
                    <div className="live-sensor-badge" style={{ 
                        borderColor: hardwareData.posture === 'Ruim' ? 'var(--status-danger)' : 'var(--border-glass)' 
                    }}>
                        <Activity color="var(--status-success)" />
                        <span>Postura: {hardwareData.posture}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
