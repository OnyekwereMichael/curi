import { createContext, useContext } from 'react';

export const FlowDirection = createContext(1);
export const useFlowDirection = () => useContext(FlowDirection);
