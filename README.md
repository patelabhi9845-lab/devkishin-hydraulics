# Devkishin Hydraulics Website

A responsive 3D-inspired industrial website with orange/black styling and a password-protected admin panel.

## Requirements
- Node.js 18 or newer
- VS Code

## Run locally
1. Extract the ZIP and open the `devkishin-hydraulics` folder in VS Code.
2. Open the VS Code terminal (**Terminal > New Terminal**).
3. Run `npm install`.
4. Copy `.env.example` to a new file named `.env`.
5. Edit `.env` and set your own `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a long random `SESSION_SECRET`.
6. Run `npm start`.
7. Open `http://localhost:3000` in your browser.
8. Admin panel: `http://localhost:3000/admin`.

## Admin panel
- Sign in using the credentials you set in `.env`.
- Add, edit and delete products.
- Upload JPG, PNG, WEBP or GIF product images (max 5 MB), or paste an image URL.
- View and delete customer enquiries.

## Business details included
- Phone: +91 76009 41896
- Address: 20, Parmeshwar Estate, GIDC, Gujarat, India

## Before publishing online
- Use HTTPS and set `NODE_ENV=production`.
- Use a strong unique session secret and admin password.
- Use a persistent disk for `data/` and `uploads/`; this starter stores data in local JSON files.
- Configure a persistent session store for production instead of Express MemoryStore.
- Confirm the exact full business address and replace the sample product photos/details with your real catalogue.
