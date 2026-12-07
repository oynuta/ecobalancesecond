# EcoBalance

Smart resource monitoring for schools: landing page + dashboard in one static project (no build step).

## Structure
```
index.html            Landing page (entry point)
dashboard.html        Dashboard
assets/css/style.css  Shared styles
assets/js/app.js      Dashboard logic, calculations, SVG charts
vercel.json           Vercel config
```

## Run locally
Open `index.html` in a browser, or run `npx serve .` (or `python3 -m http.server`) and visit http://localhost:3000.

## Deploy on Vercel
1. Push this folder to a GitHub repo (or run `npx vercel` inside it).
2. Import the repo at vercel.com/new. Framework preset: **Other**. Leave build command and output directory empty.
3. Deploy. `/` shows the landing page and `/dashboard` the dashboard.

## How the data works
Enter **cumulative meter readings**. Consumption = difference from the previous reading; expenses = consumption × the price entered with the later reading. The first reading is a baseline. KPIs compare the last 30 days of data with the 30 days before. Eco Score = average of (target ÷ actual × 100, capped at 100) for water and electricity, last 30 days. Insights, alerts and recommendations are simple rules, not AI.
Sample data is generated in code and never mixed with your readings (stored in localStorage key `ecobalance_v2`).

## Implemented
Landing page, dashboard navigation, KPI cards, 4 overview charts, daily/weekly/monthly views, data-entry form with validation, calculations, targets, Eco Score, alerts, rule-based insights and recommendations, date-filtered monthly report, CSV export, print, localStorage, empty/loading/success states, responsive layout.

## Needs backend or hardware
Smart-meter / IoT integration, real-time data, accounts and roles, cloud storage, multi-school comparison, true AI insights, hourly usage analysis.
