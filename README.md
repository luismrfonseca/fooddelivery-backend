# 🍔 Food Delivery Platform - Backend API

<div align="center">

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-black?style=for-the-badge&logo=socket.io&badgeColor=010101)
![JWT](https://img.shields.io/badge/JWT-black?style=for-the-badge&logo=JSON%20web%20tokens)

**A robust, scalable NestJS backend powering a complete food delivery ecosystem**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Docs](#-api-documentation)

</div>

---

## 🌟 Overview

A production-ready backend API built with NestJS, featuring real-time order tracking, comprehensive order management, driver assignment, payment processing, and admin analytics.

### Key Highlights

- 🚀 **Real-time Updates** - WebSocket integration for live order tracking
- 🔐 **Secure Authentication** - JWT with role-based access control
- 📊 **Analytics & Reports** - Comprehensive dashboard and exports
- 💳 **Payment Integration** - Stripe Connect for seamless payouts
- 🗄️ **Type-safe Database** - Prisma ORM with PostgreSQL
- ✅ **Production Ready** - CI/CD, monitoring, error handling

---

## ✨ Features

- ✅ JWT Authentication with httpOnly cookies
- ✅ Role-based access control (Customer, Driver, Admin, Restaurant Owner)
- ✅ Restaurant & menu management
- ✅ Order management (Immediate & Pre-orders)
- ✅ Service types (Delivery, Takeaway, Dine-in)
- ✅ Automatic driver assignment
- ✅ Real-time order tracking via WebSocket
- ✅ Stripe payment integration
- ✅ Driver payout system
- ✅ Reviews & ratings
- ✅ CSV/PDF export functionality
- ✅ Comprehensive admin dashboard
- ✅ Interactive API documentation (Swagger)

---

## 🛠️ Tech Stack

- **NestJS 10** - Progressive Node.js framework
- **TypeScript 5** - Type-safe development
- **PostgreSQL 16** - Primary database
- **Prisma 5** - Next-generation ORM
- **Socket.io** - Real-time WebSocket
- **Stripe** - Payment processing
- **JWT** - Authentication
- **Swagger/OpenAPI** - API documentation

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v20.x or higher)
- PostgreSQL (v16.x or higher)
- npm (v9.x or higher)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/YOUR-USERNAME/fooddelivery-backend.git
cd fooddelivery-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Run database migrations**
```bash
npx prisma migrate dev
npx prisma generate
```

5. **Start development server**
```bash
npm run start:dev
```

The API will be available at **http://localhost:3001**

### API Documentation

Access Swagger UI at: **http://localhost:3001/api/docs**

---

## 🔑 Environment Variables

```env
DATABASE_URL="postgresql://user:password@localhost:5432/fooddelivery?schema=public"
JWT_SECRET="your-secret-key-min-32-characters"
JWT_EXPIRATION="7d"
PORT=3001
NODE_ENV=development
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

---

## 📚 API Endpoints

### Authentication
```
POST   /api/v1/auth/register       - Register new user
POST   /api/v1/auth/login          - Login user
POST   /api/v1/auth/logout         - Logout user
GET    /api/v1/auth/me             - Get current user
```

### Restaurants
```
GET    /api/v1/restaurants         - List restaurants
GET    /api/v1/restaurants/:id     - Get restaurant details
POST   /api/v1/restaurants         - Create restaurant
PATCH  /api/v1/restaurants/:id     - Update restaurant
```

### Orders
```
GET    /api/v1/orders              - List user's orders
POST   /api/v1/orders              - Create new order
GET    /api/v1/orders/:id          - Get order details
PATCH  /api/v1/orders/:id/status   - Update order status
GET    /api/v1/orders/:id/track    - Track order (real-time)
```

### Drivers & Deliveries
```
GET    /api/v1/drivers             - List drivers
POST   /api/v1/deliveries/:id/assign - Assign driver
PATCH  /api/v1/deliveries/:id/location - Update driver location
```

### Admin
```
GET    /api/v1/admin/stats         - Dashboard statistics
GET    /api/v1/admin/orders        - All orders
GET    /api/v1/admin/payouts       - Manage payouts
```

### Exports
```
GET    /api/v1/exports/orders/csv  - Export orders to CSV
GET    /api/v1/exports/payouts/csv - Export payouts to CSV
GET    /api/v1/exports/income-report/pdf - Generate PDF report
```

---

## 🗄️ Database Schema

The application uses 16 Prisma models:

- **User** - User accounts with roles
- **Restaurant** - Restaurant information
- **MenuCategory** - Menu organization
- **MenuItem** - Food items
- **Order** - Customer orders
- **OrderItem** - Order line items
- **Delivery** - Delivery tracking
- **DriverProfile** - Driver information
- **Payout** - Payment records
- **Review** - Customer reviews
- **Address** - Delivery addresses
- And more...

### Database Commands

```bash
# Run migrations
npx prisma migrate dev

# Open Prisma Studio
npx prisma studio

# Seed database
npx prisma db seed

# Generate client
npx prisma generate
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:cov

# Run E2E tests
npm run test:e2e
```

---

## 📜 Scripts

```bash
npm run start:dev      # Development server with hot-reload
npm run build          # Build for production
npm run start:prod     # Start production server
npm run lint           # Lint code
npm run format         # Format code with Prettier
npm test               # Run tests
```

---

## 🚢 Deployment

### Using Railway
```bash
railway login
railway init
railway up
```

### Using Docker
```bash
docker build -t fooddelivery-backend .
docker run -p 3001:3001 fooddelivery-backend
```

### Environment Variables (Production)
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Configure production `DATABASE_URL`
- Use live Stripe keys

---

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── migrations/         # Migration files
├── src/
│   ├── modules/
│   │   ├── auth/           # Authentication
│   │   ├── users/          # User management
│   │   ├── restaurants/    # Restaurant CRUD
│   │   ├── menu/           # Menu management
│   │   ├── orders/         # Order processing
│   │   ├── deliveries/     # Delivery tracking
│   │   ├── drivers/        # Driver management
│   │   ├── payments/       # Payment processing
│   │   ├── payouts/        # Payout management
│   │   ├── reviews/        # Reviews & ratings
│   │   ├── admin/          # Admin operations
│   │   ├── tracking/       # WebSocket tracking
│   │   └── exports/        # CSV/PDF exports
│   ├── common/             # Shared utilities
│   ├── config/             # Configuration
│   └── main.ts             # Application entry
├── test/                   # Tests
└── README.md
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file

---
