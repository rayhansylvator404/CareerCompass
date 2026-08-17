-- ==========================================================
-- CareerCompass Database Schema
-- Schema definition with core tables, profile, assessment, career matching, exploration, target career, roadmaps, and progress tracking
-- ==========================================================

CREATE DATABASE IF NOT EXISTS careercompass;
USE careercompass;

-- ----------------------------------------------------------
-- 1. Users Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- 2. Careers Table (Includes responsibilities & projects)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS careers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    average_salary VARCHAR(50),
    outlook VARCHAR(100),
    responsibilities TEXT,
    recommended_projects TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- 3. Student Profiles Table (Includes target_career_id)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    full_name VARCHAR(100),
    university VARCHAR(150),
    department VARCHAR(100),
    semester VARCHAR(50),
    cgpa VARCHAR(20),
    experience TEXT,
    bio TEXT,
    target_career_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (target_career_id) REFERENCES careers(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- 4. User Target Career Selection Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_target_careers (
    user_id INT PRIMARY KEY,
    career_id INT NOT NULL,
    selected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 5. Roadmaps Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS roadmaps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    career_id INT NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    total_estimated_weeks INT DEFAULT 24,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 6. Roadmap Steps Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS roadmap_steps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roadmap_id INT NOT NULL,
    step_order INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    difficulty ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Beginner',
    estimated_time VARCHAR(50) NOT NULL DEFAULT '2 weeks',
    key_skills VARCHAR(255),
    prerequisite_step_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_roadmap_step_order (roadmap_id, step_order),
    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE,
    FOREIGN KEY (prerequisite_step_id) REFERENCES roadmap_steps(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- 7. User Roadmap Progress Tracking Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    roadmap_step_id INT NOT NULL,
    status ENUM('Not Started', 'In Progress', 'Completed') NOT NULL DEFAULT 'Not Started',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_step (user_id, roadmap_step_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (roadmap_step_id) REFERENCES roadmap_steps(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 8. Skills Table (Master Skills Catalog)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- 9. Interests Table (Master Interests Catalog)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS interests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- 10. User Skills Ratings Table (1 to 10 scale)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    skill_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_skill (user_id, skill_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 11. User Interests Ratings Table (1 to 10 scale)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_interests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    interest_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_interest (user_id, interest_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 12. Career Skills Requirements Table (Weights & Required Levels)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    career_id INT NOT NULL,
    skill_id INT NOT NULL,
    required_level INT NOT NULL DEFAULT 7 CHECK (required_level >= 1 AND required_level <= 10),
    weight DECIMAL(4,2) NOT NULL DEFAULT 1.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_career_skill (career_id, skill_id),
    FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 13. Career Interests Relevance Table (Weights & Target Levels)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_interests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    career_id INT NOT NULL,
    interest_id INT NOT NULL,
    required_level INT NOT NULL DEFAULT 7 CHECK (required_level >= 1 AND required_level <= 10),
    weight DECIMAL(4,2) NOT NULL DEFAULT 1.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_career_interest (career_id, interest_id),
    FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
    FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE
);

-- ==========================================================
-- Sample Seed Data
-- ==========================================================

-- Seed Careers
INSERT INTO careers (id, title, description, category, average_salary, outlook, responsibilities, recommended_projects) VALUES
(1, 'Frontend Developer', 'Specializes in creating interactive, user-centric web applications, stateful components, and responsive user interfaces.', 'Software Engineering', '$90,000 - $125,000', 'High Growth (15% in next decade)', 
'["Build modular, performant single-page applications (SPAs) using React and modern JavaScript.", "Translate Figma and UI/UX wireframes into responsive and accessible HTML/CSS components.", "Integrate client applications with RESTful and GraphQL backend microservices.", "Optimize page load times, asset caching, and client-side rendering performance.", "Collaborate with product designers and backend engineers in agile sprints."]',
'["Interactive E-Commerce Dashboard with real-time cart state management and Stripe checkout.", "Collaborative Kanban Task Board featuring drag-and-drop mechanics and local persistence.", "Data Visualization Portal displaying live crypto/stock trends with charting libraries.", "Accessible Portfolio Website with dark mode toggle and dynamic project filtering."]'),

(2, 'Backend Developer', 'Architects server-side business logic, robust database systems, background queues, and high-performance REST APIs.', 'Software Engineering', '$95,000 - $135,000', 'High Growth (17% in next decade)',
'["Design and implement scalable RESTful APIs and microservice endpoints with Node.js/Express.", "Structure relational MySQL databases, write complex SQL queries, and optimize index performance.", "Implement secure JWT authentication, role-based access control (RBAC), and password encryption.", "Handle asynchronous tasks, caching layers with Redis, and message queues.", "Write automated unit and integration tests to ensure system reliability."]',
'["Multi-Tenant REST API with JWT authentication, role permissions, and MySQL data partitioning.", "Real-Time Chat & Notification Service utilizing WebSockets and Redis pub/sub.", "Automated File Processing & Storage Pipeline with async queue workers.", "Payment & Subscription Billing Gateway with webhook verification and logging."]'),

(3, 'Data Scientist', 'Analyzes massive datasets, applies statistical modeling, and extracts actionable predictive insights using machine learning.', 'Data & AI', '$105,000 - $145,000', 'Very High Growth (35% in next decade)',
'["Clean, transform, and preprocess large-scale structured and unstructured data.", "Perform exploratory data analysis (EDA) and identify predictive statistical trends.", "Train regression, classification, and clustering machine learning models.", "Build interactive data storytelling dashboards and communicate findings to stakeholders.", "Validate predictive accuracy with rigorous cross-validation and hypothesis testing."]',
'["Customer Churn Prediction Model with feature importance analysis and ROC curve evaluation.", "Student Academic Performance Predictor based on demographic and assessment indicators.", "Housing Price Forecasting Engine using multi-variable regression and statistical modeling.", "Automated Exploratory Data Analysis (EDA) Toolkit with automated PDF report generation."]'),

(4, 'Machine Learning Engineer', 'Designs, trains, tests, and deploys scalable machine learning algorithms and neural network architectures in production.', 'Data & AI', '$120,000 - $165,000', 'Exponential Growth (40% in next decade)',
'["Design, train, fine-tune, and evaluate deep learning and neural network architectures.", "Build scalable end-to-end MLOps deployment pipelines for model serving.", "Optimize model latency, quantization, and batch inference in production environments.", "Monitor deployed models for data drift, concept drift, and performance degradation.", "Research and implement state-of-the-art NLP, computer vision, or recommendation algorithms."]',
'["End-to-End Image Classification API with TensorFlow/PyTorch and Dockerized inference service.", "NLP Sentiment & Summarization Service with transformer fine-tuning and REST API wrapper.", "Recommendation System for Course Discovery using collaborative filtering and matrix factorization.", "Automated MLOps Pipeline featuring CI/CD automated model retraining and drift monitoring."]'),

(5, 'DevOps Engineer', 'Automates cloud infrastructure, continuous integration and deployment (CI/CD) pipelines, and system reliability.', 'Infrastructure & Cloud', '$110,000 - $150,000', 'High Growth (22% in next decade)',
'["Design and manage Infrastructure as Code (IaC) using Terraform or CloudFormation.", "Configure robust CI/CD automation pipelines for continuous testing and automated deployments.", "Orchestrate containerized applications using Docker and Kubernetes clusters.", "Implement comprehensive observability, log aggregation, and real-time alert systems.", "Enforce cloud infrastructure security, network VPC configurations, and zero-downtime releases."]',
'["Automated Multi-Stage CI/CD Pipeline with GitHub Actions, Docker builds, and automated testing.", "Kubernetes Cluster Deployment with auto-scaling, ingress routing, and health checks.", "Infrastructure as Code (IaC) Repository provisioning AWS/GCP resources with Terraform.", "Centralized Monitoring & Logging Stack integrating Prometheus, Grafana, and alerting hooks."]'),

(6, 'Cybersecurity Engineer', 'Protects critical network infrastructure, mitigates security threats, encrypts data, and audits systems against vulnerabilities.', 'Information Security', '$100,000 - $140,000', 'Very High Growth (32% in next decade)',
'["Conduct vulnerability assessments, threat modeling, and penetration testing on systems.", "Design network defense strategies, firewalls, and intrusion detection systems (IDS/IPS).", "Enforce encryption standards, secure key management, and data protection compliance.", "Respond to and investigate security incidents, performing root-cause forensic analysis.", "Review codebase architectures and API designs to prevent OWASP Top 10 vulnerabilities."]',
'["Automated Security Vulnerability Scanner checking web apps for OWASP Top 10 flaws.", "Encrypted File Sharing Service with client-side RSA/AES cryptography and zero-knowledge proof.", "Network Intrusion & Anomaly Detection System analyzing live packet capture logs.", "Role-Based Access Control (RBAC) & Multi-Factor Authentication (MFA) Security Framework."]')
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  description = VALUES(description),
  category = VALUES(category),
  average_salary = VALUES(average_salary),
  outlook = VALUES(outlook),
  responsibilities = VALUES(responsibilities),
  recommended_projects = VALUES(recommended_projects);

-- Seed Core Assessment Skills
INSERT IGNORE INTO skills (name, category, description) VALUES
('Programming', 'Core Technical', 'Proficiency in writing clean, modular code in modern programming languages.'),
('Problem Solving', 'Analytical', 'Ability to analyze algorithmic challenges and devise optimal solutions.'),
('Mathematics', 'Quantitative', 'Foundational discrete math, statistics, calculus, and linear algebra concepts.'),
('Database', 'Data Management', 'Designing relational schemas, writing SQL queries, and optimizing indexes.'),
('Web Development', 'Software Development', 'Building frontend interfaces and backend API services for the web.'),
('Networking', 'Systems & Infrastructure', 'Understanding TCP/IP, DNS, routing, protocols, and network architectures.'),
('Research', 'Exploration & Analysis', 'Investigating emerging technologies, reading literature, and running experiments.'),
('System Design', 'Architecture', 'Designing scalable, distributed, reliable, and fault-tolerant software systems.'),
('Communication', 'Interpersonal', 'Effectively conveying complex technical ideas to technical and non-technical peers.'),
('Creativity', 'Design & Innovation', 'Applying inventive thinking, visual aesthetics, and novel approaches to problem-solving.');

-- Seed Core Assessment Interests
INSERT IGNORE INTO interests (name, category, description) VALUES
('Application Development', 'Software Engineering', 'Building web, desktop, and mobile user-facing applications and services.'),
('Data Analysis', 'Data & Analytics', 'Extracting actionable insights and visualizations from complex data sets.'),
('Artificial Intelligence', 'AI & Machine Learning', 'Developing predictive models, deep learning, NLP, and intelligent algorithms.'),
('Cybersecurity', 'Security & Defense', 'Securing systems against breaches, analyzing vulnerabilities, and cryptography.'),
('Cloud and DevOps', 'Cloud Infrastructure', 'Automating CI/CD pipelines, container orchestration, and serverless hosting.'),
('UI/UX Design', 'Design & Experience', 'Crafting intuitive user interfaces, visual design systems, and user testing.'),
('Research', 'Academic & Applied Research', 'Conducting scientific inquiry, publishing findings, and technological innovation.'),
('Hardware and IoT', 'Embedded & Hardware', 'Interfacing microcontrollers, sensors, IoT devices, and embedded systems.');

-- Link Career Requirements
INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 1, id, 9, 2.0 FROM skills WHERE name = 'Web Development' UNION ALL
SELECT 1, id, 8, 1.5 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 1, id, 8, 1.5 FROM skills WHERE name = 'Creativity' UNION ALL
SELECT 1, id, 7, 1.0 FROM skills WHERE name = 'Problem Solving' UNION ALL
SELECT 1, id, 7, 1.0 FROM skills WHERE name = 'Communication';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 1, id, 9, 2.0 FROM interests WHERE name = 'Application Development' UNION ALL
SELECT 1, id, 9, 2.0 FROM interests WHERE name = 'UI/UX Design';

INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 2, id, 9, 2.0 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 2, id, 9, 2.0 FROM skills WHERE name = 'Database' UNION ALL
SELECT 2, id, 8, 1.5 FROM skills WHERE name = 'System Design' UNION ALL
SELECT 2, id, 8, 1.5 FROM skills WHERE name = 'Problem Solving' UNION ALL
SELECT 2, id, 8, 1.0 FROM skills WHERE name = 'Web Development';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 2, id, 9, 2.0 FROM interests WHERE name = 'Application Development' UNION ALL
SELECT 2, id, 8, 1.5 FROM interests WHERE name = 'Cloud and DevOps';

INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 3, id, 9, 2.0 FROM skills WHERE name = 'Mathematics' UNION ALL
SELECT 3, id, 8, 1.5 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 3, id, 8, 1.5 FROM skills WHERE name = 'Database' UNION ALL
SELECT 3, id, 8, 1.5 FROM skills WHERE name = 'Research' UNION ALL
SELECT 3, id, 8, 1.0 FROM skills WHERE name = 'Problem Solving';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 3, id, 10, 2.0 FROM interests WHERE name = 'Data Analysis' UNION ALL
SELECT 3, id, 9, 1.5 FROM interests WHERE name = 'Artificial Intelligence' UNION ALL
SELECT 3, id, 8, 1.0 FROM interests WHERE name = 'Research';

INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 4, id, 9, 2.0 FROM skills WHERE name = 'Mathematics' UNION ALL
SELECT 4, id, 9, 2.0 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 4, id, 8, 1.5 FROM skills WHERE name = 'Research' UNION ALL
SELECT 4, id, 8, 1.5 FROM skills WHERE name = 'Problem Solving' UNION ALL
SELECT 4, id, 7, 1.0 FROM skills WHERE name = 'System Design';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 4, id, 10, 2.0 FROM interests WHERE name = 'Artificial Intelligence' UNION ALL
SELECT 4, id, 8, 1.5 FROM interests WHERE name = 'Data Analysis' UNION ALL
SELECT 4, id, 8, 1.0 FROM interests WHERE name = 'Research';

INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 5, id, 9, 2.0 FROM skills WHERE name = 'System Design' UNION ALL
SELECT 5, id, 8, 2.0 FROM skills WHERE name = 'Networking' UNION ALL
SELECT 5, id, 7, 1.5 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 5, id, 8, 1.0 FROM skills WHERE name = 'Problem Solving' UNION ALL
SELECT 5, id, 7, 1.0 FROM skills WHERE name = 'Database';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 5, id, 10, 2.0 FROM interests WHERE name = 'Cloud and DevOps' UNION ALL
SELECT 5, id, 7, 1.0 FROM interests WHERE name = 'Application Development';

INSERT IGNORE INTO career_skills (career_id, skill_id, required_level, weight)
SELECT 6, id, 9, 2.0 FROM skills WHERE name = 'Networking' UNION ALL
SELECT 6, id, 8, 2.0 FROM skills WHERE name = 'System Design' UNION ALL
SELECT 6, id, 9, 1.5 FROM skills WHERE name = 'Problem Solving' UNION ALL
SELECT 6, id, 7, 1.0 FROM skills WHERE name = 'Programming' UNION ALL
SELECT 6, id, 7, 1.0 FROM skills WHERE name = 'Communication';

INSERT IGNORE INTO career_interests (career_id, interest_id, required_level, weight)
SELECT 6, id, 10, 2.0 FROM interests WHERE name = 'Cybersecurity' UNION ALL
SELECT 6, id, 7, 1.0 FROM interests WHERE name = 'Cloud and DevOps' UNION ALL
SELECT 6, id, 7, 1.0 FROM interests WHERE name = 'Research';

-- Seed Roadmaps
INSERT INTO roadmaps (id, career_id, title, description, total_estimated_weeks) VALUES
(1, 1, 'Frontend Web Developer Roadmap', 'A structured step-by-step roadmap from web foundations to advanced component architectures, state management, and production-ready React applications.', 22),
(2, 2, 'Backend & Server Architecture Roadmap', 'Comprehensive path covering programming logic, database engineering, RESTful APIs, JWT authentication, and scalable microservices.', 24),
(3, 3, 'Data Science & Statistical Modeling Roadmap', 'End-to-end curriculum spanning Python analytics, applied statistics, exploratory data analysis, and predictive modeling.', 24),
(4, 4, 'Machine Learning Engineering & MLOps Roadmap', 'Advanced path focusing on deep neural networks, model optimization, PyTorch/TensorFlow, and production MLOps deployment pipelines.', 26),
(5, 5, 'DevOps & Cloud Infrastructure Roadmap', 'Industry-proven roadmap covering Linux administration, containerization, Kubernetes orchestration, CI/CD, and Terraform.', 24),
(6, 6, 'Cybersecurity & Defense Engineering Roadmap', 'Rigorous pathway covering network protocols, defensive architecture, vulnerability scanning, OWASP Top 10, and cryptography.', 24)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), total_estimated_weeks = VALUES(total_estimated_weeks);

-- Seed Roadmap Steps
INSERT IGNORE INTO roadmap_steps (roadmap_id, step_order, title, description, difficulty, estimated_time, key_skills) VALUES
(1, 1, 'HTML5 & Semantic Web Structure', 'Master semantic elements, document outline, forms, accessibility (ARIA), and SEO foundations.', 'Beginner', '1 week', 'HTML5, Web Accessibility, Semantic Markup'),
(1, 2, 'Modern CSS3, Flexbox & CSS Grid', 'Design responsive layouts, custom properties, responsive breakpoints, animations, and modern CSS.', 'Beginner', '2 weeks', 'CSS3, Flexbox, CSS Grid, Responsive Design'),
(1, 3, 'Modern JavaScript (ES6+) Core', 'Variables, scope, arrow functions, destructuring, modules, array methods (map, filter, reduce), and closures.', 'Beginner', '3 weeks', 'JavaScript, ES6+, Functional Programming'),
(1, 4, 'DOM Manipulation & Async JavaScript', 'Events, event bubbling, Fetch API, Promises, async/await, and browser storage (localStorage).', 'Intermediate', '2 weeks', 'DOM API, Async/Await, Fetch API, JSON'),
(1, 5, 'React.js Foundations & Component Architecture', 'JSX, functional components, props, state, component lifecycle with useEffect, and custom hooks.', 'Intermediate', '3 weeks', 'React.js, Component Design, React Hooks'),
(1, 6, 'State Management & Client-Side Routing', 'React Router, context API, global state handling, URL parameters, and protected navigation.', 'Intermediate', '2 weeks', 'React Router, Context API, Client Routing'),
(1, 7, 'REST API Integration & Async State Handling', 'Consuming REST APIs, loading states, error boundaries, optimistic UI updates, and caching.', 'Intermediate', '2 weeks', 'REST APIs, Axios/Fetch, Error Handling'),
(1, 8, 'Modern Build Tools & Version Control', 'Vite, npm package management, Git branching workflows, GitHub collaboration, and linting.', 'Intermediate', '1 week', 'Vite, Git & GitHub, NPM, ESLint'),
(1, 9, 'Frontend Performance Optimization & Testing', 'Code splitting, lazy loading, Web Vitals, performance profiling, and unit testing basics.', 'Advanced', '2 weeks', 'Performance Tuning, Web Vitals, Unit Testing'),
(1, 10, 'Full Capstone Application & Portfolio Deployment', 'Build a production-grade single-page application and deploy to Vercel/Netlify with CI/CD.', 'Advanced', '4 weeks', 'Production Deployment, CI/CD, Portfolio Project'),

(2, 1, 'Programming Logic & Core Syntax', 'Control flow, loops, functions, modular architecture, and clean code principles.', 'Beginner', '2 weeks', 'JavaScript/Node.js, Algorithms, Debugging'),
(2, 2, 'Object-Oriented Programming (OOP)', 'Classes, inheritance, encapsulation, polymorphism, abstraction, and design patterns.', 'Beginner', '2 weeks', 'OOP Principles, Class Design, Modularity'),
(2, 3, 'Data Structures & Algorithmic Problem Solving', 'Arrays, Hash Maps, Stacks, Queues, Trees, Big-O notation, and algorithmic efficiency.', 'Intermediate', '3 weeks', 'Data Structures, Big-O Notation, Algorithms'),
(2, 4, 'Relational Database Engineering & MySQL', 'Relational schemas, normalization, joins, indexing, transactions (ACID), and query optimization.', 'Intermediate', '3 weeks', 'MySQL, Relational Schema, SQL Joins, Indexing'),
(2, 5, 'Node.js & Express.js Server Architecture', 'Event loop, HTTP module, middleware pattern, error handling pipelines, and request routing.', 'Intermediate', '3 weeks', 'Node.js, Express.js, Middleware Architecture'),
(2, 6, 'RESTful API Design & Data Validation', 'HTTP verbs, status codes, query parameters, payload validation, and REST architectural constraints.', 'Intermediate', '2 weeks', 'REST APIs, Payload Validation, HTTP Standards'),
(2, 7, 'Authentication, JWT & Security Hardening', 'Password hashing (bcrypt), JSON Web Tokens, role-based authorization, CORS, and SQL injection prevention.', 'Intermediate', '2 weeks', 'JWT Auth, Bcrypt, Web Security, RBAC'),
(2, 8, 'Scalable System Design & Architecture', 'Caching strategies, horizontal scaling, database connection pooling, and microservice decoupling.', 'Advanced', '3 weeks', 'System Design, Caching, Connection Pooling'),
(2, 9, 'Message Queues, Caching & Asynchronous Tasks', 'Redis caching, background job queues, and asynchronous worker processing.', 'Advanced', '2 weeks', 'Redis, Background Queues, Async Workers'),
(2, 10, 'Production Project Deployment & Job Readiness', 'Build and deploy a secure, database-backed enterprise API with logging, health checks, and Docker.', 'Advanced', '2 weeks', 'Production Deployment, Docker, API Monitoring'),

(3, 1, 'Python for Data Science & Jupyter Environments', 'Python syntax, virtual environments, Jupyter Notebooks, and data structures for scientific computing.', 'Beginner', '2 weeks', 'Python 3, Jupyter, Scientific Python'),
(3, 2, 'Applied Linear Algebra, Calculus & Statistics', 'Probability distributions, hypothesis testing, p-values, matrix operations, and regression calculus.', 'Intermediate', '3 weeks', 'Linear Algebra, Statistics, Hypothesis Testing'),
(3, 3, 'Data Manipulation with Pandas & NumPy', 'Vectorized arrays, DataFrames, multi-indexing, handling missing values, filtering, and merging datasets.', 'Intermediate', '3 weeks', 'Pandas, NumPy, Data Cleaning, Wrangling'),
(3, 4, 'SQL & Relational Querying for Analytics', 'Aggregations, window functions, CTEs, subqueries, and analytical data extraction from MySQL.', 'Intermediate', '2 weeks', 'SQL for Analytics, Window Functions, CTEs'),
(3, 5, 'Exploratory Data Analysis (EDA) & Visualization', 'Matplotlib, Seaborn, identifying outliers, correlation matrices, and distribution visualizations.', 'Intermediate', '2 weeks', 'EDA, Seaborn, Matplotlib, Data Viz'),
(3, 6, 'Classical Machine Learning with Scikit-Learn', 'Linear & Logistic Regression, Decision Trees, Random Forests, K-Means, and KNN models.', 'Advanced', '3 weeks', 'Scikit-Learn, Supervised Learning, Clustering'),
(3, 7, 'Feature Engineering & Model Validation', 'Feature scaling, one-hot encoding, K-fold cross-validation, hyperparameter tuning, and ROC-AUC.', 'Advanced', '2 weeks', 'Feature Engineering, Cross-Validation, Metrics'),
(3, 8, 'Deep Learning Foundations', 'Perceptrons, neural networks, activation functions, backpropagation, and loss functions.', 'Advanced', '3 weeks', 'Neural Networks, Deep Learning Basics'),
(3, 9, 'Applied Predictive Modeling Capstone Project', 'End-to-end data pipeline from raw dataset ingestion to validated predictive model.', 'Advanced', '3 weeks', 'Predictive Modeling, End-to-End Pipeline'),
(3, 10, 'Data Storytelling, Dashboards & Presentation', 'Creating executive dashboards, reporting actionable insights, and deploying Streamlit apps.', 'Advanced', '1 week', 'Streamlit, Data Storytelling, Dashboards'),

(4, 1, 'Python Engineering & Algorithmic Foundations', 'Object-oriented Python, generator functions, memory efficiency, and vectorization.', 'Beginner', '2 weeks', 'Python 3, Vectorization, Data Structures'),
(4, 2, 'Mathematical Foundations for Deep Learning', 'Multivariate calculus, gradients, chain rule, linear algebra, and probability theory.', 'Intermediate', '3 weeks', 'Calculus, Gradients, Matrix Math'),
(4, 3, 'Supervised & Unsupervised Learning Algorithms', 'Support Vector Machines, Gradient Boosting (XGBoost/LightGBM), and Dimensionality Reduction (PCA).', 'Intermediate', '3 weeks', 'XGBoost, PCA, Ensemble Methods'),
(4, 4, 'Deep Learning with PyTorch & TensorFlow', 'Tensors, autograd, custom neural network modules, optimizers (Adam, SGD), and GPU acceleration.', 'Advanced', '4 weeks', 'PyTorch, TensorFlow, CUDA Acceleration'),
(4, 5, 'Computer Vision & Natural Language Processing', 'Convolutional Neural Networks (CNNs), Recurrent Networks (LSTMs), and Transformer architectures.', 'Advanced', '3 weeks', 'CNNs, Transformers, NLP, HuggingFace'),
(4, 6, 'Model Optimization & Quantization', 'Model pruning, FP16/INT8 quantization, ONNX runtime conversion, and inference latency reduction.', 'Advanced', '2 weeks', 'ONNX, Quantization, Latency Optimization'),
(4, 7, 'MLOps Deployment & Containerized Serving', 'FastAPI model inference endpoints, Docker containerization, and batch prediction pipelines.', 'Advanced', '3 weeks', 'FastAPI, Docker, Model Serving'),
(4, 8, 'Continuous Training & CI/CD for Machine Learning', 'Automated model retraining pipelines, dataset versioning with DVC, and model registry tracking.', 'Advanced', '2 weeks', 'MLflow, DVC, CI/CD for ML'),
(4, 9, 'End-to-End Production ML System Capstone', 'Architect and deploy a live machine learning service with monitoring and automated failover.', 'Advanced', '3 weeks', 'Production ML Architecture, Capstone'),
(4, 10, 'Production Monitoring & Drift Detection', 'Monitoring data drift, concept drift, latency anomalies, and automated model alerts.', 'Advanced', '1 week', 'Drift Detection, Observability, Alerting'),

(5, 1, 'Linux System Administration & Bash Scripting', 'File permissions, process management, systemd services, SSH key security, and automation scripts.', 'Beginner', '2 weeks', 'Linux CLI, Bash Scripting, SSH Security'),
(5, 2, 'Computer Networking & Internet Protocols', 'TCP/IP model, DNS resolution, HTTP/HTTPS, SSL/TLS certificates, load balancing, and firewalls.', 'Beginner', '2 weeks', 'Networking Protocols, DNS, SSL/TLS, Firewalls'),
(5, 3, 'Git Branching Strategies & Repository Workflows', 'Git rebase, merge conflict resolution, feature branching (GitFlow), and automated commit hooks.', 'Beginner', '1 week', 'Git Workflows, GitFlow, Pre-commit Hooks'),
(5, 4, 'Containerization with Docker', 'Writing Dockerfiles, multi-stage builds, container networking, volumes, and docker-compose stacks.', 'Intermediate', '3 weeks', 'Docker, Multi-stage Builds, Docker Compose'),
(5, 5, 'Container Orchestration with Kubernetes', 'Pods, Deployments, Services, Ingress controllers, ConfigMaps, Secrets, and Helm packaging.', 'Advanced', '4 weeks', 'Kubernetes, Helm, Ingress Routing'),
(5, 6, 'Continuous Integration & Deployment (CI/CD)', 'Building automated build/test/deploy pipelines using GitHub Actions and GitLab CI.', 'Intermediate', '3 weeks', 'GitHub Actions, CI/CD Pipelines, Automation'),
(5, 7, 'Infrastructure as Code (IaC) with Terraform', 'Terraform state management, providers, modules, variables, and cloud infrastructure provisioning.', 'Advanced', '3 weeks', 'Terraform, IaC, Cloud Provisioning'),
(5, 8, 'Cloud Architecture (AWS / GCP Fundamentals)', 'VPCs, EC2/Compute Engine, S3 Cloud Storage, IAM policies, and serverless compute.', 'Advanced', '3 weeks', 'Cloud Architecture, VPCs, IAM Policies'),
(5, 9, 'Monitoring, Logging & Observability', 'Prometheus metrics collection, Grafana visualization dashboards, and log aggregation.', 'Advanced', '2 weeks', 'Prometheus, Grafana, Log Aggregation'),
(5, 10, 'Site Reliability & Zero-Downtime Releases', 'Blue-Green deployments, Canary rollouts, automated rollback strategies, and disaster recovery.', 'Advanced', '1 week', 'SRE, Canary Releases, Zero-Downtime'),

(6, 1, 'Network Security Protocols & Packet Analysis', 'OSI model, Wireshark packet capture, TCP handshake analysis, subnetting, and port scanning.', 'Beginner', '2 weeks', 'Wireshark, Packet Analysis, Network Protocols'),
(6, 2, 'Operating System Security & Hardening', 'Linux file permissions, sudoers configuration, Windows Active Directory basics, and auditing.', 'Beginner', '2 weeks', 'OS Hardening, Active Directory, Security Auditing'),
(6, 3, 'Applied Cryptography & Secure Communications', 'Symmetric (AES) & Asymmetric (RSA/ECC) encryption, hashing (SHA-256), PKI, and digital certificates.', 'Intermediate', '2 weeks', 'Cryptography, AES, RSA, PKI Certificates'),
(6, 4, 'Information Security Governance & Threat Modeling', 'CIA Triad, STRIDE threat modeling, NIST cybersecurity framework, and security policy design.', 'Intermediate', '2 weeks', 'Threat Modeling, NIST Framework, CIA Triad'),
(6, 5, 'Web Application Security & OWASP Top 10', 'SQL Injection, XSS, CSRF, Broken Access Control, SSRF, and secure header configuration.', 'Intermediate', '3 weeks', 'OWASP Top 10, Web Security, SQLi, XSS Defense'),
(6, 6, 'Vulnerability Assessment & Penetration Testing', 'Nmap network scanning, Burp Suite proxy interception, automated vulnerability discovery, and reporting.', 'Advanced', '3 weeks', 'Burp Suite, Nmap, Penetration Testing'),
(6, 7, 'Network Defense, Firewalls & IDS/IPS Systems', 'Configuring pfSense firewalls, Snort IDS rule authoring, and network anomaly detection.', 'Advanced', '3 weeks', 'Firewalls, Snort IDS/IPS, Network Defense'),
(6, 8, 'Security Information & Event Management (SIEM)', 'Log parsing, correlation rules, incident triage, and real-time security alerting.', 'Advanced', '3 weeks', 'SIEM, Log Correlation, Incident Triage'),
(6, 9, 'Incident Response & Digital Forensics', 'Memory forensics, disk image analysis, timeline reconstruction, and forensic chain of custody.', 'Advanced', '2 weeks', 'Incident Response, Digital Forensics, Volatility'),
(6, 10, 'Security Architecture & Capstone Defense Lab', 'Build a secure multi-tier network enclave with defense-in-depth security hardening.', 'Advanced', '2 weeks', 'Security Architecture, Defense-in-Depth, Capstone');
