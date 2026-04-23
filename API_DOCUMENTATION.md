# API Documentation - Simplified Dashboard App

## 🔌 API Integration Guide

This document describes all API endpoints used by the simplified dashboard app.

---

## Base Configuration

```typescript
BASE_URL: 'http://localhost:3008'
TIMEOUT: 180000 (3 minutes)
```

All API calls require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## 📚 API Endpoints

### Students

#### Get All Students
```http
POST /api/students/getstudentdata/
```

**Request Body:**
```json
{
  "status": "Active",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
[
  {
    "_id": "student-id",
    "lastname": "Doe",
    "othernames": "John",
    "class_": "Grade 1",
    "finance": [...],
    "attendance": [...]
  }
]
```

#### Register New Student
```http
POST /api/students/registerstudent
```

**Request Body:**
```json
{
  "lastname": "Doe",
  "othernames": "John",
  "gender": "Male",
  "dateofbirth": "2010-01-01",
  "class_": "Grade 1",
  "parentname": "Jane Doe",
  "parentphone": "1234567890",
  "parentemail": "parent@example.com",
  "address": "123 Main St",
  "schoolID": "your-school-id",
  "status": "Active"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Student registered successfully",
  "data": { ... }
}
```

#### Process Payment
```http
POST /api/students/payfees/
```

**Request Body:**
```json
{
  "studentID": "student-id",
  "amountpaid": 500.00,
  "paymentmethod": "Cash",
  "receiptnumber": "RCP-123456",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": { ... }
}
```

#### Mark Attendance
```http
POST /api/students/attendance
```

**Request Body:**
```json
{
  "attendance": [
    {
      "studentID": "student-id-1",
      "status": "Present",
      "date": "2025-01-15"
    },
    {
      "studentID": "student-id-2",
      "status": "Absent",
      "date": "2025-01-15"
    }
  ],
  "class": "Grade 1",
  "date": "2025-01-15",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Attendance marked successfully"
}
```

---

### Classes

#### Get All Classes
```http
POST /api/class/getclassdata/
```

**Request Body:**
```json
{
  "status": "Active",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
[
  {
    "_id": "class-id",
    "classname": "Grade 1",
    "classteacher": "Teacher Name",
    "classfees": 1000,
    "subjects": [...]
  }
]
```

---

### Financial

#### Add Expense
```http
POST /api/expenditure/
```

**Request Body:**
```json
{
  "description": "Office supplies",
  "amountspent": 250.00,
  "category": "Supplies",
  "date": "2025-01-15",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Expense recorded successfully",
  "data": { ... }
}
```

#### Get Expenses
```http
POST /api/expenditure/getexpenses
```

**Request Body:**
```json
{
  "schoolID": "your-school-id",
  "startDate": "2025-01-01",
  "endDate": "2025-01-31"
}
```

**Response:**
```json
[
  {
    "_id": "expense-id",
    "description": "Office supplies",
    "amountspent": 250.00,
    "category": "Supplies",
    "date": "2025-01-15"
  }
]
```

---

### Communication

#### Send Announcement
```http
POST /api/announcements/
```

**Request Body:**
```json
{
  "title": "Important Notice",
  "message": "School will be closed tomorrow",
  "recipients": ["all", "students", "staff"],
  "priority": "high",
  "schoolID": "your-school-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Announcement sent successfully"
}
```

---

## 🔐 Authentication

### Getting Auth Token

```http
POST /api/schools/login
```

**Request Body:**
```json
{
  "email": "admin@school.com",
  "password": "password"
}
```

**Response:**
```json
{
  "token": "jwt-token-here",
  "user": { ... }
}
```

### Using Auth Token

Include token in all subsequent requests:

```typescript
headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

---

## 📊 Data Format Examples

### Student Finance Structure
```json
{
  "finance": [
    {
      "classfees": 1000,
      "balance": 500,
      "payment": [
        {
          "amountpaid": 250,
          "paymentmethod": "Cash",
          "date": "2025-01-15",
          "receiptnumber": "RCP-123"
        }
      ]
    }
  ]
}
```

### Attendance Structure
```json
{
  "attendance": [
    {
      "date": "2025-01-15",
      "status": "Present",
      "class": "Grade 1"
    }
  ]
}
```

---

## ⚠️ Error Handling

### Standard Error Response
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

### Common Error Codes
- `400` - Bad Request (invalid data)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## 🔄 Redux Integration

### Updating Redux State After API Calls

```typescript
// Example: After adding student
const response = await axiosInstance.post('/api/students/registerstudent', data);
dispatch(getdata({ data: response.data }));

// Example: After processing payment
const response = await axiosInstance.post('/api/students/payfees/', data);
dispatch(getdata({ data: response.data }));
```

---

## 📝 Best Practices

1. **Always handle errors**: Use try-catch blocks
2. **Show loading states**: Display loading indicators
3. **Validate data**: Check data before sending
4. **Refresh after operations**: Update Redux state
5. **Use interceptors**: Handle auth automatically
6. **Timeout handling**: Set appropriate timeouts

---

## 🧪 Testing API Calls

### Using Axios Instance

```typescript
import axiosInstance from './utils/axios';
import { authConfig } from './utils/axios';

// Make API call
const response = await axiosInstance.post(
  '/api/students/getstudentdata/',
  { status: 'Active', schoolID: 'your-id' },
  authConfig()
);
```

### Testing with Postman

1. Get auth token from login endpoint
2. Use token in Authorization header
3. Test each endpoint
4. Verify response format

---

## 📞 Support

For API issues:
- Check backend server logs
- Verify endpoint URLs
- Check authentication
- Review request/response format

---

**Last Updated**: 2025  
**API Version**: 1.0.0
