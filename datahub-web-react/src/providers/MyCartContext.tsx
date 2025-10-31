import React, { useContext } from 'react';

export type CartData = {
    key: string | undefined;
    dataProduct: any | undefined;
    productName: string | undefined;
    productUrn: string | undefined;
    modalities?: any | undefined;
    modalitiesDisplayName?: any | undefined;
    briefDescription?: string | undefined;
    productVersion?: string | undefined;
};

export const MyCartContext = React.createContext<{
    dataCartUrn: string,
    setDataCartUrn: React.Dispatch<React.SetStateAction<string>>,
    totalResults: number, 
    setTotalResults: React.Dispatch<React.SetStateAction<number>>,
    dataCart: any[],
    setDataCart: React.Dispatch<React.SetStateAction<any[]>>,
    emptyDataCart: () => void,
    updateDataCart: (successMessage: string, newCartData: any[]) => void,
}>({
    dataCartUrn: '',
    setDataCartUrn: () => '',
    totalResults: 0,
    setTotalResults: () => {},
    dataCart: [],
    setDataCart: () => [],
    emptyDataCart: () => {},
    updateDataCart: () => {},
});

export function useMyCartContext() {
    return useContext(MyCartContext);
};


