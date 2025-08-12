/**
 * Safe file download utility to prevent DOM manipulation errors
 * This prevents the "Failed to execute 'removeChild' on 'Node'" error
 */

export const downloadFile = (data, filename, type = 'application/json') => {
  try {
    // Create blob
    const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
      type: type
    })
    
    // Create object URL
    const url = URL.createObjectURL(blob)
    
    // Create download link
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none' // Make it invisible
    
    // Safe DOM manipulation
    try {
      document.body.appendChild(link)
      link.click()
      
      // Use setTimeout to ensure click event is processed before removal
      setTimeout(() => {
        try {
          // Check if element still exists and is a child before removing
          if (document.body.contains(link)) {
            document.body.removeChild(link)
          }
        } catch (removeError) {
          console.warn('Error removing download link from DOM:', removeError)
        }
        
        // Clean up object URL
        URL.revokeObjectURL(url)
      }, 100)
      
    } catch (domError) {
      console.warn('Error during file download DOM manipulation:', domError)
      // Clean up on error
      URL.revokeObjectURL(url)
      throw domError
    }
    
  } catch (error) {
    console.error('Error creating file download:', error)
    throw error
  }
}

export const downloadJSON = (data, filename) => {
  const timestamp = new Date().toISOString().split('T')[0]
  const fullFilename = filename.includes('.') ? filename : `${filename}-${timestamp}.json`
  return downloadFile(data, fullFilename, 'application/json')
}

export const downloadCSV = (data, filename) => {
  const timestamp = new Date().toISOString().split('T')[0]
  const fullFilename = filename.includes('.') ? filename : `${filename}-${timestamp}.csv`
  return downloadFile(data, fullFilename, 'text/csv')
}

export const downloadText = (data, filename) => {
  const timestamp = new Date().toISOString().split('T')[0]
  const fullFilename = filename.includes('.') ? filename : `${filename}-${timestamp}.txt`
  return downloadFile(data, fullFilename, 'text/plain')
}
