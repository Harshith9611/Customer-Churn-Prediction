# Contributing to ChurnGuard AI

Thank you for contributing to ChurnGuard AI! To maintain code quality and compatibility, follow these guidelines.

---

## 1. Code Quality & Formatting
*   **Modular Architecture**: Keep routes clean and under 200 lines by extracting UI blocks into reusable components inside `src/components/`.
*   **No exposed secrets**: Read client credentials from `.env` variables using `import.meta.env` (Vite) and `os.getenv` (FastAPI).
*   **Type Safety**: Ensure clean compile states in TypeScript with zero errors.

---

## 2. ML & Backend Integration
*   Maintain backwards compatibility on `/predict`, `/train-model`, `/feature-importance`, and `/health` endpoints.
*   Log pre-processing pipeline events using standard logging utilities formatting outputs as structured JSON.
*   Ensure offline resilience: verify the frontend catches connection exceptions, falling back to local scoring rules (`src/lib/churn.ts`).
