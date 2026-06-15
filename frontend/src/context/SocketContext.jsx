import React, { createContext, useContext } from 'react';

// A no‑op socket context – disables real‑time socket connections
const SocketContext = createContext({
  socket: null,
  connected: false,
  // placeholder functions that do nothing
  connect: () => {},
  disconnect: () => {},
  on: () => {},
  off: () => {},
  emit: () => {},
});

export function SocketProvider({ children }) {
  // Provide the dummy context value to the tree
  return (
    <SocketContext.Provider value={SocketContext._currentValue}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
