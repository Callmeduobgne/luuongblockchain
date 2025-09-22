# IBN Blockchain Network Frontend

A modern, dark-themed frontend application for managing blockchain networks with beautiful gold accent effects.

## Features

- **Dark Theme**: Professional dark theme with custom color palette
- **Gold Accents**: Beautiful gold color effects and animations
- **Responsive Design**: Works perfectly on all device sizes
- **Modern UI**: Built with Tailwind CSS and Framer Motion
- **Interactive Components**: Smooth animations and transitions
- **Blockchain Management**: Complete interface for managing blockchain networks

## Technology Stack

- **Next.js 14**: React framework with App Router
- **Tailwind CSS**: Utility-first CSS framework
- **Framer Motion**: Smooth animations and transitions
- **Lucide React**: Beautiful icons
- **React**: Component-based UI library

## Getting Started

### Prerequisites

- Node.js 18.0 or later
- npm or yarn package manager

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd frontend
```

2. Install dependencies:

```bash
npm install
# or
yarn install
```

3. Start the development server:

```bash
npm run dev
# or
yarn dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
frontend/
├── app/
│   ├── layout.js          # Root layout
│   ├── page.js            # Main page
│   └── globals.css        # Global styles
├── components/
│   ├── Dashboard.js       # Dashboard component
│   ├── Header.js          # Header component
│   ├── Sidebar.js         # Sidebar navigation
│   ├── UserManagement.js  # User management
│   └── ChaincodeManagement.js # Chaincode management
├── styles/
│   └── globals.css        # Additional global styles
├── tailwind.config.js     # Tailwind configuration
├── postcss.config.js      # PostCSS configuration
├── next.config.js         # Next.js configuration
└── package.json          # Dependencies and scripts
```

## Color Palette

### Dark Theme Colors

- **Primary Background**: `#0d1117` (dark-100)
- **Secondary Background**: `#161b22` (dark-200)
- **Card Background**: `#21262d` (dark-300)
- **Border Colors**: `#30363d` (dark-400)
- **Text Colors**: Range from `#484f58` to `#f0f6fc`

### Gold Accent Colors

- **Primary Gold**: `#fbbf24` (gold-500)
- **Dark Gold**: `#d97706` (gold-700)
- **Light Gold**: `#fde68a` (gold-300)

## Custom Components

### Buttons

- **Primary Button**: Gold gradient with glow effect
- **Secondary Button**: Outlined with gold border

### Cards

- **Dark Card**: Dark background with gold hover effects
- **Input Fields**: Dark theme with gold focus states

### Animations

- **Glow Effect**: Pulsing gold glow animation
- **Shimmer Effect**: Moving gold shimmer animation
- **Float Effect**: Subtle floating animation

## Features Overview

### Dashboard

- Network overview with real-time stats
- Quick action buttons
- Recent activity feed
- System status indicators

### User Management

- User listing with search and filters
- Role-based access control
- User status management
- Bulk operations

### Chaincode Management

- Chaincode deployment interface
- Status monitoring
- Version management
- Performance metrics

### Sidebar Navigation

- Collapsible sidebar
- Active state indicators
- Smooth animations
- Mobile responsive

## Customization

### Colors
Edit `tailwind.config.js` to customize the color palette:

```javascript
colors: {
  dark: {
    // Your dark theme colors
  },
  gold: {
    // Your gold accent colors
  }
}
```

### Animations
Add custom animations in `tailwind.config.js`:

```javascript
animation: {
  'custom-glow': 'glow 2s ease-in-out infinite alternate',
}
```

## Build for Production

```bash
npm run build
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
