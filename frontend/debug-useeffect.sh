#!/bin/bash

# Debug script for useEffect error

echo "🔍 Debugging useEffect error in Next.js app..."

# Check Node and React versions
echo ""
echo "📋 Environment Information:"
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"

# Check React version
cd /Users/luongxitin/Downloads/ibn1-main-3/frontend
echo "React version: $(npm list react --depth=0 2>/dev/null | grep react@)"
echo "React-DOM version: $(npm list react-dom --depth=0 2>/dev/null | grep react-dom@)"
echo "Next.js version: $(npm list next --depth=0 2>/dev/null | grep next@)"

echo ""
echo "🔧 Diagnostic Steps:"

# Check for common issues
echo "1. Checking import statements..."
grep -r "import.*useEffect" components/ 2>/dev/null | head -5

echo ""
echo "2. Checking for conflicting dependencies..."
npm ls react react-dom 2>/dev/null | grep -E "(WARN|ERR)"

echo ""
echo "3. Checking Next.js configuration..."
if [ -f "next.config.js" ]; then
    echo "✅ next.config.js found"
    head -10 next.config.js
else
    echo "❌ next.config.js not found"
fi

echo ""
echo "4. Checking for SSR issues..."
grep -r "typeof window" components/ 2>/dev/null | head -3

echo ""
echo "🛠️ Potential Solutions:"
echo "1. Clear cache: rm -rf .next && npm run build"
echo "2. Reinstall dependencies: rm -rf node_modules && npm install"
echo "3. Check for duplicate React versions: npm ls react"
echo "4. Ensure 'use client' directive is present in components"

echo ""
echo "🚀 Quick Fix Commands:"
echo "# Clear cache and rebuild"
echo "rm -rf .next node_modules package-lock.json"
echo "npm install"
echo "npm run dev"

echo ""
echo "📊 Current Build Status:"
npm run build 2>&1 | tail -10
