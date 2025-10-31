import React, { useContext } from 'react';

export type DataForgeContextType = {
    cart: string[];
    addToCart: (datasetUrn: string) => void;
    removeFromCart: (datasetUrn?: string) => void;
};

const DataForgeContext = React.createContext<DataForgeContextType>({
    cart: [],
    addToCart: () => {},
    removeFromCart: () => {},
});

export default DataForgeContext;

export const useCart = (): [
    DataForgeContextType['cart'],
    DataForgeContextType['addToCart'],
    DataForgeContextType['removeFromCart'],
] => {
    const { cart, addToCart, removeFromCart } = useContext(DataForgeContext);
    return [cart, addToCart, removeFromCart];
};
