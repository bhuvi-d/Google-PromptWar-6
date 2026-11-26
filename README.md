# Airwise — Personalized AI Air Pollution & Winter Smog Assistant

> **Make every breath a better decision.**

## 1. Project Name
**Airwise**

## 2. Chosen Challenge Vertical
Environmental Health, Urban Resilience & Personalized Daily Decision Support (Winter Smog & Air Pollution).

## 3. Problem Statement
During winter smog episodes and urban pollution spikes, generic AQI numbers leave families guessing: *Can I jog at 7 AM? Should we open windows? What can we do at home if we cannot afford an air purifier?* People need transparent, routine-aware guidance grounded in real atmospheric data—not generic chatbot advice or alarmist dashboards.

## 4. Product Vision
Airwise integrates live Open-Meteo environmental forecasts with each household's daily schedule, commute, vulnerabilities, and budget to answer: *"What should I do differently today, why does it matter, and what impact could changing my routine have?"*

## 5. Key Features
- **Today Dashboard ("Your Day, Rewritten")**: Real-time modeled PM2.5, PM10, US/European AQI, 6-hour trend, and schedule-aligned daily recommendations.
- **Interactive Forecast & "Best Time To..." Planner**: 36-hour interactive Recharts visualization and activity-specific window ranking (*comparatively lower predicted pollution periods*).
- **"What If I Change This?" Simulator**: Compares an original routine against an alternative using a transparent Exposure Proxy (`PM2.5 × outdoor hours`).
- **Indoor Air Rescue**: Practical, budget-aware indoor particle, cooking, smoke-source, and forecast-driven ventilation recommendations.
- **Ask Airwise Assistant**: Context-aware conversational Q&A backed by a 6-stage pipeline and a full deterministic fallback when no AI API key is configured.
- **Household Action Tracker & Cleaner Commute Week**: LocalStorage-persisted habit tracking and anonymized local community pledges.

## 6. System Architecture
```
Browser (Next.js App Router + React + Tailwind + Recharts)
  ├── LocalStorage (UserProfile, CompletedActions, CommunityPledges)
  ├── /api/geocode       ──► Open-Meteo Geocoding API
  ├── /api/air-quality   ──► Open-Meteo Air Quality API (CAMS Model)
  └── /api/ask           ──► 1. Data Retrieval
                             2. Zod Data Validation
                             3. Deterministic Recommendation Engine
                             4. Context Assembly
                             5. Configurable LLM (Gemini / OpenAI) or Deterministic Fallback
                             6. Response Validation
```

## 7. Data Sources & API Documentation
- **Air Quality**: [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (`https://air-quality-api.open-meteo.com/v1/air-quality`), retrieving current & hourly `pm2_5`, `pm10`, `ozone`, `nitrogen_dioxide`, `sulphur_dioxide`, `carbon_monoxide`, `us_aqi`, and `european_aqi` with `timezone=auto`.
- **Geocoding**: [Open-Meteo Geocoding API](https://geocoding-api.open-meteo.com/v1/search) for city/country search, plus optional browser GPS geolocation.
- **Default Demo City**: Delhi, India (`28.6139, 77.2090`) when no location is selected.

## 8. Decision Engine
Located in `src/lib/recommendations/engine.ts` and `src/lib/air-quality/interpretation.ts`:
- Categorizes air quality using PM2.5 (µg/m³) primarily (PM10 fallback if missing), applying a conservative 0.8× threshold multiplier when children, older adults, or respiratory-sensitive household members are present.
- Aligns exercise, errand, and commute recommendations with the user's actual `workStartTime`–`workEndTime` and `commuteType` (skipping commute rules for `work_from_home`).
- Evaluates ventilation strictly from the hourly forecast rather than time-of-day heuristics.

## 9. Personalization
Supports overlapping household characteristics (working professionals/students, families with children, elderly/respiratory-sensitive members, budget-conscious households) via a skippable 4-step onboarding modal stored in `localStorage`.

## 10. AI Architecture
Implemented in `src/lib/ai/assistant.ts` and `src/app/api/ask/route.ts`:
- Separates data retrieval, Zod validation, deterministic rule evaluation, context assembly, LLM explanation (`GEMINI_API_KEY` or `OPENAI_API_KEY`), and response validation.
- Never fabricates pollution readings; falls back transparently to deterministic templates when no AI key is set.

## 11. Impact Calculation & Limitations
- **Exposure Proxy** (`src/lib/simulator/exposure.ts`): `Sum(PM2.5 µg/m³ × outdoor duration in hours)`.
- **Explicit Limitations**: Simplified comparison metric; does not represent inhaled dose, breathing rate, mask filtration, indoor infiltration, or clinical risk.
- **Disclaimer**: Airwise provides general environmental information and is not a medical diagnosis or substitute for professional medical advice.

## 12. Privacy & Security Considerations
- API keys remain strictly server-side (`process.env`).
- `.env*` files are excluded via `.gitignore`.
- User profiles and sensitive household flags are stored locally in the browser (`localStorage`) for the MVP.
- `/api/ask` includes Zod input validation and per-IP rate limiting.

## 13. Installation Instructions
```bash
git clone <repo-url>
cd challenge-4
npm install
```

## 14. Environment Variables
Copy `.env.example` to `.env.local` if you want to enable optional LLM explanations:
```env
AI_PROVIDER=auto
GEMINI_API_KEY=
OPENAI_API_KEY=
```
The app runs completely without any API keys using its deterministic fallback engine.

## 15. Local Development Instructions
```bash
npm run dev
```
Open `http://localhost:3000`.

## 16. How to Run Tests
```bash
npm test
npm run typecheck
npm run lint
```

## 17. Known Limitations
- Open-Meteo provides atmospheric model forecasts (~11–40 km grid resolution), not hyperlocal street-level sensor readings.
- Indoor air quality is not directly measured without an indoor particulate sensor.
- Community "Cleaner Commute Week" pledges are stored locally on the device in this MVP.

## 18. Future Enhancements
- Integration with local ground-level reference monitoring networks (e.g., CPCB/OpenAQ) alongside CAMS forecasts.
- Optional indoor low-cost sensor pairing and push notifications for cleaner ventilation windows.

## 19. Screenshots
- *Today Dashboard*: Air Quality Overview, 24h Hourly Forecast Chart, and "Your Day, Rewritten" cards.
- *Forecast & Simulator*: 36h Pollutant Breakdown, "Best Time To..." Planner, and "What If I Change This?" Exposure Proxy Simulator.
- *My Home & Ask Airwise*: Budget-aware Indoor Air Rescue, Weekly Action Tracker, and Context-Aware Assistant.
