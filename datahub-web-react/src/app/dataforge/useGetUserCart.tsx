import { useEffect } from 'react';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';
import { useGetDataCartQuery } from '../../graphql/dataCart.generated';
import { CartData, useMyCartContext } from '../../providers/MyCartContext';
import { useUserContext } from '../context/useUserContext';


export function useGetUserCart() {
    const me = useGetAuthenticatedUser();
    const userUrn = me?.corpUser?.urn;
    const userContext = useUserContext();

    const {
        dataCartUrn,
        setDataCartUrn,
        totalResults,
        setTotalResults,
        dataCart,
        setDataCart,
        emptyDataCart,
        updateDataCart,
    } = useMyCartContext();

    const { data: userCart, loading: cartLoading, error: cartError } = useGetDataCartQuery({
        variables: {
           urn: dataCartUrn,
        },
        skip: me?.platformPrivileges?.enableCartForSubscription === false || dataCartUrn === "",
     });

     useEffect (() => {
        setDataCartUrn(userUrn?.replace('urn:li:corpuser', 'urn:li:dataCart') || '');
     }, [me, userUrn]);

     useEffect(() => {
        if (userCart && !cartLoading && !cartError) {
          const dataProducts = userCart?.dataCart?.dataCartDataProducts || [];
          setTotalResults(dataProducts.length || 0);
          const cartDataMap: CartData[] = dataProducts?.map((dataProduct) => {
            return {
                key: dataProduct?.productUniqueId || '',
                productName: dataProduct?.productName || '',
                productUrn: dataProduct?.urn,
                modalitiesDisplayName:
                    dataProduct?.modalities?.modalities?.map((modality) =>
                        modality?.platform?.properties?.displayName
                            ?.concat(' - ')
                            ?.concat(
                                modality?.platformInstance?.instanceId ||
                                    modality?.platform.properties?.displayName ||
                                    modality?.platform?.name ||
                                    '',
                            ),
                    ) || [],
                modalities: dataProduct?.modalities?.modalities || [],
                briefDescription: dataProduct?.briefDescription || '',
                dataProduct: userCart?.dataCart?.dataProducts,
                productVersion: userCart?.dataCart?.dataProducts?.dataProducts?.find(
                    (product) => product?.urn === dataProduct?.urn,
                )?.properties?.productVersion || '',
            };
          });
          localStorage.setItem('cart', JSON.stringify(cartDataMap));
          setDataCart(cartDataMap);
        }
    }, [userCart, cartLoading, cartError]);

    return {
        dataCartUrn,
        setDataCartUrn,
        totalResults,
        setTotalResults,
        dataCart,
        setDataCart,
        emptyDataCart,
        updateDataCart,
        loading: cartLoading || !dataCartUrn,
    };
}
