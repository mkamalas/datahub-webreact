import React from 'react';
import { Image } from 'antd';
import dataAsset from '../../../images/dataAsset.svg';
import { Preview } from './preview/Preview';
import { DataAsset, EntityType, SearchResult } from '../../../types.generated';
import { Entity, IconStyleType, PreviewType } from '../Entity';
import { getDataForEntityType } from '../shared/containers/profile/utils';
import { GenericEntityProperties } from '../shared/types';
import DataAssetProfile from './profile/DataAssetProfile';

/**
 * Definition of the DataHub Data Asset entity.
 */
export class DataAssetEntity implements Entity<DataAsset> {
    type: EntityType = EntityType.DataAsset;

    icon = (fontSize: number, styleType: IconStyleType) => {
        if (styleType === IconStyleType.TAB_VIEW) {
            return <Image src={dataAsset} preview={false} style={{ height: '16px', width: '16px', fontSize }} />;
        }

        if (styleType === IconStyleType.HIGHLIGHT) {
            return <Image src={dataAsset} preview={false} style={{ height: '16px', width: '16px', fontSize }} />;
        }

        if (styleType === IconStyleType.SVG) {
            return (
                <path d="M832 64H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V96c0-17.7-14.3-32-32-32zm-600 72h560v208H232V136zm560 480H232V408h560v208zm0 272H232V680h560v208zM304 240a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0z" />
            );
        }

        return <Image src={dataAsset} preview={false} style={{ height: '16px', width: '16px' }} />;
    };

    isSearchEnabled = () => true;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    getAutoCompleteFieldName = () => 'name';

    getPathName = () => 'dataAsset';

    getCollectionName = () => 'Data Assets';

    getEntityName = () => 'Data Asset';

    renderProfile = (urn: string) => <DataAssetProfile urn={urn} entityType={this.type} />;

    getOverridePropertiesFromEntity = (_dataAsset?: DataAsset | null): GenericEntityProperties => {
        return {};
    };

    renderPreview = (_: PreviewType, data: DataAsset) => {
        return (
            <Preview
                urn={data.urn}
                name={data.properties?.name || data.dataAssetId}
                description={data.properties?.briefDescription}
                owners={data.ownership?.owners}
                globalTags={data.globalTags}
                glossaryTerms={data.glossaryTerms}
                domains={data.domains
                    ?.map((domain) => domain?.domain)
                    ?.sort((a, b) => (a?.parentDomains?.count || 0) - (b?.parentDomains?.count || 0))}
                platformNames={data.properties?.dataPlatformInstances?.map(
                    (platformInstance) =>
                        platformInstance?.platform?.properties?.displayName || platformInstance?.platform?.name,
                )}
                platformLogos={data.properties?.dataPlatformInstances?.map(
                    (platformInstance) => platformInstance?.platform?.properties?.logoUrl,
                )}
            />
        );
    };

    renderSearch = (result: SearchResult) => {
        return this.renderPreview(PreviewType.SEARCH, result.entity as DataAsset);
    };

    displayName = (data: DataAsset) => {
        return data.properties?.name || data.urn;
    };

    getGenericEntityProperties = (data: DataAsset) => {
        return getDataForEntityType({
            data,
            entityType: this.type,
            getOverrideProperties: this.getOverridePropertiesFromEntity,
        });
    };

    supportedCapabilities = () => {
        return new Set([]);
    };
}
