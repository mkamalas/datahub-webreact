import React, { useState } from "react";
import { AndFilterInput } from "../types.generated";
import { DownloadAsCsvContext } from "./DownloadCsvContext";

export function DownloadAsCsvProvider({ children }: { children: React.ReactNode }) {

    const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
    const [showDownloadAsCsvModal, setShowDownloadAsCsvModal] = useState(false);
    const [totalResults, setTotalResults] = useState(0);
    const [viewUrn, setViewUrn] = useState(null as null|string); // ?
    const [query, setQuery] = useState('');
    const [orFilters, setOrFilters] = useState<AndFilterInput[] | null>(null);
    const [isGlobal, setIsGlobal] = useState(false);
    const [isParentContainer, setIsParentContainer] = useState(false);
    
    return (
        <DownloadAsCsvContext.Provider
            value={{
                orFilters, setOrFilters,
                query, setQuery,
                viewUrn, setViewUrn,
                isDownloadingCsv,
                setIsDownloadingCsv,
                showDownloadAsCsvModal,
                setShowDownloadAsCsvModal,
                totalResults, setTotalResults, 
                isGlobal,setIsGlobal,
                isParentContainer, setIsParentContainer
            }}>
            {children}
        </DownloadAsCsvContext.Provider>
    )
}