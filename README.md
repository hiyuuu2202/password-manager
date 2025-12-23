# 🔐 Password Manager

> A secure, offline-first password manager with end-to-end encryption, built with vanilla JavaScript and Web Crypto API.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Security: AES-256](https://img.shields.io/badge/Security-AES--256--GCM-green.svg)]()
[![No Dependencies](https://img.shields.io/badge/Dependencies-None-orange.svg)]()

---

## ✨ Features

### 🔒 **Security First**
- **AES-256-GCM Encryption** - Military-grade encryption for your passwords
- **PBKDF2 Key Derivation** - 310,000 iterations with SHA-256
- **Zero-Knowledge Architecture** - Your master key never leaves your device
- **Local Storage Only** - No server, no cloud, complete privacy
- **Session-Based Access** - Automatic lock after 10 minutes of inactivity

### 🎨 **Modern UI/UX**
- **Responsive Design** - Works seamlessly on mobile, tablet, and desktop
- **Card Grid Layout** - Beautiful card-based interface for password entries
- **Smart Search** - Real-time filtering across apps, usernames, and notes
- **Smooth Animations** - Polished interactions with 60fps animations
- **Dark Theme** - Easy on the eyes with a professional dark color scheme

### 💪 **Powerful Functionality**
- **One-Click Copy** - Separate copy buttons for username and password
- **Show/Hide Password** - Toggle password visibility per entry
- **Auto-Generated Icons** - Visual app icons for quick recognition
- **Import/Export Backup** - Encrypted backup files for data portability
- **Mobile Share Sheet** - Native iOS/Android sharing for backups

---

## 🚀 Quick Start

### Prerequisites
- Modern web browser with Web Crypto API support (Chrome 37+, Firefox 34+, Safari 11+)
- Local web server (for development) or any static hosting

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/duchieutran/password-manager.git
cd password-manager
```

2. **Serve the files**
```bash
# Using Python 3
python -m http.server 8000

# Using Node.js http-server
npx http-server

# Or use any static file server
```

3. **Open in browser**
```
http://localhost:8000
```

### First Time Setup

1. Navigate to `index.html`
2. Create your master key (minimum 10 characters)
3. Confirm your master key
4. Click "Tạo Vault" to initialize

> ⚠️ **Important**: Your master key cannot be recovered. Store it safely!

---

## 📖 User Guide

### Creating Your First Entry

1. Click the **"+ Thêm mới"** button
2. Fill in the details:
   - **App/Website**: Name of the service (e.g., Gmail, Facebook)
   - **Username/Email**: Your login username
   - **Password**: Your password
   - **Notes** *(optional)*: Additional information (e.g., 2FA enabled)
3. Click **"Lưu"** to save

### Managing Entries

- **👁️ Show/Hide**: Click to reveal/hide password in card
- **📋 Copy Username**: Copy username to clipboard
- **📋 Copy Password**: Copy password to clipboard
- **✏️ Edit**: Modify entry details
- **🗑️ Delete**: Remove entry (with confirmation)

### Backup & Restore

#### Export Backup
1. Click **"📤 Export"** button
2. On mobile: Use share sheet to save to Files/iCloud/Drive
3. On desktop: File downloads automatically
4. Store backup file securely

#### Import Backup
1. Click **"📥 Import"** button
2. Select your backup JSON file
3. Confirm the import (⚠️ overwrites current data)
4. Re-login with the backup's master key

### Security Features

- **Auto-Lock**: Vault locks after 10 minutes of inactivity
- **Manual Lock**: Click 🔒 button anytime
- **Session-Based**: Master key stored only in session storage
- **Encrypted Backups**: Export files are fully encrypted

---

## 🏗️ Architecture

### File Structure

```
password-manager/
├── index.html          # Login/Setup page
├── home.html           # Main vault interface
├── style.css           # Global styles & animations
├── script.js           # Core logic & crypto functions
└── README.md           # Documentation
```

### Technology Stack

| Component | Technology |
|-----------|-----------|
| **Frontend** | Vanilla JavaScript (ES6+) |
| **Styling** | CSS3 with CSS Variables |
| **Encryption** | Web Crypto API |
| **Storage** | LocalStorage + SessionStorage |
| **Icons** | Emoji (no external dependencies) |

### Encryption Flow

```
Master Key → PBKDF2 (310k iterations) → AES-256 Key
                                           ↓
                              Encrypt/Decrypt Vault Data
                                           ↓
                              LocalStorage (encrypted)
```

### Data Structure

#### Metadata (localStorage: `vault_meta_v1`)
```json
{
  "version": 1,
  "kdf": "PBKDF2",
  "hash": "SHA-256",
  "iterations": 310000,
  "salt": "<base64>",
  "verifier": {
    "iv": "<base64>",
    "ciphertext": "<base64>"
  },
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```

#### Vault Data (localStorage: `vault_data_v1`)
```json
{
  "iv": "<base64>",
  "ciphertext": "<base64 encrypted JSON>"
}
```

#### Decrypted Vault Content
```json
{
  "version": 1,
  "entries": [
    {
      "id": "unique-id",
      "app": "Gmail",
      "username": "user@example.com",
      "password": "secure-password",
      "note": "Personal email",
      "createdAt": "ISO-8601",
      "updatedAt": "ISO-8601"
    }
  ]
}
```

---

## 🎨 Design System

### Color Palette

```css
Primary:    #5b8ff9  /* Blue */
Success:    #48bb78  /* Green */
Danger:     #f56565  /* Red */
Background: #0a0e1a  /* Dark Blue */
Card:       #141b2d  /* Lighter Dark */
```

### Animation System

- **Particles Background**: Flowing gradient animation (20s cycle)
- **Card Entrance**: Staggered scale-in (0.05s delay per item)
- **Toast Notifications**: Bounce-in with ripple effects
- **Header Shimmer**: Periodic light sweep effect
- **Icon Glow**: Pulsing glow around brand icon

### Responsive Breakpoints

- **Mobile**: < 768px (1 column, compact UI)
- **Tablet**: 768px - 1024px (2-3 columns)
- **Desktop**: > 1024px (3-4 columns, full features)

---

## 🔧 Configuration

### Adjust Security Parameters

In `script.js`, modify the KDF settings:

```javascript
const KDF_DEFAULT = {
  name: "PBKDF2",
  hash: "SHA-256",
  iterations: 310000,  // Increase for more security (slower)
  saltBytes: 16
};
```

### Change Auto-Lock Timer

In `script.js` (home page initialization):

```javascript
const IDLE_MS = 10 * 60 * 1000;  // 10 minutes in milliseconds
```

### Customize Toast Duration

In `script.js`:

```javascript
function showToast(message, type = 'info', duration = 3000) {
  // Change duration (milliseconds)
}
```

---

## 🛡️ Security Considerations

### ✅ Best Practices

1. **Strong Master Key**
   - Minimum 16 characters recommended
   - Mix of uppercase, lowercase, numbers, symbols
   - Use a passphrase: `Correct-Horse-Battery-Staple-2025!`

2. **Backup Strategy**
   - Export backups regularly
   - Store backups in secure locations (encrypted USB, password manager)
   - Test restore process periodically

3. **Device Security**
   - Use device lock screen (PIN/password/biometric)
   - Enable full-disk encryption
   - Keep browser up-to-date

### ⚠️ Limitations

- **No Password Recovery**: Lost master key = lost data (by design)
- **Browser Storage Limits**: ~5-10MB depending on browser
- **Local Access Only**: Not synced across devices
- **No Multi-User Support**: One vault per browser profile

### 🔍 Security Audit Checklist

- [x] End-to-end encryption (AES-256-GCM)
- [x] Secure key derivation (PBKDF2 310k iterations)
- [x] No plaintext storage
- [x] Session-based authentication
- [x] Auto-lock mechanism
- [x] Input validation
- [x] XSS protection (no eval, no innerHTML with user data)
- [x] CSRF protection (no external requests)

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/AmazingFeature`
3. Commit your changes: `git commit -m 'Add some AmazingFeature'`
4. Push to the branch: `git push origin feature/AmazingFeature`
5. Open a Pull Request

### Code Style Guidelines

- Use ES6+ features (const/let, arrow functions, async/await)
- Follow existing naming conventions
- Add comments for complex crypto operations
- Test on multiple browsers and devices

---

## 📋 Roadmap

### Planned Features

- [ ] Password strength indicator
- [ ] Auto-generate secure passwords
- [ ] Password history tracking
- [ ] Categories/folders for organization
- [ ] Favorite/starred entries
- [ ] Biometric authentication (WebAuthn)
- [ ] Browser extension
- [ ] Progressive Web App (PWA) support
- [ ] Multi-language support
- [ ] Dark/Light theme toggle

### Long-term Goals

- [ ] End-to-end encrypted cloud sync
- [ ] Cross-device QR code transfer
- [ ] Secure password sharing
- [ ] Breach monitoring integration
- [ ] Two-factor authentication storage

---

## 🐛 Troubleshooting

### Common Issues

**Q: I forgot my master key. Can I recover my passwords?**  
A: No, by design. The master key is never stored. Always keep backups and remember your master key.

**Q: Import isn't working on mobile**  
A: Make sure you're using Safari or Chrome. Some browsers restrict file access.

**Q: Auto-lock isn't triggering**  
A: Check browser settings for background processes. Some power-saving modes may interfere.

**Q: Backup file too large**  
A: Browser storage has limits (~5-10MB). Consider archiving old entries or splitting into multiple vaults.

**Q: Icons not showing correctly**  
A: Update your browser. Emoji support varies by OS and browser version.

### Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 37+ | ✅ Full Support |
| Firefox | 34+ | ✅ Full Support |
| Safari | 11+ | ✅ Full Support |
| Edge | 79+ | ✅ Full Support |
| Opera | 24+ | ✅ Full Support |

---

## 📄 License

This project is licensed under the MIT License - see below for details:

```
MIT License

Copyright (c) 2025 Trần Đức Hiếu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 👤 Author

**Trần Đức Hiếu**

- GitHub: [@duchieutran](https://github.com/duchieutran)
- Portfolio: [github.com/duchieutran](https://github.com/duchieutran)

---

## 🙏 Acknowledgments

- Inspired by modern password managers like 1Password and Bitwarden
- Built with Web Crypto API standards
- Design inspired by modern UI/UX trends
- Special thanks to the open-source community

---

## ⭐ Support

If you find this project useful, please consider:

- ⭐ Starring the repository
- 🐛 Reporting bugs and issues
- 💡 Suggesting new features
- 🤝 Contributing code improvements
- 📢 Sharing with others

---

## 📞 Contact

For questions, suggestions, or security concerns:

- Open an issue on GitHub
- Email: [Your contact email if you want to include]
- Discussion: Use GitHub Discussions

---

<div align="center">

**🔐 Keep Your Passwords Safe & Secure 🔐**

Made with ❤️ by Trần Đức Hiếu

[⬆ Back to Top](#-password-manager)

</div>