# Award Management System - Frontend

A modern React-based frontend application for the Fair Work Commission Award Management System.

## Features

- 📊 **Dashboard** - System overview and statistics
- 📋 **Award Management** - View, search, and manage awards
- 📜 **Rules Management** - Manage business rules and regulations
- 👥 **Employee Management** - Employee data and profiles
- 📄 **Document Processing** - PDF upload and parsing
- ⚙️ **Settings** - System configuration and preferences
- 🎨 **Modern UI** - Built with Ant Design components
- 📱 **Responsive** - Mobile-friendly design
- 🌙 **Dark Mode** - Theme switching support

## Tech Stack

- **React 18** - Modern React with hooks
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Ant Design** - UI component library
- **React Router** - Client-side routing
- **React Query** - Server state management
- **Zustand** - Client state management
- **Axios** - HTTP client
- **Recharts** - Data visualization
- **Day.js** - Date manipulation

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run type-check` - Run TypeScript type checking
- `npm run test` - Run tests
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Run tests with coverage
- `npm run clean` - Clean build directory
- `npm run analyze` - Analyze bundle size

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout/         # Main layout component
│   ├── ErrorFallback/  # Error boundary component
│   ├── LoadingSpinner/ # Loading indicator
│   └── NotificationProvider/ # Global notifications
├── pages/              # Page components
│   ├── Dashboard/      # Dashboard page
│   ├── Awards/         # Awards management
│   ├── Rules/          # Rules management
│   ├── Employees/      # Employee management
│   ├── Documents/      # Document processing
│   └── Settings/       # System settings
├── services/           # API services
│   └── api.ts         # API client and endpoints
├── hooks/              # Custom React hooks
│   └── useApi.ts      # API hooks with React Query
├── store/              # State management
│   └── index.ts       # Zustand stores
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── assets/             # Static assets
├── App.tsx            # Main app component
└── main.tsx           # Application entry point
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:8000
VITE_API_TIMEOUT=30000

# Application Configuration
VITE_APP_NAME="Award Management System"
VITE_APP_VERSION=1.0.0

# Feature Flags
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_DEBUG=true
```

### Proxy Configuration

The development server is configured to proxy API requests to the backend server running on `http://localhost:8000`. This is configured in `vite.config.ts`.

## State Management

The application uses a combination of:

- **Zustand** for client-side state (UI, theme, auth)
- **React Query** for server state (API data, caching)
- **React Router** for navigation state

## API Integration

The frontend communicates with the backend API through:

- **Axios** HTTP client with interceptors
- **React Query** for data fetching and caching
- **Custom hooks** for API operations

## Styling

- **Ant Design** components with custom theme
- **CSS-in-JS** with Ant Design's styling system
- **Responsive design** with mobile-first approach
- **Dark mode** support

## Testing

The project includes:

- **Vitest** for unit testing
- **React Testing Library** for component testing
- **Coverage reports** with v8
- **UI testing** with Vitest UI

## Build and Deployment

1. Build for production:
```bash
npm run build
```

2. Preview the build:
```bash
npm run preview
```

3. The built files will be in the `dist/` directory, ready for deployment.

## Performance Optimization

- **Code splitting** with dynamic imports
- **Bundle analysis** with vite-bundle-analyzer
- **Tree shaking** for unused code elimination
- **Asset optimization** with Vite
- **Caching strategies** with React Query

## Browser Support

- Chrome >= 90
- Firefox >= 88
- Safari >= 14
- Edge >= 90

## Contributing

1. Follow the existing code style
2. Run linting and type checking before committing
3. Write tests for new features
4. Update documentation as needed

## License

MIT License - see LICENSE file for details.