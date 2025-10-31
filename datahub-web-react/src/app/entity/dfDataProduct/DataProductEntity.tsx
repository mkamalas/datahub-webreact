import * as React from 'react';
import { Image } from 'antd';
import { DataProduct, EntityType, SearchResult } from '../../../types.generated';
import { Entity, IconStyleType, PreviewType } from '../Entity';
import { DataProductPreview } from './preview/DataProductPreview';
import DataProductProfile from './profile/DataProductProfile';
import { getDataForEntityType } from '../shared/containers/profile/utils';
import { GenericEntityProperties } from '../shared/types';
import dataProduct from '../../../images/dataProduct.svg';

/**
 * Definition of the DataHub Data Product entity.
 */
export class DataProductEntity implements Entity<DataProduct> {
    type: EntityType = EntityType.DataProduct;

    icon = (fontSize: number, styleType: IconStyleType) => {
        if (styleType === IconStyleType.TAB_VIEW) {
            return <Image src={dataProduct} preview={false} style={{ fontSize }} />;
        }

        if (styleType === IconStyleType.HIGHLIGHT) {
            return <Image src={dataProduct} preview={false} style={{ height: '16px', width: '16px', fontSize }} />;
        }

        if (styleType === IconStyleType.SVG) {
            return (
                <path d="M832 64H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V96c0-17.7-14.3-32-32-32zm-600 72h560v208H232V136zm560 480H232V408h560v208zm0 272H232V680h560v208zM304 240a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0z" />
            );
        }

        return <Image src={dataProduct} preview={false} style={{ height: '16px', width: '16px' }} />;
    };

    isSearchEnabled = () => true;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    getAutoCompleteFieldName = () => 'name';

    getPathName = () => 'dataProduct';

    getCollectionName = () => 'Data Product';

    getGraphName = () => 'dataProduct';

    getEntityName = () => 'Data Product';

    renderProfile = (urn: string) => <DataProductProfile urn={urn} />;

    getOverridePropertiesFromEntity = (_dataProduct?: DataProduct | null): GenericEntityProperties => {
        return {};
    };

    renderPreview = (_: PreviewType, data: DataProduct) => {
        return (
            <>
                <DataProductPreview
                    urn={data.urn}
                    name={data.name || ''}
                    uniqueId={data.properties?.uniqueId || ''}
                    description={data.properties?.briefDescription}
                    owners={data.ownership?.owners}
                    productData={data}
                    domains={data.domains?.map((domain) => domain?.domain)?.sort((a,b) => (a?.parentDomains?.count || 0) - (b?.parentDomains?.count || 0))}
                    globalTags={data.globalTags || undefined}
                    glossaryTerms={data.glossaryTerms}
                />
            </>
        );
    };

    renderSearch = (result: SearchResult) => {
        return this.renderPreview(PreviewType.SEARCH, result.entity as DataProduct);
    };

    displayName = (data: DataProduct) => {
        return data.name || data.urn;
    };

    getGenericEntityProperties = (data: DataProduct) => {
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
