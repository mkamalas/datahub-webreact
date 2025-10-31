import { Select, Space } from 'antd';
import React, { useState } from 'react';
import SettingsIcon from '../../../../../../images/color-gear-icon.png';
import SelectArrow from '../../../../../../images/select-arrow.svg';
import { EntityType, FacetFilterInput, FilterOperator } from '../../../../../../types.generated';
import { UnionType } from '../../../../../search/utils/constants';
import '../../../../dfDataProduct/profile/ProductSummary.less';
import { EmbeddedListSearchSection } from '../../../components/styled/search/EmbeddedListSearchSection';
import { useListDatasetsByDataProductQuery } from '@src/graphql/dataproduct.generated';

interface DatasetProps {
    productUrn: string;
    allDatasets?: string[];
    definedInstances?: string[];
    selectedModality: any;
    uniqueModalities: any;
    setSelectedModalityParent?: (selectedModality: any) => void;
    tabPaginationSelectorStyle?: any;
}

/*
    Instead of using a large list of all datasets for a product as filter
    inside urn field in orFilters ..
    Utilising useListDatasetsByDataProductQuery to fetch datasets for a product
    given product urn and some more filters like platform, platformInstance etc.
*/
function wrappedSearchResults(productUrn, params) {
    delete params.variables.input.types;
    params.variables.input.type = EntityType.Dataset;
    
    const { data, loading, error, refetch } = useListDatasetsByDataProductQuery({
        variables: {
            urn: productUrn,
            ...params.variables,
        },
        skip: !productUrn,
        fetchPolicy: 'cache-and-network',
    });

    return {
        data: data?.listDataProductDatasets,
        loading,
        error,
        refetch: (refetchParams) =>
            refetch({
                urn: productUrn,
                ...refetchParams.variables,
            }).then((res) => res.data.listDataProductDatasets),
    };
}

export const includeSoftDeletedFilter: FacetFilterInput = {
    field: 'removed',
    condition: FilterOperator.Equal,
    values: ['true'],
    negated: false,
};

const Modality = React.memo((props: any): JSX.Element => {
    const productUrn = props.productUrn;
    const selectedModalityObj = React.useMemo(
        () => JSON.parse(props.selectedModalityModal),
        [props.selectedModalityModal],
    );

    const searchBarInputStyle = {
        marginLeft: 3,
        width: 220,
        borderRadius: '4px',
        border: '1px solid #595959',
    };

    const searchBarStyle = {
        marginBottom: 7,
    };

    return props.modalities && props.modalities?.length > 0 ? (
        <>
            {selectedModalityObj.instanceUrn && selectedModalityObj.instanceUrn != '' ? (
                <EmbeddedListSearchSection
                    fixedFilters={{
                        unionType: UnionType.AND,
                        filters:
                            [
                                {
                                    field: 'urn',
                                    values: props.allDatasets || [],
                                },
                                {
                                    field: 'platform',
                                    values: [selectedModalityObj.platformUrn],
                                },
                                {
                                    field: 'platformInstance',
                                    values: [selectedModalityObj.instanceUrn],
                                },
                            ] || [],
                    }}
                    dropDown={props.dropDown}
                    includeSoftDeletedFilter={includeSoftDeletedFilter}
                    emptySearchQuery="*"
                    hiddenFilters={['platform', 'platformInstance']}
                    placeholderText="Filter datasets..."
                    defaultResultsPerPage={5}
                    selectedModality={props.selectedModalityModal}
                    searchBarInputStyle={searchBarInputStyle}
                    searchBarStyle={searchBarStyle}
                    skipHighlighting
                    useGetSearchResults={(params) => wrappedSearchResults(productUrn, params) as any}
                />
            ) : (
                <EmbeddedListSearchSection
                    fixedFilters={{
                        unionType: UnionType.AND,
                        filters:
                            [
                                {
                                    field: 'urn',
                                    values: props.allDatasets || [],
                                },
                                {
                                    field: 'platform',
                                    values: [selectedModalityObj.platformUrn],
                                },
                                {
                                    field: 'platformInstance',
                                    values: props.definedInstances || [],
                                    negated: true,
                                },
                            ] || [],
                    }}
                    dropDown={props.dropDown}
                    includeSoftDeletedFilter={includeSoftDeletedFilter}
                    emptySearchQuery="*"
                    placeholderText="Filter datasets..."
                    hiddenFilters={['platform', 'platformInstance']}
                    defaultResultsPerPage={5}
                    selectedModality={props.selectedModalityModal}
                    searchBarInputStyle={searchBarInputStyle}
                    searchBarStyle={searchBarStyle}
                    skipHighlighting
                    useGetSearchResults={(params) => wrappedSearchResults(productUrn, params) as any}
                />
            )}
        </>
    ) : (
        <></>
    );
});

export const Datasets = React.memo(
    ({
        productUrn,
        allDatasets,
        definedInstances,
        selectedModality,
        setSelectedModalityParent,
        uniqueModalities,
        tabPaginationSelectorStyle,
    }: DatasetProps) => {
        const [selectedModalityModal, setSelectedModalityModal] = useState(selectedModality);

        const onModalityChange = React.useCallback(
            (val) => {
                setSelectedModalityModal(val);
                setSelectedModalityParent?.(val);
            },
            [setSelectedModalityParent, setSelectedModalityModal],
        );

        const dropDown = React.useMemo(
            () =>
                uniqueModalities && uniqueModalities?.flatMap((modality) => modality.options)?.length > 1 ? (
                    <div className="modality-section">
                        <>
                            <Space size="middle">
                                <Select
                                    suffixIcon={<img src={SelectArrow} alt="Select" />}
                                    defaultValue={selectedModality}
                                    options={uniqueModalities}
                                    onChange={onModalityChange}
                                    size="large"
                                />
                            </Space>
                        </>
                    </div>
                ) : (
                    <div className="modality-section">
                        <>
                            <Space size="middle">
                                <>
                                    <p style={{ fontWeight: 'bold', paddingTop: '15px', paddingLeft: '12px' }}>
                                        {uniqueModalities?.length === 1
                                            ? uniqueModalities[0].options[0].label
                                            : 'No platform instances found'}
                                    </p>
                                </>
                            </Space>
                        </>
                    </div>
                ),
            [uniqueModalities, selectedModality, onModalityChange],
        );

        return allDatasets ? (
            <>
                <div className={tabPaginationSelectorStyle || 'product-details-section'}>
                    <Modality
                        productUrn={productUrn}
                        allDatasets={allDatasets}
                        definedInstances={definedInstances}
                        selectedModality={selectedModality}
                        modalities={uniqueModalities}
                        selectedModalityModal={selectedModalityModal}
                        dropDown={dropDown}
                    />
                </div>
            </>
        ) : (
            <div
                className="informational-text-container"
                style={{ width: '1068px', height: '60px', marginBottom: '20px', marginTop: '10px' }}
            >
                <p className="informational-text">
                    <img src={SettingsIcon} alt="Datasets Loading" style={{ display: 'inline', marginRight: '16px' }} />
                    <>
                        Please wait while the datasets are being loaded, this might take a few minutes if the data
                        product constitutes a large number of datasets.
                    </>
                </p>
            </div>
        );
    },
);