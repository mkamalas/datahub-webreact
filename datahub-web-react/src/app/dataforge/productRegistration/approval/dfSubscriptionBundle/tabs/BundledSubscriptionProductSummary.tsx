import { useEntityData } from '@src/app/entity/shared/EntityContext';
import { DfSubscriptionBundle } from '@src/types.generated';
import { Button, Select, Spin } from 'antd';
import { useState } from 'react';
import styled from 'styled-components/macro';
import { DataProductSummaryForBundle } from '../../ProductSummary';

const ProductBrowser = styled.div`
    display: flex;
    padding: 16px;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    align-self: stretch;
    background: var(--neutral-45-main-border, #e6e6e6);
    justify-content: space-between;
`;

const ProductNavigator = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    align-self: stretch;
`;

const BundledSubscriptionProductSummary = () => {
    const { entityData, loading } = useEntityData();
    const res = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.map((subscription) => {
        return {
            key: subscription?.urn,
            dataProductModality: subscription?.dfSubscriptionMVP?.dataProductModality,
        };
    });

    const options =
        res
            ?.map((item) => ({
                value: item?.dataProductModality?.dataProduct?.urn || '',
                label:
                    `${item?.dataProductModality?.dataProduct?.name} ${item?.dataProductModality?.dataProduct?.properties?.productVersion}` ||
                    '',
            }))
            ?.filter(
                (option, index, self) => option.value && self.findIndex((o) => o.value === option.value) === index,
            ) || [];

    const [currentSelectedIndex, setCurrentSelectedIndex] = useState<number>(0);

    // Update the selected productUrn based on the current index
    const currentSelectedProductUrn = options[currentSelectedIndex]?.value || '';

    const handlePrevious = () => {
        if (currentSelectedIndex > 0) {
            setCurrentSelectedIndex((prevIndex) => prevIndex - 1);
        }
    };

    const handleNext = () => {
        if (currentSelectedIndex < options.length - 1) {
            setCurrentSelectedIndex((prevIndex) => prevIndex + 1);
        }
    };

    return (
        <div style={{ padding: '15px 0px' }}>
            <ProductBrowser>
                <ProductNavigator>
                    <Spin spinning={loading} size="small">
                        {options.length > 1 && currentSelectedProductUrn && (
                            <Select
                                value={currentSelectedProductUrn}
                                style={{
                                    width: 400,
                                    borderRadius: '4px',
                                    background: 'white',
                                    border: '1px solid #595959',
                                    fontFamily: 'Enterprise Sans VF',
                                    fontSize: '14px',
                                }}
                                onChange={(value) => {
                                    const newIndex = options.findIndex((option) => option.value === value);
                                    setCurrentSelectedIndex(newIndex);
                                }}
                                options={options}
                            />
                        )}
                    </Spin>
                    <div style={{ display: 'flex', gap: '20px', flexDirection: 'row', padding: '10px' }}>
                        <Button
                            type="link"
                            style={{
                                fontFamily: 'Enterprise Sans VF',
                                backgroundColor: 'transparent',
                                color: currentSelectedIndex === 0 ? '#00000040' : '#0066F5',
                                transition: 'background-color 0.3s',
                            }}
                            onClick={handlePrevious}
                            disabled={currentSelectedIndex === 0}
                        >
                            {'< Previous'}
                        </Button>
                        <Button
                            type="link"
                            style={{
                                fontFamily: 'Enterprise Sans VF',
                                backgroundColor: 'transparent',
                                color: currentSelectedIndex === options.length - 1 ? '#00000040' : '#0066F5',
                                transition: 'background-color 0.3s',
                            }}
                            onClick={handleNext}
                            disabled={currentSelectedIndex === options.length - 1}
                        >
                            {'Next >'}
                        </Button>
                    </div>
                </ProductNavigator>
                <div style={{ background: 'white', width: '100%', minHeight: '800px' }}>
                    <Spin spinning={loading}>
                        {!!currentSelectedProductUrn && (
                            <DataProductSummaryForBundle productUrn={currentSelectedProductUrn} />
                        )}
                    </Spin>
                </div>
            </ProductBrowser>
        </div>
    );
};

export default BundledSubscriptionProductSummary;
