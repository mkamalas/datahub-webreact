import React, { useEffect, useState } from 'react';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { MyDataCart } from '../pages/MyDataCart';
import { useEditedDataUsageRights } from './DataUsageRightsContext';
import { displayDataAccessTimeline } from './ReviewAndSubmitForm';

type SelectedDataProductsProps = {
    allowEdit: boolean;
    approvalTab: boolean;
    isReviewPage?: boolean;
    isBundledSubscriptionEnabled?: boolean;
    onReviewPageEdit?: () => void;
    summaryChanges?: boolean;
};

const SelectedDataProducts = ({
    allowEdit,
    approvalTab,
    isReviewPage = false,
    isBundledSubscriptionEnabled,
    onReviewPageEdit,
    summaryChanges = false,
}: SelectedDataProductsProps) => {
    const [productData, setProductData] = useState<any[]>([]);

    const title = summaryChanges
    ? 'Summary Changes'
    : isBundledSubscriptionEnabled
    ? 'Review selected Data Products and Platform Instances'
    : 'Review selected Data Product and Platform Instance';

const titleTooltip = summaryChanges
    ? 'Summary Changes'
    : isBundledSubscriptionEnabled
    ? 'Review selected Data Products and Platform Instances'
    : 'Review selected Data Product and Platform Instance';

    const modifiedDataUsageRights = useEditedDataUsageRights();

    const getModalities = () => {
        return (
            modifiedDataUsageRights?.dataProduct?.modalities?.modalities ||
            modifiedDataUsageRights?.dataProduct?.modalities ||
            []
        );
    };

    useEffect(() => {
        // Part 1 - Only one product can be subscribed to.
        if (!isBundledSubscriptionEnabled) {
            const productInfo = [{
                key: modifiedDataUsageRights?.dataProductUrn || '',
                productName: modifiedDataUsageRights?.dataProductName || '',
                productUrn: modifiedDataUsageRights?.dataProductUrn || '',
                modalitiesDisplayName: [modifiedDataUsageRights?.platform?.concat('-')?.concat(modifiedDataUsageRights?.instance || '') || ''],
                modalities: getModalities()?.filter(
                    (modality) => modality?.platform?.urn === modifiedDataUsageRights?.platformUrn
                ) || [],
                briefDescription: modifiedDataUsageRights?.dataProduct?.briefDescription || modifiedDataUsageRights?.dataProduct?.properties?.briefDescription ||'',
                accessTimeline: displayDataAccessTimeline(modifiedDataUsageRights) || [],
            }]
            setProductData(productInfo);
        } else {
            // Part 2 - Multiple products can be subscribed to.
            if (approvalTab) {
                setProductData(modifiedDataUsageRights?.initialDataProducts || modifiedDataUsageRights?.dataProducts || []);
            } else {
                setProductData(modifiedDataUsageRights?.dataProducts || []);
            }
        }
    }, [modifiedDataUsageRights?.dataProducts, isBundledSubscriptionEnabled, approvalTab, modifiedDataUsageRights?.initialDataProducts]);

    return (
        <div>
            {!isReviewPage && <CustomFormElementTitle title={title} tooltip={titleTooltip} />}
            <div style={{ paddingRight: '30px', marginBottom: '10px', marginTop: '10px' }}>
                <MyDataCart
                    cartContainerClassName="abc"
                    showAddItemsToCart={isBundledSubscriptionEnabled && !isReviewPage}
                    showDeleteCartItem={isBundledSubscriptionEnabled && allowEdit}
                    cartItems={productData}
                    disableAction={!isBundledSubscriptionEnabled}
                    showSearch={isBundledSubscriptionEnabled}
                    allowFilters={!isReviewPage}
                    showEditTable={isBundledSubscriptionEnabled && isReviewPage && allowEdit}
                    isSubscriptionForm
                    onReviewPageEdit={onReviewPageEdit}
                    summaryChanges={summaryChanges}
                />
            </div>
        </div>
    );
};

export default SelectedDataProducts;
