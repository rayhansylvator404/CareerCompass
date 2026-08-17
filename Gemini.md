
# CareerCompass Project Rules

Project:
CareerCompass: Intelligent Career Discovery, Navigation and Development Platform

Purpose:
A web application that helps students discover suitable careers based on skills, interests and preferences, then navigate toward a selected career through personalized roadmaps and progress tracking.

Technology:
- Frontend: React.js
- Backend: Express.js with Node.js
- Database: MySQL
- HTML/CSS
- JavaScript
- JWT authentication
- bcrypt password hashing
- REST APIs

Important:
- Do NOT use TypeScript.
- Do NOT use Next.js.
- Do NOT use Firebase.
- Do NOT use MongoDB.
- Do NOT use Gemini/OpenAI APIs for the core functionality.
- Use MySQL as the only main database.
- Keep the project simple enough for a university web application demonstration.
- Use clean, beginner-readable JavaScript.
- Separate frontend, backend and database.
- Use REST API architecture.
- Use environment variables for secrets.
- Never hardcode database passwords or JWT secrets.
- Do not install unnecessary libraries.

Core modules:
1. Authentication
2. Student Profile
3. Skill Assessment
4. Interest Assessment
5. Career Discovery
6. Career Matching
7. Career Selection
8. Career Roadmap
9. Learning Resources
10. Progress Tracking
11. Career Readiness Dashboard
12. Admin Management

Career Discovery:
The user may not know what career they want.
The system should collect skill ratings, interests, preferences and experience.
It should calculate compatibility scores for multiple careers and rank them.

Career Navigation:
If the user already knows the desired career, they can select it directly.
The system should show the required skills and roadmap toward that career.

Career Development:
Users can mark roadmap skills as Not Started, In Progress or Completed.
Progress must be stored in MySQL.

Architecture:
React frontend -> Express REST API -> MySQL database.

Coding rules:
- Before making major changes, inspect the existing project.
- Do not rewrite working modules unnecessarily.
- Do not change the technology stack.
- Do not create duplicate files or duplicate APIs.
- Reuse existing components and utilities where possible.
- After each feature, run/build/test the relevant part.
- If an error occurs, fix the error before moving to the next feature.
- Keep the UI professional, modern and responsive.