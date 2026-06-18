# IEEE IECS 2026 Conference Website

This repository contains the complete full-stack website codebase for the **IEEE International Conference on Intelligent Electronics & Computational System (IECS 2026)**.

The website features a modern, premium public landing page with light/dark theme toggles, glassmorphism aesthetics, responsive layouts, a live countdown, and a secure, fully-featured Admin Dashboard backend to easily edit all conference content (tracks, keynote speakers, important dates, committee members, and registration fees).

---

## 🛠️ Technology Stack
*   **Frontend**: HTML5, Vanilla JavaScript, Premium CSS (Variables, Glassmorphism, Keyframe Animations)
*   **Backend**: Node.js, Express (Routing, Session Management, Static File Hosting)
*   **Database**: Local JSON Database (`data/db.json`) for zero-configuration, extreme portability, and easy backups.
*   **Image Management**: Multer-based local storage for keynote speaker headshot uploads.

---

## 🚀 Running Locally

Follow these steps to run the website on your local machine:

1.  **Install Node.js**: Ensure Node.js (version 14 or higher) is installed on your computer.
2.  **Navigate to Project Directory**:
    ```bash
    cd "asfakul project"
    ```
3.  **Install Dependencies**:
    ```bash
    npm install
    ```
4.  **Start the Server**:
    *   For normal mode:
        ```bash
        npm start
        ```
    *   The server will start at: `http://localhost:3000`

5.  **Admin Login Details**:
    *   **URL**: `http://localhost:3000/login.html`
    *   **Username**: `admin`
    *   **Password**: `admin123`
    *   *Note: You can change the admin password at any time via the Security tab in the Admin Dashboard.*

---

## 🌐 Deploying to Hostinger

Since this application requires a Node.js runtime for the admin editing functions, it must be deployed as a Node.js Application on Hostinger (either on their VPS hosting or cPanel Node.js Selector, depending on your plan).

### Option A: Deployment via Hostinger Node.js Selector (cPanel / hPanel)
1.  **Log in to Hostinger hPanel** and go to **Node.js** under the website hosting dashboard.
2.  **Create a Node.js Application**:
    *   Select Node.js version (18 or 20 is recommended).
    *   Set **Application Startup File** to `server.js`.
    *   Set **Application Directory** (e.g., `public_html` or a subdirectory).
3.  **Upload Codebase**:
    *   Compress the project files into a `.zip` file (exclude `node_modules` and any local temporary files).
    *   Use Hostinger's **File Manager** to upload and extract the `.zip` file into your application directory.
4.  **Install Packages**:
    *   In the Hostinger Node.js Dashboard, click on **Run npm install** or run it via SSH inside the application directory.
5.  **Restart App**:
    *   Click the **Restart** button in the Node.js panel to boot up the server.

### Option B: Deployment on Hostinger VPS
1.  Connect to your VPS server via SSH.
2.  Install Node.js and PM2 (Process Manager):
    ```bash
    sudo apt install nodejs npm
    sudo npm install -g pm2
    ```
3.  Clone or upload your codebase files to `/var/www/iecs26`.
4.  Navigate to folder, install packages and start using PM2:
    ```bash
    cd /var/www/iecs26
    npm install
    pm2 start server.js --name "iecs-website"
    pm2 startup
    pm2 save
    ```
5.  Set up Nginx as a reverse proxy to route traffic from port 80/443 to `http://localhost:3000`.

---

## 📂 Codebase Structure
*   `server.js`: Node.js Express server defining RESTful APIs and Multer configurations for headshot file uploads.
*   `data/db.json`: Local database file storing all editable texts and lists. (Backup this file to save your conference configurations).
*   `uploads/`: Folder containing uploaded speaker headshots.
*   `public/`:
    *   `index.html`: Public landing page showcasing dates, tracks, committees, and speakers.
    *   `login.html`: Admin login form.
    *   `admin.html`: Admin Control Panel containing editing tables and forms.
    *   `css/style.css`: The central styling document containing HSL custom colors and responsive rules.
    *   `js/main.js`: Public page script that fetches and binds db variables to UI elements.
    *   `js/admin.js`: Control Panel scripts processing CRUD actions and files uploads.
