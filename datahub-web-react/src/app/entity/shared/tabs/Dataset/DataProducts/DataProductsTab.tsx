import React from 'react'
import { GetDatasetQuery } from '../../../../../../graphql/dataset.generated';
import { DataProduct, ProductAccess, ProductStatus } from '../../../../../../types.generated';
import { UnionType } from '../../../../../search/utils/constants';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';
import { useBaseEntity } from '../../../EntityContext';
import { EmbeddedListSearchSection } from '../../../components/styled/search/EmbeddedListSearchSection';

export const DataProductsTab = (): JSX.Element => {
    const baseEntity = useBaseEntity<GetDatasetQuery>();

    const rels = baseEntity?.dataset?.incoming?.relationships?.filter((rel) => rel.type === 'Registers');
    const dataProductData = rels?.map((relationship) => relationship.entity as DataProduct);
    const me = useGetAuthenticatedUser();
    const isTestingPackageVisible = (me && me?.platformPrivileges?.enableTestingPackage) || false;
    const isTestingPackageInGlossaryTerms = (dataProduct: DataProduct): boolean => {
        return (
            dataProduct?.glossaryTerms?.terms?.some(
                (term) => term?.term?.urn === 'urn:li:glossaryTerm:Package.Testing.Testing',
            ) || false
        );
    };

    const publicProductsData = dataProductData?.filter(
        (dp) =>
            dp?.properties?.productAccess !== ProductAccess.Private &&
            dp?.properties?.productStatus === ProductStatus.Published &&
            dp?.properties?.latestVersion === true &&
            (isTestingPackageVisible || !isTestingPackageInGlossaryTerms(dp)),
    );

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
                                    ((publicProductsData as DataProduct[])?.map(
                                        (dataProduct) => dataProduct?.urn,
                                    ) as []) || [],
                            },
                        ] || [],
                }}
                searchBarInputStyle={{
                    width: '250px',
                    borderRadius: '4px',
                    border: '1px solid #595959',
                    marginLeft: '-25px',
                }}
                emptySearchQuery="*"
                placeholderText="Search in Data Products..."
                defaultResultsPerPage={10}
            />
        </div>
    );
};
