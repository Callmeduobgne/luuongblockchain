/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disable strict mode temporarily to avoid CSS hot reload issues
  swcMinify: true,
  
  // Webpack configuration
  webpack: (config, { dev, isServer }) => {
    // Fix for CSS hot reload issues
    if (dev && !isServer) {
      // Disable webpack cache in development to prevent cache issues
      config.cache = false;
      
      // Configure split chunks for CSS
      config.optimization.splitChunks = {
        cacheGroups: {
          styles: {
            name: 'styles',
            test: /\.(css|scss)$/,
            chunks: 'all',
            enforce: true,
          },
        },
      };
      
      // Patch the mini-css-extract-plugin to handle null references
      const originalEntry = config.entry;
      config.entry = async () => {
        const entries = await originalEntry();
        
        // Add polyfill for CSS hot reload error handling
        if (entries['main.js'] && !entries['main.js'].includes('./utils/cssHotReloadFix.js')) {
          entries['main.js'].unshift('./utils/cssHotReloadFix.js');
        }
        
        return entries;
      };
    }
    
    return config;
  },
  
  // Suppress hydration warnings in development
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
  
  // Disable source maps in development to improve performance
  productionBrowserSourceMaps: false,
  
  // Experimental features to improve stability
  experimental: {
    optimizeCss: false, // Disable CSS optimization that might cause issues
    nextScriptWorkers: false,
  },
}

module.exports = nextConfig
