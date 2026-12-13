'use client';

import { useState, useEffect, useRef } from 'react';
import styles from './dashboard.module.css';

const configuredApi = process.env.NEXT_PUBLIC_API_URL || '';

const STAGES = ['manager', 'researcher', 'content_creator', 'critic', 'scheduler'];
const STAGE_LABELS = {
    manager: 'Manager',
    researcher: 'Researcher',
    content_creator: 'Content Creator',
    critic: 'Critic',
    scheduler: 'Scheduler',
};

export default function DashboardPage() {
    const [task, setTask] = useState('');
    const [runId, setRunId] = useState(null);
    const [pipelineData, setPipelineData] = useState(null);
    const [history, setHistory] = useState([]);
    const [posting, setPosting] = useState(false);
    const [apiBase, setApiBase] = useState(configuredApi);
    const [accessKey, setAccessKey] = useState('');
    const [connected, setConnected] = useState(!configuredApi);
    const [apiError, setApiError] = useState('');
    const pollRef = useRef(null);

    useEffect(() => {
        if (!configuredApi && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
            setApiBase('http://localhost:5000');
        }
    }, []);

    // Load history on mount
    useEffect(() => {
        if (apiBase && !configuredApi) fetchHistory();
    }, [apiBase]);

    // Poll pipeline status
    useEffect(() => {
        if (!runId || !apiBase) return;

        pollRef.current = setInterval(async () => {
            try {
                const data = await apiRequest(`status/${runId}`);
                setPipelineData(data);

                if (data.status !== 'running') {
                    clearInterval(pollRef.current);
                }
            } catch (e) {
                clearInterval(pollRef.current);
                setRunId(null);
                setPipelineData(null);
                setApiError(e.message);
            }
        }, 800);

        return () => clearInterval(pollRef.current);
    }, [runId, apiBase, accessKey]);

    async function apiRequest(path, options = {}) {
        const headers = { ...options.headers };
        if (accessKey) headers.Authorization = `Bearer ${accessKey.trim()}`;
        const res = await fetch(`${apiBase}/api/${path}`, { ...options, headers, cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Backend returned HTTP ${res.status}`);
        return data;
    }

    async function connect(event) {
        event.preventDefault();
        setApiError('');
        try {
            setHistory(await apiRequest('history'));
            setConnected(true);
        } catch (error) {
            setApiError(error.message);
        }
    }

    async function fetchHistory() {
        try {
            setHistory(await apiRequest('history'));
        } catch (e) {
            console.error('History fetch error:', e);
        }
    }

    async function handleGenerate() {
        if (!task.trim() || !apiBase || !connected || isRunning) return;

        setApiError('');
        try {
            const data = await apiRequest('generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task }),
            });
            setRunId(data.run_id);
            setPipelineData(null);
        } catch (error) {
            setApiError(error.message);
        }
    }

    async function handleApprove() {
        if (!runId || !apiBase) return;
        setPosting(true);
        try {
            setApiError('');
            const data = await apiRequest(`approve/${runId}`, { method: 'POST' });
            setPipelineData(prev => ({ ...prev, status: 'posted', posted_ids: data.posted_ids }));
            if (data.errors?.length) setApiError(data.errors.join(' '));
            fetchHistory();
        } catch (e) {
            setApiError(e.message);
        }
        setPosting(false);
    }

    async function handleReject() {
        if (!runId || !apiBase) return;
        try {
            setApiError('');
            await apiRequest(`reject/${runId}`, { method: 'POST' });
            setPipelineData(prev => ({ ...prev, status: 'rejected' }));
        } catch (error) {
            setApiError(error.message);
        }
    }

    async function handleRegenerate() {
        if (!runId || !apiBase) return;
        try {
            setApiError('');
            const data = await apiRequest(`regenerate/${runId}`, { method: 'POST' });
            setRunId(data.new_run_id);
            setPipelineData(null);
        } catch (error) {
            setApiError(error.message);
        }
    }

    const isRunning = Boolean(runId && !pipelineData) || pipelineData?.status === 'running';
    const isAwaiting = pipelineData?.status === 'awaiting_approval';
    const isPosted = pipelineData?.status === 'posted';
    const isError = pipelineData?.status === 'error';

    return (
        <div className={styles.wrapper}>
            {/* Background effects */}
            <div className={styles.bgGrid} />

            {/* Header */}
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <a href="/" className={styles.headerLogo}>
                        <div className={styles.logoMark}>U</div>
                        <span className={styles.logoLabel}>OMNIX</span>
                        <span className={styles.headerTag}>DASHBOARD</span>
                    </a>
                    <div className={styles.headerStatus}>
                        <span className={`${styles.statusDot} ${!apiBase || !connected ? styles.statusOffline : ''}`} />
                        {apiBase ? (connected ? 'System Online' : 'Dashboard Locked') : 'Preview Mode'}
                    </div>
                </div>
            </header>

            <main className={styles.main}>
                {/* Left Panel — Task Input */}
                <div className={styles.leftPanel}>
                    <div className={styles.panel}>
                        <h2 className={styles.panelTitle}>New Task</h2>
                        {!apiBase && <p className={styles.previewNotice}>The content dashboard is in preview mode. Generation requires a connected backend API.</p>}
                        {configuredApi && !connected && (
                            <form onSubmit={connect}>
                                <label htmlFor="dashboard-access-key">Dashboard access key</label>
                                <input
                                    id="dashboard-access-key"
                                    className={styles.textarea}
                                    type="password"
                                    value={accessKey}
                                    onChange={event => setAccessKey(event.target.value)}
                                    required
                                />
                                <button className={styles.generateBtn} type="submit">Unlock Dashboard</button>
                            </form>
                        )}
                        {apiError && <p role="alert" className={styles.previewNotice}>{apiError}</p>}
                        <textarea
                            className={styles.textarea}
                            value={task}
                            onChange={e => setTask(e.target.value)}
                            placeholder="Describe what content you need..."
                            rows={5}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate();
                            }}
                        />
                        <button
                            className={styles.generateBtn}
                            onClick={handleGenerate}
                            disabled={!apiBase || !connected || isRunning || !task.trim()}
                        >
                            {isRunning ? 'Pipeline Running...' : 'Generate Content'}
                        </button>

                        {/* Pipeline Visualization */}
                        {pipelineData && (
                            <div className={styles.pipeline}>
                                <h3 className={styles.pipelineTitle}>Pipeline Status</h3>
                                {STAGES.map(stage => {
                                    const status = pipelineData.stages?.[stage] || 'pending';
                                    return (
                                        <div key={stage} className={`${styles.stage} ${styles[`stage_${status}`]}`}>
                                            <div className={styles.stageIndicator}>
                                                {status === 'running' && <div className={styles.spinnerSmall} />}
                                                {status === 'done' && <span className={styles.checkMark}>&#10003;</span>}
                                                {status === 'error' && <span className={styles.errorMark}>&#10007;</span>}
                                                {status === 'pending' && <span className={styles.pendingMark}>&#8226;</span>}
                                            </div>
                                            <span className={styles.stageName}>{STAGE_LABELS[stage]}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel — Messages & History */}
                <div className={styles.rightPanel}>
                    {/* Message Preview */}
                    {isAwaiting && pipelineData.messages?.length > 0 && (
                        <div className={styles.panel}>
                            <h2 className={styles.panelTitle}>Generated Content</h2>
                            {pipelineData.messages.map((msg, i) => {
                                const clean = msg
                                    .replace(/---MESSAGE START---/g, '')
                                    .replace(/---MESSAGE END---/g, '')
                                    .trim();
                                return (
                                    <div key={i} className={styles.messageCard}>
                                        <div className={styles.messageHeader}>
                                            <span>Message {i + 1}</span>
                                            <span className={styles.charCount}>{clean.length} chars</span>
                                        </div>
                                        <pre className={styles.messageBody}>{clean}</pre>
                                    </div>
                                );
                            })}
                            <div className={styles.actions}>
                                <button className={styles.approveBtn} onClick={handleApprove} disabled={posting}>
                                    {posting ? 'Publishing...' : 'Approve & Post'}
                                </button>
                                <button className={styles.rejectBtn} onClick={handleReject}>Reject</button>
                                <button className={styles.regenBtn} onClick={handleRegenerate}>Regenerate</button>
                            </div>
                        </div>
                    )}

                    {/* Posted confirmation */}
                    {isPosted && (
                        <div className={styles.panel}>
                            <div className={styles.postedBanner}>
                                <span className={styles.checkLarge}>&#10003;</span>
                                <span>{pipelineData.posted_ids?.length ? 'Content published to Telegram' : 'No messages were published'}</span>
                            </div>
                        </div>
                    )}

                    {/* Error state */}
                    {isError && (
                        <div className={styles.panel}>
                            <div className={styles.errorBanner}>
                                <span>Pipeline Error: {pipelineData.error}</span>
                            </div>
                        </div>
                    )}

                    {/* Post History */}
                    <div className={styles.panel}>
                        <h2 className={styles.panelTitle}>Post History</h2>
                        {history.length === 0 ? (
                            <p className={styles.emptyText}>No posts yet. Generate your first content above.</p>
                        ) : (
                            history.map((entry, i) => (
                                <div key={i} className={styles.historyItem}>
                                    <div className={styles.historyMeta}>
                                        <span className={styles.historyTime}>{entry.posted_at}</span>
                                        <span className={styles.historyCount}>{entry.messages?.length || 0} messages</span>
                                    </div>
                                    <p className={styles.historyTask}>{entry.task}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
