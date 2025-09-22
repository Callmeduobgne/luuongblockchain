/**
 * CSS Hot Reload Fix
 * Patches the removeChild error in mini-css-extract-plugin
 */

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Store original removeChild method
  const originalRemoveChild = Node.prototype.removeChild;
  
  // Override removeChild to handle null references
  Node.prototype.removeChild = function(child) {
    if (child && child.parentNode === this) {
      return originalRemoveChild.call(this, child);
    }
    console.warn('Attempted to remove a child that doesn\'t exist or has a different parent');
    return child;
  };
  
  // Handle CSS loading errors
  window.addEventListener('error', (event) => {
    if (event.target && event.target.tagName === 'LINK' && event.target.rel === 'stylesheet') {
      console.warn('CSS loading error caught:', event.target.href);
      event.preventDefault();
    }
  }, true);
  
  // Patch document.head methods to be more resilient
  if (document.head) {
    const originalAppendChild = document.head.appendChild;
    const originalInsertBefore = document.head.insertBefore;
    
    document.head.appendChild = function(node) {
      try {
        return originalAppendChild.call(this, node);
      } catch (error) {
        console.warn('Error appending child to head:', error);
        return node;
      }
    };
    
    document.head.insertBefore = function(newNode, referenceNode) {
      try {
        if (referenceNode && referenceNode.parentNode !== this) {
          console.warn('Reference node is not a child of head, appending instead');
          return this.appendChild(newNode);
        }
        return originalInsertBefore.call(this, newNode, referenceNode);
      } catch (error) {
        console.warn('Error inserting node before reference:', error);
        return newNode;
      }
    };
  }
}