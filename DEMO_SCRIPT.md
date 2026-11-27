# Airwise — Delhi Demo Script (3–4 Minutes)

**Location:** Delhi, India (loaded by default via Open-Meteo Air Quality API)  
**Tagline:** *Make every breath a better decision.*

---

## 0. Quick Setup (Before You Start)
1. Open the app — **Delhi, India** is already selected in the top bar (no location permission needed).
2. *(Optional)* Click **Personalize** in the top-right (or **Household Profile** in the sidebar) to show the 4-step onboarding:
   - Example Delhi persona: Working professional / student commuting at **8:00 AM**, outdoor walk/jog in the morning, family with children or elderly member, budget-conscious (no air purifier).

---

## 1. Today (`/`) — *"What should I do differently today?"*
- **Air Quality Overview Card:**
  - Point out the severity badge, forecast hour in `Asia/Kolkata`, and live **Modeled PM2.5** and **Modeled PM10** (`µg/m³`).
  - Highlight the **6-Hour Forecast Trend**, **AQI Standard / Dominant Pollutant**, and transparent **Data Source (Forecast-Based)** label (never fakes sensor readings).
  - If a vulnerable member is enabled in the profile, point out the conservative **vulnerability note**.
- **24-Hour Forecast Chart:**
  - Toggle between **PM2.5** and **PM10** to show how particulate levels rise/dip across the next 24 hours, with the **Now** reference line highlighted.
- **Your Day, Rewritten:**
  - Show how recommendations are aligned with the user's actual schedule (what to do, when, why, expected benefit, cost/difficulty, and an alternative).
  - Click **Mark done** on one card and show the **Cleaner-air actions today** and **Outdoor time shifted / avoided** counters update live.

---

## 2. Forecast (`/forecast`) — *Planning & "What If I Change This?"*
- **36-Hour Chart & Pollutant Breakdown:**
  - Show the extended **36-hour** PM2.5/PM10 trend and the 6-pollutant grid (**PM2.5, PM10, NO₂, O₃, SO₂, CO**), noting that any missing fields are honestly shown as `Unavailable`.
- **Best Time To... (Hourly Activity Window Planner):**
  - Click **Best time for a walk?** or **Best time to ventilate my home?** to show how Airwise ranks upcoming daytime hours using actual Open-Meteo PM2.5 forecasts and provides an indoor alternative when levels are high.
- **What If I Change This? (Routine Simulator):**
  - Test presets like **Outdoor jog → Indoor** or **Shift to cleaner hour**, or adjust minutes/hours manually.
  - Show the transparent **Exposure Proxy** comparison (`PM2.5 × outdoor hours`), absolute/percentage difference, and the clear note that it is a simplified comparison metric—not a clinical risk estimate.

---

## 3. My Home (`/my-home`) — *Indoor Air Rescue & Habits*
- **Cleaner-Air Habits (Last 7 Days):**
  - Show weekly **Actions completed**, **Active days**, **Outdoor time shifted**, and **Indoor sources reduced** (persisted in `localStorage`).
- **Indoor Air Rescue:**
  - Highlight practical, low-cost guidance tailored to the household's home type and budget (e.g., damp mopping instead of dry sweeping, reducing indoor smoke/cooking particles, brief ventilation only during cleaner windows).
- **Cleaner Commute Week:**
  - Click **Log cleaner commute** to record an anonymized local pledge for Delhi without sharing personal routines or health details.

---

## 4. Ask Airwise (`/ask`) — *Context-Aware Q&A*
- Click one or two quick-question chips relevant to Delhi:
  - *"I have to travel to college at 8 AM. What should I do?"*
  - *"My parents don't want to buy an air purifier. What can we do?"*
  - *"When should I open my windows today?"*
- Point out that every answer is grounded in **Delhi's live Open-Meteo hourly forecast** and the user's **saved household routine**, with general environmental guidance (not medical advice).

---

## Closing Line
> *"Airwise turns raw Delhi pollution forecasts into clear, budget-friendly daily decisions—showing not just how bad the air is, but what you can change today and why it helps."*
