import React, { useState, useEffect } from 'react';
import './LandingPage.css';

export default function LandingPage() {
  const [apiHealth, setApiHealth] = useState({
    status: 'checking',
    message: 'Checking API status...',
    timestamp: null
  });

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch('/api/health');
        if (response.ok) {
          const data = await response.json();
          setApiHealth({
            status: 'online',
            message: data.message || 'API connected successfully',
            timestamp: data.timestamp
          });
        } else {
          setApiHealth({
            status: 'offline',
            message: `API responded with status ${response.status}`,
            timestamp: null
          });
        }
      } catch (err) {
        setApiHealth({
          status: 'offline',
          message: 'Backend server currently unreachable',
          timestamp: null
        });
      }
    };

    checkHealth();
  }, []);

  return (
    <div className="landing-container">
      {/* Navigation Header */}
      <header className="navbar">
        <div className="nav-brand">
          <div className="brand-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" />
            </svg>
          </div>
          <span className="brand-name">Career<strong>Compass</strong></span>
        </div>
        <div className="nav-actions">
          <div className={`health-badge ${apiHealth.status}`}>
            <span className="status-dot"></span>
            <span className="status-label">Backend: {apiHealth.status.toUpperCase()}</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="hero-section">
        <div className="hero-badge">
          <span>✨ Intelligent Career Discovery, Navigation & Development</span>
        </div>
        <h1 className="hero-title">
          Chart Your Ideal Tech Career Path with <span className="gradient-text">Precision</span>
        </h1>
        <p className="hero-subtitle">
          Discover career paths matching your unique skills, interests, and aspirations. 
          Follow step-by-step personalized roadmaps and track your progress to career readiness.
        </p>

        {/* Feature Cards Grid */}
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon discovery">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </div>
            <h3>1. Career Discovery</h3>
            <p>
              Assess your skills and interests to calculate intelligent compatibility scores across top tech domains.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon navigation">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
              </svg>
            </div>
            <h3>2. Career Navigation</h3>
            <p>
              Explore structured, step-by-step skill milestones and curated learning materials for your chosen goal.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon development">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h3>3. Progress Tracking</h3>
            <p>
              Update your skill mastery status in real-time and visualize your career readiness score on dynamic dashboards.
            </p>
          </div>
        </div>

        {/* System Architecture Foundation Card */}
        <div className="system-status-card">
          <div className="system-status-header">
            <h4>System Foundation Status</h4>
            <span className="version-tag">v1.0.0-init</span>
          </div>
          <div className="system-specs">
            <div className="spec-item">
              <span className="spec-name">Frontend Architecture</span>
              <span className="spec-val">React + Vite (JavaScript)</span>
            </div>
            <div className="spec-item">
              <span className="spec-name">REST API Backend</span>
              <span className="spec-val">Express.js (Node.js)</span>
            </div>
            <div className="spec-item">
              <span className="spec-name">Relational Database</span>
              <span className="spec-val">MySQL (Schema Ready)</span>
            </div>
            <div className="spec-item">
              <span className="spec-name">API Health Check</span>
              <span className={`spec-val status-${apiHealth.status}`}>{apiHealth.message}</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 CareerCompass Platform. Built for University Web Application Demonstration.</p>
      </footer>
    </div>
  );
}
