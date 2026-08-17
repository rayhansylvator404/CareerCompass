const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { pool, testConnection } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'careercompass_default_secret_key_2026';

// ==========================================
// Middleware
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Authentication Middleware (Strict)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Access denied. No authentication token provided.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({
      status: 'error',
      message: 'Invalid or expired authentication token.'
    });
  }
};

// Optional Authentication Middleware
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    } catch (err) {
      // Ignore token error for optional auth
    }
  }
  next();
};

// ==========================================
// Health Check Endpoint
// ==========================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'CareerCompass backend API is running smoothly',
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// AUTHENTICATION API Endpoints
// ==========================================

// 1. POST /api/register - Register a new user
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Student full name is required.'
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Email address is required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid email address (e.g., student@university.edu).'
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 6 characters long.'
      });
    }

    const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existingUsers.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'An account with this email address already exists.'
      });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const insertQuery = `
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, 'student')
    `;
    const [result] = await pool.query(insertQuery, [
      name.trim(),
      normalizedEmail,
      hashedPassword
    ]);

    const userId = result.insertId;

    await pool.query(
      'INSERT INTO student_profiles (user_id, full_name) VALUES (?, ?)',
      [userId, name.trim()]
    );

    const userPayload = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      role: 'student'
    };

    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      token,
      user: userPayload
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    if (error.errno === 1062) {
      return res.status(400).json({
        status: 'error',
        message: 'An account with this email address already exists.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to register user',
      error: error.message
    });
  }
});

// 2. POST /api/login - Login existing user
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide both email and password.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid email address.'
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password, role FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.'
      });
    }

    const user = rows[0];

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.'
      });
    }

    const userPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token,
      user: userPayload
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to authenticate user',
      error: error.message
    });
  }
});

// 3. GET /api/me - Verify current logged-in user session
app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found.'
      });
    }

    res.status(200).json({
      status: 'success',
      user: rows[0]
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch user profile'
    });
  }
});

// ==========================================
// CAREER READINESS DASHBOARD API Endpoint
// ==========================================

// 4. GET /api/dashboard - Aggregates Target Career, Readiness Score, Match %, Roadmap Progress & Focus
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch Target Career
    const [targetRows] = await pool.query(
      'SELECT career_id FROM user_target_careers WHERE user_id = ?',
      [userId]
    );

    let targetCareerId = targetRows.length > 0 ? targetRows[0].career_id : null;
    if (!targetCareerId) {
      const [profileRows] = await pool.query(
        'SELECT target_career_id FROM student_profiles WHERE user_id = ?',
        [userId]
      );
      if (profileRows.length > 0 && profileRows[0].target_career_id) {
        targetCareerId = profileRows[0].target_career_id;
      }
    }

    if (!targetCareerId) {
      return res.status(200).json({
        status: 'success',
        data: {
          has_target_career: false,
          message: 'No target career selected yet. Please select a career from Career Discovery to calculate your readiness dashboard.'
        }
      });
    }

    // 2. Fetch Career Info
    const [careerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [targetCareerId]);
    if (careerRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Selected target career not found in database.'
      });
    }
    const career = careerRows[0];

    // 3. Compute Career Compatibility Score for Target Career
    const [userSkillsRows] = await pool.query(
      'SELECT skill_id, rating FROM user_skills WHERE user_id = ?',
      [userId]
    );
    const userSkillsMap = new Map();
    userSkillsRows.forEach((r) => userSkillsMap.set(Number(r.skill_id), Number(r.rating)));

    const [userInterestsRows] = await pool.query(
      'SELECT interest_id, rating FROM user_interests WHERE user_id = ?',
      [userId]
    );
    const userInterestsMap = new Map();
    userInterestsRows.forEach((r) => userInterestsMap.set(Number(r.interest_id), Number(r.rating)));

    const [reqSkills] = await pool.query(
      'SELECT skill_id, required_level, weight FROM career_skills WHERE career_id = ?',
      [targetCareerId]
    );
    const [reqInterests] = await pool.query(
      'SELECT interest_id, required_level, weight FROM career_interests WHERE career_id = ?',
      [targetCareerId]
    );

    let totalSkillWeight = 0;
    let weightedSkillScoreSum = 0;
    for (const req of reqSkills) {
      const sid = Number(req.skill_id);
      const weight = Number(req.weight) || 1.0;
      const reqLevel = Number(req.required_level) || 7;
      const userLevel = userSkillsMap.has(sid) ? userSkillsMap.get(sid) : 5;

      weightedSkillScoreSum += Math.min(userLevel / reqLevel, 1.0) * weight;
      totalSkillWeight += weight;
    }
    const skillMatchPercentage = totalSkillWeight > 0
      ? Math.round((weightedSkillScoreSum / totalSkillWeight) * 100)
      : 50;

    let totalInterestWeight = 0;
    let weightedInterestScoreSum = 0;
    for (const req of reqInterests) {
      const iid = Number(req.interest_id);
      const weight = Number(req.weight) || 1.0;
      const reqLevel = Number(req.required_level) || 7;
      const userLevel = userInterestsMap.has(iid) ? userInterestsMap.get(iid) : 5;

      weightedInterestScoreSum += Math.min(userLevel / reqLevel, 1.0) * weight;
      totalInterestWeight += weight;
    }
    const interestMatchPercentage = totalInterestWeight > 0
      ? Math.round((weightedInterestScoreSum / totalInterestWeight) * 100)
      : 50;

    const careerCompatibilityScore = Math.max(
      0,
      Math.min(100, Math.round((skillMatchPercentage * 0.60) + (interestMatchPercentage * 0.40)))
    );

    // 4. Fetch Roadmap Steps and User Progress
    const [roadmapRows] = await pool.query(
      'SELECT id, title, description, total_estimated_weeks FROM roadmaps WHERE career_id = ?',
      [targetCareerId]
    );

    let totalSteps = 0;
    let completedStepsCount = 0;
    let inProgressStepsCount = 0;
    let remainingStepsCount = 0;
    let completedSkills = [];
    let currentFocusSkills = [];
    let remainingSkills = [];
    let recommendedNextStep = null;
    let stepsList = [];

    if (roadmapRows.length > 0) {
      const roadmapId = roadmapRows[0].id;
      const [steps] = await pool.query(
        `SELECT 
          rs.id, rs.step_order, rs.title, rs.description, rs.difficulty, rs.estimated_time, rs.key_skills,
          COALESCE(up.status, 'Not Started') AS status
         FROM roadmap_steps rs
         LEFT JOIN user_progress up ON rs.id = up.roadmap_step_id AND up.user_id = ?
         WHERE rs.roadmap_id = ?
         ORDER BY rs.step_order ASC`,
        [userId, roadmapId]
      );

      totalSteps = steps.length;
      stepsList = steps;

      for (const step of steps) {
        if (step.status === 'Completed') {
          completedStepsCount++;
          completedSkills.push({
            id: step.id,
            step_order: step.step_order,
            title: step.title,
            key_skills: step.key_skills
          });
        } else if (step.status === 'In Progress') {
          inProgressStepsCount++;
          currentFocusSkills.push({
            id: step.id,
            step_order: step.step_order,
            title: step.title,
            key_skills: step.key_skills,
            difficulty: step.difficulty,
            estimated_time: step.estimated_time
          });
          if (!recommendedNextStep) {
            recommendedNextStep = step;
          }
        } else {
          remainingStepsCount++;
          remainingSkills.push({
            id: step.id,
            step_order: step.step_order,
            title: step.title,
            key_skills: step.key_skills,
            difficulty: step.difficulty,
            estimated_time: step.estimated_time
          });
          if (!recommendedNextStep) {
            recommendedNextStep = step;
          }
        }
      }
    }

    const roadmapProgressPercentage = totalSteps > 0
      ? Math.round((completedStepsCount / totalSteps) * 100)
      : 0;

    // 5. Calculate Transparent Career Readiness Score:
    // Formula: (Roadmap Progress * 0.60) + (Skill Match * 0.40)
    const careerReadinessScore = Math.max(
      0,
      Math.min(
        100,
        Math.round((roadmapProgressPercentage * 0.60) + (skillMatchPercentage * 0.40))
      )
    );

    res.status(200).json({
      status: 'success',
      data: {
        has_target_career: true,
        target_career: {
          id: career.id,
          title: career.title,
          category: career.category,
          average_salary: career.average_salary,
          outlook: career.outlook,
          description: career.description
        },
        readiness_score: careerReadinessScore,
        career_match_percentage: careerCompatibilityScore,
        skill_match_percentage: skillMatchPercentage,
        interest_match_percentage: interestMatchPercentage,
        roadmap_progress_percentage: roadmapProgressPercentage,
        total_steps: totalSteps,
        completed_steps_count: completedStepsCount,
        in_progress_steps_count: inProgressStepsCount,
        remaining_steps_count: remainingStepsCount,
        completed_skills: completedSkills,
        current_focus_skills: currentFocusSkills,
        remaining_skills: remainingSkills,
        recommended_next_step: recommendedNextStep,
        readiness_formula: 'Career Readiness Score = (Roadmap Progress × 60%) + (Skill Match × 40%)'
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard statistics:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve career readiness dashboard',
      error: error.message
    });
  }
});

// ==========================================
// STUDENT PROFILE API Endpoints
// ==========================================

// 5. GET /api/profile - Retrieve authenticated student's profile
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT 
        u.id AS user_id,
        u.name AS account_name,
        u.email,
        u.role,
        p.id AS profile_id,
        COALESCE(p.full_name, u.name) AS full_name,
        COALESCE(p.university, '') AS university,
        COALESCE(p.department, '') AS department,
        COALESCE(p.semester, '') AS semester,
        COALESCE(p.cgpa, '') AS cgpa,
        COALESCE(p.experience, '') AS experience,
        COALESCE(p.bio, '') AS bio,
        p.target_career_id,
        c.title AS target_career_title,
        p.updated_at
      FROM users u
      LEFT JOIN student_profiles p ON u.id = p.user_id
      LEFT JOIN careers c ON p.target_career_id = c.id
      WHERE u.id = ?
    `;

    const [rows] = await pool.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Student account not found.'
      });
    }

    res.status(200).json({
      status: 'success',
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching profile:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve student profile from database',
      error: error.message
    });
  }
});

// 6. PUT /api/profile - Update authenticated student's profile in MySQL
app.put('/api/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { full_name, university, department, semester, cgpa, experience, bio } = req.body;

    if (full_name && full_name.trim()) {
      await pool.query('UPDATE users SET name = ? WHERE id = ?', [full_name.trim(), userId]);
    }

    const upsertQuery = `
      INSERT INTO student_profiles (user_id, full_name, university, department, semester, cgpa, experience, bio)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        full_name = VALUES(full_name),
        university = VALUES(university),
        department = VALUES(department),
        semester = VALUES(semester),
        cgpa = VALUES(cgpa),
        experience = VALUES(experience),
        bio = VALUES(bio)
    `;

    await pool.query(upsertQuery, [
      userId,
      full_name ? full_name.trim() : null,
      university ? university.trim() : null,
      department ? department.trim() : null,
      semester ? semester.trim() : null,
      cgpa ? cgpa.trim() : null,
      experience ? experience.trim() : null,
      bio ? bio.trim() : null
    ]);

    const selectQuery = `
      SELECT 
        u.id AS user_id,
        u.name AS account_name,
        u.email,
        u.role,
        p.id AS profile_id,
        COALESCE(p.full_name, u.name) AS full_name,
        COALESCE(p.university, '') AS university,
        COALESCE(p.department, '') AS department,
        COALESCE(p.semester, '') AS semester,
        COALESCE(p.cgpa, '') AS cgpa,
        COALESCE(p.experience, '') AS experience,
        COALESCE(p.bio, '') AS bio,
        p.target_career_id,
        c.title AS target_career_title,
        p.updated_at
      FROM users u
      LEFT JOIN student_profiles p ON u.id = p.user_id
      LEFT JOIN careers c ON p.target_career_id = c.id
      WHERE u.id = ?
    `;
    const [updatedRows] = await pool.query(selectQuery, [userId]);

    res.status(200).json({
      status: 'success',
      message: 'Student profile updated successfully in MySQL',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error updating profile:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update student profile',
      error: error.message
    });
  }
});

// ==========================================
// ASSESSMENT API Endpoints (Skills & Interests)
// ==========================================

// 7. GET /api/assessment - Retrieve user's saved skill and interest ratings
app.get('/api/assessment', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const targetSkillNames = [
      'Programming', 'Problem Solving', 'Mathematics', 'Database', 'Web Development',
      'Networking', 'Research', 'System Design', 'Communication', 'Creativity'
    ];

    const [skillsRows] = await pool.query(
      `SELECT 
        s.id,
        s.name,
        s.category,
        s.description,
        us.rating AS rating,
        us.updated_at AS rated_at
      FROM skills s
      LEFT JOIN user_skills us ON s.id = us.skill_id AND us.user_id = ?
      WHERE s.name IN (?)
      ORDER BY FIELD(s.name, 'Programming', 'Problem Solving', 'Mathematics', 'Database', 'Web Development', 'Networking', 'Research', 'System Design', 'Communication', 'Creativity')`,
      [userId, targetSkillNames]
    );

    const [interestsRows] = await pool.query(
      `SELECT 
        i.id,
        i.name,
        i.category,
        i.description,
        ui.rating AS rating,
        ui.updated_at AS rated_at
      FROM interests i
      LEFT JOIN user_interests ui ON i.id = ui.interest_id AND ui.user_id = ?
      ORDER BY i.id ASC`,
      [userId]
    );

    const hasSkillsAssessment = skillsRows.some(s => s.rating !== null);
    const hasInterestsAssessment = interestsRows.some(i => i.rating !== null);
    const hasCompletedAssessment = hasSkillsAssessment || hasInterestsAssessment;

    res.status(200).json({
      status: 'success',
      data: {
        has_completed_assessment: hasCompletedAssessment,
        skills: skillsRows,
        interests: interestsRows
      }
    });
  } catch (error) {
    console.error('Error fetching assessment:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve assessment data from database',
      error: error.message
    });
  }
});

// 8. POST /api/assessment/skills - Save or update user's skill ratings (1 to 10)
app.post('/api/assessment/skills', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    let { ratings } = req.body;

    let ratingsList = [];
    if (Array.isArray(ratings)) {
      ratingsList = ratings;
    } else if (typeof ratings === 'object' && ratings !== null) {
      ratingsList = Object.entries(ratings).map(([skill_id, rating]) => ({
        skill_id: Number(skill_id),
        rating: Number(rating)
      }));
    } else if (Array.isArray(req.body)) {
      ratingsList = req.body;
    }

    if (ratingsList.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No skill ratings provided.'
      });
    }

    for (const item of ratingsList) {
      const skillId = Number(item.skill_id || item.id);
      const rating = Math.min(Math.max(Number(item.rating) || 5, 1), 10);

      if (skillId) {
        await pool.query(
          `INSERT INTO user_skills (user_id, skill_id, rating)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
          [userId, skillId, rating]
        );
      }
    }

    res.status(200).json({
      status: 'success',
      message: 'Skill ratings saved successfully in MySQL'
    });
  } catch (error) {
    console.error('Error saving skills assessment:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to save skill assessment',
      error: error.message
    });
  }
});

// 9. POST /api/assessment/interests - Save or update user's interest ratings (1 to 10)
app.post('/api/assessment/interests', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    let { ratings } = req.body;

    let ratingsList = [];
    if (Array.isArray(ratings)) {
      ratingsList = ratings;
    } else if (typeof ratings === 'object' && ratings !== null) {
      ratingsList = Object.entries(ratings).map(([interest_id, rating]) => ({
        interest_id: Number(interest_id),
        rating: Number(rating)
      }));
    } else if (Array.isArray(req.body)) {
      ratingsList = req.body;
    }

    if (ratingsList.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No interest ratings provided.'
      });
    }

    for (const item of ratingsList) {
      const interestId = Number(item.interest_id || item.id);
      const rating = Math.min(Math.max(Number(item.rating) || 5, 1), 10);

      if (interestId) {
        await pool.query(
          `INSERT INTO user_interests (user_id, interest_id, rating)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
          [userId, interestId, rating]
        );
      }
    }

    res.status(200).json({
      status: 'success',
      message: 'Interest ratings saved successfully in MySQL'
    });
  } catch (error) {
    console.error('Error saving interests assessment:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to save interest assessment',
      error: error.message
    });
  }
});

// ==========================================
// CAREER MATCHING ENGINE API Endpoint
// ==========================================

// 10. GET /api/career-recommendations - Calculate compatibility scores for all careers
app.get('/api/career-recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch user's saved skill ratings
    const [userSkillsRows] = await pool.query(
      'SELECT skill_id, rating FROM user_skills WHERE user_id = ?',
      [userId]
    );
    const userSkillsMap = new Map();
    userSkillsRows.forEach((r) => userSkillsMap.set(Number(r.skill_id), Number(r.rating)));

    // 2. Fetch user's saved interest ratings
    const [userInterestsRows] = await pool.query(
      'SELECT interest_id, rating FROM user_interests WHERE user_id = ?',
      [userId]
    );
    const userInterestsMap = new Map();
    userInterestsRows.forEach((r) => userInterestsMap.set(Number(r.interest_id), Number(r.rating)));

    // If user has NOT completed assessment (no skill ratings and no interest ratings saved)
    if (userSkillsRows.length === 0 && userInterestsRows.length === 0) {
      return res.status(200).json({
        status: 'success',
        has_completed_assessment: false,
        count: 0,
        data: [],
        message: 'No assessment completed yet. Please complete the skill and interest assessment to generate recommendations.'
      });
    }

    // 3. Fetch user's current target career if any
    const [targetRows] = await pool.query(
      'SELECT career_id FROM user_target_careers WHERE user_id = ?',
      [userId]
    );
    const currentTargetCareerId = targetRows.length > 0 ? Number(targetRows[0].career_id) : null;

    // 4. Fetch all active careers
    const [careers] = await pool.query('SELECT * FROM careers ORDER BY id ASC');

    // 5. Fetch all career skill requirements
    const [careerSkillsRows] = await pool.query(`
      SELECT cs.career_id, cs.skill_id, cs.required_level, cs.weight, s.name AS skill_name
      FROM career_skills cs
      JOIN skills s ON cs.skill_id = s.id
    `);

    // 6. Fetch all career interest relations
    const [careerInterestsRows] = await pool.query(`
      SELECT ci.career_id, ci.interest_id, ci.required_level, ci.weight, i.name AS interest_name
      FROM career_interests ci
      JOIN interests i ON ci.interest_id = i.id
    `);

    // Group requirements by career_id
    const careerSkillsGroup = new Map();
    careerSkillsRows.forEach((row) => {
      const cid = Number(row.career_id);
      if (!careerSkillsGroup.has(cid)) careerSkillsGroup.set(cid, []);
      careerSkillsGroup.get(cid).push(row);
    });

    const careerInterestsGroup = new Map();
    careerInterestsRows.forEach((row) => {
      const cid = Number(row.career_id);
      if (!careerInterestsGroup.has(cid)) careerInterestsGroup.set(cid, []);
      careerInterestsGroup.get(cid).push(row);
    });

    // 7. Calculate Compatibility Score for each career based ONLY on user ratings
    const rankedRecommendations = careers.map((career) => {
      const cid = Number(career.id);
      const reqSkills = careerSkillsGroup.get(cid) || [];
      const reqInterests = careerInterestsGroup.get(cid) || [];

      let totalSkillWeight = 0;
      let weightedSkillScoreSum = 0;
      const strengths = [];
      const skillGaps = [];

      // A. Calculate Skills Match
      if (reqSkills.length > 0) {
        for (const req of reqSkills) {
          const sid = Number(req.skill_id);
          const weight = Number(req.weight) || 1.0;
          const reqLevel = Number(req.required_level) || 7;
          const hasRated = userSkillsMap.has(sid);
          const userLevel = hasRated ? userSkillsMap.get(sid) : 1;

          const matchRatio = Math.min(userLevel / reqLevel, 1.0);
          weightedSkillScoreSum += matchRatio * weight;
          totalSkillWeight += weight;

          if (hasRated && userLevel >= reqLevel) {
            strengths.push({
              name: req.skill_name,
              user_level: userLevel,
              required_level: reqLevel
            });
          } else {
            skillGaps.push({
              name: req.skill_name,
              user_level: hasRated ? userLevel : 0,
              required_level: reqLevel,
              gap: reqLevel - (hasRated ? userLevel : 0)
            });
          }
        }
      }

      const rawSkillPercentage = totalSkillWeight > 0
        ? (weightedSkillScoreSum / totalSkillWeight) * 100
        : 0;

      // B. Calculate Interests Match
      let totalInterestWeight = 0;
      let weightedInterestScoreSum = 0;
      const matchedInterests = [];

      if (reqInterests.length > 0) {
        for (const req of reqInterests) {
          const iid = Number(req.interest_id);
          const weight = Number(req.weight) || 1.0;
          const reqLevel = Number(req.required_level) || 7;
          const hasRated = userInterestsMap.has(iid);
          const userLevel = hasRated ? userInterestsMap.get(iid) : 1;

          const matchRatio = Math.min(userLevel / reqLevel, 1.0);
          weightedInterestScoreSum += matchRatio * weight;
          totalInterestWeight += weight;

          if (hasRated && userLevel >= 6) {
            matchedInterests.push(req.interest_name);
          }
        }
      }

      const rawInterestPercentage = totalInterestWeight > 0
        ? (weightedInterestScoreSum / totalInterestWeight) * 100
        : 0;

      // C. Calculate Final Weighted Compatibility (60% Skills + 40% Interests)
      const finalCompatibility = Math.round(
        (rawSkillPercentage * 0.60) + (rawInterestPercentage * 0.40)
      );
      const boundedScore = Math.max(0, Math.min(100, finalCompatibility));

      return {
        career_id: career.id,
        title: career.title,
        category: career.category,
        description: career.description,
        average_salary: career.average_salary,
        outlook: career.outlook,
        compatibility_score: boundedScore,
        skill_score: Math.round(rawSkillPercentage),
        interest_score: Math.round(rawInterestPercentage),
        strengths: strengths.map((s) => s.name),
        skill_gaps: skillGaps,
        matched_interests: matchedInterests,
        is_target_career: currentTargetCareerId === Number(career.id)
      };
    });

    // 8. Sort careers by compatibility score descending
    rankedRecommendations.sort((a, b) => b.compatibility_score - a.compatibility_score);

    res.status(200).json({
      status: 'success',
      has_completed_assessment: true,
      count: rankedRecommendations.length,
      data: rankedRecommendations
    });
  } catch (error) {
    console.error('Error calculating career recommendations:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to calculate career recommendations',
      error: error.message
    });
  }
});

// ==========================================
// TARGET CAREER SELECTION API Endpoints
// ==========================================

// 11. GET /api/target-career - Retrieve currently selected target career for user
app.get('/api/target-career', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT 
        utc.career_id,
        utc.selected_at,
        c.title,
        c.category,
        c.description,
        c.average_salary,
        c.outlook,
        c.responsibilities,
        c.recommended_projects
      FROM user_target_careers utc
      JOIN careers c ON utc.career_id = c.id
      WHERE utc.user_id = ?
    `;

    const [rows] = await pool.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(200).json({
        status: 'success',
        data: null,
        message: 'No target career selected yet.'
      });
    }

    const record = rows[0];
    let responsibilities = [];
    let projects = [];

    try {
      if (record.responsibilities) responsibilities = JSON.parse(record.responsibilities);
    } catch {
      responsibilities = record.responsibilities ? record.responsibilities.split('\n').filter(Boolean) : [];
    }

    try {
      if (record.recommended_projects) projects = JSON.parse(record.recommended_projects);
    } catch {
      projects = record.recommended_projects ? record.recommended_projects.split('\n').filter(Boolean) : [];
    }

    res.status(200).json({
      status: 'success',
      data: {
        ...record,
        responsibilities,
        recommended_projects: projects
      }
    });
  } catch (error) {
    console.error('Error fetching target career:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch target career from database',
      error: error.message
    });
  }
});

// 12. PUT /api/target-career - Set or change the user's selected target career
app.put('/api/target-career', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { career_id } = req.body;

    if (!career_id) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid career_id.'
      });
    }

    const [careerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [Number(career_id)]);
    if (careerRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Career with ID ${career_id} not found.`
      });
    }

    const career = careerRows[0];

    // 1. Upsert into user_target_careers
    await pool.query(
      `INSERT INTO user_target_careers (user_id, career_id)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE career_id = VALUES(career_id), selected_at = CURRENT_TIMESTAMP`,
      [userId, Number(career_id)]
    );

    // 2. Sync to student_profiles
    await pool.query(
      'UPDATE student_profiles SET target_career_id = ? WHERE user_id = ?',
      [Number(career_id), userId]
    );

    res.status(200).json({
      status: 'success',
      message: `"${career.title}" selected as your Target Career in MySQL!`,
      data: {
        career_id: career.id,
        title: career.title,
        category: career.category,
        description: career.description,
        average_salary: career.average_salary,
        outlook: career.outlook
      }
    });
  } catch (error) {
    console.error('Error setting target career:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to save target career in database',
      error: error.message
    });
  }
});

// ==========================================
// ROADMAP & PROGRESS TRACKING API Endpoints
// ==========================================

// 13. GET /api/progress - Retrieve authenticated user's roadmap progress stats & records
app.get('/api/progress', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch user's target career
    const [targetRows] = await pool.query(
      'SELECT career_id FROM user_target_careers WHERE user_id = ?',
      [userId]
    );

    let targetCareerId = targetRows.length > 0 ? targetRows[0].career_id : null;
    if (!targetCareerId) {
      const [profileRows] = await pool.query(
        'SELECT target_career_id FROM student_profiles WHERE user_id = ?',
        [userId]
      );
      if (profileRows.length > 0 && profileRows[0].target_career_id) {
        targetCareerId = profileRows[0].target_career_id;
      }
    }

    // 2. Fetch all user progress entries
    const [progressRows] = await pool.query(
      `SELECT up.roadmap_step_id, up.status, up.updated_at, rs.roadmap_id, rs.step_order, rs.title
       FROM user_progress up
       JOIN roadmap_steps rs ON up.roadmap_step_id = rs.id
       WHERE up.user_id = ?`,
      [userId]
    );

    const stepProgressMap = {};
    progressRows.forEach((row) => {
      stepProgressMap[row.roadmap_step_id] = row.status;
    });

    // 3. If target career exists, calculate specific roadmap progress
    let totalSteps = 0;
    let completedCount = 0;
    let inProgressCount = 0;
    let notStartedCount = 0;

    if (targetCareerId) {
      const [roadmapRows] = await pool.query(
        'SELECT id FROM roadmaps WHERE career_id = ?',
        [targetCareerId]
      );

      if (roadmapRows.length > 0) {
        const roadmapId = roadmapRows[0].id;
        const [stepsRows] = await pool.query(
          `SELECT rs.id, COALESCE(up.status, 'Not Started') AS status
           FROM roadmap_steps rs
           LEFT JOIN user_progress up ON rs.id = up.roadmap_step_id AND up.user_id = ?
           WHERE rs.roadmap_id = ?
           ORDER BY rs.step_order ASC`,
          [userId, roadmapId]
        );

        totalSteps = stepsRows.length;
        stepsRows.forEach((step) => {
          if (step.status === 'Completed') completedCount++;
          else if (step.status === 'In Progress') inProgressCount++;
          else notStartedCount++;
        });
      }
    }

    const completionPercentage = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

    res.status(200).json({
      status: 'success',
      data: {
        target_career_id: targetCareerId,
        total_steps: totalSteps,
        completed_count: completedCount,
        in_progress_count: inProgressCount,
        not_started_count: notStartedCount,
        completion_percentage: completionPercentage,
        step_progress: stepProgressMap
      }
    });
  } catch (error) {
    console.error('Error fetching user progress:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve user progress',
      error: error.message
    });
  }
});

// 14. PUT /api/progress/:stepId - Update the progress status of a specific roadmap step
app.put('/api/progress/:stepId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { stepId } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['Not Started', 'In Progress', 'Completed'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid status. Status must be one of: "Not Started", "In Progress", or "Completed".'
      });
    }

    // Verify step exists
    const [stepRows] = await pool.query('SELECT * FROM roadmap_steps WHERE id = ?', [stepId]);
    if (stepRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Roadmap step with ID ${stepId} not found.`
      });
    }

    const step = stepRows[0];

    // Upsert into user_progress
    const upsertQuery = `
      INSERT INTO user_progress (user_id, roadmap_step_id, status)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        status = VALUES(status),
        updated_at = CURRENT_TIMESTAMP
    `;

    await pool.query(upsertQuery, [userId, Number(stepId), status]);

    res.status(200).json({
      status: 'success',
      message: `Step "${step.title}" updated to "${status}" in MySQL!`,
      data: {
        step_id: Number(stepId),
        title: step.title,
        status,
        updated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error updating progress:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update step progress in database',
      error: error.message
    });
  }
});

// 15. GET /api/roadmap - Retrieve roadmap for currently authenticated student's target career
app.get('/api/roadmap', optionalAuth, async (req, res) => {
  try {
    const userId = req.user ? req.user.id : null;

    let targetCareerId = null;
    if (userId) {
      const [targetRows] = await pool.query(
        'SELECT career_id FROM user_target_careers WHERE user_id = ?',
        [userId]
      );
      if (targetRows.length > 0) {
        targetCareerId = targetRows[0].career_id;
      } else {
        const [profileRows] = await pool.query(
          'SELECT target_career_id FROM student_profiles WHERE user_id = ?',
          [userId]
        );
        if (profileRows.length > 0 && profileRows[0].target_career_id) {
          targetCareerId = profileRows[0].target_career_id;
        }
      }
    }

    if (!targetCareerId) {
      return res.status(200).json({
        status: 'success',
        data: null,
        message: 'No target career selected yet. Please explore and choose a career to view its roadmap.'
      });
    }

    // Fetch Career and Roadmap details
    const [careerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [targetCareerId]);
    if (careerRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Target career not found.'
      });
    }

    const career = careerRows[0];

    const [roadmapRows] = await pool.query(
      'SELECT * FROM roadmaps WHERE career_id = ?',
      [targetCareerId]
    );

    if (roadmapRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `No roadmap found for career "${career.title}".`
      });
    }

    const roadmap = roadmapRows[0];

    // Fetch all roadmap steps joined with user progress
    let stepsQuery = `
      SELECT 
        rs.id, rs.step_order, rs.title, rs.description, rs.difficulty, rs.estimated_time, rs.key_skills, rs.prerequisite_step_id,
        COALESCE(up.status, 'Not Started') AS status,
        up.updated_at AS progress_updated_at
      FROM roadmap_steps rs
      LEFT JOIN user_progress up ON rs.id = up.roadmap_step_id AND up.user_id = ?
      WHERE rs.roadmap_id = ?
      ORDER BY rs.step_order ASC
    `;

    const [steps] = await pool.query(stepsQuery, [userId || 0, roadmap.id]);

    let completedCount = 0;
    let inProgressCount = 0;
    let notStartedCount = 0;

    steps.forEach((s) => {
      if (s.status === 'Completed') completedCount++;
      else if (s.status === 'In Progress') inProgressCount++;
      else notStartedCount++;
    });

    const completionPercentage = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

    res.status(200).json({
      status: 'success',
      data: {
        career: {
          id: career.id,
          title: career.title,
          category: career.category,
          average_salary: career.average_salary,
          outlook: career.outlook,
          description: career.description
        },
        roadmap: {
          id: roadmap.id,
          title: roadmap.title,
          description: roadmap.description,
          total_estimated_weeks: roadmap.total_estimated_weeks
        },
        total_steps: steps.length,
        completed_count: completedCount,
        in_progress_count: inProgressCount,
        not_started_count: notStartedCount,
        completion_percentage: completionPercentage,
        steps
      }
    });
  } catch (error) {
    console.error('Error fetching target career roadmap:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve career roadmap',
      error: error.message
    });
  }
});

// 16. GET /api/roadmap/:careerId - Retrieve roadmap for a specific career with user progress
app.get('/api/roadmap/:careerId', optionalAuth, async (req, res) => {
  try {
    const { careerId } = req.params;
    const userId = req.user ? req.user.id : null;

    const [careerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [careerId]);
    if (careerRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Career with ID ${careerId} not found.`
      });
    }

    const career = careerRows[0];

    const [roadmapRows] = await pool.query(
      'SELECT * FROM roadmaps WHERE career_id = ?',
      [careerId]
    );

    if (roadmapRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `No roadmap found for career "${career.title}".`
      });
    }

    const roadmap = roadmapRows[0];

    let stepsQuery = `
      SELECT 
        rs.id, rs.step_order, rs.title, rs.description, rs.difficulty, rs.estimated_time, rs.key_skills, rs.prerequisite_step_id,
        COALESCE(up.status, 'Not Started') AS status,
        up.updated_at AS progress_updated_at
      FROM roadmap_steps rs
      LEFT JOIN user_progress up ON rs.id = up.roadmap_step_id AND up.user_id = ?
      WHERE rs.roadmap_id = ?
      ORDER BY rs.step_order ASC
    `;

    const [steps] = await pool.query(stepsQuery, [userId || 0, roadmap.id]);

    let completedCount = 0;
    let inProgressCount = 0;
    let notStartedCount = 0;

    steps.forEach((s) => {
      if (s.status === 'Completed') completedCount++;
      else if (s.status === 'In Progress') inProgressCount++;
      else notStartedCount++;
    });

    const completionPercentage = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

    res.status(200).json({
      status: 'success',
      data: {
        career: {
          id: career.id,
          title: career.title,
          category: career.category,
          average_salary: career.average_salary,
          outlook: career.outlook,
          description: career.description
        },
        roadmap: {
          id: roadmap.id,
          title: roadmap.title,
          description: roadmap.description,
          total_estimated_weeks: roadmap.total_estimated_weeks
        },
        total_steps: steps.length,
        completed_count: completedCount,
        in_progress_count: inProgressCount,
        not_started_count: notStartedCount,
        completion_percentage: completionPercentage,
        steps
      }
    });
  } catch (error) {
    console.error('Error fetching specific roadmap:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve career roadmap',
      error: error.message
    });
  }
});

// ==========================================
// CAREERS API Endpoints (Exploration & CRUD)
// ==========================================

// 17. GET /api/careers/:id - Detailed Career Exploration endpoint
app.get('/api/careers/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;

    const [careerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [id]);
    if (careerRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Career with ID ${id} not found.`
      });
    }

    const career = careerRows[0];

    let responsibilities = [];
    let projects = [];

    try {
      if (career.responsibilities) responsibilities = JSON.parse(career.responsibilities);
    } catch {
      responsibilities = career.responsibilities ? career.responsibilities.split('\n').filter(Boolean) : [];
    }

    try {
      if (career.recommended_projects) projects = JSON.parse(career.recommended_projects);
    } catch {
      projects = career.recommended_projects ? career.recommended_projects.split('\n').filter(Boolean) : [];
    }

    const [skillsRows] = await pool.query(`
      SELECT cs.skill_id, cs.required_level, cs.weight, s.name, s.category, s.description
      FROM career_skills cs
      JOIN skills s ON cs.skill_id = s.id
      WHERE cs.career_id = ?
      ORDER BY cs.weight DESC, cs.required_level DESC
    `, [id]);

    const [interestsRows] = await pool.query(`
      SELECT ci.interest_id, ci.required_level, ci.weight, i.name, i.category, i.description
      FROM career_interests ci
      JOIN interests i ON ci.interest_id = i.id
      WHERE ci.career_id = ?
      ORDER BY ci.weight DESC
    `, [id]);

    let userCompatibility = null;
    let isTargetCareer = false;

    if (userId) {
      const [targetRows] = await pool.query(
        'SELECT career_id FROM user_target_careers WHERE user_id = ?',
        [userId]
      );
      if (targetRows.length > 0 && Number(targetRows[0].career_id) === Number(id)) {
        isTargetCareer = true;
      }

      const [userSkillsRows] = await pool.query(
        'SELECT skill_id, rating FROM user_skills WHERE user_id = ?',
        [userId]
      );
      const userSkillsMap = new Map();
      userSkillsRows.forEach((r) => userSkillsMap.set(Number(r.skill_id), Number(r.rating)));

      const [userInterestsRows] = await pool.query(
        'SELECT interest_id, rating FROM user_interests WHERE user_id = ?',
        [userId]
      );
      const userInterestsMap = new Map();
      userInterestsRows.forEach((r) => userInterestsMap.set(Number(r.interest_id), Number(r.rating)));

      if (userSkillsRows.length > 0 || userInterestsRows.length > 0) {
        let totalSkillWeight = 0;
        let weightedSkillScoreSum = 0;
        const strengths = [];
        const skillGaps = [];

        for (const req of skillsRows) {
          const sid = Number(req.skill_id);
          const weight = Number(req.weight) || 1.0;
          const reqLevel = Number(req.required_level) || 7;
          const hasRated = userSkillsMap.has(sid);
          const userLevel = hasRated ? userSkillsMap.get(sid) : 1;

          const matchRatio = Math.min(userLevel / reqLevel, 1.0);
          weightedSkillScoreSum += matchRatio * weight;
          totalSkillWeight += weight;

          if (hasRated && userLevel >= reqLevel) {
            strengths.push({ name: req.name, user_level: userLevel, required_level: reqLevel });
          } else {
            skillGaps.push({ name: req.name, user_level: hasRated ? userLevel : 0, required_level: reqLevel, gap: reqLevel - (hasRated ? userLevel : 0) });
          }
        }

        const rawSkillPercentage = totalSkillWeight > 0
          ? (weightedSkillScoreSum / totalSkillWeight) * 100
          : 0;

        let totalInterestWeight = 0;
        let weightedInterestScoreSum = 0;
        const matchedInterests = [];

        for (const req of interestsRows) {
          const iid = Number(req.interest_id);
          const weight = Number(req.weight) || 1.0;
          const reqLevel = Number(req.required_level) || 7;
          const hasRated = userInterestsMap.has(iid);
          const userLevel = hasRated ? userInterestsMap.get(iid) : 1;

          const matchRatio = Math.min(userLevel / reqLevel, 1.0);
          weightedInterestScoreSum += matchRatio * weight;
          totalInterestWeight += weight;

          if (hasRated && userLevel >= 6) {
            matchedInterests.push(req.name);
          }
        }

        const rawInterestPercentage = totalInterestWeight > 0
          ? (weightedInterestScoreSum / totalInterestWeight) * 100
          : 0;

        const finalCompatibility = Math.round(
          (rawSkillPercentage * 0.60) + (rawInterestPercentage * 0.40)
        );

        userCompatibility = {
          compatibility_score: Math.max(0, Math.min(100, finalCompatibility)),
          skill_score: Math.round(rawSkillPercentage),
          interest_score: Math.round(rawInterestPercentage),
          strengths: strengths.map((s) => s.name),
          skill_gaps: skillGaps,
          matched_interests: matchedInterests
        };
      }
    }

    res.status(200).json({
      status: 'success',
      data: {
        id: career.id,
        title: career.title,
        category: career.category,
        description: career.description,
        average_salary: career.average_salary,
        outlook: career.outlook,
        responsibilities,
        recommended_projects: projects,
        required_skills: skillsRows,
        related_interests: interestsRows,
        user_compatibility: userCompatibility,
        is_target_career: isTargetCareer
      }
    });
  } catch (error) {
    console.error('Error fetching career detail:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve career details',
      error: error.message
    });
  }
});

// 18. GET /api/careers - Fetch all careers from MySQL
app.get('/api/careers', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM careers ORDER BY id ASC');
    res.status(200).json({
      status: 'success',
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching careers:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve careers from database',
      error: error.message
    });
  }
});

// 19. POST /api/careers - Add a new career to MySQL
app.post('/api/careers', async (req, res) => {
  try {
    const { title, description, category, average_salary, outlook, responsibilities, recommended_projects } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide title, description, and category for the career.'
      });
    }

    const query = `
      INSERT INTO careers (title, description, category, average_salary, outlook, responsibilities, recommended_projects)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      title.trim(),
      description.trim(),
      category.trim(),
      average_salary ? average_salary.trim() : null,
      outlook ? outlook.trim() : null,
      responsibilities ? JSON.stringify(responsibilities) : null,
      recommended_projects ? JSON.stringify(recommended_projects) : null
    ]);

    const [newCareerRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [result.insertId]);

    res.status(201).json({
      status: 'success',
      message: 'Career added successfully',
      data: newCareerRows[0]
    });
  } catch (error) {
    console.error('Error adding career:', error.message);
    if (error.errno === 1062) {
      return res.status(400).json({
        status: 'error',
        message: 'A career with this title already exists.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to insert career into database',
      error: error.message
    });
  }
});

// 20. PUT /api/careers/:id - Update career in MySQL
app.put('/api/careers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, average_salary, outlook } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide both career title and description to update.'
      });
    }

    const [existingRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Career with ID ${id} not found.`
      });
    }

    const current = existingRows[0];
    const updateQuery = `
      UPDATE careers
      SET title = ?, description = ?, category = ?, average_salary = ?, outlook = ?
      WHERE id = ?
    `;

    await pool.query(updateQuery, [
      title.trim(),
      description.trim(),
      category ? category.trim() : current.category,
      average_salary !== undefined ? (average_salary ? average_salary.trim() : null) : current.average_salary,
      outlook !== undefined ? (outlook ? outlook.trim() : null) : current.outlook,
      id
    ]);

    const [updatedRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [id]);

    res.status(200).json({
      status: 'success',
      message: 'Career updated successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error updating career:', error.message);
    if (error.errno === 1062) {
      return res.status(400).json({
        status: 'error',
        message: 'A career with this title already exists.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to update career in database',
      error: error.message
    });
  }
});

// 21. DELETE /api/careers/:id - Delete a career from MySQL
app.delete('/api/careers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.query('SELECT * FROM careers WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Career with ID ${id} not found.`
      });
    }

    await pool.query('DELETE FROM careers WHERE id = ?', [id]);

    res.status(200).json({
      status: 'success',
      message: `Career "${existingRows[0].title}" (ID #${id}) deleted successfully`,
      deletedId: Number(id)
    });
  } catch (error) {
    console.error('Error deleting career:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete career from database',
      error: error.message
    });
  }
});

// ==========================================
// SKILLS API Endpoints
// ==========================================

// 22. GET /api/skills - Fetch all skills from MySQL
app.get('/api/skills', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM skills ORDER BY id ASC');
    res.status(200).json({
      status: 'success',
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching skills:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve skills from database',
      error: error.message
    });
  }
});

// 23. POST /api/skills - Add a new skill to MySQL
app.post('/api/skills', async (req, res) => {
  try {
    const { name, category, description } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide both skill name and category.'
      });
    }

    const query = `
      INSERT INTO skills (name, category, description)
      VALUES (?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      name.trim(),
      category.trim(),
      description ? description.trim() : null
    ]);

    const [newSkillRows] = await pool.query('SELECT * FROM skills WHERE id = ?', [result.insertId]);

    res.status(201).json({
      status: 'success',
      message: 'Skill added successfully',
      data: newSkillRows[0]
    });
  } catch (error) {
    console.error('Error adding skill:', error.message);
    if (error.errno === 1062) {
      return res.status(400).json({
        status: 'error',
        message: 'A skill with this name already exists.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to insert skill into database',
      error: error.message
    });
  }
});

// ==========================================
// General Routes & Error Handling
// ==========================================
app.get('/', (req, res) => {
  res.json({
    name: 'CareerCompass REST API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      dashboard: 'GET /api/dashboard',
      auth: 'POST /api/register, POST /api/login, GET /api/me',
      profile: 'GET /api/profile, PUT /api/profile',
      assessment: 'GET /api/assessment, POST /api/assessment/skills, POST /api/assessment/interests',
      recommendations: 'GET /api/career-recommendations',
      targetCareer: 'GET /api/target-career, PUT /api/target-career',
      careerExploration: 'GET /api/careers/:id',
      roadmap: 'GET /api/roadmap, GET /api/roadmap/:careerId',
      progress: 'GET /api/progress, PUT /api/progress/:stepId',
      careers: 'GET /api/careers, POST /api/careers, PUT /api/careers/:id, DELETE /api/careers/:id',
      skills: 'GET /api/skills, POST /api/skills'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error'
  });
});

// Start Server
app.listen(PORT, async () => {
  console.log(`🚀 CareerCompass backend running on port ${PORT}`);
  console.log(`📡 Health endpoint:        http://localhost:${PORT}/api/health`);
  console.log(`📊 Dashboard API:          http://localhost:${PORT}/api/dashboard`);
  console.log(`🔐 Auth API:               http://localhost:${PORT}/api/register & /api/login`);
  console.log(`🎓 Profile API:            http://localhost:${PORT}/api/profile`);
  console.log(`🎯 Assessment API:         http://localhost:${PORT}/api/assessment`);
  console.log(`🧭 Matching Engine API:    http://localhost:${PORT}/api/career-recommendations`);
  console.log(`⭐ Target Career API:      http://localhost:${PORT}/api/target-career`);
  console.log(`🗺️ Roadmap API:            http://localhost:${PORT}/api/roadmap & /api/roadmap/:careerId`);
  console.log(`📈 Progress API:           http://localhost:${PORT}/api/progress & /api/progress/:stepId`);
  console.log(`🔎 Career Detail API:      http://localhost:${PORT}/api/careers/:id`);
  console.log(`💼 Careers CRUD:           http://localhost:${PORT}/api/careers`);
  console.log(`🛠️ Skills API:             http://localhost:${PORT}/api/skills`);
  await testConnection();
});
