import * as React from 'react';
import { DatabaseOutlined } from '@ant-design/icons';
import { HcdpIdentity, EntityType, SearchResult } from '../../../types.generated';
import { Entity, IconStyleType, PreviewType } from '../Entity';
import { GenericEntityProperties } from '../shared/types';
import DataAccessGroupProfile from './profile/DataAccessGroupProfile';


const getDisplayName = (data?: HcdpIdentity): string => {
    return data?.info?.resourceGroupAlias || data?.dataAccessGroupId || '';
};

/**
 * Definition of the custom HCP DataCatalog HcdpIdentity entity.
 */
export class HcdpIdentityEntity implements Entity<HcdpIdentity> {
    type: EntityType = EntityType.HcdpIdentity;

    icon = (fontSize: number, _: IconStyleType) => {
        return (
            <DatabaseOutlined
                style={{
                    fontSize,
                    color: '#BFBFBF',
                }}
            />
        );
    };

    isSearchEnabled = () => false;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    // Currently unused.
    getAutoCompleteFieldName = () => 'title';

    // Currently unused.
    getPathName = () => 'hcdpIdentity';

    // Currently unused.
    getEntityName = () => 'HCDP Identity';

    // Currently unused.
    getCollectionName = () => 'HCDP Identities';

    // Currently unused.
    renderProfile = (urn: string) => <DataAccessGroupProfile urn={urn}/>;

    getOverridePropertiesFromEntity = (_hcdpIdentity?: HcdpIdentity | null): GenericEntityProperties => {
        return {};
    };


    // Currently unused.
    renderPreview = (_: PreviewType, _1: HcdpIdentity) => <></>;

    // Currently unused.
    renderSearch = (_: SearchResult) => <></>;

    displayName = (data: HcdpIdentity) => {
        return getDisplayName(data);
    };

    getGenericEntityProperties = (data: HcdpIdentity) => {
        return {
            data,
            entityType: this.type,
            name: getDisplayName(data),
        } as GenericEntityProperties;
    };

    supportedCapabilities = () => {
        return new Set([]);
    };
}
