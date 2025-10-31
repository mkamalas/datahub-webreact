import React from 'react';
import { useGetSearchResultsQuery } from '../../../../../graphql/search.generated';
import { DataAsset, EntityType } from '../../../../../types.generated';
import { UnionType } from '../../../../search/utils/constants';
import { useEntityData } from '../../../shared/EntityContext';
import { EmbeddedListSearchSection } from '../../../shared/components/styled/search/EmbeddedListSearchSection';

const searchBarInputStyle = {
    marginLeft: 3,
    width: 220,
    borderRadius: '4px',
    border: '1px solid #595959',
};

const searchBarStyle = {
    marginBottom: 7,
};

/*
    ** Wrapper function for search **

 Q. Why default searchAcrossEntities is not used ?

 -> searchAcrossEntities has latestVersion true hard-coded from resolver.
 -> Its hard-coded to ensure the old data product versions do not come when searched across entities.
 -> Data Assets might contain products, whose new Version may get release in future.
 -> This wrapper is to ensure the old version Products, which were intially a part of the Data Asset
    are also present in the Data Products Tab as well.

*/
function useWrappedSearchResults(params) {
    delete params.variables.input.types;
    params.variables.input.type = EntityType.DataProduct;
    const { data, loading, error, refetch } = useGetSearchResultsQuery(params);
    return {
        data: data?.search,
        loading,
        error,
        refetch: (refetchParams) => refetch(refetchParams).then((res) => res.data.search),
    };
}

const DataAssetDataProductsTab = () => {
    const { entityData } = useEntityData();

    return (
        <div>
            <EmbeddedListSearchSection
                fixedFilters={{
                    unionType: UnionType.AND,
                    filters:
                        [
                            {
                                field: 'urn',
                                values:
                                    ((entityData as DataAsset)?.dataProducts?.dataProducts?.map(
                                        (dataProduct) => dataProduct?.urn,
                                    ) as []) || [],
                            },
                            {
                                field: 'productAccess',
                                values: ['PUBLIC'],
                            },
                        ] || [],
                }}
                useGetSearchResults={useWrappedSearchResults}
                emptySearchQuery="*"
                placeholderText="Filter Data Products..."
                defaultResultsPerPage={5}
                searchBarInputStyle={searchBarInputStyle}
                searchBarStyle={searchBarStyle}
            />
        </div>
    );
};

export default DataAssetDataProductsTab;
