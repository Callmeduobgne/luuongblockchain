"use client"

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-dark-400/60 rounded ${className}`}></div>
}

export function SkeletonText({ lines = 3 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3 ${i === 0 ? 'w-3/4' : i === lines -1 ? 'w-1/2' : 'w-full'}`} />
      ))}
    </div>
  )
}
