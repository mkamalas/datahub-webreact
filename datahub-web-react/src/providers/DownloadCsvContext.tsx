import React, { useContext } from 'react';
import { AndFilterInput} from '../types.generated';

export const DownloadAsCsvContext = React.createContext<{
    orFilters: AndFilterInput[] | null;
    setOrFilters: React.Dispatch<React.SetStateAction<AndFilterInput[] | null>>;
    query: string;
    setQuery: React.Dispatch<React.SetStateAction<string>>;
    viewUrn: string | null;
    setViewUrn: React.Dispatch<React.SetStateAction<string | null>>;
    isDownloadingCsv: boolean;
    setIsDownloadingCsv: React.Dispatch<React.SetStateAction<boolean>>;
    showDownloadAsCsvModal: boolean;
    setShowDownloadAsCsvModal: React.Dispatch<React.SetStateAction<boolean>>;
    totalResults: number, 
    setTotalResults: React.Dispatch<React.SetStateAction<number>>;
    isGlobal?: boolean;
    setIsGlobal: React.Dispatch<React.SetStateAction<boolean>>;
    isParentContainer?: boolean;
    setIsParentContainer: React.Dispatch<React.SetStateAction<boolean>>;
}>({
    orFilters: [],
    setOrFilters: () => {},
    query: "",
    setQuery: () => {},
    viewUrn: "",
    setViewUrn: () => {},
    isDownloadingCsv: false,
    setIsDownloadingCsv: () => {},
    showDownloadAsCsvModal: false,
    setShowDownloadAsCsvModal: () => {},
    totalResults: 0,
    setTotalResults: () => {},
    isGlobal: false,
    setIsGlobal: () => {},
    isParentContainer: false,
    setIsParentContainer: () => {},
});


export function useDownloadAsCsvContext() {
    return useContext(DownloadAsCsvContext);
}
