import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export interface RoomDesign {
  id: string;
  originalUri: string;
  redesignUri: string;
  outputMimeType: string;
  roomType: string;
  style: string;
  transformationMode: string;
  createdAt: string;
  budgetAmount?: number;
  currency?: string;
  instructions?: string;
}

interface DesignLibraryValue {
  designs: RoomDesign[];
  isLoading: boolean;
  storageError: string | null;
  addDesign: (design: RoomDesign) => Promise<void>;
}

const STORAGE_KEY = 'roomvision:designs:v1';
const DesignLibraryContext = createContext<DesignLibraryValue | null>(null);

function isRoomDesign(value: unknown): value is RoomDesign {
  if (!value || typeof value !== 'object') return false;
  const design = value as Partial<RoomDesign>;
  return (
    typeof design.id === 'string' &&
    typeof design.originalUri === 'string' &&
    typeof design.redesignUri === 'string' &&
    typeof design.roomType === 'string' &&
    typeof design.style === 'string' &&
    typeof design.createdAt === 'string'
  );
}

export function DesignLibraryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [designs, setDesigns] = useState<RoomDesign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!mounted || !stored) return;
        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
          throw new Error('Saved designs data is not a list.');
        }
        const validDesigns = parsed.filter(isRoomDesign);
        setDesigns(validDesigns);
        if (validDesigns.length !== parsed.length) {
          setStorageError('Some saved designs could not be opened.');
        }
      })
      .catch(() => {
        if (mounted) {
          setStorageError('Saved designs could not be loaded on this device.');
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const addDesign = useCallback(
    async (design: RoomDesign) => {
      const nextDesigns = [design, ...designs];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextDesigns));
      setDesigns(nextDesigns);
      setStorageError(null);
    },
    [designs],
  );

  const value = useMemo(
    () => ({ designs, isLoading, storageError, addDesign }),
    [designs, isLoading, storageError, addDesign],
  );

  return (
    <DesignLibraryContext.Provider value={value}>
      {children}
    </DesignLibraryContext.Provider>
  );
}

export function useDesignLibrary() {
  const context = useContext(DesignLibraryContext);
  if (!context) {
    throw new Error('useDesignLibrary must be used within DesignLibraryProvider');
  }
  return context;
}
