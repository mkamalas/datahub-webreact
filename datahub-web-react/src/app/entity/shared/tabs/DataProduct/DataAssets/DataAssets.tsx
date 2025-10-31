import React from 'react';
import { UnionType } from "../../../../../search/utils/constants";
import { useEntityData } from "../../../EntityContext";
import { EmbeddedListSearchSection } from "../../../components/styled/search/EmbeddedListSearchSection";

const searchBarInputStyle = {
    marginLeft: 3,
    width: 220,
    borderRadius: '4px',
    border: '1px solid #595959',
};

const searchBarStyle = {
    marginBottom: 7,
};

const DataAssets = ({properties}: {properties?: any}) => {
    const { entityData } = useEntityData();
    return (
        <div>
            <EmbeddedListSearchSection
                fixedFilters={{
                    unionType: UnionType.AND,
                    filters:
                        [
                            {
                                field: 'dataProductUrns',
                                values: [properties?.urn],
                            },
                        ] || [],
                }}
                emptySearchQuery="*"
                placeholderText="Filter Data Asset..."
                defaultResultsPerPage={5}
                searchBarInputStyle={searchBarInputStyle}
                searchBarStyle={searchBarStyle}
            />
        </div>
    );
};

export default DataAssets;
