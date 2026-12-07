/* Site configuration — fill these in. Anything left null renders as a
   disabled "To be added" state instead of a dead link. */
export const SITE_CONFIG = {
  email: null,            // e.g. "you@example.com"
  linkedin: null,         // full URL, e.g. "https://www.linkedin.com/in/your-handle"
  github: "https://github.com/gyanendra-sahoo",
  resumeUrl: null,        // e.g. "assets/resume/Gyanendra-Sahoo-Resume.pdf"
  formEndpoint: null,     // optional: Formspree / Web3Forms endpoint URL for the contact form
  projects: {
    project1: { repo: null, demo: null }, // API Rate Limiting System
    project2: { repo: null, demo: null }, // API Monitoring System
    project3: { repo: null, demo: null }, // URL Shortener
    project4: { repo: null, demo: null }, // Personal Task Manager
    project5: { repo: null, demo: null }  // E-commerce Website
  }
};
