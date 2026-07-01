# 🛡️ RoverCare Strategic Animal Rescue Network

RoverCare is a high-performance, real-time tactical coordination platform designed for animal rescue operations. It synchronizes Admins, Team Leads, and Volunteers into a unified command structure to ensure no animal is left behind.

---

## 🚀 Rapid Deployment Guide

To get the RoverCare network operational on your local machine, follow these tactical protocols:

### 1. 📡 Initialize the Backend Hub
The Backend Node manages the database, real-time socket connections, and tactical routing.

```bash
cd backend
npm install
node server.js
```
*The server will initialize on port **5000**.*

### 2. 💻 Deploy the Command Dashboard
The Frontend provides the visual interface for all operational ranks (Admins, Leads, Volunteers).

```bash
cd frontend
npm install
npm run dev
```
*The dashboard will go live at **http://localhost:5173**.*

---

## 📊 Tactical Data Assets

We have included a comprehensive data set for system validation and stress testing:

*   **Location:** `backend/structured_test_data.json`
*   **Contents:** This file contains pre-mapped tactical data including:
    *   **Strategic Wards:** Coverage data for regional squads.
    *   **Operative Profiles:** Sample volunteer and lead credentials.
    *   **Field Intel:** Sample rescue reports for Ariyalur and other command nodes.

---

## 🛡️ Operational Ranks

| Rank | Primary Role |
| :--- | :--- |
| **Admin** | Oversight, Squad Creation, and Sector Management. |
| **Team Lead** | Operational Command, Mission Assignment, and Squad Performance. |
| **Volunteer** | Field Reconnaissance, Rescue Execution, and Status Reporting. |

---

## 🛰️ Key Technologies
*   **Logic:** Node.js / Express.js
*   **Database:** MongoDB (Distributed Tactical Grid)
*   **Real-time:** Socket.io (Instant Mission Alerts)
*   **Interface:** React / Vite (Cyber-Slate Aesthetic)

---

**Safe operations. For the animals. For the team.** 🐾🏛️🚀
