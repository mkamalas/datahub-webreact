import React, { useState  } from "react";
import { message } from "antd";
import {  CartOperation } from "../types.generated";
import { MyCartContext } from "./MyCartContext";
import { useModifyDataCartMutation } from "../graphql/dataCart.generated";

export function MyCartProvider({ children }: { children: React.ReactNode }) {

    const [totalResults, setTotalResults] = useState(0);
    const [dataCart, setDataCart] = useState<any[]>([]);
    const [dataCartUrn, setDataCartUrn] = useState('');
    const [modifyDataCart] = useModifyDataCartMutation();
    
    /* Handles cart action to empty data cart.
    Emptying a data cart does not delete the entity but sets the content to nothing
    */
    const emptyDataCart = () => {
        try {
            modifyDataCart({
                variables: {
                    urn: dataCartUrn,
                    input: {
                        operation: CartOperation.RemoveAll,
                    },
                },
            });
            localStorage.setItem('cart', JSON.stringify([]));
            setDataCart([]);
            setTotalResults(0);
            message.success({ content: 'Cart is empty', duration: 2 });
        } catch (error: any) {
            message.destroy();
            message.error({ content: `Cart Update Failed! \n ${error?.message || ''}`, duration: 5 });
        }
    };

    /* Handles cart action to add/remove data product to/from data cart
    To keep things fresh from a user's perspective, we send the most recent cart data and update the cart entity
    This is done to ensure that the cart entity is always up to date with the latest cart data as a single source of truth.
    */
    const updateDataCart = async (successMessage: string, newCartData: any[]) => {
        try {
            modifyDataCart({
                variables: {
                    urn: dataCartUrn,
                    input: newCartData && newCartData ?.length > 0 ? {
                        operation: CartOperation.Update,
                        dataProducts: newCartData?.map((item) => {
                            return {
                                productUniqueId: item?.key,
                                dataPlatformInstances: item?.modalities?.map((modality) => {
                                    return {
                                        platform: modality?.platform?.urn,
                                        instance: modality?.platformInstance?.urn,
                                }})
                            }
                        })
                    }
                    : {
                        operation: CartOperation.RemoveAll,
                    },
                },
            });
            localStorage.setItem('cart', JSON.stringify([]));
            setDataCart(newCartData || []);
            setTotalResults(newCartData?.length || 0);
            if (successMessage?.length > 0) {
                message.success({ content: successMessage, duration: 3 });
            }
        } catch (error: any) {
            message.destroy();
            message.error({ content: `Cart update failed! \n ${error?.message || ''}`, duration: 5 });
        }
    };

    const contextValue = React.useMemo(() => ({
        dataCartUrn, setDataCartUrn,
        dataCart, setDataCart,
        totalResults, setTotalResults,
        emptyDataCart,
        updateDataCart,
    }), [dataCartUrn, setDataCartUrn, dataCart, setDataCart, totalResults, setTotalResults, emptyDataCart, updateDataCart]);

    return (
        <MyCartContext.Provider value={contextValue}>
            {children}
        </MyCartContext.Provider>
    )
}
