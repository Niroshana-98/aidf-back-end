# AI Powered Search Booking Website - Backend

## Project Introduction

This is the backend server for an AI-powered search and booking website. The backend handles all server-side logic including user authentication, booking management, payment processing, AI-powered search functionality, and database operations. It provides secure REST API endpoints that the frontend consumes to deliver a seamless booking experience.

## Tech Stack

The backend is built with the following technologies:

- **Node.js** - JavaScript runtime environment for building scalable server-side applications
- **Express.js** - Fast, minimalist web framework for Node.js
- **MongoDB** - NoSQL database for flexible data storage and retrieval
- **Mongoose** - ODM (Object Data Modeling) library for MongoDB
- **JWT (JSON Web Tokens)** - Secure token-based authentication
- **Clerk** - User authentication and management integration
- **Stripe** - Payment processing and subscription management
- **Dotenv** - Environment variable management
- **CORS** - Cross-Origin Resource Sharing for frontend-backend communication

## Environment Variables

Create a `.env` file in the project root directory with the following environment variables:

```
# Database
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/booking_db

# Clerk Authentication
CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key

# Stripe Payment
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret

# OpenAI API (for AI-powered search)
OPENAI_API_KEY=sk_your_openai_api_key

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Brevo Email Service (for sending emails)
BREVO_SENDER_EMAIL=your_verified_sender_email@example.com
BREVO_SENDER_NAME=Your Booking Platform
BREVO_API_KEY=xkeysib_your_brevo_api_key
```

### Variable Descriptions

- **MONGODB_URL** - MongoDB connection string (local or MongoDB Atlas cloud database URL)
- **CLERK_PUBLISHABLE_KEY** - Public key for Clerk authentication
- **CLERK_SECRET_KEY** - Secret key for Clerk authentication (keep secure, never expose)
- **STRIPE_SECRET_KEY** - Secret key for Stripe payment processing (keep secure, never expose)
- **STRIPE_WEBHOOK_SECRET** - Webhook signing secret from Stripe for validating webhook events
- **OPENAI_API_KEY** - API key for OpenAI GPT models used for AI-powered search functionality
- **FRONTEND_URL** - Frontend application URL for CORS configuration (e.g., http://localhost:5173)
- **BREVO_SENDER_EMAIL** - Verified sender email address in Brevo for sending transactional emails
- **BREVO_SENDER_NAME** - Display name for emails sent through Brevo
- **BREVO_API_KEY** - API key for Brevo email service (keep secure)

## Installation Guide

Follow these steps to set up and run the backend server locally:

### Prerequisites

Ensure you have the following installed on your system:
- Node.js (v16 or higher)
- npm or yarn package manager
- MongoDB (local or MongoDB Atlas cloud)
- Postman or similar tool for API testing (optional)

### Step 1: Clone the Repository

```bash
git clone <this-repository-url>
cd <your-backend-project-directory>
```

### Step 2: Install Dependencies

Install all required project dependencies:

```bash
npm install
```

or if using yarn:

```bash
yarn install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Update the `.env` file with your actual credentials and configuration:

```
PORT=5000
NODE_ENV=development
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/booking_db
CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_public_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
OPENAI_API_KEY=sk_your_openai_api_key
FRONTEND_URL=http://localhost:5173
BREVO_SENDER_EMAIL=noreply@yourbooking.com
BREVO_SENDER_NAME=Your Booking Platform
BREVO_API_KEY=xkeysib_your_brevo_api_key
```

### Step 6: Configure External Services

#### MongoDB Atlas Setup
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster and database
3. Get your connection string with credentials
4. Update `MONGODB_URL` in your `.env` file

#### Clerk Configuration
1. Visit [Clerk Dashboard](https://dashboard.clerk.com/)
2. Create an application
3. Copy `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`
4. Add them to your `.env` file

#### Stripe Webhooks
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
2. Navigate to Developers → Webhooks
3. Add endpoint: `http://localhost:5000/api/webhooks/stripe` (for local testing, use Stripe CLI)
4. Select events: `payment_intent.succeeded`, `charge.failed`, etc.
5. Copy the signing secret to `STRIPE_WEBHOOK_SECRET`

#### OpenAI API Setup
1. Create an account at [OpenAI Platform](https://platform.openai.com/)
2. Go to API Keys section
3. Create a new API key
4. Add it to `OPENAI_API_KEY` in your `.env` file
5. Ensure you have billing set up for API usage

#### Brevo Email Service Setup
1. Sign up at [Brevo](https://www.brevo.com/)
2. Verify your sender email in Senders list
3. Go to Settings → SMTP & API
4. Copy your API key to `BREVO_API_KEY`
5. Add your verified sender email to `BREVO_SENDER_EMAIL`
6. Set your sender name in `BREVO_SENDER_NAME`

### Step 7: Start Development Server

Run the development server with automatic restart on file changes (requires nodemon):

```bash
npm run dev
```

Or start the server normally:

```bash
npm start
```

The server will be running at `http://localhost:5000`

### Step 8: Configure Stripe Webhooks (for local testing)

For local development, use Stripe CLI to forward webhook events:

```bash
# Download and install Stripe CLI from https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:5000/api/webhooks/stripe
```

Copy the signing secret and add it to `STRIPE_WEBHOOK_SECRET` in your `.env` file.


## Key Features

- **User Authentication** - Secure authentication using Clerk and JWT tokens
- **AI-Powered Search** - Intelligent search functionality with AI recommendations
- **Booking Management** - Complete booking lifecycle management
- **Payment Processing** - Secure payment handling with Stripe integration
- **RESTful API** - Clean and consistent API endpoints
- **Database Persistence** - MongoDB for reliable data storage
- **Error Handling** - Comprehensive error handling and logging
- **Input Validation** - Request validation and sanitization
- **CORS Support** - Frontend-backend communication across domains

## Security Best Practices

- Keep all secret keys secure and never commit them to version control
- Use HTTPS in production
- Validate and sanitize all user inputs
- Implement rate limiting for API endpoints
- Use JWT tokens with appropriate expiration times
- Regularly update dependencies for security patches
- Implement proper error handling without exposing sensitive information
- Use CORS to restrict access from unauthorized origins

## Useful Resources

- [Express.js Documentation](https://expressjs.com/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Mongoose Documentation](https://mongoosejs.com/)
- [Clerk Documentation](https://clerk.com/docs)
- [Stripe Documentation](https://stripe.com/docs)
- [JWT.io](https://jwt.io/)
- [Node.js Best Practices](https://nodejs.org/en/docs/guides/)

Happy coding! 🚀


