# Setup Guide - Simplified Dashboard App

## 📋 Prerequisites

Before setting up the app, ensure you have:

- ✅ Node.js 18 or higher installed
- ✅ npm or yarn package manager
- ✅ Access to the SIS Revolution backend API
- ✅ Git (optional, for version control)

## 🚀 Step-by-Step Setup

### Step 1: Navigate to Project Directory

```bash
cd "/Users/jngissah/Documents/my codes/Shared-Admin-app/new-app"
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages:
- React and React DOM
- Material-UI components
- Recharts for charts
- Redux Toolkit for state management
- Axios for API calls

### Step 3: Configure API Connection

Edit `src/utils/constants.ts` (create if it doesn't exist):

```typescript
export const API_CONFIG = {
  BASE_URL: 'http://localhost:3008', // Change to your API URL
  TIMEOUT: 180000,
  // ... other configuration
};
```

### Step 4: Connect to Redux Store

Ensure the app can access the existing Redux store from the main app:

```typescript
// In your main App.js or index.js
import { Provider } from 'react-redux';
import { store } from './redux/store'; // Your existing store

// Wrap your app
<Provider store={store}>
  <YourApp />
</Provider>
```

### Step 5: Start Development Server

```bash
npm start
```

The app will open at `http://localhost:3000`

## 🔧 Configuration Options

### Environment Variables

Create a `.env` file in the root directory:

```env
REACT_APP_API_URL=http://localhost:3008
REACT_APP_SOCKET_URL=http://localhost:3008
REACT_APP_ENV=development
```

### API Endpoints

Ensure these endpoints are available in your backend:

- `/api/students/getstudentdata/` - Get students
- `/api/students/registerstudent` - Add student
- `/api/students/payfees/` - Process payment
- `/api/students/attendance` - Mark attendance
- `/api/class/getclassdata/` - Get classes
- `/api/expenditure/` - Add expense
- `/api/announcements/` - Send announcements

## 📦 Project Structure Setup

Create the following directory structure:

```
new-app/
├── src/
│   ├── components/
│   │   ├── Dashboard/
│   │   ├── Charts/
│   │   ├── Students/
│   │   ├── Financial/
│   │   ├── Attendance/
│   │   └── Communication/
│   ├── pages/
│   ├── services/
│   └── utils/
├── public/
├── package.json
└── README.md
```

## ✅ Verification Checklist

After setup, verify:

- [ ] Dependencies installed successfully
- [ ] API connection configured
- [ ] Redux store connected
- [ ] Development server starts without errors
- [ ] Can access dashboard
- [ ] Statistics display correctly
- [ ] Quick actions work
- [ ] Forms can be submitted

## 🐛 Common Issues

### Issue: Dependencies won't install

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### Issue: API calls failing

**Solution:**
- Check API URL in constants
- Verify backend server is running
- Check CORS settings on backend
- Verify authentication token

### Issue: Redux store not accessible

**Solution:**
- Ensure Provider wraps your app
- Check store import path
- Verify store structure matches

### Issue: Charts not rendering

**Solution:**
- Check if data exists in Redux
- Verify chart data format
- Check browser console for errors
- Ensure Recharts is installed

## 🔄 Updating the App

### Update Dependencies

```bash
npm update
```

### Update Specific Package

```bash
npm install package-name@latest
```

## 📝 Next Steps

After setup:

1. **Test Basic Functionality**
   - View dashboard
   - Check statistics
   - Test quick actions

2. **Customize Appearance**
   - Adjust colors
   - Modify layouts
   - Add custom components

3. **Add Features**
   - Create new charts
   - Add new actions
   - Implement new dialogs

4. **Deploy**
   - Build for production
   - Deploy to server
   - Configure environment variables

## 🆘 Getting Help

If you encounter issues:

1. Check the README.md file
2. Review error messages in console
3. Verify all prerequisites are met
4. Check API connectivity
5. Contact development team

---

**Setup Status**: Ready for development  
**Last Updated**: 2025
