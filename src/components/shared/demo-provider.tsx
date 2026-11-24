import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { hydrateDemo } from '@/services/demo';
export function DemoProvider({children}:{children:ReactNode}) {const qc=useQueryClient();useEffect(()=>{hydrateDemo();void qc.invalidateQueries({queryKey:['demo']});},[qc]);return children;}
