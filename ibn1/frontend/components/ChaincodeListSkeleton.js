"use client"
import { Skeleton } from './Skeleton'

export default function ChaincodeListSkeleton({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card-dark animate-pulse">
          <div className="h-4 bg-dark-400 rounded w-3/4 mb-4"></div>
          <div className="h-3 bg-dark-400 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-dark-400 rounded w-2/3 mb-4"></div>
          <div className="flex space-x-2">
            <div className="h-8 bg-dark-400 rounded w-20"></div>
            <div className="h-8 bg-dark-400 rounded w-20"></div>
            <div className="h-8 bg-dark-400 rounded w-20"></div>
          </div>
        </div>
      ))}
    </>
  )
}
