# Case Management System Setup Guide

## 📋 Overview

A **backoffice case management system** for the payments team that automatically creates cases when customers breach risk thresholds. The system monitors metrics like chargeback rates, refund rates, TPV spikes, and risk scores.

## 🗂️ Files Created

### Backend (Node.js)
- `backend/case-server.js` - Express API server with SQLite database
- `setup-case-management.js` - Database initialization script
- `test-case-api.js` - API testing script

### Frontend (React)
- `src/pages/CaseManagementPage.js` - Main case management UI
- `src/pages/CaseManagementPage.css` - Styling for case management

### Python Scripts
- `threshold_monitor.py` - Automated threshold monitoring and case creation

### Updated Files
- `package.json` - Added new dependencies and scripts

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Database & Sample Data
```bash
npm run setup-cases
```

### 3. Start the Case Management API Server
```bash
npm run case-server
```
Server will run on `http://localhost:3001`

### 4. Test the API (Optional)
```bash
npm run test-api
```

### 5. Add Route to Your React App

Add this route to your existing React Router setup:

```javascript
// In your App.js or routing file
import CaseManagementPage from './pages/CaseManagementPage';

// Add this route
<Route path="/case-management" element={<CaseManagementPage />} />
```

### 6. Create Test Data & Monitor
```bash
# Create sample customer data with threshold breaches
npm run simulate

# Run the threshold monitor to create cases
npm run monitor
```

### 7. Access the Case Management System
- Start your React app: `npm start`
- Navigate to: `http://localhost:3000/case-management`

## 🔧 How It Works

### 1. **Threshold Monitoring**
The Python script `threshold_monitor.py` checks customer metrics against predefined thresholds:

- **Chargeback Rate**: High (2%+), Medium (1%+)
- **Refund Rate**: High (10%+), Medium (5%+)  
- **TPV Spikes**: High ($300k+), Medium ($150k+)
- **Risk Score**: High (80+), Medium (60+)

### 2. **Case Creation**
When thresholds are breached, cases are automatically created with:
- Customer information
- Breach details
- Priority level
- Current vs threshold values

### 3. **Case Management UI**
The React interface provides:
- **Dashboard**: Summary metrics and case counts
- **Case Queue**: Filterable list of all cases
- **Case Details**: Individual case management with actions
- **Workflow**: Status updates, assignments, and notes

### 4. **Case Actions**
Team members can:
- Update case status (Open → In Progress → Closed)
- Change priority levels
- Assign cases to team members
- Add action logs (emails, calls, reviews, etc.)
- Add notes and comments

## 🗄️ Database Schema

### Tables Created:
- **cases**: Main case records
- **case_actions**: Action history and logs  
- **customer_metrics**: Customer risk metrics

## 🎯 Integration with Existing Dashboard

To integrate with your current risk dashboard:

### Option 1: Add Navigation Link
In your existing navigation, add:
```javascript
<Link to="/case-management">Case Management</Link>
```

### Option 2: Dashboard Widget
Add a "Recent Cases" widget to your main dashboard:
```javascript
// In DashboardPage.js
const [recentCases, setRecentCases] = useState([]);

useEffect(() => {
  fetch('http://localhost:3001/api/cases?status=Open')
    .then(res => res.json())
    .then(data => setRecentCases(data.slice(0, 5)));
}, []);

// Display recent cases in a widget
```

## 📊 Customization

### Adjust Thresholds
Edit `threshold_monitor.py` to modify the threshold values:
```python
THRESHOLDS = {
    "chargeback_rate": {"high": 2.0, "medium": 1.0},
    "refund_rate": {"high": 10.0, "medium": 5.0},
    # ... modify as needed
}
```

### Add New Case Types
1. Update thresholds in `threshold_monitor.py`
2. Add new case type options in the UI filter dropdown
3. Update the case creation logic

### Automation
Set up the threshold monitor to run automatically:
```bash
# Add to crontab for every 15 minutes
*/15 * * * * cd /path/to/your/project && python3 threshold_monitor.py
```

## 🧪 Testing

### Manual Testing Flow:
1. Run `npm run setup-cases` to create database
2. Run `npm run simulate` to add test customers  
3. Start case server: `npm run case-server`
4. Run `npm run test-api` to verify API works
5. Start React app and navigate to `/case-management`

### Sample Test Customers Created:
- **CUST001 (TechStart Inc)**: Medium chargeback breach
- **CUST002 (BigCorp Ltd)**: High TPV spike  
- **CUST003 (RiskyBiz Co)**: Multiple breaches (High priority)
- **CUST004 (GoodClient)**: All metrics good (no cases)
- **CUST005 (SpikyCo)**: TPV + refund issues

## 🔄 Workflow Example

1. **Automated Detection**: Python script detects CUST003 has 2.8% chargeback rate (> 2% threshold)
2. **Case Creation**: API creates high-priority chargeback case
3. **Team Review**: Payments team sees case in queue
4. **Investigation**: Team member opens case, reviews customer metrics
5. **Action**: Team member calls customer, logs "phone_call" action
6. **Resolution**: Account limits adjusted, case marked as closed
7. **History**: All actions and timeline preserved

## 🚨 Important Notes

- **API Server**: Must be running on port 3001 for frontend to work
- **Database**: SQLite file created in `backend/cases.db`
- **Python**: Requires Python 3 with `requests` library (`pip3 install requests`)
- **CORS**: Already configured for local development

## 🔧 Troubleshooting

### Common Issues:

1. **API Connection Failed**
   - Ensure case server is running: `npm run case-server`
   - Check port 3001 is available

2. **Database Errors**
   - Delete `backend/cases.db` and run `npm run setup-cases` again

3. **Python Script Issues**
   - Install requests: `pip3 install requests`
   - Ensure API server is running before running monitor

4. **Frontend Errors**
   - Check console for CORS issues
   - Verify API endpoints are accessible

## 🎉 You're Ready!

The case management system is now integrated with your risk dashboard. The payments team can now:
- ✅ Automatically detect threshold breaches
- ✅ Create and manage cases efficiently  
- ✅ Track all customer interactions
- ✅ Monitor team performance and case resolution
- ✅ Maintain audit trails for compliance

Start with `npm run case-server` and explore the case management interface!
