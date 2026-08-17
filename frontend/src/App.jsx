import React, { useState, useEffect } from 'react';
import './App.css';

export default function App() {
  // State for core data
  const [careers, setCareers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState('checking');

  // Navigation tab:
  // For Logged In: 'dashboard' | 'discovery' | 'mycareer' | 'roadmap' | 'profile' | 'admin' | 'assessment'
  // For Logged Out: 'home' | 'login' | 'register' | 'discovery'
  const [activeTab, setActiveTab] = useState('dashboard');

  // User Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem('careercompass_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem('careercompass_token') || null;
  });

  // Auth Form State
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Student Profile State
  const [profile, setProfile] = useState({
    full_name: '',
    university: '',
    department: '',
    semester: '',
    cgpa: '',
    experience: '',
    bio: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSubmitting, setProfileSubmitting] = useState(false);

  // Assessment State
  const [assessmentSkills, setAssessmentSkills] = useState([]);
  const [assessmentInterests, setAssessmentInterests] = useState([]);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentSubmitting, setAssessmentSubmitting] = useState(false);

  // Career Recommendations State
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  // Target Career State
  const [targetCareer, setTargetCareer] = useState(null);
  const [targetCareerLoading, setTargetCareerLoading] = useState(false);
  const [selectingTarget, setSelectingTarget] = useState(false);

  // Career Details / Exploration State
  const [exploredCareer, setExploredCareer] = useState(null);
  const [exploreLoading, setExploreLoading] = useState(false);

  // Roadmap State
  const [roadmapData, setRoadmapData] = useState(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapCareerId, setRoadmapCareerId] = useState(null);
  const [updatingStepId, setUpdatingStepId] = useState(null);

  // Dashboard State
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Admin Career Management State
  const [newCareer, setNewCareer] = useState({
    title: '',
    category: 'Software Engineering',
    average_salary: '',
    outlook: '',
    description: ''
  });
  const [careerSubmitting, setCareerSubmitting] = useState(false);
  const [editingCareer, setEditingCareer] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Alert Banner State
  const [alertMsg, setAlertMsg] = useState(null);

  const showAlert = (text, type = 'success') => {
    setAlertMsg({ text, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  // 1. GET /api/careers
  const fetchCareers = async () => {
    try {
      const response = await fetch('/api/careers');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      setCareers(result.data || []);
    } catch (err) {
      console.error('Error fetching careers:', err);
    }
  };

  // 2. GET /api/skills
  const fetchSkills = async () => {
    try {
      const response = await fetch('/api/skills');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      setSkills(result.data || []);
    } catch (err) {
      console.error('Error fetching skills:', err);
    }
  };

  // 3. GET /api/profile
  const fetchProfile = async () => {
    if (!authToken) return;
    setProfileLoading(true);
    try {
      const response = await fetch('/api/profile', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          setProfile({
            full_name: result.data.full_name || '',
            university: result.data.university || '',
            department: result.data.department || '',
            semester: result.data.semester || '',
            cgpa: result.data.cgpa || '',
            experience: result.data.experience || '',
            bio: result.data.bio || ''
          });
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setProfileLoading(false);
    }
  };

  // 4. GET /api/assessment
  const fetchAssessment = async () => {
    if (!authToken) return;
    setAssessmentLoading(true);
    try {
      const response = await fetch('/api/assessment', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          setAssessmentSkills(result.data.skills || []);
          setAssessmentInterests(result.data.interests || []);
        }
      }
    } catch (err) {
      console.error('Error fetching assessment:', err);
    } finally {
      setAssessmentLoading(false);
    }
  };

  // 5. GET /api/career-recommendations
  const fetchRecommendations = async () => {
    if (!authToken) return;
    setRecommendationsLoading(true);
    try {
      const response = await fetch('/api/career-recommendations', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        const result = await response.json();
        setRecommendations(result.data || []);
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  // 6. GET /api/target-career
  const fetchTargetCareer = async () => {
    if (!authToken) return;
    setTargetCareerLoading(true);
    try {
      const response = await fetch('/api/target-career', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        const result = await response.json();
        setTargetCareer(result.data || null);
        if (result.data && !roadmapCareerId) {
          setRoadmapCareerId(result.data.career_id);
        }
      }
    } catch (err) {
      console.error('Error fetching target career:', err);
    } finally {
      setTargetCareerLoading(false);
    }
  };

  // 7. GET /api/dashboard
  const fetchDashboard = async () => {
    if (!authToken) return;
    setDashboardLoading(true);
    try {
      const response = await fetch('/api/dashboard', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.status === 'success') {
          setDashboardData(result.data);
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setDashboardLoading(false);
    }
  };

  // 8. GET /api/careers/:id
  const loadCareerDetails = async (careerId) => {
    setExploreLoading(true);
    setActiveTab('mycareer');
    try {
      const headers = authToken ? { 'Authorization': `Bearer ${authToken}` } : {};
      const response = await fetch(`/api/careers/${careerId}`, { headers });
      if (response.ok) {
        const result = await response.json();
        setExploredCareer(result.data);
      } else {
        showAlert('Could not load career details.', 'error');
      }
    } catch (err) {
      console.error('Error loading career:', err);
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setExploreLoading(false);
    }
  };

  // 9. GET /api/roadmap
  const fetchRoadmap = async (specificCareerId = null) => {
    setRoadmapLoading(true);
    try {
      let url = '/api/roadmap';
      const headers = {};
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      if (specificCareerId) url = `/api/roadmap/${specificCareerId}`;

      const response = await fetch(url, { headers });
      const result = await response.json();

      if (response.ok && result.status === 'success') {
        setRoadmapData(result.data);
        if (result.data && result.data.career) {
          setRoadmapCareerId(result.data.career.id);
        }
      } else {
        setRoadmapData(null);
      }
    } catch (err) {
      console.error('Error fetching roadmap:', err);
      setRoadmapData(null);
    } finally {
      setRoadmapLoading(false);
    }
  };

  // 10. PUT /api/progress/:stepId
  const handleUpdateStepStatus = async (stepId, newStatus) => {
    if (!authToken) {
      showAlert('Please log in to save your learning progress.', 'error');
      setActiveTab('login');
      return;
    }

    setUpdatingStepId(stepId);
    try {
      const response = await fetch(`/api/progress/${stepId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      const result = await response.json();

      if (response.ok && result.status === 'success') {
        showAlert(`Progress updated: ${newStatus}`, 'success');

        // Optimistically update local roadmap
        setRoadmapData((prev) => {
          if (!prev || !prev.steps) return prev;
          const updatedSteps = prev.steps.map((s) =>
            s.id === stepId ? { ...s, status: newStatus } : s
          );
          let completed = 0, inProg = 0, notStart = 0;
          updatedSteps.forEach((s) => {
            if (s.status === 'Completed') completed++;
            else if (s.status === 'In Progress') inProg++;
            else notStart++;
          });
          const pct = updatedSteps.length > 0 ? Math.round((completed / updatedSteps.length) * 100) : 0;
          return {
            ...prev,
            completed_count: completed,
            in_progress_count: inProg,
            not_started_count: notStart,
            completion_percentage: pct,
            steps: updatedSteps
          };
        });

        // Sync Dashboard in real-time
        await fetchDashboard();
      } else {
        showAlert(result.message || 'Failed to update progress.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setUpdatingStepId(null);
    }
  };

  // 11. PUT /api/target-career
  const handleSelectTargetCareer = async (careerId) => {
    if (!authToken) {
      showAlert('Please log in to choose your target career.', 'error');
      setActiveTab('login');
      return;
    }

    setSelectingTarget(true);
    try {
      const response = await fetch('/api/target-career', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ career_id: careerId })
      });

      const result = await response.json();

      if (response.ok && result.status === 'success') {
        showAlert(`Target career set to "${result.data.title}"!`, 'success');
        await fetchTargetCareer();
        await fetchRecommendations();
        await fetchDashboard();
        if (exploredCareer && exploredCareer.id === careerId) {
          setExploredCareer((prev) => ({ ...prev, is_target_career: true }));
        }
        await fetchRoadmap(careerId);
      } else {
        showAlert(result.message || 'Failed to set target career.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setSelectingTarget(false);
    }
  };

  // Initial Data Load
  const initApp = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health');
      if (res.ok) setApiStatus('online');
      else setApiStatus('offline');
    } catch {
      setApiStatus('offline');
    }
    await Promise.all([fetchCareers(), fetchSkills()]);
    setLoading(false);
  };

  useEffect(() => {
    initApp();
  }, []);

  useEffect(() => {
    if (authToken) {
      setProfile({ full_name: '', university: '', department: '', semester: '', cgpa: '', experience: '', bio: '' });
      setAssessmentSkills([]);
      setAssessmentInterests([]);
      setRecommendations([]);
      setTargetCareer(null);
      setExploredCareer(null);
      setRoadmapData(null);
      setDashboardData(null);
      setRoadmapCareerId(null);

      fetchProfile();
      fetchAssessment();
      fetchRecommendations();
      fetchTargetCareer();
      fetchDashboard();
      if (activeTab === 'home' || activeTab === 'login' || activeTab === 'register') {
        setActiveTab('dashboard');
      }
    } else {
      setProfile({ full_name: '', university: '', department: '', semester: '', cgpa: '', experience: '', bio: '' });
      setAssessmentSkills([]);
      setAssessmentInterests([]);
      setRecommendations([]);
      setTargetCareer(null);
      setExploredCareer(null);
      setRoadmapData(null);
      setDashboardData(null);
      setRoadmapCareerId(null);
      if (activeTab === 'dashboard' || activeTab === 'profile' || activeTab === 'mycareer' || activeTab === 'assessment') {
        setActiveTab('home');
      }
    }
  }, [authToken]);

  useEffect(() => {
    if (activeTab === 'dashboard' && authToken) {
      fetchDashboard();
    } else if (activeTab === 'discovery' && authToken) {
      fetchRecommendations();
    } else if (activeTab === 'mycareer') {
      if (targetCareer && !exploredCareer) {
        loadCareerDetails(targetCareer.career_id);
      } else if (!targetCareer && !exploredCareer && careers.length > 0) {
        loadCareerDetails(careers[0].id);
      }
    } else if (activeTab === 'roadmap') {
      if (roadmapCareerId) fetchRoadmap(roadmapCareerId);
      else if (targetCareer) fetchRoadmap(targetCareer.career_id);
      else fetchRoadmap(1);
    }
  }, [activeTab]);

  // Handle Assessment Slider Changes
  const handleSkillRatingChange = (id, rating) => {
    setAssessmentSkills((prev) =>
      prev.map((s) => (s.id === id ? { ...s, rating: Number(rating) } : s))
    );
  };

  const handleInterestRatingChange = (id, rating) => {
    setAssessmentInterests((prev) =>
      prev.map((i) => (i.id === id ? { ...i, rating: Number(rating) } : i))
    );
  };

  // 12. Save Assessment
  const handleSaveAssessment = async (e) => {
    e.preventDefault();
    if (!authToken) {
      showAlert('Please log in to save assessment.', 'error');
      return;
    }

    setAssessmentSubmitting(true);
    try {
      const skillsPayload = assessmentSkills.map((s) => ({
        skill_id: s.id,
        rating: s.rating !== null && s.rating !== undefined ? Number(s.rating) : 5
      }));
      const interestsPayload = assessmentInterests.map((i) => ({
        interest_id: i.id,
        rating: i.rating !== null && i.rating !== undefined ? Number(i.rating) : 5
      }));

      const [res1, res2] = await Promise.all([
        fetch('/api/assessment/skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
          body: JSON.stringify({ ratings: skillsPayload })
        }),
        fetch('/api/assessment/interests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
          body: JSON.stringify({ ratings: interestsPayload })
        })
      ]);

      if (res1.ok && res2.ok) {
        showAlert('Ratings saved! Career matches updated.', 'success');
        await fetchAssessment();
        await fetchRecommendations();
        await fetchDashboard();
        setActiveTab('discovery');
      } else {
        showAlert('Could not save assessment.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setAssessmentSubmitting(false);
    }
  };

  // 13. Auth: Register
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!authForm.name.trim() || !authForm.email.trim() || !authForm.password) {
      showAlert('Please enter name, email and password.', 'error');
      return;
    }

    setAuthSubmitting(true);
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert(`Welcome ${data.user.name}! Registered successfully.`, 'success');
        setProfile({ full_name: '', university: '', department: '', semester: '', cgpa: '', experience: '', bio: '' });
        setAssessmentSkills([]);
        setAssessmentInterests([]);
        setRecommendations([]);
        setTargetCareer(null);
        setExploredCareer(null);
        setRoadmapData(null);
        setDashboardData(null);
        setRoadmapCareerId(null);
        setCurrentUser(data.user);
        setAuthToken(data.token);
        localStorage.setItem('careercompass_user', JSON.stringify(data.user));
        localStorage.setItem('careercompass_token', data.token);
        setAuthForm({ name: '', email: '', password: '' });
        setActiveTab('dashboard');
      } else {
        showAlert(data.message || 'Registration failed.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // 14. Auth: Login
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!authForm.email.trim() || !authForm.password) {
      showAlert('Please enter email and password.', 'error');
      return;
    }

    setAuthSubmitting(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authForm.email,
          password: authForm.password
        })
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert(`Welcome back, ${data.user.name}!`, 'success');
        setProfile({ full_name: '', university: '', department: '', semester: '', cgpa: '', experience: '', bio: '' });
        setAssessmentSkills([]);
        setAssessmentInterests([]);
        setRecommendations([]);
        setTargetCareer(null);
        setExploredCareer(null);
        setRoadmapData(null);
        setDashboardData(null);
        setRoadmapCareerId(null);
        setCurrentUser(data.user);
        setAuthToken(data.token);
        localStorage.setItem('careercompass_user', JSON.stringify(data.user));
        localStorage.setItem('careercompass_token', data.token);
        setAuthForm({ name: '', email: '', password: '' });
        setActiveTab('dashboard');
      } else {
        showAlert(data.message || 'Invalid email or password.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // 15. Auth: Logout
  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem('careercompass_user');
    localStorage.removeItem('careercompass_token');
    setProfile({ full_name: '', university: '', department: '', semester: '', cgpa: '', experience: '', bio: '' });
    setAssessmentSkills([]);
    setAssessmentInterests([]);
    setRecommendations([]);
    setTargetCareer(null);
    setExploredCareer(null);
    setRoadmapData(null);
    setDashboardData(null);
    setRoadmapCareerId(null);
    showAlert('Logged out successfully.', 'success');
    setActiveTab('home');
  };

  // 16. Profile: PUT /api/profile
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!authToken) return;

    setProfileSubmitting(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(profile)
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert('Profile updated successfully!', 'success');
        if (data.data) {
          setProfile({
            full_name: data.data.full_name || '',
            university: data.data.university || '',
            department: data.data.department || '',
            semester: data.data.semester || '',
            cgpa: data.data.cgpa || '',
            experience: data.data.experience || '',
            bio: data.data.bio || ''
          });
        }
      } else {
        showAlert(data.message || 'Failed to update profile.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setProfileSubmitting(false);
    }
  };

  // 17. Admin: POST /api/careers
  const handleCareerSubmit = async (e) => {
    e.preventDefault();
    if (!newCareer.title.trim() || !newCareer.description.trim()) {
      showAlert('Title and description are required.', 'error');
      return;
    }

    setCareerSubmitting(true);
    try {
      const response = await fetch('/api/careers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCareer)
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert(`Career "${data.data.title}" created successfully!`, 'success');
        setNewCareer({
          title: '',
          category: 'Software Engineering',
          average_salary: '',
          outlook: '',
          description: ''
        });
        await fetchCareers();
        if (authToken) await fetchRecommendations();
      } else {
        showAlert(data.message || 'Failed to create career.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setCareerSubmitting(false);
    }
  };

  // 18. Admin: PUT /api/careers/:id
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingCareer.title.trim() || !editingCareer.description.trim()) {
      showAlert('Title and description are required.', 'error');
      return;
    }

    setEditSubmitting(true);
    try {
      const response = await fetch(`/api/careers/${editingCareer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCareer)
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert(`Career "${editingCareer.title}" updated!`, 'success');
        setEditingCareer(null);
        await fetchCareers();
        if (authToken) {
          await fetchRecommendations();
          await fetchTargetCareer();
          await fetchDashboard();
        }
      } else {
        showAlert(data.message || 'Failed to update career.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    } finally {
      setEditSubmitting(false);
    }
  };

  // 19. Admin: DELETE /api/careers/:id
  const handleDeleteCareer = async (career) => {
    const confirmDelete = window.confirm(`Delete "${career.title}" from database?`);
    if (!confirmDelete) return;

    try {
      const response = await fetch(`/api/careers/${career.id}`, { method: 'DELETE' });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        showAlert(`Career "${career.title}" deleted.`, 'success');
        await fetchCareers();
        if (authToken) {
          await fetchRecommendations();
          await fetchTargetCareer();
          await fetchDashboard();
        }
      } else {
        showAlert(data.message || 'Failed to delete career.', 'error');
      }
    } catch (err) {
      showAlert(`Network error: ${err.message}`, 'error');
    }
  };

  return (
    <div className="cc-app">
      {/* Top Header & Navbar */}
      <header className="cc-navbar">
        <div className="cc-nav-inner">
          <div className="cc-brand" onClick={() => setActiveTab(currentUser ? 'dashboard' : 'home')}>
            <div className="cc-logo-icon">🧭</div>
            <div className="cc-logo-text">
              <span className="cc-brand-title">Career<strong>Compass</strong></span>
              <span className="cc-brand-sub">Career Discovery & Roadmap Platform</span>
            </div>
          </div>

          {/* Navigation Links according to User Login State */}
          <nav className="cc-nav-links">
            {currentUser ? (
              <>
                <button
                  className={`cc-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  Dashboard
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'discovery' || activeTab === 'assessment' ? 'active' : ''}`}
                  onClick={() => setActiveTab('discovery')}
                >
                  Discover Career
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'mycareer' ? 'active' : ''}`}
                  onClick={() => {
                    if (targetCareer) loadCareerDetails(targetCareer.career_id);
                    else setActiveTab('mycareer');
                  }}
                >
                  My Career
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'roadmap' ? 'active' : ''}`}
                  onClick={() => setActiveTab('roadmap')}
                >
                  Roadmap
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                  onClick={() => setActiveTab('profile')}
                >
                  Profile
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'admin' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin')}
                  title="Manage Careers (CRUD Demo)"
                >
                  Admin
                </button>
              </>
            ) : (
              <>
                <button
                  className={`cc-nav-item ${activeTab === 'home' ? 'active' : ''}`}
                  onClick={() => setActiveTab('home')}
                >
                  Home
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'discovery' ? 'active' : ''}`}
                  onClick={() => setActiveTab('discovery')}
                >
                  Explore Careers
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'login' ? 'active' : ''}`}
                  onClick={() => setActiveTab('login')}
                >
                  Login
                </button>
                <button
                  className={`cc-nav-item ${activeTab === 'register' ? 'active' : ''}`}
                  onClick={() => setActiveTab('register')}
                >
                  Register
                </button>
              </>
            )}
          </nav>

          {/* User Status in Navbar */}
          <div className="cc-nav-user">
            {currentUser ? (
              <div className="cc-user-pill">
                <span className="cc-avatar">{currentUser.name.charAt(0).toUpperCase()}</span>
                <span className="cc-username">{currentUser.name}</span>
                <button className="cc-btn-logout" onClick={handleLogout} title="Logout">
                  Logout
                </button>
              </div>
            ) : (
              <button className="cc-btn-primary cc-btn-sm" onClick={() => setActiveTab('login')}>
                Get Started
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Alert Notification Toast */}
      {alertMsg && (
        <div className={`cc-alert cc-alert-${alertMsg.type}`}>
          <span>{alertMsg.text}</span>
          <button className="cc-alert-close" onClick={() => setAlertMsg(null)}>×</button>
        </div>
      )}

      {/* Main Container */}
      <main className="cc-main">
        {/* ========================================================= */}
        {/* VIEW 0: HOME LANDING (Logged Out) */}
        {/* ========================================================= */}
        {activeTab === 'home' && (
          <div className="cc-page">
            <section className="cc-hero">
              <span className="cc-badge">🎓 University Web Application Demonstration</span>
              <h1 className="cc-hero-title">
                Find Your Ideal Career & Follow a Step-by-Step Learning Roadmap
              </h1>
              <p className="cc-hero-desc">
                CareerCompass helps students discover suitable tech careers based on transparent skill and interest ratings, then guides you with structured roadmaps and real-time progress tracking.
              </p>

              <div className="cc-hero-actions">
                <button className="cc-btn-primary" onClick={() => setActiveTab('register')}>
                  🚀 Create Student Account
                </button>
                <button className="cc-btn-outline" onClick={() => setActiveTab('discovery')}>
                  🔍 View All Careers ({careers.length})
                </button>
              </div>
            </section>

            <section className="cc-features-grid">
              <div className="cc-feature-card">
                <div className="cc-feat-icon">🎯</div>
                <h3>1. Skill Assessment</h3>
                <p>Rate your current proficiency and interests across 10 core computer science and software engineering domains.</p>
              </div>

              <div className="cc-feature-card">
                <div className="cc-feat-icon">🧭</div>
                <h3>2. Career Matching</h3>
                <p>Transparent weighted algorithms match your ratings with career requirements to rank suitable career directions.</p>
              </div>

              <div className="cc-feature-card">
                <div className="cc-feat-icon">🗺️</div>
                <h3>3. Guided Roadmap</h3>
                <p>Step-by-step 10-milestone curriculum from beginner logic to production deployment and interview readiness.</p>
              </div>

              <div className="cc-feature-card">
                <div className="cc-feat-icon">📊</div>
                <h3>4. Readiness Dashboard</h3>
                <p>Real-time calculation combining roadmap progress and skill compatibility to track your path to job readiness.</p>
              </div>
            </section>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 1: DASHBOARD */}
        {/* ========================================================= */}
        {activeTab === 'dashboard' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>CareerCompass Dashboard</h2>
                <p className="cc-subtitle">Track your career goals, compatibility score, and learning progress.</p>
              </div>
              <button className="cc-btn-outline cc-btn-sm" onClick={fetchDashboard}>
                🔄 Refresh Dashboard
              </button>
            </div>

            {dashboardLoading ? (
              <div className="cc-card cc-empty">Loading dashboard data...</div>
            ) : dashboardData && dashboardData.has_target_career ? (
              <>
                {/* 4 Clean Metric Cards */}
                <div className="cc-kpi-grid">
                  <div className="cc-card cc-kpi-card" onClick={() => loadCareerDetails(dashboardData.target_career.id)}>
                    <span className="cc-kpi-label">🎯 Target Career</span>
                    <h3 className="cc-kpi-value cc-text-primary">{dashboardData.target_career.title}</h3>
                    <span className="cc-kpi-sub">{dashboardData.target_career.category}</span>
                  </div>

                  <div className="cc-card cc-kpi-card" onClick={() => setActiveTab('discovery')}>
                    <span className="cc-kpi-label">🧭 Career Match</span>
                    <h3 className="cc-kpi-value">{dashboardData.career_match_percentage}%</h3>
                    <span className="cc-kpi-sub">
                      Skills: {dashboardData.skill_match_percentage}% • Interests: {dashboardData.interest_match_percentage}%
                    </span>
                  </div>

                  <div className="cc-card cc-kpi-card">
                    <span className="cc-kpi-label">🚀 Career Readiness</span>
                    <h3 className="cc-kpi-value cc-text-accent">{dashboardData.readiness_score}%</h3>
                    <div className="cc-progress-track cc-mt-xs">
                      <div className="cc-progress-bar cc-bar-accent" style={{ width: `${dashboardData.readiness_score}%` }}></div>
                    </div>
                  </div>

                  <div className="cc-card cc-kpi-card" onClick={() => setActiveTab('roadmap')}>
                    <span className="cc-kpi-label">🗺️ Roadmap Progress</span>
                    <h3 className="cc-kpi-value cc-text-success">{dashboardData.roadmap_progress_percentage}%</h3>
                    <span className="cc-kpi-sub">
                      {dashboardData.completed_steps_count} / {dashboardData.total_steps} Completed
                    </span>
                    <div className="cc-progress-track cc-mt-xs">
                      <div className="cc-progress-bar cc-bar-success" style={{ width: `${dashboardData.roadmap_progress_percentage}%` }}></div>
                    </div>
                  </div>
                </div>

                {/* Current Focus & Recommended Next Step */}
                {dashboardData.recommended_next_step && (
                  <div className="cc-card cc-spotlight-card">
                    <div className="cc-spotlight-header">
                      <div>
                        <span className="cc-badge cc-badge-primary">CURRENT LEARNING STEP</span>
                        <h3 className="cc-spotlight-title">
                          Step {dashboardData.recommended_next_step.step_order}: {dashboardData.recommended_next_step.title}
                        </h3>
                        <p className="cc-spotlight-desc">{dashboardData.recommended_next_step.description}</p>
                        {dashboardData.recommended_next_step.key_skills && (
                          <div className="cc-tags-row">
                            <span className="cc-tag-label">Topics:</span>
                            <span className="cc-tag-val">{dashboardData.recommended_next_step.key_skills}</span>
                          </div>
                        )}
                      </div>
                      <div className="cc-spotlight-actions">
                        <button
                          className="cc-btn-success"
                          onClick={() => handleUpdateStepStatus(dashboardData.recommended_next_step.id, 'Completed')}
                        >
                          ✓ Mark Completed
                        </button>
                        <button
                          className="cc-btn-outline"
                          onClick={() => setActiveTab('roadmap')}
                        >
                          View in Roadmap →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Summary Table of Milestones */}
                <div className="cc-summary-grid">
                  <div className="cc-card">
                    <div className="cc-card-head">
                      <h4>✅ Completed ({dashboardData.completed_skills.length})</h4>
                    </div>
                    {dashboardData.completed_skills.length > 0 ? (
                      <ul className="cc-simple-list">
                        {dashboardData.completed_skills.map((item) => (
                          <li key={item.id} className="cc-list-item">
                            <span>#{item.step_order} {item.title}</span>
                            <span className="cc-badge-sm cc-badge-success">Done</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="cc-muted-text">No steps completed yet.</p>
                    )}
                  </div>

                  <div className="cc-card">
                    <div className="cc-card-head">
                      <h4>⚡ In Progress ({dashboardData.current_focus_skills.length})</h4>
                    </div>
                    {dashboardData.current_focus_skills.length > 0 ? (
                      <ul className="cc-simple-list">
                        {dashboardData.current_focus_skills.map((item) => (
                          <li key={item.id} className="cc-list-item">
                            <span>#{item.step_order} {item.title}</span>
                            <button
                              className="cc-btn-link-sm"
                              onClick={() => handleUpdateStepStatus(item.id, 'Completed')}
                            >
                              Mark Done
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="cc-muted-text">No steps currently in progress.</p>
                    )}
                  </div>

                  <div className="cc-card">
                    <div className="cc-card-head">
                      <h4>⏳ Remaining ({dashboardData.remaining_skills.length})</h4>
                    </div>
                    {dashboardData.remaining_skills.length > 0 ? (
                      <ul className="cc-simple-list">
                        {dashboardData.remaining_skills.map((item) => (
                          <li key={item.id} className="cc-list-item">
                            <span>#{item.step_order} {item.title}</span>
                            <button
                              className="cc-btn-link-sm"
                              onClick={() => handleUpdateStepStatus(item.id, 'In Progress')}
                            >
                              Start
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="cc-muted-text">🎉 All roadmap steps completed!</p>
                    )}
                  </div>
                </div>

                {/* Calculation Formula Note */}
                <div className="cc-formula-box">
                  <strong>Career Readiness Formula:</strong> Career Readiness = (Roadmap Progress × 60%) + (Skill Match × 40%)
                </div>
              </>
            ) : (
              <div className="cc-card cc-empty">
                <h3>Select a Target Career</h3>
                <p>Choose a target career from Career Discovery to activate your roadmap and readiness dashboard.</p>
                <button className="cc-btn-primary" onClick={() => setActiveTab('discovery')}>
                  🧭 Go to Career Discovery
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: DISCOVER CAREER & ASSESSMENT */}
        {/* ========================================================= */}
        {activeTab === 'discovery' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>Discover Careers</h2>
                <p className="cc-subtitle">
                  Compare careers matched to your assessment ratings. The highest match is highlighted, but you may choose any path.
                </p>
              </div>
              <div className="cc-actions-row">
                <button
                  className="cc-btn-secondary cc-btn-sm"
                  onClick={() => setActiveTab('assessment')}
                >
                  ✏️ Edit Skill Ratings
                </button>
                {currentUser && (
                  <button className="cc-btn-outline cc-btn-sm" onClick={fetchRecommendations}>
                    🔄 Recalculate
                  </button>
                )}
              </div>
            </div>

            {currentUser && recommendations.length === 0 && (
              <div className="cc-card cc-spotlight-card">
                <div className="cc-spotlight-header">
                  <div>
                    <span className="cc-badge cc-badge-warn">⚠️ Assessment Required</span>
                    <h3 className="cc-spotlight-title">Personalized Career Matching</h3>
                    <p className="cc-spotlight-desc">
                      You have not completed your Skill &amp; Interest Assessment yet. Rate your technical skills and domain interests to calculate your personalized career compatibility scores.
                    </p>
                  </div>
                  <div className="cc-spotlight-actions">
                    <button className="cc-btn-primary cc-btn-block" onClick={() => setActiveTab('assessment')}>
                      🎯 Rate Skills &amp; Interests
                    </button>
                  </div>
                </div>
              </div>
            )}

            {recommendationsLoading ? (
              <div className="cc-card cc-empty">Calculating compatibility matches...</div>
            ) : (
              <div className="cc-cards-grid">
                {(currentUser && recommendations.length > 0 ? recommendations : careers).map((career, index) => {
                  const isTopMatch = index === 0 && currentUser && recommendations.length > 0;
                  const isTarget = targetCareer && Number(targetCareer.career_id) === Number(career.career_id || career.id);
                  const score = career.compatibility_score || null;

                  return (
                    <div
                      key={career.career_id || career.id}
                      className={`cc-card cc-career-card ${isTopMatch ? 'cc-card-topmatch' : ''} ${isTarget ? 'cc-card-target' : ''}`}
                    >
                      <div className="cc-card-head">
                        <span className="cc-category-badge">{career.category}</span>
                        {isTarget ? (
                          <span className="cc-badge cc-badge-target">⭐ Target Career</span>
                        ) : isTopMatch ? (
                          <span className="cc-badge cc-badge-top">⭐ Top Match</span>
                        ) : null}
                      </div>

                      <div className="cc-career-main-row">
                        <h3 className="cc-career-title">{career.title}</h3>
                        {score !== null && (
                          <div className="cc-score-pill">
                            <span className="cc-score-num">{score}%</span>
                            <span className="cc-score-txt">Match</span>
                          </div>
                        )}
                      </div>

                      <p className="cc-career-desc">{career.description}</p>

                      {career.average_salary && (
                        <div className="cc-meta-row">
                          <span>💰 {career.average_salary}</span>
                        </div>
                      )}

                      <div className="cc-career-actions">
                        <button
                          className="cc-btn-primary cc-btn-block"
                          onClick={() => loadCareerDetails(career.career_id || career.id)}
                        >
                          Explore Career
                        </button>
                        <button
                          className="cc-btn-outline cc-btn-block"
                          onClick={() => {
                            setRoadmapCareerId(career.career_id || career.id);
                            setActiveTab('roadmap');
                          }}
                        >
                          View Roadmap
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: SKILL & INTEREST ASSESSMENT */}
        {/* ========================================================= */}
        {activeTab === 'assessment' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>Skill & Interest Assessment</h2>
                <p className="cc-subtitle">
                  Rate each skill and interest from 1 (Basic) to 10 (Advanced/Passionate).
                </p>
              </div>
              <button
                className="cc-btn-outline cc-btn-sm"
                onClick={() => setActiveTab('discovery')}
              >
                ← Back to Discovery
              </button>
            </div>

            {currentUser ? (
              assessmentLoading ? (
                <div className="cc-card cc-empty">Loading assessment ratings...</div>
              ) : (
                <form onSubmit={handleSaveAssessment} className="cc-form-container">
                  <div className="cc-card">
                    <h3 className="cc-section-title">1. Technical Skills (1–10)</h3>
                    <div className="cc-ratings-grid">
                      {assessmentSkills.map((sk) => (
                        <div key={sk.id} className="cc-rating-item">
                          <div className="cc-rating-head">
                            <span className="cc-rating-name">{sk.name}</span>
                            <span className="cc-rating-val">{sk.rating || 5}/10</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={sk.rating || 5}
                            onChange={(e) => handleSkillRatingChange(sk.id, e.target.value)}
                            className="cc-slider"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="cc-card cc-mt-md">
                    <h3 className="cc-section-title">2. Domain Interests (1–10)</h3>
                    <div className="cc-ratings-grid">
                      {assessmentInterests.map((it) => (
                        <div key={it.id} className="cc-rating-item">
                          <div className="cc-rating-head">
                            <span className="cc-rating-name">{it.name}</span>
                            <span className="cc-rating-val">{it.rating || 5}/10</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={it.rating || 5}
                            onChange={(e) => handleInterestRatingChange(it.id, e.target.value)}
                            className="cc-slider cc-slider-accent"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="cc-form-actions cc-mt-md">
                    <button type="submit" className="cc-btn-primary" disabled={assessmentSubmitting}>
                      {assessmentSubmitting ? 'Saving...' : '💾 Save & Recalculate Matches'}
                    </button>
                  </div>
                </form>
              )
            ) : (
              <div className="cc-card cc-empty">
                <p>Please log in to complete the skill assessment.</p>
                <button className="cc-btn-primary" onClick={() => setActiveTab('login')}>
                  Login to Take Assessment
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 4: MY CAREER / CAREER DETAILS */}
        {/* ========================================================= */}
        {activeTab === 'mycareer' && (
          <div className="cc-page">
            {exploreLoading ? (
              <div className="cc-card cc-empty">Loading career details...</div>
            ) : exploredCareer ? (
              <>
                <div className="cc-page-header">
                  <div>
                    <button
                      className="cc-btn-link cc-mb-xs"
                      onClick={() => setActiveTab('discovery')}
                    >
                      ← Back to Discover Careers
                    </button>
                    <h2>{exploredCareer.title}</h2>
                    <p className="cc-subtitle">{exploredCareer.description}</p>
                  </div>
                  {exploredCareer.is_target_career ? (
                    <span className="cc-badge cc-badge-target cc-badge-lg">
                      ⭐ Current Target Career
                    </span>
                  ) : (
                    <button
                      className="cc-btn-primary"
                      onClick={() => handleSelectTargetCareer(exploredCareer.id)}
                      disabled={selectingTarget}
                    >
                      {selectingTarget ? 'Saving...' : '⭐ Choose This Career'}
                    </button>
                  )}
                </div>

                <div className="cc-details-grid">
                  {/* Overview Card */}
                  <div className="cc-card">
                    <h3 className="cc-card-title">📋 Career Overview</h3>
                    <div className="cc-info-row">
                      <span className="cc-info-label">Category:</span>
                      <span className="cc-info-val">{exploredCareer.category}</span>
                    </div>
                    {exploredCareer.average_salary && (
                      <div className="cc-info-row">
                        <span className="cc-info-label">Average Salary:</span>
                        <span className="cc-info-val">{exploredCareer.average_salary}</span>
                      </div>
                    )}
                    {exploredCareer.outlook && (
                      <div className="cc-info-row">
                        <span className="cc-info-label">Job Outlook:</span>
                        <span className="cc-info-val">{exploredCareer.outlook}</span>
                      </div>
                    )}

                    <h4 className="cc-subhead cc-mt-md">Typical Responsibilities:</h4>
                    <ul className="cc-bullet-list">
                      {exploredCareer.responsibilities && exploredCareer.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Your Match Card */}
                  <div className="cc-card">
                    <h3 className="cc-card-title">🎯 Your Match</h3>
                    {exploredCareer.user_compatibility ? (
                      <>
                        <div className="cc-match-big">
                          <span className="cc-match-num">{exploredCareer.user_compatibility.compatibility_score}%</span>
                          <span className="cc-match-txt">Compatibility</span>
                        </div>

                        <div className="cc-mt-sm">
                          <strong>Matching Strengths:</strong>
                          <div className="cc-chips-wrap cc-mt-xs">
                            {exploredCareer.user_compatibility.strengths && exploredCareer.user_compatibility.strengths.length > 0 ? (
                              exploredCareer.user_compatibility.strengths.map((str, idx) => (
                                <span key={idx} className="cc-chip cc-chip-success">✓ {str}</span>
                              ))
                            ) : (
                              <span className="cc-muted-text">Build your core ratings to match.</span>
                            )}
                          </div>
                        </div>

                        <div className="cc-mt-sm">
                          <strong>Skill Gaps:</strong>
                          <div className="cc-chips-wrap cc-mt-xs">
                            {exploredCareer.user_compatibility.skill_gaps && exploredCareer.user_compatibility.skill_gaps.length > 0 ? (
                              exploredCareer.user_compatibility.skill_gaps.map((gap, idx) => (
                                <span key={idx} className="cc-chip cc-chip-warn">
                                  ⚠️ {gap.name} ({gap.user_level}/{gap.required_level})
                                </span>
                              ))
                            ) : (
                              <span className="cc-chip cc-chip-success">All required skills met!</span>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="cc-muted-text">Take the assessment to view your match score.</p>
                    )}

                    <div className="cc-mt-md">
                      <button
                        className="cc-btn-outline cc-btn-block"
                        onClick={() => {
                          setRoadmapCareerId(exploredCareer.id);
                          setActiveTab('roadmap');
                        }}
                      >
                        🗺️ View Career Roadmap
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="cc-card cc-empty">
                <h3>No Career Selected</h3>
                <p>Choose a career from Discover Career to view its full details.</p>
                <button className="cc-btn-primary" onClick={() => setActiveTab('discovery')}>
                  Go to Career Discovery
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 5: CAREER ROADMAP & PROGRESS TRACKING */}
        {/* ========================================================= */}
        {activeTab === 'roadmap' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>{roadmapData ? roadmapData.roadmap.title : 'Career Roadmap'}</h2>
                <p className="cc-subtitle">
                  {roadmapData ? `Step-by-step milestones for ${roadmapData.career.title}.` : 'Loading learning roadmap...'}
                </p>
              </div>

              {/* Career Selector Dropdown */}
              <div className="cc-career-select-box">
                <label>Career:</label>
                <select
                  value={roadmapCareerId || (targetCareer ? targetCareer.career_id : 1)}
                  onChange={(e) => {
                    const cid = Number(e.target.value);
                    setRoadmapCareerId(cid);
                    fetchRoadmap(cid);
                  }}
                  className="cc-select"
                >
                  {careers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {targetCareer && Number(targetCareer.career_id) === Number(c.id) ? '⭐ (Target)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Progress Header Bar */}
            {roadmapData && currentUser && (
              <div className="cc-card cc-roadmap-progress-bar-card">
                <div className="cc-prog-head">
                  <strong>Roadmap Completion: {roadmapData.completion_percentage}%</strong>
                  <span className="cc-muted-text">{roadmapData.completed_count} of {roadmapData.total_steps} Completed</span>
                </div>
                <div className="cc-progress-track cc-mt-xs">
                  <div className="cc-progress-bar cc-bar-success" style={{ width: `${roadmapData.completion_percentage}%` }}></div>
                </div>
              </div>
            )}

            {roadmapLoading ? (
              <div className="cc-card cc-empty">Loading roadmap steps...</div>
            ) : roadmapData ? (
              <div className="cc-timeline-list">
                {roadmapData.steps.map((step, idx) => {
                  const status = step.status || 'Not Started';
                  const isDone = status === 'Completed';
                  const isProgress = status === 'In Progress';
                  const isUpdating = updatingStepId === step.id;

                  return (
                    <div
                      key={step.id}
                      className={`cc-timeline-item ${isDone ? 'cc-item-done' : isProgress ? 'cc-item-prog' : ''}`}
                    >
                      <div className="cc-timeline-badge">
                        {isDone ? '✓' : step.step_order}
                      </div>

                      <div className="cc-card cc-timeline-card">
                        <div className="cc-timeline-top">
                          <div>
                            <span className="cc-badge-sm cc-badge-neutral">{step.difficulty}</span>
                            <span className="cc-timeline-time">⏱️ {step.estimated_time}</span>
                          </div>
                          <span className={`cc-badge ${isDone ? 'cc-badge-success' : isProgress ? 'cc-badge-warn' : 'cc-badge-neutral'}`}>
                            {status}
                          </span>
                        </div>

                        <h4 className="cc-step-title">{step.step_order}. {step.title}</h4>
                        <p className="cc-step-desc">{step.description}</p>
                        {step.key_skills && (
                          <div className="cc-step-skills">
                            <span className="cc-tag-label">Topics:</span>
                            <span className="cc-tag-val">{step.key_skills}</span>
                          </div>
                        )}

                        {/* Quick Status Buttons */}
                        {currentUser && (
                          <div className="cc-step-btn-group">
                            <button
                              type="button"
                              className={`cc-btn-status ${status === 'Not Started' ? 'active' : ''}`}
                              onClick={() => handleUpdateStepStatus(step.id, 'Not Started')}
                              disabled={isUpdating || status === 'Not Started'}
                            >
                              Not Started
                            </button>
                            <button
                              type="button"
                              className={`cc-btn-status ${status === 'In Progress' ? 'active' : ''}`}
                              onClick={() => handleUpdateStepStatus(step.id, 'In Progress')}
                              disabled={isUpdating || status === 'In Progress'}
                            >
                              In Progress
                            </button>
                            <button
                              type="button"
                              className={`cc-btn-status ${status === 'Completed' ? 'active' : ''}`}
                              onClick={() => handleUpdateStepStatus(step.id, 'Completed')}
                              disabled={isUpdating || status === 'Completed'}
                            >
                              Completed
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="cc-card cc-empty">No roadmap found.</div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 6: STUDENT PROFILE */}
        {/* ========================================================= */}
        {activeTab === 'profile' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>Student Profile</h2>
                <p className="cc-subtitle">Manage your academic profile and bio information.</p>
              </div>
            </div>

            {currentUser ? (
              profileLoading ? (
                <div className="cc-card cc-empty">Loading profile...</div>
              ) : (
                <div className="cc-details-grid">
                  <div className="cc-card">
                    <h3 className="cc-card-title">🎓 Student Info</h3>
                    <div className="cc-info-row">
                      <span className="cc-info-label">Name:</span>
                      <span className="cc-info-val">{profile.full_name || currentUser.name}</span>
                    </div>
                    <div className="cc-info-row">
                      <span className="cc-info-label">Email:</span>
                      <span className="cc-info-val">{currentUser.email}</span>
                    </div>
                    <div className="cc-info-row">
                      <span className="cc-info-label">University:</span>
                      <span className="cc-info-val">{profile.university || 'Not set'}</span>
                    </div>
                    <div className="cc-info-row">
                      <span className="cc-info-label">Department:</span>
                      <span className="cc-info-val">{profile.department || 'Not set'}</span>
                    </div>
                    <div className="cc-info-row">
                      <span className="cc-info-label">Semester:</span>
                      <span className="cc-info-val">{profile.semester || 'Not set'}</span>
                    </div>
                    <div className="cc-info-row">
                      <span className="cc-info-label">CGPA:</span>
                      <span className="cc-info-val">{profile.cgpa || 'Not set'}</span>
                    </div>
                  </div>

                  <form onSubmit={handleProfileSubmit} className="cc-card">
                    <h3 className="cc-card-title">✏️ Edit Profile</h3>
                    <div className="cc-form-group">
                      <label>Full Name</label>
                      <input
                        type="text"
                        value={profile.full_name}
                        onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                        className="cc-input"
                        required
                      />
                    </div>
                    <div className="cc-form-group">
                      <label>University</label>
                      <input
                        type="text"
                        value={profile.university}
                        onChange={(e) => setProfile({ ...profile, university: e.target.value })}
                        className="cc-input"
                      />
                    </div>
                    <div className="cc-form-group">
                      <label>Department / Major</label>
                      <input
                        type="text"
                        value={profile.department}
                        onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                        className="cc-input"
                      />
                    </div>
                    <div className="cc-form-group">
                      <label>Semester</label>
                      <input
                        type="text"
                        value={profile.semester}
                        onChange={(e) => setProfile({ ...profile, semester: e.target.value })}
                        className="cc-input"
                      />
                    </div>
                    <div className="cc-form-group">
                      <label>Short Bio</label>
                      <textarea
                        rows="2"
                        value={profile.bio}
                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                        className="cc-input"
                      ></textarea>
                    </div>
                    <button type="submit" className="cc-btn-primary cc-mt-sm" disabled={profileSubmitting}>
                      {profileSubmitting ? 'Saving...' : 'Save Profile'}
                    </button>
                  </form>
                </div>
              )
            ) : (
              <div className="cc-card cc-empty">Please log in to view your profile.</div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 7: ADMIN CAREER MANAGEMENT (CRUD) */}
        {/* ========================================================= */}
        {activeTab === 'admin' && (
          <div className="cc-page">
            <div className="cc-page-header">
              <div>
                <h2>Admin Management: Careers CRUD</h2>
                <p className="cc-subtitle">
                  Demonstrate GET, POST, PUT, and DELETE operations directly in MySQL.
                </p>
              </div>
              <button className="cc-btn-outline cc-btn-sm" onClick={fetchCareers}>
                🔄 Refresh (GET)
              </button>
            </div>

            {/* Add Career Form (POST) */}
            <form onSubmit={handleCareerSubmit} className="cc-card cc-mb-md">
              <h3 className="cc-card-title">➕ Add New Career (POST)</h3>
              <div className="cc-grid-2">
                <div className="cc-form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. AI Research Engineer"
                    value={newCareer.title}
                    onChange={(e) => setNewCareer({ ...newCareer, title: e.target.value })}
                    className="cc-input"
                    required
                  />
                </div>
                <div className="cc-form-group">
                  <label>Category *</label>
                  <select
                    value={newCareer.category}
                    onChange={(e) => setNewCareer({ ...newCareer, category: e.target.value })}
                    className="cc-input"
                    required
                  >
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="Data & AI">Data & AI</option>
                    <option value="Infrastructure & Cloud">Infrastructure & Cloud</option>
                    <option value="Information Security">Information Security</option>
                  </select>
                </div>
                <div className="cc-form-group">
                  <label>Salary</label>
                  <input
                    type="text"
                    placeholder="e.g. $110,000"
                    value={newCareer.average_salary}
                    onChange={(e) => setNewCareer({ ...newCareer, average_salary: e.target.value })}
                    className="cc-input"
                  />
                </div>
                <div className="cc-form-group">
                  <label>Outlook</label>
                  <input
                    type="text"
                    placeholder="e.g. High Growth"
                    value={newCareer.outlook}
                    onChange={(e) => setNewCareer({ ...newCareer, outlook: e.target.value })}
                    className="cc-input"
                  />
                </div>
              </div>
              <div className="cc-form-group cc-mt-xs">
                <label>Description *</label>
                <textarea
                  rows="2"
                  value={newCareer.description}
                  onChange={(e) => setNewCareer({ ...newCareer, description: e.target.value })}
                  className="cc-input"
                  required
                ></textarea>
              </div>
              <button type="submit" className="cc-btn-primary cc-mt-sm" disabled={careerSubmitting}>
                {careerSubmitting ? 'Adding...' : '➕ Add Career (POST)'}
              </button>
            </form>

            {/* Careers List (GET / PUT / DELETE) */}
            <div className="cc-card">
              <h3 className="cc-card-title">📚 Registered Careers in MySQL ({careers.length})</h3>
              <div className="cc-table-wrap">
                <table className="cc-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Salary</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careers.map((c) => (
                      <tr key={c.id}>
                        <td>#{c.id}</td>
                        <td className="cc-font-bold">{c.title}</td>
                        <td><span className="cc-badge-sm cc-badge-neutral">{c.category}</span></td>
                        <td>{c.average_salary || '—'}</td>
                        <td>
                          <div className="cc-btn-inline">
                            <button className="cc-btn-edit-sm" onClick={() => setEditingCareer({ ...c })}>
                              Edit (PUT)
                            </button>
                            <button className="cc-btn-del-sm" onClick={() => handleDeleteCareer(c)}>
                              Delete (DELETE)
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 8: AUTHENTICATION (Login / Register) */}
        {/* ========================================================= */}
        {(activeTab === 'login' || activeTab === 'register') && (
          <div className="cc-page cc-auth-page">
            <div className="cc-card cc-auth-card">
              <div className="cc-auth-tabs">
                <button
                  className={`cc-auth-tab ${activeTab === 'login' ? 'active' : ''}`}
                  onClick={() => setActiveTab('login')}
                >
                  Login
                </button>
                <button
                  className={`cc-auth-tab ${activeTab === 'register' ? 'active' : ''}`}
                  onClick={() => setActiveTab('register')}
                >
                  Register
                </button>
              </div>

              {activeTab === 'login' ? (
                <form onSubmit={handleLogin} className="cc-form">
                  <h3>Welcome Back</h3>
                  <div className="cc-form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      placeholder="alex.rivera@university.edu"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="cc-input"
                      required
                    />
                  </div>
                  <div className="cc-form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="cc-input"
                      required
                    />
                  </div>
                  <button type="submit" className="cc-btn-primary cc-btn-block cc-mt-sm" disabled={authSubmitting}>
                    {authSubmitting ? 'Logging in...' : 'Login'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="cc-form">
                  <h3>Create Account</h3>
                  <div className="cc-form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      placeholder="Sarah Connor"
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      className="cc-input"
                      required
                    />
                  </div>
                  <div className="cc-form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      placeholder="sarah.connor@university.edu"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="cc-input"
                      required
                    />
                  </div>
                  <div className="cc-form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="cc-input"
                      minLength="6"
                      required
                    />
                  </div>
                  <button type="submit" className="cc-btn-primary cc-btn-block cc-mt-sm" disabled={authSubmitting}>
                    {authSubmitting ? 'Registering...' : 'Register'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Edit Career Modal (PUT) */}
      {editingCareer && (
        <div className="cc-modal-backdrop" onClick={() => setEditingCareer(null)}>
          <div className="cc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-modal-head">
              <h3>Edit Career #{editingCareer.id}</h3>
              <button className="cc-modal-close" onClick={() => setEditingCareer(null)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="cc-form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={editingCareer.title}
                  onChange={(e) => setEditingCareer({ ...editingCareer, title: e.target.value })}
                  className="cc-input"
                  required
                />
              </div>
              <div className="cc-form-group">
                <label>Description</label>
                <textarea
                  rows="3"
                  value={editingCareer.description}
                  onChange={(e) => setEditingCareer({ ...editingCareer, description: e.target.value })}
                  className="cc-input"
                  required
                ></textarea>
              </div>
              <div className="cc-modal-actions cc-mt-md">
                <button type="button" className="cc-btn-outline" onClick={() => setEditingCareer(null)}>
                  Cancel
                </button>
                <button type="submit" className="cc-btn-primary" disabled={editSubmitting}>
                  {editSubmitting ? 'Saving...' : 'Save (PUT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clean Footer */}
      <footer className="cc-footer">
        <p>CareerCompass • Intelligent Career Discovery & Navigation Platform • Express.js + MySQL + React</p>
      </footer>
    </div>
  );
}
